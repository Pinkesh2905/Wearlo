import io
from PIL import Image
from django.test import TestCase, override_settings
from django.contrib.auth import get_user_model
from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework.test import APIClient
from rest_framework import status

from closet.models import ClosetItem
from closet.color_utils import rgb_to_hex, find_nearest_color_name, extract_dominant_color_from_image
from closet.tasks import process_closet_item

User = get_user_model()

@override_settings(CELERY_TASK_ALWAYS_EAGER=True, CELERY_TASK_STORE_EAGER_RESULT=True)
class ColorUtilsTest(TestCase):
    def test_rgb_to_hex(self):
        self.assertEqual(rgb_to_hex((255, 0, 0)), '#ff0000')
        self.assertEqual(rgb_to_hex((0, 255, 0)), '#00ff00')
        self.assertEqual(rgb_to_hex((0, 0, 255)), '#0000ff')

    def test_color_matching_basics(self):
        self.assertEqual(find_nearest_color_name((215, 35, 35)), 'Red')
        self.assertEqual(find_nearest_color_name((65, 105, 225)), 'Royal Blue')
        self.assertEqual(find_nearest_color_name((34, 160, 75)), 'Green')
        self.assertEqual(find_nearest_color_name((18, 18, 18)), 'Black')
        self.assertEqual(find_nearest_color_name((255, 255, 255)), 'White')

    def test_fashion_color_ciede2000_matching(self):
        """
        Verify perceptual CIEDE2000 matching for subtle, muted, and desaturated
        fashion tones that were previously misclassified as generic grey, navy, or red.
        """
        fashion_test_cases = {
            'Mustard': (212, 160, 23),       # Mustard yellow != Yellow or Grey
            'Burgundy': (115, 15, 45),       # Deep wine burgundy != Navy or Red
            'Charcoal': (54, 69, 79),        # Dark charcoal != Grey or Black
            'Olive': (107, 114, 43),         # Olive green != Green or Grey
            'Terracotta': (204, 93, 63),     # Earthy terracotta != Orange or Brown
            'Sage': (158, 174, 156),         # Muted sage != Grey or Green
            'Blush': (235, 180, 185),        # Soft blush != Pink or White
            'Teal': (0, 128, 128),           # Rich teal != Blue or Green
            'Denim Blue': (43, 84, 126),     # Muted denim blue != Navy or Grey
            'Camel': (193, 154, 107),        # Warm camel != Brown or Beige
            'Rust': (183, 65, 14),           # Deep rust != Orange or Brown
            'Taupe': (140, 120, 105),        # Neutral taupe != Grey or Brown
            'Forest Green': (31, 81, 43),    # Deep forest green != Black or Green
            'Ivory': (255, 255, 240),        # Warm ivory != White or Yellow
            'Cognac': (154, 70, 36),         # Rich cognac leather != Brown or Orange
            'Slate': (112, 128, 144),        # Slate blue-grey != Grey or Navy
        }

        for expected_name, rgb_val in fashion_test_cases.items():
            matched_name = find_nearest_color_name(rgb_val)
            self.assertEqual(
                matched_name,
                expected_name,
                f"Expected {expected_name} for RGB {rgb_val}, but got {matched_name}"
            )

    def test_extract_dominant_color(self):
        # Create a simple red 50x50 image in memory
        img = Image.new('RGB', (50, 50), color=(215, 35, 35))
        buffer = io.BytesIO()
        img.save(buffer, format='JPEG')
        image_bytes = buffer.getvalue()

        hex_code, color_name = extract_dominant_color_from_image(image_bytes)
        self.assertEqual(color_name, 'Red')
        self.assertTrue(hex_code.startswith('#'))

    def test_extract_mustard_dominant_color(self):
        # Create a mustard 50x50 image in memory
        img = Image.new('RGB', (50, 50), color=(212, 160, 23))
        buffer = io.BytesIO()
        img.save(buffer, format='JPEG')
        image_bytes = buffer.getvalue()

        hex_code, color_name = extract_dominant_color_from_image(image_bytes)
        self.assertEqual(color_name, 'Mustard')
        self.assertTrue(hex_code.startswith('#'))

    def test_extract_burgundy_dominant_color(self):
        # Create a burgundy 50x50 image in memory
        img = Image.new('RGB', (50, 50), color=(115, 15, 45))
        buffer = io.BytesIO()
        img.save(buffer, format='JPEG')
        image_bytes = buffer.getvalue()

        hex_code, color_name = extract_dominant_color_from_image(image_bytes)
        self.assertEqual(color_name, 'Burgundy')
        self.assertTrue(hex_code.startswith('#'))


@override_settings(CELERY_TASK_ALWAYS_EAGER=True, CELERY_TASK_STORE_EAGER_RESULT=True)
class ClosetAPITest(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email='testuser@example.com',
            password='testpassword123'
        )
        self.client.force_authenticate(user=self.user)

    def test_create_closet_item(self):
        # Create dummy image
        img = Image.new('RGB', (50, 50), color='blue')
        img_io = io.BytesIO()
        img.save(img_io, format='JPEG')
        img_io.seek(0)

        image_file = SimpleUploadedFile("shirt.jpg", img_io.getvalue(), content_type="image/jpeg")

        response = self.client.post('/api/closet/items/', {
            'original_image': image_file,
            'category': 'top',
            'brand': 'Nike',
            'purchase_price': '49.99'
        }, format='multipart')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['category'], 'top')
        self.assertEqual(ClosetItem.objects.count(), 1)

        item = ClosetItem.objects.first()
        self.assertEqual(item.user, self.user)
        # In eager testing mode, the task finishes inline during POST request
        self.assertEqual(item.processing_status, ClosetItem.ProcessingStatus.COMPLETED)

    def test_create_closet_item_defaults_to_empty_tags(self):
        img = Image.new('RGB', (10, 10))
        img_io = io.BytesIO()
        img.save(img_io, format='JPEG')
        image_file = SimpleUploadedFile("untagged_shirt.jpg", img_io.getvalue(), content_type="image/jpeg")

        response = self.client.post('/api/closet/items/', {
            'original_image': image_file,
            'category': 'top',
        }, format='multipart')

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertEqual(response.data['occasion_tags'], [])
        self.assertEqual(response.data['season_tags'], [])

        item = ClosetItem.objects.get(id=response.data['id'])
        self.assertEqual(item.occasion_tags, [])
        self.assertEqual(item.season_tags, [])

    def test_list_and_filter_closet_items(self):
        img = Image.new('RGB', (10, 10))
        img_io = io.BytesIO()
        img.save(img_io, format='JPEG')
        
        ClosetItem.objects.create(
            user=self.user,
            original_image=SimpleUploadedFile("t1.jpg", img_io.getvalue()),
            category='top',
            color_name='Red'
        )
        ClosetItem.objects.create(
            user=self.user,
            original_image=SimpleUploadedFile("b1.jpg", img_io.getvalue()),
            category='bottom',
            color_name='Blue'
        )

        response = self.client.get('/api/closet/items/')
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(len(response.data), 2)

        # Filter by category
        response_filtered = self.client.get('/api/closet/items/?category=top')
        self.assertEqual(len(response_filtered.data), 1)
        self.assertEqual(response_filtered.data[0]['category'], 'top')

    def test_patch_and_delete_closet_item(self):
        img = Image.new('RGB', (10, 10))
        img_io = io.BytesIO()
        img.save(img_io, format='JPEG')
        
        item = ClosetItem.objects.create(
            user=self.user,
            original_image=SimpleUploadedFile("t1.jpg", img_io.getvalue()),
            category='top'
        )

        # Patch category and color
        patch_res = self.client.patch(f'/api/closet/items/{item.id}/', {
            'category': 'outerwear',
            'color_name': 'Black'
        }, format='json')
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        
        item.refresh_from_db()
        self.assertEqual(item.category, 'outerwear')
        self.assertEqual(item.color_name, 'Black')

        # Delete
        delete_res = self.client.delete(f'/api/closet/items/{item.id}/')
        self.assertEqual(delete_res.status_code, status.HTTP_204_NO_CONTENT)
        self.assertEqual(ClosetItem.objects.count(), 0)

    def test_celery_task_execution(self):
        img = Image.new('RGB', (40, 40), color=(0, 255, 0))
        img_io = io.BytesIO()
        img.save(img_io, format='JPEG')
        
        item = ClosetItem.objects.create(
            user=self.user,
            original_image=SimpleUploadedFile("test_green.jpg", img_io.getvalue()),
            category='top'
        )

        # Execute task inline for test
        process_closet_item(item.id)

        item.refresh_from_db()
        self.assertEqual(item.processing_status, ClosetItem.ProcessingStatus.COMPLETED)
        self.assertIsNotNone(item.processed_image)


from unittest.mock import patch, MagicMock


@override_settings(
    CELERY_TASK_ALWAYS_EAGER=True,
    CELERY_TASK_STORE_EAGER_RESULT=True,
    FASHIONCLIP_CONFIDENCE_THRESHOLD=0.4,
)
class FashionCLIPClassificationTest(TestCase):
    """Tests for FashionCLIP zero-shot classification integration.

    All tests mock closet.classifier.classify_garment so that the actual
    FashionCLIP model weights are never required in CI.
    """

    def setUp(self) -> None:
        self.user = User.objects.create_user(
            email="cliptest@example.com",
            password="testpassword123",
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

        img = Image.new("RGB", (40, 40), color=(100, 100, 200))
        buf = io.BytesIO()
        img.save(buf, format="JPEG")
        self.image_bytes = buf.getvalue()

    def _create_item(self, category: str = "top") -> ClosetItem:
        return ClosetItem.objects.create(
            user=self.user,
            original_image=SimpleUploadedFile("clip_test.jpg", self.image_bytes),
            category=category,
        )

    # -----------------------------------------------------------------
    # Test 1: High-confidence result pre-fills the AI suggestion fields
    # -----------------------------------------------------------------
    @patch("closet.classifier.classify_garment")
    def test_high_confidence_prefills_category(self, mock_classify: MagicMock) -> None:
        mock_classify.return_value = {
            "category": "outerwear",
            "category_confidence": 0.85,
            "occasions": ["Casual", "Travel"],
            "occasion_confidences": [0.72, 0.55],
        }

        item = self._create_item()
        process_closet_item(item.id)
        item.refresh_from_db()

        self.assertEqual(item.processing_status, ClosetItem.ProcessingStatus.COMPLETED)
        self.assertEqual(item.ai_suggested_category, "outerwear")
        self.assertEqual(item.ai_suggested_occasions, ["Casual", "Travel"])
        mock_classify.assert_called_once()

    # -----------------------------------------------------------------
    # Test 2: Low-confidence result leaves suggestion fields untagged
    # -----------------------------------------------------------------
    @patch("closet.classifier.classify_garment")
    def test_low_confidence_leaves_untagged(self, mock_classify: MagicMock) -> None:
        mock_classify.return_value = {
            "category": None,
            "category_confidence": 0.2,
            "occasions": None,
            "occasion_confidences": [],
        }

        item = self._create_item()
        process_closet_item(item.id)
        item.refresh_from_db()

        self.assertEqual(item.processing_status, ClosetItem.ProcessingStatus.COMPLETED)
        self.assertIsNone(item.ai_suggested_category)
        self.assertIsNone(item.ai_suggested_occasions)

    # -----------------------------------------------------------------
    # Test 3: User manual override always takes precedence
    # -----------------------------------------------------------------
    @patch("closet.classifier.classify_garment")
    def test_user_manual_override_takes_precedence(self, mock_classify: MagicMock) -> None:
        mock_classify.return_value = {
            "category": "shoes",
            "category_confidence": 0.9,
            "occasions": ["Formal"],
            "occasion_confidences": [0.88],
        }

        item = self._create_item(category="top")
        process_closet_item(item.id)
        item.refresh_from_db()

        # AI suggestion is "shoes", but user's category was "top"
        self.assertEqual(item.category, "top")
        self.assertEqual(item.ai_suggested_category, "shoes")

        # User now overrides category via PATCH
        patch_res = self.client.patch(
            f"/api/closet/items/{item.id}/",
            {"category": "accessory", "occasion_tags": ["Work"]},
            format="json",
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)

        item.refresh_from_db()
        self.assertEqual(item.category, "accessory")
        self.assertEqual(item.occasion_tags, ["Work"])
        # AI suggestion is still stored but irrelevant — user has final say
        self.assertEqual(item.ai_suggested_category, "shoes")

    # -----------------------------------------------------------------
    # Test 4: Classifier crash does not block the processing pipeline
    # -----------------------------------------------------------------
    @patch("closet.classifier.classify_garment")
    def test_classifier_crash_does_not_block_pipeline(self, mock_classify: MagicMock) -> None:
        mock_classify.side_effect = RuntimeError("Model load failed")

        item = self._create_item()
        process_closet_item(item.id)
        item.refresh_from_db()

        # Pipeline still completes — color extraction should have succeeded
        self.assertEqual(item.processing_status, ClosetItem.ProcessingStatus.COMPLETED)
        self.assertIsNotNone(item.dominant_color)
        self.assertIsNotNone(item.color_name)
        # AI fields remain None
        self.assertIsNone(item.ai_suggested_category)
        self.assertIsNone(item.ai_suggested_occasions)
