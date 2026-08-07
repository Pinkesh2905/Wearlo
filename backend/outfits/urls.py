from django.urls import path

from .views import (
    OutfitFavoriteToggleView,
    OutfitFavoritesListView,
    OutfitGenerateView,
    OutfitHistoryView,
    OutfitLogView,
)

urlpatterns = [
    path("generate/", OutfitGenerateView.as_view(), name="outfit_generate"),
    path("favorites/", OutfitFavoritesListView.as_view(), name="outfit_favorites"),
    path("<int:pk>/log/", OutfitLogView.as_view(), name="outfit_log"),
    path("<int:pk>/favorite/", OutfitFavoriteToggleView.as_view(), name="outfit_favorite_toggle"),
    path("history/", OutfitHistoryView.as_view(), name="outfit_history"),
]
