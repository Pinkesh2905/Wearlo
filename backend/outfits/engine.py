"""
Rule-based Outfit Generation Engine.

Pure Python, no LLM — uses colorsys for HSV color math.
All scoring functions are deterministic and unit-testable.
"""

import colorsys
import itertools
import random
from datetime import date, timedelta
from typing import Optional

from django.conf import settings
from django.db.models import QuerySet, Q

from closet.models import ClosetItem

# ---------------------------------------------------------------------------
# Configuration (overridable in Django settings)
# ---------------------------------------------------------------------------

OUTERWEAR_TEMP_THRESHOLD: float = getattr(settings, "OUTERWEAR_TEMP_THRESHOLD", 15.0)
RECENCY_WINDOW_DAYS: int = getattr(settings, "RECENCY_WINDOW_DAYS", 7)

# Maximum candidate combinations to evaluate before picking the best.
# Prevents combinatorial explosion when the closet is large.
MAX_CANDIDATES: int = 500

# Neutral colors that pair well with everything.
_NEUTRAL_COLOR_NAMES = frozenset({"Black", "White", "Grey", "Navy", "Brown"})

# ---------------------------------------------------------------------------
# Hard Exclusion Rules (Floor rules)
# ---------------------------------------------------------------------------
# Subtype keywords that can NEVER match specific occasions regardless of occasion_tags.
HARD_EXCLUSION_RULES: dict[str, list[str]] = {
    "Work": ["shorts", "flip-flop", "flip flop", "sandal", "graphic tee"],
    "Formal": ["shorts", "flip-flop", "flip flop", "sandal", "graphic tee"],
}

# Subtype keywords excluded from "Casual" unless explicitly tagged "Casual"
CASUAL_EXCLUDED_SUBTYPES: list[str] = [
    "formal shoe",
    "suit",
    "blazer",
    "oxford shoe",
    "tuxedo",
]

# ---------------------------------------------------------------------------
# Color helpers
# ---------------------------------------------------------------------------


def hex_to_hsv(hex_color: str) -> tuple[float, float, float]:
    """Convert '#RRGGBB' hex string to HSV tuple with H, S, V in [0, 1]."""
    hex_color = hex_color.lstrip("#")
    if len(hex_color) != 6:
        return (0.0, 0.0, 0.0)
    r, g, b = int(hex_color[0:2], 16), int(hex_color[2:4], 16), int(hex_color[4:6], 16)
    return colorsys.rgb_to_hsv(r / 255.0, g / 255.0, b / 255.0)


def _is_neutral_by_hsv(h: float, s: float, v: float) -> bool:
    """Detect neutral colours by low saturation or extreme value."""
    if v < 0.15:
        return True  # very dark → black
    if v > 0.85 and s < 0.12:
        return True  # very bright + desaturated → white
    if s < 0.15:
        return True  # desaturated → grey
    return False


def _is_neutral(hex_color: str, color_name: str) -> bool:
    """Check if a colour is neutral either by name or by HSV."""
    if color_name in _NEUTRAL_COLOR_NAMES:
        return True
    h, s, v = hex_to_hsv(hex_color)
    return _is_neutral_by_hsv(h, s, v)


def _circular_hue_distance(h1: float, h2: float) -> float:
    """Shortest distance between two hues on the [0, 1] circular scale."""
    diff = abs(h1 - h2)
    return min(diff, 1.0 - diff)


def compute_color_compatibility(
    hex1: str,
    hex2: str,
    color_name1: str = "",
    color_name2: str = "",
) -> float:
    """
    Score how well two colours pair, returning a float in [0.0, 1.0].

    Scoring rules:
    - If either colour is a neutral → 1.0 (neutrals pair with everything).
    - Monochromatic / very close hues (distance < 0.06) → 0.9.
    - Analogous (distance < 0.12) → 0.80.
    - Complementary (distance ≈ 0.5, within 0.42-0.58) → 0.85.
    - Triadic (distance ≈ 0.33, within 0.28-0.39) → 0.70.
    - Split-complementary (distance 0.39-0.42 or 0.58-0.64) → 0.65.
    - Otherwise (awkward / clashing) → 0.35.
    """
    # Neutrals always pair well
    if _is_neutral(hex1, color_name1) or _is_neutral(hex2, color_name2):
        return 1.0

    h1, s1, v1 = hex_to_hsv(hex1)
    h2, s2, v2 = hex_to_hsv(hex2)

    hue_dist = _circular_hue_distance(h1, h2)

    # Monochromatic
    if hue_dist < 0.06:
        return 0.90

    # Analogous
    if hue_dist < 0.12:
        return 0.80

    # Triadic
    if 0.28 <= hue_dist <= 0.39:
        return 0.70

    # Split-complementary
    if 0.39 < hue_dist < 0.42 or 0.58 < hue_dist <= 0.64:
        return 0.65

    # Complementary
    if 0.42 <= hue_dist <= 0.58:
        return 0.85

    # Awkward / clashing hue zone
    return 0.35


# ---------------------------------------------------------------------------
# Recency penalty
# ---------------------------------------------------------------------------


def compute_recency_penalty(
    item_id: int,
    user_id: int,
    window_days: int = RECENCY_WINDOW_DAYS,
) -> float:
    """
    Returns a penalty factor in [0.0, 1.0] based on how recently item was worn.

    1.0 = not worn within the window (no penalty).
    0.0 = worn today.
    Linear interpolation in between.
    """
    from outfits.models import OutfitLog

    cutoff = date.today() - timedelta(days=window_days)
    latest_log = (
        OutfitLog.objects.filter(
            user_id=user_id,
            outfit__items__closet_item_id=item_id,
            worn_date__gte=cutoff,
        )
        .order_by("-worn_date")
        .values_list("worn_date", flat=True)
        .first()
    )

    if latest_log is None:
        return 1.0

    days_since = (date.today() - latest_log).days
    if days_since <= 0:
        return 0.0

    return min(days_since / window_days, 1.0)


# ---------------------------------------------------------------------------
# Filtering helpers
# ---------------------------------------------------------------------------


def filter_by_occasion(
    items: QuerySet[ClosetItem],
    occasion: str,
) -> QuerySet[ClosetItem]:
    """
    Keep items whose occasion_tags contain the requested occasion,
    OR items that are untagged (empty occasion_tags = []), allowing untagged items
    to remain permissively eligible across occasion filters until tagged.

    Enforces HARD_EXCLUSION_RULES as a floor:
    - Shorts, flip-flops/sandals, graphic tees -> never eligible for "Work" or "Formal"
    - Formal shoes, suits/blazers -> never eligible for "Casual" unless explicitly tagged Casual
    """
    occ_normalized = occasion.strip().capitalize()

    # 1. Base occasion filtering
    filtered = items.filter(
        Q(occasion_tags__icontains=occasion) |
        Q(occasion_tags=[]) |
        Q(occasion_tags__isnull=True) |
        Q(occasion_tags="") |
        Q(occasion_tags="[]")
    )

    # 2. Hard exclusions for Work and Formal
    if occ_normalized in HARD_EXCLUSION_RULES:
        keywords = HARD_EXCLUSION_RULES[occ_normalized]
        for kw in keywords:
            filtered = filtered.exclude(brand__icontains=kw)

    # 3. Hard exclusions for Casual (formal items excluded unless explicitly tagged Casual)
    if occ_normalized == "Casual":
        for kw in CASUAL_EXCLUDED_SUBTYPES:
            filtered = filtered.exclude(
                Q(brand__icontains=kw) & ~Q(occasion_tags__icontains="Casual")
            )

    return filtered


def filter_by_weather(
    items: QuerySet[ClosetItem],
    temp_celsius: float,
    is_rainy: bool,
) -> tuple[QuerySet[ClosetItem], bool]:
    """
    Filter items by season appropriateness.

    Returns (filtered_items, needs_outerwear).
    needs_outerwear is True when temp is below the configured threshold.
    """
    needs_outerwear = temp_celsius < OUTERWEAR_TEMP_THRESHOLD

    # If hot (> 28 °C), exclude items tagged only for winter
    if temp_celsius > 28:
        items = items.exclude(season_tags__icontains="winter")

    # If cold, exclude items tagged only for summer (but keep "all")
    if temp_celsius < 10:
        items = items.exclude(season_tags__icontains="summer")

    return items, needs_outerwear


# ---------------------------------------------------------------------------
# Outfit scoring
# ---------------------------------------------------------------------------


def score_outfit(
    combination: list[ClosetItem],
    user_id: int,
) -> float:
    """
    Score a candidate outfit combination.

    Final score = mean(pairwise color scores) × mean(recency factors).
    """
    if not combination:
        return 0.0

    # Pairwise color compatibility
    color_scores: list[float] = []
    for i in range(len(combination)):
        for j in range(i + 1, len(combination)):
            score = compute_color_compatibility(
                combination[i].dominant_color,
                combination[j].dominant_color,
                combination[i].color_name,
                combination[j].color_name,
            )
            color_scores.append(score)

    avg_color = sum(color_scores) / len(color_scores) if color_scores else 1.0

    # Recency penalty
    recency_factors = [
        compute_recency_penalty(item.id, user_id) for item in combination
    ]
    avg_recency = sum(recency_factors) / len(recency_factors) if recency_factors else 1.0

    return avg_color * avg_recency


# ---------------------------------------------------------------------------
# Main generation
# ---------------------------------------------------------------------------


def _pick_random_subset(pool: list, max_count: int) -> list:
    """Return pool if small enough, otherwise a random sample."""
    if len(pool) <= max_count:
        return pool
    return random.sample(pool, max_count)


def generate_outfit(
    user,
    occasion: str,
    temp_celsius: float,
    is_rainy: bool,
    exclude_outfit_ids: Optional[list[int]] = None,
    item_ids: Optional[list[int]] = None,
) -> Optional[list[ClosetItem]]:
    """
    Main entry point: compose and return the best-scoring outfit.

    Returns None when the closet doesn't have enough items for a valid outfit.
    """
    base_qs = ClosetItem.objects.filter(
        user=user,
        processing_status=ClosetItem.ProcessingStatus.COMPLETED,
    )
    if item_ids is not None:
        base_qs = base_qs.filter(id__in=item_ids)


    # 1. Filter by occasion
    filtered = filter_by_occasion(base_qs, occasion)
    # Fall back to unfiltered if no items match the occasion
    if not filtered.exists():
        filtered = base_qs

    # 2. Filter by weather
    filtered, needs_outerwear = filter_by_weather(filtered, temp_celsius, is_rainy)

    # 3. Bucket items by category
    tops = list(filtered.filter(category=ClosetItem.Category.TOP))
    bottoms = list(filtered.filter(category=ClosetItem.Category.BOTTOM))
    dresses = list(filtered.filter(category=ClosetItem.Category.DRESS))
    shoes = list(filtered.filter(category=ClosetItem.Category.SHOES))
    outerwear = list(filtered.filter(category=ClosetItem.Category.OUTERWEAR))

    # 4. Determine valid slot-sets
    #    Route A: Top + Bottom + Shoes (+ Outerwear?)
    #    Route B: Dress + Shoes (+ Outerwear?)
    has_route_a = bool(tops) and bool(bottoms) and bool(shoes)
    has_route_b = bool(dresses) and bool(shoes)

    if not has_route_a and not has_route_b:
        return None  # not enough items

    # 5. Build excluded item-ID sets from previous outfits
    excluded_item_sets: set[frozenset[int]] = set()
    if exclude_outfit_ids:
        from outfits.models import OutfitItem

        for oid in exclude_outfit_ids:
            item_ids = frozenset(
                OutfitItem.objects.filter(outfit_id=oid).values_list(
                    "closet_item_id", flat=True
                )
            )
            if item_ids:
                excluded_item_sets.add(item_ids)

    # 6. Generate and score candidates
    best_combo: Optional[list[ClosetItem]] = None
    best_score: float = -1.0

    # Cap pool sizes to prevent explosion
    max_per_slot = 15
    tops_s = _pick_random_subset(tops, max_per_slot)
    bottoms_s = _pick_random_subset(bottoms, max_per_slot)
    dresses_s = _pick_random_subset(dresses, max_per_slot)
    shoes_s = _pick_random_subset(shoes, max_per_slot)
    outerwear_s = _pick_random_subset(outerwear, max_per_slot)

    candidates_evaluated = 0

    def _evaluate(combo: list[ClosetItem]) -> None:
        nonlocal best_combo, best_score, candidates_evaluated
        if candidates_evaluated >= MAX_CANDIDATES:
            return

        combo_ids = frozenset(item.id for item in combo)
        if combo_ids in excluded_item_sets:
            return

        score = score_outfit(combo, user.id)
        # Add small random jitter so regenerate isn't fully deterministic
        score += random.uniform(0, 0.02)

        if score > best_score:
            best_score = score
            best_combo = combo

        candidates_evaluated += 1

    # Route A: Top + Bottom + Shoes (+ optional Outerwear)
    if has_route_a:
        for top, bottom, shoe in itertools.product(tops_s, bottoms_s, shoes_s):
            if needs_outerwear and outerwear_s:
                for ow in outerwear_s:
                    _evaluate([top, bottom, shoe, ow])
            else:
                _evaluate([top, bottom, shoe])

    # Route B: Dress + Shoes (+ optional Outerwear)
    if has_route_b:
        for dress, shoe in itertools.product(dresses_s, shoes_s):
            if needs_outerwear and outerwear_s:
                for ow in outerwear_s:
                    _evaluate([dress, shoe, ow])
            else:
                _evaluate([dress, shoe])

    return best_combo
