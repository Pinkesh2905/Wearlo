from django.urls import path

from .views import OutfitGenerateView, OutfitHistoryView, OutfitLogView

urlpatterns = [
    path("generate/", OutfitGenerateView.as_view(), name="outfit_generate"),
    path("<int:pk>/log/", OutfitLogView.as_view(), name="outfit_log"),
    path("history/", OutfitHistoryView.as_view(), name="outfit_history"),
]
