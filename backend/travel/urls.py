from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import (
    ActiveTravelPlanView,
    AddPackingItemView,
    PackedItemsListView,
    PackingItemToggleView,
    PackingListView,
    TravelPlanViewSet,
    TripOutfitGenerateView,
)

router = DefaultRouter()
router.register('plans', TravelPlanViewSet, basename='travel-plans')

urlpatterns = [
    path('plans/active/', ActiveTravelPlanView.as_view(), name='active_travel_plan'),
    path('plans/<int:pk>/packing-list/', PackingListView.as_view(), name='travel_packing_list'),
    path('plans/<int:pk>/packed-items/', PackedItemsListView.as_view(), name='travel_packed_items'),
    path('plans/<int:pk>/packing-items/', AddPackingItemView.as_view(), name='travel_add_packing_item'),
    path('plans/<int:pk>/outfit/', TripOutfitGenerateView.as_view(), name='travel_trip_outfit'),
    path('packing-items/<int:pk>/', PackingItemToggleView.as_view(), name='travel_toggle_packing_item'),
    path('', include(router.urls)),
]
