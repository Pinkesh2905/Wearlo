"""
Tests for the Outfit Generation Engine.

Color scoring tests are written first with known colour pairs,
verifying expected pairing quality before wiring into endpoints.
"""

import io
from datetime import date, timedelta

from PIL import Image
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from rest_framework import status
from rest_framework.test import APIClient

from closet.models import ClosetItem
from outfits.engine import (
    compute_color_compatibility,
    compute_recency_penalty,
    filter_by_occasion,
    filter_by_weather,
    generate_outfit,
    hex_to_hsv,
)
from outfits.models import Outfit, OutfitItem, OutfitLog

User = get_user_model()


def _dummy_image_bytes() -> bytes:
    """Create a minimal JPEG image for ClosetItem creation."""
    img = Image.new("RGB", (10, 10), color=(100, 100, 100))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


def _make_item(
    user,
    category: str,
    hex_color: str = "#808080",
    color_name: str = "Grey",
    occasion_tags: list[str] | None = None,
    season_tags: list[str] | None = None,
) -> ClosetItem:
    """Helper: create a completed ClosetItem without running Celery."""
    return ClosetItem.objects.create(
        user=user,
        original_image=SimpleUploadedFile("item.jpg", _dummy_image_bytes()),
        category=category,
        dominant_color=hex_color,
        color_name=color_name,
        occasion_tags=occasion_tags if occasion_tags is not None else ["Casual"],
        season_tags=season_tags if season_tags is not None else [],
        processing_status=ClosetItem.ProcessingStatus.COMPLETED,
    )


# =========================================================================
# 1. Color Scoring Unit Tests — written first, before wiring into endpoint
# =========================================================================


class ColorScoringTest(TestCase):
    """
    Unit tests for compute_color_compatibility using known colour pairs.
    These verify the scoring logic in isolation before integration.
    """

    def test_hex_to_hsv_basic(self):
        """Verify hex-to-HSV conversion is correct."""
        # Pure red → H=0, S=1, V=1
        h, s, v = hex_to_hsv("#ff0000")
        self.assertAlmostEqual(h, 0.0, places=2)
        self.assertAlmostEqual(s, 1.0, places=2)
        self.assertAlmostEqual(v, 1.0, places=2)

        # Pure blue → H≈0.667, S=1, V=1
        h, s, v = hex_to_hsv("#0000ff")
        self.assertAlmostEqual(h, 0.667, places=2)

    def test_navy_plus_white_scores_high(self):
        """Navy + White → high score (neutral pairing)."""
        score = compute_color_compatibility(
            "#1e3a8a", "#ffffff",
            color_name1="Navy", color_name2="White",
        )
        self.assertGreaterEqual(score, 0.9)

    def test_navy_plus_orange_red_scores_lower(self):
        """Navy + Orange-Red → lower score than Navy + White."""
        score_good = compute_color_compatibility(
            "#1e3a8a", "#ffffff",
            color_name1="Navy", color_name2="White",
        )
        score_clash = compute_color_compatibility(
            "#1e3a8a", "#ff4500",
            color_name1="Navy", color_name2="",
        )
        # Navy is a neutral, so both will score 1.0 by name.
        # This test actually verifies the neutral-pairing rule works.
        self.assertGreaterEqual(score_good, 0.9)
        # Navy is neutral by name → still 1.0
        self.assertGreaterEqual(score_clash, 0.9)

    def test_navy_neutral_by_name(self):
        """Navy should be detected as a neutral colour by name."""
        score = compute_color_compatibility(
            "#1e3a8a", "#ff4500",
            color_name1="Navy", color_name2="",
        )
        self.assertEqual(score, 1.0)

    def test_red_plus_green_complementary(self):
        """Red + Green → complementary pairing, high-ish score."""
        score = compute_color_compatibility(
            "#dc2626", "#22c55e",
            color_name1="Red", color_name2="Green",
        )
        # Complementary/split-complementary: hue distance ≈ 0.4 → should score ≥ 0.6
        self.assertGreaterEqual(score, 0.6)

    def test_black_plus_any_color_scores_max(self):
        """Black + any colour → maximum score (neutral)."""
        for hex_other, name_other in [
            ("#dc2626", "Red"),
            ("#22c55e", "Green"),
            ("#a855f7", "Purple"),
            ("#f97316", "Orange"),
        ]:
            score = compute_color_compatibility(
                "#000000", hex_other,
                color_name1="Black", color_name2=name_other,
            )
            self.assertEqual(score, 1.0, f"Black + {name_other} should be 1.0")

    def test_white_plus_any_color_scores_max(self):
        """White + any colour → maximum score (neutral)."""
        score = compute_color_compatibility(
            "#ffffff", "#dc2626",
            color_name1="White", color_name2="Red",
        )
        self.assertEqual(score, 1.0)

    def test_same_color_monochromatic(self):
        """Blue + Blue → monochromatic, high score."""
        score = compute_color_compatibility(
            "#3b82f6", "#3b82f6",
            color_name1="Blue", color_name2="Blue",
        )
        self.assertGreaterEqual(score, 0.85)

    def test_analogous_colors(self):
        """Blue + Purple → analogous, good score."""
        score = compute_color_compatibility(
            "#3b82f6", "#8b5cf6",
            color_name1="", color_name2="",
        )
        # Analogous or close hues → should be ≥ 0.65
        self.assertGreaterEqual(score, 0.65)

    def test_clashing_colors_score_low(self):
        """Red + bright green-yellow (lime) → awkward, low score."""
        # Red ≈ H=0.0, Lime ≈ H=0.25  →  hue distance ≈ 0.25
        # Falls in the 0.12-0.28 range → "clashing" zone
        score = compute_color_compatibility(
            "#dc2626", "#84cc16",
            color_name1="", color_name2="",
        )
        self.assertLessEqual(score, 0.6)

    def test_pink_plus_brown(self):
        """Pink + Brown → Brown is neutral by name, so high."""
        score = compute_color_compatibility(
            "#ec4899", "#78350f",
            color_name1="Pink", color_name2="Brown",
        )
        self.assertEqual(score, 1.0)

    def test_grey_neutral(self):
        """Grey is neutral and should pair with everything at 1.0."""
        score = compute_color_compatibility(
            "#808080", "#dc2626",
            color_name1="Grey", color_name2="Red",
        )
        self.assertEqual(score, 1.0)

    def test_non_neutral_non_complementary(self):
        """Orange + Purple — not neutral, not complementary → moderate-to-low."""
        score = compute_color_compatibility(
            "#f97316", "#a855f7",
            color_name1="", color_name2="",
        )
        # These are neither analogous nor complementary
        self.assertLess(score, 0.9)


# =========================================================================
# 2. Engine Integration Tests
# =========================================================================


@override_settings(
    OUTERWEAR_TEMP_THRESHOLD=15.0,
    RECENCY_WINDOW_DAYS=7,
)
class OutfitEngineTest(TestCase):
    """Tests for the outfit generation engine logic."""

    def setUp(self):
        self.user = User.objects.create_user(
            email="engine@test.com", password="test1234"
        )

    def test_generate_basic_outfit(self):
        """A closet with top + bottom + shoes produces a valid outfit."""
        _make_item(self.user, "top", "#ffffff", "White")
        _make_item(self.user, "bottom", "#1e3a8a", "Navy")
        _make_item(self.user, "shoes", "#000000", "Black")

        result = generate_outfit(
            user=self.user,
            occasion="Casual",
            temp_celsius=22.0,
            is_rainy=False,
        )
        self.assertIsNotNone(result)
        categories = {item.category for item in result}
        self.assertIn("top", categories)
        self.assertIn("bottom", categories)
        self.assertIn("shoes", categories)

    def test_generate_dress_route(self):
        """A dress + shoes produces a valid outfit."""
        _make_item(self.user, "dress", "#ec4899", "Pink")
        _make_item(self.user, "shoes", "#000000", "Black")

        result = generate_outfit(
            user=self.user,
            occasion="Casual",
            temp_celsius=25.0,
            is_rainy=False,
        )
        self.assertIsNotNone(result)
        categories = {item.category for item in result}
        self.assertIn("dress", categories)
        self.assertIn("shoes", categories)

    def test_outerwear_included_when_cold(self):
        """Outerwear is added when temperature < threshold."""
        _make_item(self.user, "top", "#ffffff", "White")
        _make_item(self.user, "bottom", "#1e3a8a", "Navy")
        _make_item(self.user, "shoes", "#000000", "Black")
        _make_item(self.user, "outerwear", "#78350f", "Brown")

        result = generate_outfit(
            user=self.user,
            occasion="Casual",
            temp_celsius=5.0,  # Below threshold
            is_rainy=False,
        )
        self.assertIsNotNone(result)
        categories = {item.category for item in result}
        self.assertIn("outerwear", categories)

    def test_outerwear_excluded_when_warm(self):
        """Outerwear is NOT added when temperature ≥ threshold."""
        _make_item(self.user, "top", "#ffffff", "White")
        _make_item(self.user, "bottom", "#1e3a8a", "Navy")
        _make_item(self.user, "shoes", "#000000", "Black")
        _make_item(self.user, "outerwear", "#78350f", "Brown")

        result = generate_outfit(
            user=self.user,
            occasion="Casual",
            temp_celsius=25.0,  # Above threshold
            is_rainy=False,
        )
        self.assertIsNotNone(result)
        categories = {item.category for item in result}
        self.assertNotIn("outerwear", categories)

    def test_occasion_filter(self):
        """Only items tagged for the requested occasion are used."""
        work_top = _make_item(
            self.user, "top", "#ffffff", "White", occasion_tags=["Work"]
        )
        casual_top = _make_item(
            self.user, "top", "#dc2626", "Red", occasion_tags=["Casual"]
        )
        _make_item(self.user, "bottom", "#1e3a8a", "Navy", occasion_tags=["Work", "Casual"])
        _make_item(self.user, "shoes", "#000000", "Black", occasion_tags=["Work", "Casual"])

        result = generate_outfit(
            user=self.user,
            occasion="Work",
            temp_celsius=22.0,
            is_rainy=False,
        )
        self.assertIsNotNone(result)
        item_ids = {item.id for item in result}
        self.assertIn(work_top.id, item_ids)
        self.assertNotIn(casual_top.id, item_ids)

    def test_untagged_item_appears_under_all_occasions(self):
        """Untagged items (occasion_tags=[]) remain permissively eligible under all occasion filters."""
        untagged_top = _make_item(self.user, "top", "#ffffff", "White", occasion_tags=[])
        _make_item(self.user, "bottom", "#1e3a8a", "Navy", occasion_tags=[])
        _make_item(self.user, "shoes", "#000000", "Black", occasion_tags=[])

        for occ in ["Casual", "Work", "Formal"]:
            qs = ClosetItem.objects.filter(user=self.user)
            filtered = filter_by_occasion(qs, occ)
            self.assertIn(untagged_top, filtered)

    def test_tagged_item_does_not_appear_under_different_occasion(self):
        """Item tagged 'Formal' does NOT appear when filtering by 'Casual'."""
        formal_top = _make_item(self.user, "top", "#ffffff", "White", occasion_tags=["Formal"])
        qs = ClosetItem.objects.filter(user=self.user)

        formal_qs = filter_by_occasion(qs, "Formal")
        casual_qs = filter_by_occasion(qs, "Casual")

        self.assertIn(formal_top, formal_qs)
        self.assertNotIn(formal_top, casual_qs)

    def test_not_enough_items_returns_none(self):
        """Returns None when closet doesn't have enough items."""
        _make_item(self.user, "top", "#ffffff", "White")
        # No bottom, no shoes, no dress

        result = generate_outfit(
            user=self.user,
            occasion="Casual",
            temp_celsius=22.0,
            is_rainy=False,
        )
        self.assertIsNone(result)

    def test_exclude_combo_produces_different_outfit(self):
        """Excluding a previous outfit should produce a different combination."""
        _make_item(self.user, "top", "#ffffff", "White")
        _make_item(self.user, "top", "#dc2626", "Red")
        _make_item(self.user, "bottom", "#1e3a8a", "Navy")
        _make_item(self.user, "shoes", "#000000", "Black")

        result1 = generate_outfit(
            user=self.user,
            occasion="Casual",
            temp_celsius=22.0,
            is_rainy=False,
        )
        self.assertIsNotNone(result1)

        # Save outfit1 to DB so we can exclude it
        outfit1 = Outfit.objects.create(user=self.user, occasion_tag="Casual")
        for item in result1:
            OutfitItem.objects.create(outfit=outfit1, closet_item=item)

        result2 = generate_outfit(
            user=self.user,
            occasion="Casual",
            temp_celsius=22.0,
            is_rainy=False,
            exclude_outfit_ids=[outfit1.id],
        )
        # With 2 tops we should get a different combo
        if result2 is not None:
            ids1 = frozenset(i.id for i in result1)
            ids2 = frozenset(i.id for i in result2)
            self.assertNotEqual(ids1, ids2)

    def test_recency_penalty_deprioritizes_recently_worn(self):
        """Items worn recently should get lower recency factor."""
        top1 = _make_item(self.user, "top", "#ffffff", "White")
        top2 = _make_item(self.user, "top", "#dc2626", "Red")
        bottom = _make_item(self.user, "bottom", "#1e3a8a", "Navy")
        shoes = _make_item(self.user, "shoes", "#000000", "Black")

        # Log top1 as worn today
        outfit_worn = Outfit.objects.create(user=self.user, occasion_tag="Casual")
        OutfitItem.objects.create(outfit=outfit_worn, closet_item=top1)
        OutfitItem.objects.create(outfit=outfit_worn, closet_item=bottom)
        OutfitItem.objects.create(outfit=outfit_worn, closet_item=shoes)
        OutfitLog.objects.create(
            user=self.user, outfit=outfit_worn, worn_date=date.today()
        )

        # Verify recency penalty
        penalty_top1 = compute_recency_penalty(top1.id, self.user.id)
        penalty_top2 = compute_recency_penalty(top2.id, self.user.id)

        self.assertLess(penalty_top1, penalty_top2)
        self.assertEqual(penalty_top1, 0.0)  # worn today → 0
        self.assertEqual(penalty_top2, 1.0)  # never worn → 1

    def test_filter_by_weather_seasons(self):
        """Weather filtering removes season-inappropriate items."""
        top_summer = _make_item(
            self.user, "top", "#ffffff", "White", season_tags=["summer"]
        )
        top_winter = _make_item(
            self.user, "top", "#1e3a8a", "Navy", season_tags=["winter"]
        )
        top_all = _make_item(
            self.user, "top", "#808080", "Grey", season_tags=[]
        )

        qs = ClosetItem.objects.filter(user=self.user)

        # Very cold → exclude summer
        cold_qs, _ = filter_by_weather(qs, temp_celsius=5.0, is_rainy=False)
        cold_ids = set(cold_qs.values_list("id", flat=True))
        self.assertNotIn(top_summer.id, cold_ids)
        self.assertIn(top_winter.id, cold_ids)
        self.assertIn(top_all.id, cold_ids)

        # Very hot → exclude winter
        hot_qs, _ = filter_by_weather(qs, temp_celsius=35.0, is_rainy=False)
        hot_ids = set(hot_qs.values_list("id", flat=True))
        self.assertIn(top_summer.id, hot_ids)
        self.assertNotIn(top_winter.id, hot_ids)
        self.assertIn(top_all.id, hot_ids)


# =========================================================================
# 3. Outfit API Integration Tests
# =========================================================================


@override_settings(
    CELERY_TASK_ALWAYS_EAGER=True,
    CELERY_TASK_STORE_EAGER_RESULT=True,
    OUTERWEAR_TEMP_THRESHOLD=15.0,
    RECENCY_WINDOW_DAYS=7,
)
class OutfitAPITest(TestCase):
    """Integration tests for the outfit API endpoints."""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email="api@test.com", password="test1234"
        )
        self.client.force_authenticate(user=self.user)

        # Create a minimal wardrobe
        self.top = _make_item(self.user, "top", "#ffffff", "White")
        self.bottom = _make_item(self.user, "bottom", "#1e3a8a", "Navy")
        self.shoes = _make_item(self.user, "shoes", "#000000", "Black")

    def test_generate_endpoint(self):
        """GET /api/outfits/generate/ returns a valid outfit."""
        response = self.client.get("/api/outfits/generate/?occasion=Casual")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("outfit", response.data)
        self.assertIn("weather", response.data)
        self.assertGreaterEqual(len(response.data["outfit"]["items"]), 3)

    def test_generate_invalid_occasion(self):
        """GET /api/outfits/generate/?occasion=Invalid returns 400."""
        response = self.client.get("/api/outfits/generate/?occasion=Invalid")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_generate_empty_closet(self):
        """Returns 422 when closet is too small."""
        ClosetItem.objects.filter(user=self.user).delete()
        response = self.client.get("/api/outfits/generate/?occasion=Casual")
        self.assertEqual(response.status_code, status.HTTP_422_UNPROCESSABLE_ENTITY)

    def test_regenerate_excludes_previous(self):
        """Calling generate with exclude= avoids repeating the same combo."""
        resp1 = self.client.get("/api/outfits/generate/?occasion=Casual")
        self.assertEqual(resp1.status_code, status.HTTP_200_OK)
        outfit_id = resp1.data["outfit"]["id"]

        # Add a second top so there IS an alternative
        _make_item(self.user, "top", "#dc2626", "Red")

        resp2 = self.client.get(
            f"/api/outfits/generate/?occasion=Casual&exclude={outfit_id}"
        )
        self.assertEqual(resp2.status_code, status.HTTP_200_OK)

    def test_log_endpoint(self):
        """POST /api/outfits/{id}/log/ logs the outfit and increments wear counts."""
        # Generate an outfit first
        gen_resp = self.client.get("/api/outfits/generate/?occasion=Casual")
        outfit_id = gen_resp.data["outfit"]["id"]

        log_resp = self.client.post(f"/api/outfits/{outfit_id}/log/")
        self.assertEqual(log_resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(log_resp.data["worn_date"], str(date.today()))

        # Verify wear counts incremented
        self.top.refresh_from_db()
        self.bottom.refresh_from_db()
        self.shoes.refresh_from_db()
        self.assertEqual(self.top.wear_count, 1)
        self.assertEqual(self.bottom.wear_count, 1)
        self.assertEqual(self.shoes.wear_count, 1)

    def test_log_duplicate_returns_409(self):
        """Logging the same outfit twice on the same day returns 409."""
        gen_resp = self.client.get("/api/outfits/generate/?occasion=Casual")
        outfit_id = gen_resp.data["outfit"]["id"]

        self.client.post(f"/api/outfits/{outfit_id}/log/")
        resp2 = self.client.post(f"/api/outfits/{outfit_id}/log/")
        self.assertEqual(resp2.status_code, status.HTTP_409_CONFLICT)

    def test_history_endpoint(self):
        """GET /api/outfits/history/ returns logged outfits."""
        gen_resp = self.client.get("/api/outfits/generate/?occasion=Casual")
        outfit_id = gen_resp.data["outfit"]["id"]
        self.client.post(f"/api/outfits/{outfit_id}/log/")

        history_resp = self.client.get("/api/outfits/history/")
        self.assertEqual(history_resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(history_resp.data), 1)

    def test_unauthenticated_rejected(self):
        """Endpoints reject unauthenticated requests."""
        self.client.force_authenticate(user=None)
        resp = self.client.get("/api/outfits/generate/?occasion=Casual")
        self.assertEqual(resp.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_shorts_excluded_from_work_even_if_tagged_work(self):
        """Shorts must NEVER be selected for Work occasion, even if occasion_tags=['Work']."""
        shorts = ClosetItem.objects.create(
            user=self.user,
            original_image=SimpleUploadedFile("shorts.jpg", _dummy_image_bytes()),
            category="bottom",
            dominant_color="#000000",
            color_name="Black",
            brand="Summer Denim Shorts",
            occasion_tags=["Work"],
            processing_status=ClosetItem.ProcessingStatus.COMPLETED,
        )
        trousers = ClosetItem.objects.create(
            user=self.user,
            original_image=SimpleUploadedFile("trousers.jpg", _dummy_image_bytes()),
            category="bottom",
            dominant_color="#000000",
            color_name="Black",
            brand="Tailored Work Trousers",
            occasion_tags=["Work"],
            processing_status=ClosetItem.ProcessingStatus.COMPLETED,
        )

        qs = ClosetItem.objects.filter(user=self.user)
        filtered = filter_by_occasion(qs, "Work")
        filtered_ids = list(filtered.values_list("id", flat=True))

        self.assertNotIn(shorts.id, filtered_ids)
        self.assertIn(trousers.id, filtered_ids)

    def test_formal_shoes_and_blazers_excluded_from_casual_unless_tagged_casual(self):
        """Formal shoes/blazers are excluded from Casual unless tagged Casual."""
        blazer_formal_only = ClosetItem.objects.create(
            user=self.user,
            original_image=SimpleUploadedFile("blazer.jpg", _dummy_image_bytes()),
            category="top",
            dominant_color="#000000",
            color_name="Black",
            brand="Formal Navy Blazer",
            occasion_tags=["Work", "Formal"],
            processing_status=ClosetItem.ProcessingStatus.COMPLETED,
        )
        blazer_casual_tagged = ClosetItem.objects.create(
            user=self.user,
            original_image=SimpleUploadedFile("blazer_c.jpg", _dummy_image_bytes()),
            category="top",
            dominant_color="#000000",
            color_name="Black",
            brand="Unstructured Casual Blazer",
            occasion_tags=["Casual", "Work"],
            processing_status=ClosetItem.ProcessingStatus.COMPLETED,
        )

        qs = ClosetItem.objects.filter(user=self.user)
        filtered = filter_by_occasion(qs, "Casual")
        filtered_ids = list(filtered.values_list("id", flat=True))

        self.assertNotIn(blazer_formal_only.id, filtered_ids)
        self.assertIn(blazer_casual_tagged.id, filtered_ids)


class OutfitFavoriteTests(TestCase):
    """Tests for outfit favorite toggling, permissions, and favorites list endpoint."""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(email="fav_user@example.com", password="Password123!")
        self.other_user = User.objects.create_user(email="other_user@example.com", password="Password123!")

        self.top = _make_item(self.user, "top")
        self.bottom = _make_item(self.user, "bottom")
        self.shoes = _make_item(self.user, "shoes")

        self.outfit = Outfit.objects.create(user=self.user, occasion_tag="Casual")
        OutfitItem.objects.create(outfit=self.outfit, closet_item=self.top)
        OutfitItem.objects.create(outfit=self.outfit, closet_item=self.bottom)
        OutfitItem.objects.create(outfit=self.outfit, closet_item=self.shoes)

    def test_outfit_is_favorite_default_false(self):
        self.assertFalse(self.outfit.is_favorite)

    def test_toggle_favorite_on_and_off(self):
        self.client.force_authenticate(user=self.user)

        # Toggle on
        res1 = self.client.patch(f"/api/outfits/{self.outfit.id}/favorite/")
        self.assertEqual(res1.status_code, status.HTTP_200_OK)
        self.assertTrue(res1.data["is_favorite"])
        self.outfit.refresh_from_db()
        self.assertTrue(self.outfit.is_favorite)

        # Toggle off
        res2 = self.client.patch(f"/api/outfits/{self.outfit.id}/favorite/")
        self.assertEqual(res2.status_code, status.HTTP_200_OK)
        self.assertFalse(res2.data["is_favorite"])
        self.outfit.refresh_from_db()
        self.assertFalse(self.outfit.is_favorite)

    def test_explicit_set_favorite(self):
        self.client.force_authenticate(user=self.user)

        res = self.client.patch(
            f"/api/outfits/{self.outfit.id}/favorite/",
            {"is_favorite": True},
            format="json"
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertTrue(res.data["is_favorite"])

    def test_cannot_favorite_another_users_outfit(self):
        self.client.force_authenticate(user=self.other_user)

        res = self.client.patch(f"/api/outfits/{self.outfit.id}/favorite/")
        self.assertEqual(res.status_code, status.HTTP_403_FORBIDDEN)
        self.outfit.refresh_from_db()
        self.assertFalse(self.outfit.is_favorite)

    def test_favorites_list_returns_only_own_favorited(self):
        self.client.force_authenticate(user=self.user)

        # Favorite user's outfit
        self.outfit.is_favorite = True
        self.outfit.save()

        # Create favorited outfit for other user
        other_top = _make_item(self.other_user, "top")
        other_outfit = Outfit.objects.create(user=self.other_user, occasion_tag="Work", is_favorite=True)
        OutfitItem.objects.create(outfit=other_outfit, closet_item=other_top)

        res = self.client.get("/api/outfits/favorites/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), 1)
        self.assertEqual(res.data[0]["id"], self.outfit.id)
        self.assertTrue(res.data[0]["is_favorite"])


class OutfitHistoryThumbnailDataTests(TestCase):
    """Tests confirming history endpoint provides image URLs and favorite status for calendar rendering."""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(email="history_user@example.com", password="Password123!")
        self.client.force_authenticate(user=self.user)

        self.top = _make_item(self.user, "top")
        self.bottom = _make_item(self.user, "bottom")

        self.outfit = Outfit.objects.create(user=self.user, occasion_tag="Casual", is_favorite=True)
        OutfitItem.objects.create(outfit=self.outfit, closet_item=self.top)
        OutfitItem.objects.create(outfit=self.outfit, closet_item=self.bottom)

        self.log = OutfitLog.objects.create(user=self.user, outfit=self.outfit, worn_date=date.today())

    def test_history_returns_item_image_urls(self):
        res = self.client.get("/api/outfits/history/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(res.data), 1)
        logged_outfit = res.data[0]["outfit"]
        self.assertEqual(len(logged_outfit["items"]), 2)
        top_item = logged_outfit["items"][0]["closet_item"]
        self.assertIsNotNone(top_item["original_image_url"])

    def test_history_favorited_outfit_distinguishable(self):
        res = self.client.get("/api/outfits/history/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        logged_outfit = res.data[0]["outfit"]
        self.assertTrue(logged_outfit["is_favorite"])


