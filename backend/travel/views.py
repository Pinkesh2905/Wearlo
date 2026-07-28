from rest_framework import permissions, status, viewsets
from rest_framework.response import Response
from rest_framework.views import APIView

from weather.services import GeocodingValidationError
from .models import TravelPlan
from .serializers import TravelPlanSerializer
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
