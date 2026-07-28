from django.urls import path
from .views import CostPerWearView, StreakView, WearCountsView

urlpatterns = [
    path('wear-counts/', WearCountsView.as_view(), name='analytics_wear_counts'),
    path('cost-per-wear/', CostPerWearView.as_view(), name='analytics_cost_per_wear'),
    path('streak/', StreakView.as_view(), name='analytics_streak'),
]
