from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .services import get_current_weather


class WeatherCurrentView(APIView):
    """GET /api/weather/current/?lat=&lon= — cached wrapper around OpenWeatherMap."""

    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        lat = request.query_params.get("lat")
        lon = request.query_params.get("lon")

        if lat is None or lon is None:
            return Response(
                {"detail": "Both 'lat' and 'lon' query parameters are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            lat_f = float(lat)
            lon_f = float(lon)
        except (ValueError, TypeError):
            return Response(
                {"detail": "'lat' and 'lon' must be valid numbers."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not (-90 <= lat_f <= 90) or not (-180 <= lon_f <= 180):
            return Response(
                {"detail": "lat must be in [-90, 90], lon in [-180, 180]."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        weather = get_current_weather(lat_f, lon_f)
        return Response(weather, status=status.HTTP_200_OK)
