from django.conf import settings
from django.db import models


class Outfit(models.Model):
    """A generated outfit — a collection of closet items for an occasion."""

    class Occasion(models.TextChoices):
        CASUAL = "Casual", "Casual"
        WORK = "Work", "Work"
        DATE = "Date", "Date"
        FORMAL = "Formal", "Formal"
        TRAVEL = "Travel", "Travel"

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="outfits",
    )
    occasion_tag = models.CharField(max_length=20, choices=Occasion.choices)
    generated_at = models.DateTimeField(auto_now_add=True)
    is_favorite = models.BooleanField(default=False)

    class Meta:
        ordering = ["-generated_at"]

    def __str__(self) -> str:
        return f"Outfit #{self.pk} ({self.occasion_tag}) for {self.user.email}"


class OutfitItem(models.Model):
    """Join table linking an Outfit to the ClosetItems it contains."""

    outfit = models.ForeignKey(
        Outfit,
        on_delete=models.CASCADE,
        related_name="items",
    )
    closet_item = models.ForeignKey(
        "closet.ClosetItem",
        on_delete=models.CASCADE,
        related_name="outfit_appearances",
    )

    class Meta:
        unique_together = ("outfit", "closet_item")

    def __str__(self) -> str:
        return f"Outfit #{self.outfit_id} ← Item #{self.closet_item_id}"


class OutfitLog(models.Model):
    """Records that a user wore a particular outfit on a given date."""

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="outfit_logs",
    )
    outfit = models.ForeignKey(
        Outfit,
        on_delete=models.CASCADE,
        related_name="logs",
    )
    worn_date = models.DateField()

    class Meta:
        unique_together = ("outfit", "worn_date")
        ordering = ["-worn_date"]

    def __str__(self) -> str:
        return f"Outfit #{self.outfit_id} worn on {self.worn_date}"
