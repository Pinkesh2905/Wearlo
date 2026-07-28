from django.contrib import admin

from .models import Outfit, OutfitItem, OutfitLog


class OutfitItemInline(admin.TabularInline):
    model = OutfitItem
    extra = 0
    raw_id_fields = ("closet_item",)


@admin.register(Outfit)
class OutfitAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "occasion_tag", "generated_at")
    list_filter = ("occasion_tag",)
    inlines = [OutfitItemInline]


@admin.register(OutfitLog)
class OutfitLogAdmin(admin.ModelAdmin):
    list_display = ("id", "user", "outfit", "worn_date")
    list_filter = ("worn_date",)
