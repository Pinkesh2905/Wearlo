from datetime import date
from rest_framework import permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from closet.models import ClosetItem
from outfits.engine import generate_outfit
from outfits.models import Outfit, OutfitItem
from outfits.serializers import OutfitGenerateResponseSerializer
from weather.services import GeocodingValidationError, get_destination_forecast
from .models import PackingListItem, TravelPlan
from .serializers import PackingListItemSerializer, TravelPlanSerializer
from .services import generate_packing_list


class TravelPlanViewSet(viewsets.ModelViewSet):
    """
    POST /api/travel/plans/ — create a trip plan.
    GET /api/travel/plans/ — list user's trip plans.
    """
    permission_classes = (permissions.IsAuthenticated,)
    serializer_class = TravelPlanSerializer

    def get_queryset(self):
        return TravelPlan.objects.filter(user=self.request.user)


class ActiveTravelPlanView(APIView):
    """
    GET /api/travel/plans/active/
    Returns active trip plan for today if user is currently traveling.
    """
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        today = date.today()
        active_plan = (
            TravelPlan.objects.filter(
                user=request.user,
                start_date__lte=today,
                end_date__gte=today,
            )
            .order_by("start_date")
            .first()
        )
        if not active_plan:
            return Response({"active_plan": None}, status=status.HTTP_200_OK)

        serializer = TravelPlanSerializer(active_plan, context={"request": request})
        return Response({"active_plan": serializer.data}, status=status.HTTP_200_OK)


class PackingListView(APIView):
    """
    GET /api/travel/plans/{id}/packing-list/
    Generates a multi-day packing list using outfits/engine.py logic,
    OWM forecast, and de-duplication rules.
    """
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request, pk: int):
        try:
            plan = TravelPlan.objects.get(pk=pk, user=request.user)
        except TravelPlan.DoesNotExist:
            return Response(
                {"detail": "Travel plan not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        try:
            data = generate_packing_list(plan, request=request)
            return Response(data, status=status.HTTP_200_OK)
        except GeocodingValidationError as err:
            return Response(
                {"detail": str(err)},
                status=status.HTTP_400_BAD_REQUEST,
            )


class PackedItemsListView(APIView):
    """
    GET /api/travel/plans/{id}/packed-items/
    Returns currently packed items (is_packed=True) for a trip.
    """
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request, pk: int):
        try:
            plan = TravelPlan.objects.get(pk=pk, user=request.user)
        except TravelPlan.DoesNotExist:
            return Response(
                {"detail": "Travel plan not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        packed_items = plan.packing_items.filter(is_packed=True)
        serializer = PackingListItemSerializer(packed_items, many=True, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)


class PackingItemToggleView(APIView):
    """
    PATCH /api/travel/packing-items/{id}/
    Toggles or explicitly sets is_packed boolean for a packing list item.
    """
    permission_classes = (permissions.IsAuthenticated,)

    def patch(self, request, pk: int):
        try:
            item = PackingListItem.objects.get(pk=pk, travel_plan__user=request.user)
        except PackingListItem.DoesNotExist:
            return Response(
                {"detail": "Packing list item not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        is_packed = request.data.get("is_packed")
        if is_packed is None:
            item.is_packed = not item.is_packed
        else:
            item.is_packed = bool(is_packed)

        item.save()
        serializer = PackingListItemSerializer(item, context={"request": request})
        return Response(serializer.data, status=status.HTTP_200_OK)


class AddPackingItemView(APIView):
    """
    POST /api/travel/plans/{id}/packing-items/
    Manually adds a closet item to a travel plan with is_packed=True.
    """
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request, pk: int):
        try:
            plan = TravelPlan.objects.get(pk=pk, user=request.user)
        except TravelPlan.DoesNotExist:
            return Response(
                {"detail": "Travel plan not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        closet_item_id = request.data.get("closet_item_id")
        if not closet_item_id:
            return Response(
                {"detail": "closet_item_id is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            closet_item = ClosetItem.objects.get(pk=closet_item_id, user=request.user)
        except ClosetItem.DoesNotExist:
            return Response(
                {"detail": "Closet item not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        p_item, created = PackingListItem.objects.get_or_create(
            travel_plan=plan,
            closet_item=closet_item,
            defaults={"is_packed": True},
        )
        if not created and not p_item.is_packed:
            p_item.is_packed = True
            p_item.save()

        serializer = PackingListItemSerializer(p_item, context={"request": request})
        return Response(serializer.data, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class TripOutfitGenerateView(APIView):
    """
    GET /api/travel/plans/{id}/outfit/?date=&occasion=
    Generates a single day's outfit DURING the trip date range using the SAME rules-engine
    functions as outfits/generate/, but restricted ONLY to currently packed items (is_packed=True).
    """
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request, pk: int):
        try:
            plan = TravelPlan.objects.get(pk=pk, user=request.user)
        except TravelPlan.DoesNotExist:
            return Response(
                {"detail": "Travel plan not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        occasion = request.query_params.get("occasion", "Casual")
        valid_occasions = [c.value for c in Outfit.Occasion]
        if occasion not in valid_occasions:
            return Response(
                {"detail": f"Invalid occasion. Must be one of: {valid_occasions}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Get packed closet items (is_packed=True)
        packed_item_ids = list(
            plan.packing_items.filter(is_packed=True).values_list("closet_item_id", flat=True)
        )

        packed_closet_items = ClosetItem.objects.filter(
            id__in=packed_item_ids,
            user=request.user,
            processing_status=ClosetItem.ProcessingStatus.COMPLETED,
        )

        tops = packed_closet_items.filter(category=ClosetItem.Category.TOP)
        bottoms = packed_closet_items.filter(category=ClosetItem.Category.BOTTOM)
        dresses = packed_closet_items.filter(category=ClosetItem.Category.DRESS)
        shoes = packed_closet_items.filter(category=ClosetItem.Category.SHOES)

        has_route_a = tops.exists() and bottoms.exists() and shoes.exists()
        has_route_b = dresses.exists() and shoes.exists()

        if not has_route_a and not has_route_b:
            missing = []
            if not shoes.exists():
                missing.append("shoes")
            if not tops.exists() and not dresses.exists():
                missing.append("tops or dresses")
            if not bottoms.exists() and not dresses.exists():
                missing.append("bottoms or dresses")

            msg = f"No packed {' and '.join(missing)} available for this trip."
            return Response(
                {
                    "detail": msg,
                    "missing_categories": missing,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Weather for trip destination or default forecast
        try:
            forecast_map, _ = get_destination_forecast(plan.destination, plan.start_date, plan.end_date)
            req_date = request.query_params.get("date", str(date.today()))
            weather = forecast_map.get(
                req_date,
                {
                    "temp_celsius": 20.0,
                    "feels_like_celsius": 20.0,
                    "description": "clear sky",
                    "icon": "01d",
                    "is_rainy": False,
                },
            )
        except Exception:
            weather = {
                "temp_celsius": 20.0,
                "feels_like_celsius": 20.0,
                "description": "clear sky",
                "icon": "01d",
                "is_rainy": False,
            }

        exclude_param = request.query_params.get("exclude", "")
        exclude_ids: list[int] = []
        if exclude_param:
            try:
                exclude_ids = [int(x) for x in exclude_param.split(",") if x.strip()]
            except ValueError:
                pass

        combo = generate_outfit(
            user=request.user,
            occasion=occasion,
            temp_celsius=weather["temp_celsius"],
            is_rainy=weather["is_rainy"],
            exclude_outfit_ids=exclude_ids if exclude_ids else None,
            item_ids=packed_item_ids,
        )

        if combo is None:
            return Response(
                {
                    "detail": f"No appropriate outfit combination could be generated from your packed items for '{occasion}'.",
                    "weather": weather,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Save outfit
        outfit = Outfit.objects.create(
            user=request.user,
            occasion_tag=occasion,
        )
        for item in combo:
            OutfitItem.objects.create(outfit=outfit, closet_item=item)

        serializer = OutfitGenerateResponseSerializer(
            {"outfit": outfit, "weather": weather},
            context={"request": request},
        )
        return Response(serializer.data, status=status.HTTP_200_OK)
