"""
Unit tests for the Analytics app services and API endpoints.
Includes edge cases for zero wears, no purchase price, active/broken streaks,
and endpoint integration.
"""

from datetime import date, timedelta
from decimal import Decimal
import io
from PIL import Image

from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient

from closet.models import ClosetItem
from outfits.models import Outfit, OutfitItem, OutfitLog
from analytics.services import (
    calculate_cost_per_wear,
    calculate_streak,
    calculate_wear_counts,
)

User = get_user_model()


def _dummy_image_bytes() -> bytes:
    img = Image.new("RGB", (10, 10), color=(100, 100, 100))
    buf = io.BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


def _create_item(user, category="top", price=None, wear_count=0):
    return ClosetItem.objects.create(
        user=user,
        original_image=SimpleUploadedFile("test.jpg", _dummy_image_bytes()),
        category=category,
        purchase_price=Decimal(str(price)) if price is not None else None,
        wear_count=wear_count,
        processing_status=ClosetItem.ProcessingStatus.COMPLETED,
    )


class AnalyticsServiceTest(TestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="analytics_test@example.com",
            password="password123"
        )

    def test_wear_counts_aggregation(self):
        """Test wear count calculation across items with logged outfits."""
        item1 = _create_item(self.user, "top")
        item2 = _create_item(self.user, "bottom")
        item3 = _create_item(self.user, "shoes") # zero wears

        # Log item1 twice, item2 once
        outfit1 = Outfit.objects.create(user=self.user, occasion_tag="Casual")
        OutfitItem.objects.create(outfit=outfit1, closet_item=item1)
        OutfitItem.objects.create(outfit=outfit1, closet_item=item2)
        OutfitLog.objects.create(user=self.user, outfit=outfit1, worn_date=date.today())

        outfit2 = Outfit.objects.create(user=self.user, occasion_tag="Work")
        OutfitItem.objects.create(outfit=outfit2, closet_item=item1)
        OutfitLog.objects.create(user=self.user, outfit=outfit2, worn_date=date.today() - timedelta(days=1))

        res = calculate_wear_counts(self.user)
        self.assertEqual(len(res), 3)

        # Check item1 has 2 wears, item2 has 1 wear, item3 has 0 wears
        item_wears = {r["id"]: r["wear_count"] for r in res}
        self.assertEqual(item_wears[item1.id], 2)
        self.assertEqual(item_wears[item2.id], 1)
        self.assertEqual(item_wears[item3.id], 0)

        # Verify sorted by wear_count desc
        self.assertEqual(res[0]["id"], item1.id)

    def test_cost_per_wear_calculation(self):
        """
        Test cost-per-wear:
        - Item with price & wears -> price / wear_count
        - Item with price & zero wears -> cost_per_wear = None ("Not worn yet")
        """
        # Item with price $100 and 4 wears -> $25.00/wear
        item_worn = _create_item(self.user, "top", price=100.00)
        outfit = Outfit.objects.create(user=self.user, occasion_tag="Casual")
        OutfitItem.objects.create(outfit=outfit, closet_item=item_worn)
        for i in range(4):
            OutfitLog.objects.create(
                user=self.user, outfit=outfit, worn_date=date.today() - timedelta(days=i)
            )

        # Item with price $50 and 0 wears
        item_unworn = _create_item(self.user, "bottom", price=50.00)

        res = calculate_cost_per_wear(self.user)
        self.assertEqual(len(res), 2)

        res_dict = {r["id"]: r for r in res}
        self.assertEqual(res_dict[item_worn.id]["cost_per_wear"], 25.00)
        self.assertEqual(res_dict[item_worn.id]["cost_per_wear_display"], "$25.00")

        self.assertIsNone(res_dict[item_unworn.id]["cost_per_wear"])
        self.assertEqual(res_dict[item_unworn.id]["cost_per_wear_display"], "Not worn yet")

    def test_item_without_purchase_price(self):
        """Item without purchase_price should have cost_per_wear = None."""
        item_no_price = _create_item(self.user, "top", price=None)
        res = calculate_cost_per_wear(self.user)
        self.assertEqual(len(res), 0) # calculate_cost_per_wear filters purchase_price__isnull=False

    def test_streak_calculation_active_and_broken(self):
        """
        Test streak counter logic:
        1. Streak active when logged today/yesterday.
        2. Broken streak (gap > 1 day) resets current_streak to 0.
        3. Historical longest_streak calculation.
        """
        today = date(2026, 7, 27)

        # No logs -> streak 0
        streak = calculate_streak(self.user, reference_date=today)
        self.assertEqual(streak["current_streak"], 0)
        self.assertEqual(streak["longest_streak"], 0)

        # Create outfits
        outfit = Outfit.objects.create(user=self.user, occasion_tag="Casual")

        # Log on 3 consecutive days: July 20, 21, 22 (longest streak = 3)
        for d in [date(2026, 7, 20), date(2026, 7, 21), date(2026, 7, 22)]:
            OutfitLog.objects.create(user=self.user, outfit=outfit, worn_date=d)

        # As of July 27, last log was July 22 (> 1 day gap), so current streak is 0
        streak = calculate_streak(self.user, reference_date=today)
        self.assertEqual(streak["current_streak"], 0)
        self.assertEqual(streak["longest_streak"], 3)

        # Log on July 26 (yesterday relative to July 27) and July 27 (today)
        OutfitLog.objects.create(user=self.user, outfit=outfit, worn_date=date(2026, 7, 26))
        OutfitLog.objects.create(user=self.user, outfit=outfit, worn_date=date(2026, 7, 27))

        # Current streak should now be 2 (July 26 & 27), longest streak remains 3
        streak = calculate_streak(self.user, reference_date=today)
        self.assertEqual(streak["current_streak"], 2)
        self.assertEqual(streak["longest_streak"], 3)

        # Log on July 25 as well -> current streak becomes 3 (25, 26, 27)
        OutfitLog.objects.create(user=self.user, outfit=outfit, worn_date=date(2026, 7, 25))
        streak = calculate_streak(self.user, reference_date=today)
        self.assertEqual(streak["current_streak"], 3)
        self.assertEqual(streak["longest_streak"], 3)


class AnalyticsAPITest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email="analytics_api@example.com",
            password="password123"
        )
        self.client.force_authenticate(user=self.user)

    def test_wear_counts_endpoint(self):
        _create_item(self.user, "top", price=30.00)
        resp = self.client.get("/api/analytics/wear-counts/")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(resp.data), 1)

    def test_cost_per_wear_endpoint(self):
        _create_item(self.user, "top", price=60.00)
        resp = self.client.get("/api/analytics/cost-per-wear/")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(len(resp.data), 1)
        self.assertEqual(resp.data[0]["cost_per_wear_display"], "Not worn yet")

    def test_streak_endpoint(self):
        resp = self.client.get("/api/analytics/streak/")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertIn("current_streak", resp.data)
        self.assertIn("longest_streak", resp.data)

    def test_unauthenticated_requests_rejected(self):
        self.client.force_authenticate(user=None)
        self.assertEqual(self.client.get("/api/analytics/streak/").status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(self.client.get("/api/analytics/wear-counts/").status_code, status.HTTP_401_UNAUTHORIZED)
        self.assertEqual(self.client.get("/api/analytics/cost-per-wear/").status_code, status.HTTP_401_UNAUTHORIZED)
