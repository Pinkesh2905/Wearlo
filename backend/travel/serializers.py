from rest_framework import serializers
from closet.serializers import ClosetItemSerializer
from .models import PackingListItem, TravelPlan


class PackingListItemSerializer(serializers.ModelSerializer):
    closet_item = ClosetItemSerializer(read_only=True)

    class Meta:
        model = PackingListItem
        fields = ('id', 'closet_item', 'day_assigned', 'is_repeated', 'is_packed')



class TravelPlanSerializer(serializers.ModelSerializer):
    class Meta:
        model = TravelPlan
        fields = (
            'id',
            'destination',
            'start_date',
            'end_date',
            'occasions',
            'created_at',
            'updated_at',
        )
        read_only_fields = ('id', 'created_at', 'updated_at')

    def validate(self, attrs):
        start = attrs.get('start_date', getattr(self.instance, 'start_date', None))
        end = attrs.get('end_date', getattr(self.instance, 'end_date', None))
        if start and end and start > end:
            raise serializers.ValidationError({"end_date": "end_date must be on or after start_date."})
        return attrs

    def create(self, validated_data):
        user = self.context['request'].user
        return TravelPlan.objects.create(user=user, **validated_data)
