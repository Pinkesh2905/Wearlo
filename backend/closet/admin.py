from django.contrib import admin
from .models import ClosetItem

@admin.register(ClosetItem)
class ClosetItemAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'category', 'dominant_color', 'color_name', 'processing_status', 'wear_count', 'created_at')
    list_filter = ('category', 'processing_status', 'color_name')
    search_fields = ('user__email', 'brand', 'color_name')
