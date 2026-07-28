from django.contrib import admin
from .models import PackingListItem, TravelPlan


class PackingListItemInline(admin.TabularInline):
    model = PackingListItem
    extra = 0
    raw_id_fields = ('closet_item',)


@admin.register(TravelPlan)
class TravelPlanAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'destination', 'start_date', 'end_date', 'created_at')
    list_filter = ('start_date', 'end_date')
    inlines = [PackingListItemInline]
