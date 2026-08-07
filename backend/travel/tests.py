"""
Unit tests for the Travel Packing app.

Covers required scenarios:
1. Short trip with a small closet (forces top repeat, confirms is_repeated=True and has_repeats=True flag without error).
2. Trip spanning cold and warm days (outerwear included on cold day, excluded on warm day).
3. De-duplication constraint directly (consecutive day top matching/avoidance).
4. DRF API endpoint integration.
"""

from datetime import date, timedelta
import io
from unittest.mock import MagicMock, patch
from PIL import Image

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase, override_settings
from rest_framework import status
from rest_framework.test import APIClient

from closet.models import ClosetItem
from travel.models import PackingListItem, TravelPlan
from travel.services import generate_packing_list

User = get_user_model()


def _dummy_image_bytes() -> bytes:
    img = Image.new("RGB", (10, 10), color=(100, 100, 100))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


def _create_item(user, category, hex_color="#808080", color_name="Grey", occasion_tags=None, season_tags=None):
    return ClosetItem.objects.create(
        user=user,
        original_image=SimpleUploadedFile("test.jpg", _dummy_image_bytes()),
        category=category,
        dominant_color=hex_color,
        color_name=color_name,
        occasion_tags=occasion_tags or ["Casual"],
        season_tags=season_tags or [],
        processing_status=ClosetItem.ProcessingStatus.COMPLETED,
    )


@override_settings(OUTERWEAR_TEMP_THRESHOLD=15.0)
class TravelPackingServiceTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="travel_test@example.com",
            password="password123"
        )

    def test_small_closet_forces_repeat_flags_without_error(self):
        """
        Scenario 1: Short trip (3 days) with a small closet (only 1 top, 1 bottom, 1 shoes).
        Forces repeat of top on Day 2 and Day 3.
        Verifies that it sets is_repeated=True and has_repeats=True flag rather than failing.
        """
        top = _create_item(self.user, "top", "#ffffff", "White")
        bottom = _create_item(self.user, "bottom", "#1e3a8a", "Navy")
        shoes = _create_item(self.user, "shoes", "#000000", "Black")

        plan = TravelPlan.objects.create(
            user=self.user,
            destination="Paris",
            start_date=date(2026, 8, 1),
            end_date=date(2026, 8, 3), # 3 days
            occasions=["Casual"],
        )

        res = generate_packing_list(plan)

        self.assertEqual(res["travel_plan_id"], plan.id)
        self.assertTrue(res["has_repeats"]) # summary flag set
        self.assertEqual(len(res["days"]), 3)

        # Day 1: no repeat
        self.assertFalse(res["days"][0]["is_repeated"])

        # Day 2 & Day 3: repeat top allowed and flagged
        self.assertTrue(res["days"][1]["is_repeated"])
        self.assertTrue(res["days"][2]["is_repeated"])

        # Verify DB PackingListItems created
        self.assertEqual(PackingListItem.objects.count(), 9) # 3 items * 3 days

    def test_deduplication_constraint_picks_distinct_tops(self):
        """
        Scenario 2: Trip for 2 days with 2 tops available.
        Verifies consecutive day picks distinct top on Day 2 (is_repeated=False, has_repeats=False).
        """
        top1 = _create_item(self.user, "top", "#ffffff", "White")
        top2 = _create_item(self.user, "top", "#dc2626", "Red")
        bottom = _create_item(self.user, "bottom", "#1e3a8a", "Navy")
        shoes1 = _create_item(self.user, "shoes", "#000000", "Black")
        shoes2 = _create_item(self.user, "shoes", "#78350f", "Brown")

        plan = TravelPlan.objects.create(
            user=self.user,
            destination="London",
            start_date=date(2026, 8, 1),
            end_date=date(2026, 8, 2), # 2 days
            occasions=["Casual"],
        )

        res = generate_packing_list(plan)

        self.assertFalse(res["has_repeats"])
        self.assertFalse(res["days"][0]["is_repeated"])
        self.assertFalse(res["days"][1]["is_repeated"])

        day1_items = {item['closet_item']['id'] for item in res["days"][0]["items"]}
        day2_items = {item['closet_item']['id'] for item in res["days"][1]["items"]}

        # Day 1 top and Day 2 top should be distinct
        day1_top = top1.id if top1.id in day1_items else top2.id
        day2_top = top1.id if top1.id in day2_items else top2.id

        self.assertNotEqual(day1_top, day2_top)

    @patch("travel.services.get_destination_forecast")
    def test_weather_contrast_includes_outerwear_on_cold_day(self, mock_fc: MagicMock):
        """
        Scenario 3: Trip spanning cold (5°C) and warm (25°C) days.
        Verifies outerwear included on cold day and excluded on warm day.
        """
        top = _create_item(self.user, "top", "#ffffff", "White")
        bottom = _create_item(self.user, "bottom", "#1e3a8a", "Navy")
        shoes = _create_item(self.user, "shoes", "#000000", "Black")
        ow = _create_item(self.user, "outerwear", "#78350f", "Brown")

        d1 = "2026-08-01"
        d2 = "2026-08-02"

        mock_fc.return_value = (
            {
                d1: {"temp_celsius": 5.0, "feels_like_celsius": 4.0, "description": "cold", "icon": "13d", "is_rainy": False},
                d2: {"temp_celsius": 25.0, "feels_like_celsius": 25.0, "description": "sunny", "icon": "01d", "is_rainy": False},
            },
            {
                "resolved_destination": "Reykjavik, IS",
                "lat": 64.14,
                "lon": -21.94,
            }
        )

        plan = TravelPlan.objects.create(
            user=self.user,
            destination="Reykjavik",
            start_date=date(2026, 8, 1),
            end_date=date(2026, 8, 2),
            occasions=["Casual"],
        )

        res = generate_packing_list(plan)

        d1_categories = {item['closet_item']['category'] for item in res["days"][0]["items"]}
        d2_categories = {item['closet_item']['category'] for item in res["days"][1]["items"]}

        self.assertIn("outerwear", d1_categories) # Included on 5°C day
        self.assertNotIn("outerwear", d2_categories) # Excluded on 25°C day

    def test_deduplication_constraint_picks_distinct_shoes(self):
        """
        Scenario: 2-day trip with 2 pairs of shoes.
        Verifies consecutive day picks distinct shoes.
        """
        top = _create_item(self.user, "top", "#ffffff", "White")
        bottom = _create_item(self.user, "bottom", "#1e3a8a", "Navy")
        shoes1 = _create_item(self.user, "shoes", "#000000", "Black")
        shoes2 = _create_item(self.user, "shoes", "#78350f", "Brown")

        plan = TravelPlan.objects.create(
            user=self.user,
            destination="London",
            start_date=date(2026, 8, 1),
            end_date=date(2026, 8, 2),
            occasions=["Casual"],
        )

        res = generate_packing_list(plan)

        day1_shoes = next(i['closet_item']['id'] for i in res["days"][0]["items"] if i['closet_item']['category'] == 'shoes')
        day2_shoes = next(i['closet_item']['id'] for i in res["days"][1]["items"] if i['closet_item']['category'] == 'shoes')

        self.assertNotEqual(day1_shoes, day2_shoes)


class TravelAPITest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email="travel_api@example.com",
            password="password123"
        )
        self.client.force_authenticate(user=self.user)

        # Basic closet items
        _create_item(self.user, "top", "#ffffff", "White")
        _create_item(self.user, "bottom", "#1e3a8a", "Navy")
        _create_item(self.user, "shoes", "#000000", "Black")

    def test_create_travel_plan_endpoint(self):
        resp = self.client.post("/api/travel/plans/", {
            "destination": "Tokyo",
            "start_date": "2026-09-01",
            "end_date": "2026-09-05",
            "occasions": ["Casual", "Work"],
        }, format="json")
        self.assertEqual(resp.status_code, status.HTTP_201_CREATED)
        self.assertEqual(resp.data["destination"], "Tokyo")

    def test_get_packing_list_endpoint(self):
        plan = TravelPlan.objects.create(
            user=self.user,
            destination="Rome",
            start_date=date(2026, 9, 10),
            end_date=date(2026, 9, 12),
            occasions=["Casual"],
        )
        resp = self.client.get(f"/api/travel/plans/{plan.id}/packing-list/")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertIn("days", resp.data)
        self.assertIn("has_repeats", resp.data)
        self.assertIn("resolved_destination", resp.data)
        self.assertIn("lat", resp.data)
        self.assertIn("lon", resp.data)

    def test_geocoding_country_only_returns_400(self):
        """Entering a country name like 'Maldives' should return 400 with a clear city prompt."""
        plan = TravelPlan.objects.create(
            user=self.user,
            destination="Maldives",
            start_date=date(2026, 9, 10),
            end_date=date(2026, 9, 12),
            occasions=["Casual"],
        )
        resp = self.client.get(f"/api/travel/plans/{plan.id}/packing-list/")
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("country", resp.data["detail"].lower())

    def test_unauthenticated_rejected(self):
        self.client.force_authenticate(user=None)
        resp = self.client.get("/api/travel/plans/")
        self.assertEqual(resp.status_code, status.HTTP_401_UNAUTHORIZED)


class PackedItemTravelOutfitTests(TestCase):
    """
    Tests covering travel-time outfit scoping to packed items:
    1. Trip-scoped outfit generation only pulls from packed items.
    2. Unchecking an item removes it from eligibility.
    3. Incomplete packed set returns clear missing-category message rather than falling back to full closet.
    4. Normal (non-trip) outfit generation is unaffected.
    """

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email="packed_user@example.com",
            password="password123"
        )
        self.client.force_authenticate(user=self.user)

        # Packed Closet Items
        self.packed_top = _create_item(self.user, "top", "#FFFFFF", "White")
        self.packed_bottom = _create_item(self.user, "bottom", "#0000FF", "Blue")
        self.packed_shoes = _create_item(self.user, "shoes", "#000000", "Black")

        # Unpacked Closet Item (in user's closet, but NOT packed for the trip)
        self.unpacked_top = _create_item(self.user, "top", "#FF0000", "Red")

        # Create Travel Plan
        self.plan = TravelPlan.objects.create(
            user=self.user,
            destination="Tokyo",
            start_date=date.today(),
            end_date=date.today() + timedelta(days=3),
            occasions=["Casual"],
        )

        # Add packed items (is_packed=True)
        self.p_top = PackingListItem.objects.create(travel_plan=self.plan, closet_item=self.packed_top, is_packed=True)
        self.p_bottom = PackingListItem.objects.create(travel_plan=self.plan, closet_item=self.packed_bottom, is_packed=True)
        self.p_shoes = PackingListItem.objects.create(travel_plan=self.plan, closet_item=self.packed_shoes, is_packed=True)

        # Add unpacked item record (is_packed=False)
        self.p_unpacked_top = PackingListItem.objects.create(travel_plan=self.plan, closet_item=self.unpacked_top, is_packed=False)

    def test_trip_scoped_outfit_only_pulls_from_packed_items(self):
        resp = self.client.get(f"/api/travel/plans/{self.plan.id}/outfit/?occasion=Casual")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        outfit_data = resp.data["outfit"]
        item_ids = [item["closet_item"]["id"] for item in outfit_data["items"]]

        self.assertIn(self.packed_top.id, item_ids)
        self.assertIn(self.packed_bottom.id, item_ids)
        self.assertIn(self.packed_shoes.id, item_ids)
        self.assertNotIn(self.unpacked_top.id, item_ids)

    def test_unchecking_item_removes_it_from_eligibility(self):
        # Uncheck packed top via toggle endpoint
        toggle_resp = self.client.patch(f"/api/travel/packing-items/{self.p_top.id}/", {"is_packed": False}, format="json")
        self.assertEqual(toggle_resp.status_code, status.HTTP_200_OK)
        self.assertFalse(toggle_resp.data["is_packed"])

        # Now no packed top is available
        resp = self.client.get(f"/api/travel/plans/{self.plan.id}/outfit/?occasion=Casual")
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("detail", resp.data)
        self.assertIn("tops or dresses", resp.data["detail"])

    def test_incomplete_packed_set_returns_clear_missing_category_message(self):
        # Uncheck shoes
        self.client.patch(f"/api/travel/packing-items/{self.p_shoes.id}/", {"is_packed": False}, format="json")

        resp = self.client.get(f"/api/travel/plans/{self.plan.id}/outfit/?occasion=Casual")
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("detail", resp.data)
        self.assertIn("shoes", resp.data["detail"])

    def test_normal_outfit_generation_unaffected(self):
        # Normal outfits endpoint should still access full closet including unpacked_top
        resp = self.client.get("/api/outfits/generate/?occasion=Casual")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        outfit_data = resp.data["outfit"]
        item_ids = [item["closet_item"]["id"] for item in outfit_data["items"]]

        # Both tops are in user's full closet, so endpoint functions normally
        self.assertTrue(len(item_ids) >= 3)

