from rest_framework import viewsets, permissions, status, filters
from rest_framework.response import Response
from django_filters.rest_framework import DjangoFilterBackend
from .models import ClosetItem
from .serializers import (
    ClosetItemSerializer,
    ClosetItemCreateSerializer,
    ClosetItemUpdateSerializer
)
from .tasks import process_closet_item

class ClosetItemViewSet(viewsets.ModelViewSet):
    permission_classes = (permissions.IsAuthenticated,)
    filter_backends = (DjangoFilterBackend, filters.OrderingFilter, filters.SearchFilter)
    filterset_fields = ('category', 'color_name', 'processing_status')
    ordering_fields = ('created_at', 'wear_count', 'purchase_price')
    search_fields = ('brand', 'color_name', 'category')

    def get_queryset(self):
        return ClosetItem.objects.filter(user=self.request.user)

    def get_serializer_class(self):
        if self.action == 'create':
            return ClosetItemCreateSerializer
        elif self.action in ('update', 'partial_update'):
            return ClosetItemUpdateSerializer
        return ClosetItemSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        item = serializer.save()

        # Enqueue async Celery task per PRD Section 11.1 & AGENTS.md
        process_closet_item.delay(item.id)

        read_serializer = ClosetItemSerializer(item, context={'request': request})
        return Response(read_serializer.data, status=status.HTTP_201_CREATED)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop('partial', False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)

        read_serializer = ClosetItemSerializer(instance, context={'request': request})
        return Response(read_serializer.data)

    def destroy(self, request, *args, **kwargs):
        instance = self.get_object()
        # Clean up files
        if instance.original_image:
            instance.original_image.delete(save=False)
        if instance.processed_image:
            instance.processed_image.delete(save=False)
        self.perform_destroy(instance)
        return Response(status=status.HTTP_204_NO_CONTENT)
