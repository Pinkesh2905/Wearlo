from django.conf import settings
from django.db import models


class TravelPlan(models.Model):
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='travel_plans',
    )
    destination = models.CharField(max_length=255)
    start_date = models.DateField()
    end_date = models.DateField()
    occasions = models.JSONField(default=list, blank=True)  # e.g. ["Casual", "Work"]
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-start_date']

    def __str__(self) -> str:
        return f"Trip to {self.destination} ({self.start_date} to {self.end_date})"


class PackingListItem(models.Model):
    travel_plan = models.ForeignKey(
        TravelPlan,
        on_delete=models.CASCADE,
        related_name='packing_items',
    )
    closet_item = models.ForeignKey(
        'closet.ClosetItem',
        on_delete=models.CASCADE,
        related_name='packing_appearances',
    )
    day_assigned = models.DateField(null=True, blank=True)
    is_repeated = models.BooleanField(default=False)
    is_packed = models.BooleanField(default=True)

    class Meta:
        ordering = ['day_assigned', 'id']

    def __str__(self) -> str:
        return f"PackingItem #{self.pk} (Day {self.day_assigned}, Item {self.closet_item_id}, Packed={self.is_packed})"

