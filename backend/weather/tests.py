"""Tests for the Weather app."""

from unittest.mock import MagicMock, patch

from django.test import TestCase, override_settings
from rest_framework import status
from rest_framework.test import APIClient
from django.contrib.auth import get_user_model

from weather.services import get_current_weather, _build_cache_key

User = get_user_model()


class WeatherCacheKeyTest(TestCase):
    """Test that cache keys round lat/lon correctly."""

    def test_rounding_groups_nearby_coords(self):
        """Coordinates within ~1 km should share the same cache key."""
        key1 = _build_cache_key(40.7128, -74.0060)
        key2 = _build_cache_key(40.7130, -74.0055)
        self.assertEqual(key1, key2)

    def test_distant_coords_different_keys(self):
        key1 = _build_cache_key(40.71, -74.01)
        key2 = _build_cache_key(41.00, -73.50)
        self.assertNotEqual(key1, key2)


@override_settings(OPENWEATHERMAP_API_KEY="")
class WeatherFallbackTest(TestCase):
    """Test graceful fallback when API key is missing."""

    def test_fallback_when_no_api_key(self):
        result = get_current_weather(40.71, -74.01)
        self.assertEqual(result["temp_celsius"], 20.0)
        self.assertFalse(result["is_rainy"])
        self.assertEqual(result["description"], "clear sky")


@override_settings(OPENWEATHERMAP_API_KEY="test-key-123")
class WeatherServiceTest(TestCase):
    """Test the weather service with mocked HTTP calls."""

    @patch("weather.services.requests.get")
    def test_successful_api_call(self, mock_get: MagicMock):
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "main": {"temp": 22.5, "feels_like": 21.0},
            "weather": [
                {"id": 800, "description": "clear sky", "icon": "01d"}
            ],
        }
        mock_response.raise_for_status = MagicMock()
        mock_get.return_value = mock_response

        result = get_current_weather(40.71, -74.01)
        self.assertAlmostEqual(result["temp_celsius"], 22.5)
        self.assertFalse(result["is_rainy"])
        self.assertEqual(result["description"], "clear sky")
        mock_get.assert_called_once()

    @patch("weather.services.requests.get")
    def test_cached_response(self, mock_get: MagicMock):
        """Second call with same coords hits cache, not the API."""
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "main": {"temp": 18.0, "feels_like": 17.0},
            "weather": [{"id": 500, "description": "light rain", "icon": "10d"}],
        }
        mock_response.raise_for_status = MagicMock()
        mock_get.return_value = mock_response

        # First call hits the API
        result1 = get_current_weather(51.51, -0.13)
        self.assertTrue(result1["is_rainy"])

        # Second call should hit cache — mock should still only have 1 call
        result2 = get_current_weather(51.51, -0.13)
        self.assertEqual(result1, result2)
        self.assertEqual(mock_get.call_count, 1)

    @patch("weather.services.requests.get")
    def test_api_error_returns_fallback(self, mock_get: MagicMock):
        """Network errors return the fallback weather gracefully."""
        mock_get.side_effect = Exception("Network error")

        result = get_current_weather(35.68, 139.69)
        self.assertEqual(result["temp_celsius"], 20.0)
        self.assertFalse(result["is_rainy"])


class WeatherEndpointTest(TestCase):
    """Integration tests for the weather API endpoint."""

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(
            email="weather@test.com", password="test1234"
        )
        self.client.force_authenticate(user=self.user)

    def test_missing_params_returns_400(self):
        resp = self.client.get("/api/weather/current/")
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_invalid_lat_lon_returns_400(self):
        resp = self.client.get("/api/weather/current/?lat=abc&lon=xyz")
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    def test_out_of_range_returns_400(self):
        resp = self.client.get("/api/weather/current/?lat=100&lon=200")
        self.assertEqual(resp.status_code, status.HTTP_400_BAD_REQUEST)

    @override_settings(OPENWEATHERMAP_API_KEY="")
    def test_valid_request_returns_200(self):
        """With no API key, still returns 200 with fallback data."""
        resp = self.client.get("/api/weather/current/?lat=40.71&lon=-74.01")
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertIn("temp_celsius", resp.data)

    def test_unauthenticated_rejected(self):
        self.client.force_authenticate(user=None)
        resp = self.client.get("/api/weather/current/?lat=40.71&lon=-74.01")
        self.assertEqual(resp.status_code, status.HTTP_401_UNAUTHORIZED)
