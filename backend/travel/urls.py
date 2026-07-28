from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import PackingListView, TravelPlanViewSet

router = DefaultRouter()
router.register('plans', TravelPlanViewSet, basename='travel-plans')

urlpatterns = [
    path('plans/<int:pk>/packing-list/', PackingListView.as_view(), name='travel_packing_list'),
    path('', include(router.urls)),
]
