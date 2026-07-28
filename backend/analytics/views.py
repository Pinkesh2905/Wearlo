from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .services import (
    calculate_cost_per_wear,
    calculate_streak,
    calculate_wear_counts,
)


class WearCountsView(APIView):
    """
    GET /api/analytics/wear-counts/
    Returns list of closet items with wear counts derived from OutfitLog + OutfitItem.
    """
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        data = calculate_wear_counts(request.user)
        return Response(data, status=status.HTTP_200_OK)


class CostPerWearView(APIView):
    """
    GET /api/analytics/cost-per-wear/
    Returns items with purchase_price and their computed cost-per-wear (price / wear_count).
    Handles wear_count = 0 gracefully (cost_per_wear = null).
    """
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        data = calculate_cost_per_wear(request.user)
        return Response(data, status=status.HTTP_200_OK)


class StreakView(APIView):
    """
    GET /api/analytics/streak/
    Returns current active streak, longest historical streak, and last logged date.
    """
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        data = calculate_streak(request.user)
        return Response(data, status=status.HTTP_200_OK)
