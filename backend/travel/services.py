"""
Travel Packing List Generation Service.

REUSES outfits/engine.py functions directly per PRD Section 11.4:
- filter_by_occasion
- filter_by_weather
- score_outfit

Enforces consecutive-day top/dress de-duplication constraint:
- Avoids repeating the same top on consecutive days (day - 1).
- If the closet has too few items to avoid repeats, allows the repeat and flags is_repeated = True.
"""

import itertools
import random
from datetime import date, timedelta
from typing import Any, Dict, List, Optional, Tuple

from closet.models import ClosetItem
from outfits.engine import (
    MAX_CANDIDATES,
    _pick_random_subset,
    filter_by_occasion,
    filter_by_weather,
    score_outfit,
)
from weather.services import get_destination_forecast
from .models import PackingListItem, TravelPlan


from .serializers import PackingListItemSerializer


def generate_packing_list(travel_plan: TravelPlan, request=None) -> Dict[str, Any]:
    """
    Generates a multi-day packing list for a TravelPlan.
    Deletes any previously generated items for this plan before generating fresh.
    """
    # Clear prior packing items for this plan if re-generating
    travel_plan.packing_items.all().delete()

    start_date = travel_plan.start_date
    end_date = travel_plan.end_date
    occasions = travel_plan.occasions if travel_plan.occasions else ["Casual"]

    # 1. Fetch weather forecast for destination across trip dates
    forecast_map, location_info = get_destination_forecast(
        travel_plan.destination, start_date, end_date
    )

    base_qs = ClosetItem.objects.filter(
        user=travel_plan.user,
        processing_status=ClosetItem.ProcessingStatus.COMPLETED,
    )

    current_d = start_date
    day_index = 0
    last_top_or_dress_id: Optional[int] = None
    last_shoe_id: Optional[int] = None
    last_outerwear_id: Optional[int] = None
    has_repeats = False
    daily_results = []
    serializer_context = {'request': request} if request else {}

    while current_d <= end_date:
        d_str = str(current_d)
        day_weather = forecast_map.get(
            d_str,
            {
                "temp_celsius": 20.0,
                "feels_like_celsius": 20.0,
                "description": "clear sky",
                "icon": "01d",
                "is_rainy": False,
            },
        )
        day_occasion = occasions[day_index % len(occasions)]

        # Filter items by occasion
        filtered = filter_by_occasion(base_qs, day_occasion)
        if not filtered.exists():
            filtered = base_qs

        # Filter items by weather
        filtered, needs_outerwear = filter_by_weather(
            filtered,
            day_weather["temp_celsius"],
            day_weather["is_rainy"],
        )

        tops = list(filtered.filter(category=ClosetItem.Category.TOP))
        bottoms = list(filtered.filter(category=ClosetItem.Category.BOTTOM))
        dresses = list(filtered.filter(category=ClosetItem.Category.DRESS))
        shoes = list(filtered.filter(category=ClosetItem.Category.SHOES))
        outerwear = list(filtered.filter(category=ClosetItem.Category.OUTERWEAR))

        # Sample subsets
        max_per_slot = 15
        tops_s = _pick_random_subset(tops, max_per_slot)
        bottoms_s = _pick_random_subset(bottoms, max_per_slot)
        dresses_s = _pick_random_subset(dresses, max_per_slot)
        shoes_s = _pick_random_subset(shoes, max_per_slot)
        outerwear_s = _pick_random_subset(outerwear, max_per_slot)

        has_route_a = bool(tops) and bool(bottoms) and bool(shoes)
        has_route_b = bool(dresses) and bool(shoes)

        best_combo: Optional[List[ClosetItem]] = None
        best_score: float = -1.0
        is_repeat_day = False

        if has_route_a or has_route_b:
            # Helper to score candidate combos
            def evaluate_combos(allow_consecutive_repeat: bool) -> Tuple[Optional[List[ClosetItem]], float]:
                nonlocal last_top_or_dress_id, last_shoe_id, last_outerwear_id
                b_combo = None
                b_score = -1.0
                evaluated = 0

                has_alt_top = any(t.id != last_top_or_dress_id for t in tops_s)
                has_alt_dress = any(d.id != last_top_or_dress_id for d in dresses_s)
                has_alt_shoe = any(s.id != last_shoe_id for s in shoes_s)
                has_alt_ow = any(o.id != last_outerwear_id for o in outerwear_s) if outerwear_s else False

                # Route A: Top + Bottom + Shoes (+ Outerwear?)
                if has_route_a:
                    for top, bottom, shoe in itertools.product(tops_s, bottoms_s, shoes_s):
                        if evaluated >= MAX_CANDIDATES:
                            break
                        if not allow_consecutive_repeat:
                            if (has_alt_top and top.id == last_top_or_dress_id) or (has_alt_shoe and shoe.id == last_shoe_id):
                                continue

                        combo = [top, bottom, shoe]
                        if needs_outerwear and outerwear_s:
                            for ow in outerwear_s:
                                if not allow_consecutive_repeat and has_alt_ow and ow.id == last_outerwear_id:
                                    continue
                                combo_ow = [top, bottom, shoe, ow]
                                sc = score_outfit(combo_ow, travel_plan.user_id) + random.uniform(0, 0.02)
                                if sc > b_score:
                                    b_score = sc
                                    b_combo = combo_ow
                                evaluated += 1
                        else:
                            sc = score_outfit(combo, travel_plan.user_id) + random.uniform(0, 0.02)
                            if sc > b_score:
                                b_score = sc
                                b_combo = combo
                            evaluated += 1

                # Route B: Dress + Shoes (+ Outerwear?)
                if has_route_b:
                    for dress, shoe in itertools.product(dresses_s, shoes_s):
                        if evaluated >= MAX_CANDIDATES:
                            break
                        if not allow_consecutive_repeat:
                            if (has_alt_dress and dress.id == last_top_or_dress_id) or (has_alt_shoe and shoe.id == last_shoe_id):
                                continue

                        combo = [dress, shoe]
                        if needs_outerwear and outerwear_s:
                            for ow in outerwear_s:
                                if not allow_consecutive_repeat and has_alt_ow and ow.id == last_outerwear_id:
                                    continue
                                combo_ow = [dress, shoe, ow]
                                sc = score_outfit(combo_ow, travel_plan.user_id) + random.uniform(0, 0.02)
                                if sc > b_score:
                                    b_score = sc
                                    b_combo = combo_ow
                                evaluated += 1
                        else:
                            sc = score_outfit(combo, travel_plan.user_id) + random.uniform(0, 0.02)
                            if sc > b_score:
                                b_score = sc
                                b_combo = combo
                            evaluated += 1

                return b_combo, b_score

            # 1st Pass: Try non-repeating combo across all slots (tops, shoes, outerwear)
            best_combo, best_score = evaluate_combos(allow_consecutive_repeat=False)

            # 2nd Pass: If no non-repeating combo exists (small closet), allow repeat
            if best_combo is None and (last_top_or_dress_id is not None or last_shoe_id is not None or last_outerwear_id is not None):
                best_combo, best_score = evaluate_combos(allow_consecutive_repeat=True)

        # Save day items
        saved_items = []
        if best_combo:
            # Track selected item IDs for consecutive day de-duplication
            main_top_or_dress = next(
                (item for item in best_combo if item.category in (ClosetItem.Category.TOP, ClosetItem.Category.DRESS)),
                None
            )
            shoe_item = next(
                (item for item in best_combo if item.category == ClosetItem.Category.SHOES),
                None
            )
            ow_item = next(
                (item for item in best_combo if item.category == ClosetItem.Category.OUTERWEAR),
                None
            )

            # Check if any item in today's outfit is a repeat of yesterday's outfit
            if (
                (main_top_or_dress and main_top_or_dress.id == last_top_or_dress_id)
                or (shoe_item and shoe_item.id == last_shoe_id)
                or (ow_item and ow_item.id == last_outerwear_id)
            ):
                is_repeat_day = True
                has_repeats = True

            if main_top_or_dress:
                last_top_or_dress_id = main_top_or_dress.id
            if shoe_item:
                last_shoe_id = shoe_item.id
            if ow_item:
                last_outerwear_id = ow_item.id

            for item in best_combo:
                p_item = PackingListItem.objects.create(
                    travel_plan=travel_plan,
                    closet_item=item,
                    day_assigned=current_d,
                    is_repeated=is_repeat_day,
                )
                serialized = PackingListItemSerializer(p_item, context=serializer_context).data
                saved_items.append(serialized)

        daily_results.append({
            "date": d_str,
            "occasion": day_occasion,
            "weather": day_weather,
            "is_repeated": is_repeat_day,
            "items": saved_items,
        })

        current_d += timedelta(days=1)
        day_index += 1

    return {
        "travel_plan_id": travel_plan.id,
        "destination": travel_plan.destination,
        "resolved_destination": location_info.get("resolved_destination", travel_plan.destination),
        "lat": location_info.get("lat", 0.0),
        "lon": location_info.get("lon", 0.0),
        "start_date": str(travel_plan.start_date),
        "end_date": str(travel_plan.end_date),
        "occasions": travel_plan.occasions,
        "has_repeats": has_repeats,
        "days": daily_results,
    }
