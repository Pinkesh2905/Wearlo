import logging
from datetime import date, timedelta
from typing import Any, Dict, TypedDict

import requests
from django.conf import settings
from django.core.cache import cache

logger = logging.getLogger(__name__)

# Cache weather data for 3 hours to stay within OpenWeatherMap free-tier limits
WEATHER_CACHE_TTL = 3 * 60 * 60  # seconds


class WeatherData(TypedDict):
    temp_celsius: float
    feels_like_celsius: float
    description: str
    icon: str
    is_rainy: bool


_FALLBACK_WEATHER: WeatherData = {
    "temp_celsius": 20.0,
    "feels_like_celsius": 20.0,
    "description": "clear sky",
    "icon": "01d",
    "is_rainy": False,
}

# Rain-related OWM condition codes (group 2xx thunderstorm, 3xx drizzle, 5xx rain)
_RAIN_CONDITION_IDS = set(range(200, 600))


def _build_cache_key(lat: float, lon: float) -> str:
    """Round lat/lon to 2 decimal places (~1 km) to maximize cache hits."""
    return f"weather:{round(lat, 2)}:{round(lon, 2)}"


def get_current_weather(lat: float, lon: float) -> WeatherData:
    """
    Fetch current weather from OpenWeatherMap, cached by rounded lat/lon.
    Returns a graceful fallback (20 °C, clear) on any error.
    """
    cache_key = _build_cache_key(lat, lon)
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    api_key = getattr(settings, "OPENWEATHERMAP_API_KEY", "")
    if not api_key:
        logger.warning("OPENWEATHERMAP_API_KEY not set — returning fallback weather.")
        return _FALLBACK_WEATHER

    try:
        response = requests.get(
            "https://api.openweathermap.org/data/2.5/weather",
            params={
                "lat": lat,
                "lon": lon,
                "appid": api_key,
                "units": "metric",
            },
            timeout=5,
        )
        response.raise_for_status()
        data = response.json()

        weather_conditions = data.get("weather", [])
        condition_id = weather_conditions[0].get("id", 800) if weather_conditions else 800

        result: WeatherData = {
            "temp_celsius": float(data["main"]["temp"]),
            "feels_like_celsius": float(data["main"]["feels_like"]),
            "description": weather_conditions[0].get("description", "clear sky") if weather_conditions else "clear sky",
            "icon": weather_conditions[0].get("icon", "01d") if weather_conditions else "01d",
            "is_rainy": condition_id in _RAIN_CONDITION_IDS,
        }

        cache.set(cache_key, result, WEATHER_CACHE_TTL)
        return result

    except Exception:
        logger.exception("Failed to fetch weather from OpenWeatherMap — returning fallback.")
        return _FALLBACK_WEATHER


class GeocodingValidationError(Exception):
    """Raised when destination geocoding fails due to zero results or a country-level query."""
    pass


KNOWN_COUNTRIES = {
    "maldives", "france", "japan", "india", "italy", "spain", "germany",
    "australia", "canada", "united states", "usa", "uk", "united kingdom",
    "brazil", "mexico", "thailand", "indonesia", "egypt", "south africa",
    "vietnam", "switzerland", "greece", "turkey", "china", "russia", "portugal",
    "netherlands", "singapore", "malaysia", "new zealand", "argentina",
    "colombia", "peru", "chile", "norway", "sweden", "finland", "denmark",
    "ireland", "austria", "belgium", "poland", "czechia", "hungary", "uae",
    "united arab emirates", "saudi arabia", "qatar", "morocco", "south korea",
}


def get_destination_forecast(
    destination: str,
    start_date: date,
    end_date: date,
) -> tuple[Dict[str, WeatherData], Dict[str, Any]]:
    """
    Fetch multi-day destination weather forecast and location info.
    Caches forecast by destination and date range for 3 hours.

    Raises GeocodingValidationError if destination resolves to zero results
    or is a country name instead of a specific city.
    Only falls back to 20 °C on network or API key errors.
    """
    cache_key = f"forecast:{destination.lower().strip()}:{start_date}:{end_date}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    forecast_by_date: Dict[str, WeatherData] = {}
    current_d = start_date
    while current_d <= end_date:
        forecast_by_date[str(current_d)] = dict(_FALLBACK_WEATHER) # default
        current_d += timedelta(days=1)

    location_info: Dict[str, Any] = {
        "resolved_destination": destination,
        "lat": 0.0,
        "lon": 0.0,
    }

    clean_dest = destination.strip()
    if clean_dest.lower() in KNOWN_COUNTRIES:
        raise GeocodingValidationError(
            f"'{destination}' appears to be a country name. Please enter a specific city (e.g. 'Malé, Maldives' instead of '{destination}')."
        )

    api_key = getattr(settings, "OPENWEATHERMAP_API_KEY", "")
    if not api_key:
        return forecast_by_date, location_info

    try:
        # 1. Geocode destination
        geo_res = requests.get(
            "http://api.openweathermap.org/geo/1.0/direct",
            params={"q": destination, "limit": 5, "appid": api_key},
            timeout=5,
        )
        geo_res.raise_for_status()
        geo_data = geo_res.json()

        if not geo_data:
            raise GeocodingValidationError(
                f"Could not resolve location for '{destination}'. Please enter a valid city name (e.g. 'Malé, Maldives')."
            )

        # Check if the resolved name is purely a country match
        resolved_name = geo_data[0].get("name", "")
        if resolved_name.lower() in KNOWN_COUNTRIES and "," not in clean_dest:
            raise GeocodingValidationError(
                f"'{destination}' resolved to a country level. Please specify a city (e.g. 'Malé, Maldives')."
            )

        lat = geo_data[0]["lat"]
        lon = geo_data[0]["lon"]
        country = geo_data[0].get("country", "")
        location_info = {
            "resolved_destination": f"{resolved_name}, {country}".strip(", "),
            "lat": lat,
            "lon": lon,
        }

        # 2. Fetch 5-day forecast
        fc_res = requests.get(
            "https://api.openweathermap.org/data/2.5/forecast",
            params={"lat": lat, "lon": lon, "appid": api_key, "units": "metric"},
            timeout=5,
        )
        fc_res.raise_for_status()
        fc_data = fc_res.json()

        # Aggregate 3-hour entries by date
        daily_entries: Dict[str, list] = {}
        for item in fc_data.get("list", []):
            entry_date_str = item.get("dt_txt", "").split(" ")[0]
            if entry_date_str in forecast_by_date:
                if entry_date_str not in daily_entries:
                    daily_entries[entry_date_str] = []
                daily_entries[entry_date_str].append(item)

        for d_str, entries in daily_entries.items():
            temps = [e["main"]["temp"] for e in entries]
            feels = [e["main"]["feels_like"] for e in entries]
            avg_temp = sum(temps) / len(temps)
            avg_feels = sum(feels) / len(feels)
            has_rain = any(
                e.get("weather", [{}])[0].get("id", 800) in _RAIN_CONDITION_IDS
                for e in entries
            )
            desc = entries[0].get("weather", [{}])[0].get("description", "partly cloudy")

            forecast_by_date[d_str] = {
                "temp_celsius": round(avg_temp, 1),
                "feels_like_celsius": round(avg_feels, 1),
                "description": desc,
                "icon": entries[0].get("weather", [{}])[0].get("icon", "02d"),
                "is_rainy": has_rain,
            }

        result_tuple = (forecast_by_date, location_info)
        cache.set(cache_key, result_tuple, WEATHER_CACHE_TTL)
        return result_tuple

    except GeocodingValidationError:
        raise
    except Exception:
        logger.exception("Failed to fetch forecast — using fallback forecast.")
        return forecast_by_date, location_info

