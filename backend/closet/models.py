from django.db import models
from django.conf import settings

class ClosetItem(models.Model):
    class Category(models.TextChoices):
        TOP = 'top', 'Top'
        BOTTOM = 'bottom', 'Bottom'
        DRESS = 'dress', 'Dress'
        OUTERWEAR = 'outerwear', 'Outerwear'
        SHOES = 'shoes', 'Shoes'
        ACCESSORY = 'accessory', 'Accessory'

    class ProcessingStatus(models.TextChoices):
        PENDING = 'pending', 'Pending'
        PROCESSING = 'processing', 'Processing'
        COMPLETED = 'completed', 'Completed'
        FAILED = 'failed', 'Failed'

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='closet_items'
    )
    original_image = models.ImageField(upload_to='closet/originals/')
    processed_image = models.ImageField(upload_to='closet/processed/', blank=True, null=True)
    category = models.CharField(max_length=20, choices=Category.choices)
    dominant_color = models.CharField(max_length=7, blank=True, default='') # Hex format #RRGGBB
    color_name = models.CharField(max_length=30, blank=True, default='')   # Canonical color name e.g., 'Blue'
    purchase_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    brand = models.CharField(max_length=100, blank=True, default='')
    season_tags = models.JSONField(default=list, blank=True)
    occasion_tags = models.JSONField(default=list, blank=True)  # e.g. ["Casual","Work"]
    ai_suggested_category = models.CharField(
        max_length=20, blank=True, null=True, default=None,
        help_text="FashionCLIP zero-shot category suggestion (pre-fill only)"
    )
    ai_suggested_occasions = models.JSONField(
        blank=True, null=True, default=None,
        help_text="FashionCLIP zero-shot occasion suggestions (pre-fill only)"
    )
    processing_status = models.CharField(
        max_length=20,
        choices=ProcessingStatus.choices,
        default=ProcessingStatus.PENDING
    )
    wear_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.email} - {self.category} ({self.dominant_color or 'unprocessed'})"
