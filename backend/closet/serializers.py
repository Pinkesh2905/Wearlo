from rest_framework import serializers
from .models import ClosetItem
from .storage import get_signed_url

class ClosetItemSerializer(serializers.ModelSerializer):
    original_image_url = serializers.SerializerMethodField()
    processed_image_url = serializers.SerializerMethodField()
    cost_per_wear = serializers.SerializerMethodField()
    cost_per_wear_display = serializers.SerializerMethodField()

    class Meta:
        model = ClosetItem
        fields = (
            'id',
            'category',
            'original_image_url',
            'processed_image_url',
            'dominant_color',
            'color_name',
            'purchase_price',
            'brand',
            'season_tags',
            'occasion_tags',
            'ai_suggested_category',
            'ai_suggested_occasions',
            'processing_status',
            'wear_count',
            'cost_per_wear',
            'cost_per_wear_display',
            'created_at',
            'updated_at',
        )
        read_only_fields = (
            'id',
            'ai_suggested_category',
            'ai_suggested_occasions',
            'processing_status',
            'wear_count',
            'cost_per_wear',
            'cost_per_wear_display',
            'created_at',
            'updated_at',
        )

    def get_original_image_url(self, obj):
        return get_signed_url(obj.original_image, request=self.context.get('request'))

    def get_processed_image_url(self, obj):
        return get_signed_url(obj.processed_image, request=self.context.get('request'))

    def get_cost_per_wear(self, obj):
        if obj.purchase_price is not None and obj.wear_count > 0:
            return round(float(obj.purchase_price) / obj.wear_count, 2)
        return None

    def get_cost_per_wear_display(self, obj):
        if obj.purchase_price is not None:
            if obj.wear_count > 0:
                cpw = round(float(obj.purchase_price) / obj.wear_count, 2)
                return f"${cpw:.2f}"
            return "Not worn yet"
        return None

class ClosetItemCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClosetItem
        fields = (
            'id',
            'original_image',
            'category',
            'purchase_price',
            'brand',
            'season_tags',
            'occasion_tags',
        )

    def to_internal_value(self, data):
        import json
        if hasattr(data, 'dict'):
            mutable_data = data.dict()
        elif hasattr(data, 'copy'):
            mutable_data = dict(data)
        else:
            mutable_data = dict(data)

        for key in ('occasion_tags', 'season_tags'):
            val = mutable_data.get(key)
            if isinstance(val, str):
                try:
                    parsed = json.loads(val)
                    if isinstance(parsed, list):
                        mutable_data[key] = parsed
                except Exception:
                    pass
        if mutable_data.get('purchase_price') == '':
            mutable_data['purchase_price'] = None

        return super().to_internal_value(mutable_data)

    def create(self, validated_data):
        user = self.context['request'].user
        return ClosetItem.objects.create(user=user, **validated_data)


class ClosetItemUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ClosetItem
        fields = (
            'category',
            'dominant_color',
            'color_name',
            'purchase_price',
            'brand',
            'season_tags',
            'occasion_tags',
        )

    def to_internal_value(self, data):
        import json
        if hasattr(data, 'dict'):
            mutable_data = data.dict()
        elif hasattr(data, 'copy'):
            mutable_data = dict(data)
        else:
            mutable_data = dict(data)

        for key in ('occasion_tags', 'season_tags'):
            val = mutable_data.get(key)
            if isinstance(val, str):
                try:
                    parsed = json.loads(val)
                    if isinstance(parsed, list):
                        mutable_data[key] = parsed
                except Exception:
                    pass
        if mutable_data.get('purchase_price') == '':
            mutable_data['purchase_price'] = None

        return super().to_internal_value(mutable_data)

