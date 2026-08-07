from datetime import date

from django.db import IntegrityError, models
from rest_framework import generics, permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from weather.services import get_current_weather
from .engine import generate_outfit
from .models import Outfit, OutfitItem, OutfitLog
from .serializers import (
    OutfitGenerateResponseSerializer,
    OutfitLogSerializer,
    OutfitSerializer,
)


class OutfitGenerateView(APIView):
    """
    GET /api/outfits/generate/?occasion=&date=&lat=&lon=&exclude=

    Generates a rule-based outfit suggestion.
    - occasion: one of Casual, Work, Date, Formal, Travel (default: Casual)
    - date: unused for now, reserved for forecast-based generation
    - lat, lon: for weather lookup (optional, defaults to fallback weather)
    - exclude: comma-separated outfit IDs to skip (for "regenerate")
    """

    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        occasion = request.query_params.get("occasion", "Casual")
        valid_occasions = [c.value for c in Outfit.Occasion]
        if occasion not in valid_occasions:
            return Response(
                {"detail": f"Invalid occasion. Must be one of: {valid_occasions}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Weather
        lat = request.query_params.get("lat")
        lon = request.query_params.get("lon")
        if lat and lon:
            try:
                weather = get_current_weather(float(lat), float(lon))
            except (ValueError, TypeError):
                weather = get_current_weather(0.0, 0.0)
        else:
            # Fallback weather when no location provided
            weather = {
                "temp_celsius": 20.0,
                "feels_like_celsius": 20.0,
                "description": "clear sky",
                "icon": "01d",
                "is_rainy": False,
            }

        # Exclusions (for regenerate)
        exclude_param = request.query_params.get("exclude", "")
        exclude_ids: list[int] = []
        if exclude_param:
            try:
                exclude_ids = [int(x) for x in exclude_param.split(",") if x.strip()]
            except ValueError:
                pass

        # Generate
        combo = generate_outfit(
            user=request.user,
            occasion=occasion,
            temp_celsius=weather["temp_celsius"],
            is_rainy=weather["is_rainy"],
            exclude_outfit_ids=exclude_ids if exclude_ids else None,
        )

        if combo is None:
            return Response(
                {
                    "detail": (
                        "Not enough items in your closet to generate an outfit. "
                        "Add more items to your wardrobe!"
                    ),
                    "weather": weather,
                },
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )

        # Persist the generated outfit
        outfit = Outfit.objects.create(
            user=request.user,
            occasion_tag=occasion,
        )
        for item in combo:
            OutfitItem.objects.create(outfit=outfit, closet_item=item)

        # Serialize
        serializer = OutfitGenerateResponseSerializer(
            {
                "outfit": outfit,
                "weather": weather,
            },
            context={"request": request},
        )
        return Response(serializer.data, status=status.HTTP_200_OK)


class OutfitLogView(APIView):
    """
    POST /api/outfits/{id}/log/

    Mark an outfit as worn today. Increments wear_count on each item.
    """

    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request, pk: int):
        try:
            outfit = Outfit.objects.get(pk=pk, user=request.user)
        except Outfit.DoesNotExist:
            return Response(
                {"detail": "Outfit not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        today = date.today()
        try:
            log = OutfitLog.objects.create(
                user=request.user,
                outfit=outfit,
                worn_date=today,
            )
        except IntegrityError:
            return Response(
                {"detail": "This outfit is already logged for today."},
                status=status.HTTP_409_CONFLICT,
            )

        # Increment wear_count on each closet item
        item_ids = outfit.items.values_list("closet_item_id", flat=True)
        from closet.models import ClosetItem

        ClosetItem.objects.filter(id__in=item_ids).update(
            wear_count=models.F("wear_count") + 1
        )

        serializer = OutfitLogSerializer(log, context={"request": request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)


class OutfitHistoryView(generics.ListAPIView):
    """GET /api/outfits/history/ — list logged outfits."""

    permission_classes = (permissions.IsAuthenticated,)
    serializer_class = OutfitLogSerializer

    def get_queryset(self):
        return OutfitLog.objects.filter(user=self.request.user).select_related(
            "outfit"
        ).prefetch_related("outfit__items__closet_item")


class OutfitFavoriteToggleView(APIView):
    """
    PATCH /api/outfits/{id}/favorite/

    Toggles or sets the is_favorite boolean on an outfit.
    Scoped to the requesting user (403 if outfit belongs to another user).
    """

    permission_classes = (permissions.IsAuthenticated,)

    def patch(self, request, pk: int):
        try:
            outfit = Outfit.objects.get(pk=pk)
        except Outfit.DoesNotExist:
            return Response(
                {"detail": "Outfit not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if outfit.user != request.user:
            return Response(
                {"detail": "You do not have permission to modify this outfit."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if "is_favorite" in request.data:
            outfit.is_favorite = bool(request.data["is_favorite"])
        else:
            outfit.is_favorite = not outfit.is_favorite

        outfit.save()
        serializer = OutfitSerializer(outfit, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)


class OutfitFavoritesListView(generics.ListAPIView):
    """GET /api/outfits/favorites/ — list favorited outfits."""

    permission_classes = (permissions.IsAuthenticated,)
    serializer_class = OutfitSerializer

    def get_queryset(self):
        return Outfit.objects.filter(
            user=self.request.user, is_favorite=True
        ).prefetch_related("items__closet_item")
