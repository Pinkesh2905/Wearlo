from rest_framework import serializers

from closet.serializers import ClosetItemSerializer
from .models import Outfit, OutfitItem, OutfitLog


class OutfitItemSerializer(serializers.ModelSerializer):
    closet_item = ClosetItemSerializer(read_only=True)

    class Meta:
        model = OutfitItem
        fields = ("id", "closet_item")


class OutfitSerializer(serializers.ModelSerializer):
    items = OutfitItemSerializer(many=True, read_only=True)

    class Meta:
        model = Outfit
        fields = ("id", "occasion_tag", "generated_at", "is_favorite", "items")
        read_only_fields = ("id", "generated_at")


class OutfitGenerateResponseSerializer(serializers.Serializer):
    """Wraps a generated outfit with weather context for the generate endpoint."""

    outfit = OutfitSerializer(read_only=True)
    weather = serializers.DictField(read_only=True)


class OutfitLogSerializer(serializers.ModelSerializer):
    outfit = OutfitSerializer(read_only=True)

    class Meta:
        model = OutfitLog
        fields = ("id", "outfit", "worn_date")
        read_only_fields = ("id", "worn_date")
