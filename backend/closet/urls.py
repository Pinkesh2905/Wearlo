from rest_framework.routers import DefaultRouter
from .views import ClosetItemViewSet

router = DefaultRouter()
router.register('items', ClosetItemViewSet, basename='closet-items')

urlpatterns = router.urls
