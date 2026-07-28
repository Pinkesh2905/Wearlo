import io
import os
import logging
from celery import shared_task
from django.core.files.base import ContentFile
from .models import ClosetItem
from .color_utils import extract_dominant_color_from_image

logger = logging.getLogger(__name__)

@shared_task(bind=True, max_retries=2)
def process_closet_item(self, item_id: int):
    """
    Celery task to process closet item:
    1. Removes background using rembg
    2. Extracts dominant color and canonical color name using colorthief + colorsys
    3. FashionCLIP zero-shot classification (pre-fill suggestions)
    4. Updates ClosetItem record with processed image & color metadata
    5. Sets processing_status to COMPLETED (or FAILED with original image fallback)
    """
    try:
        item = ClosetItem.objects.get(id=item_id)
        item.processing_status = ClosetItem.ProcessingStatus.PROCESSING
        item.save(update_fields=['processing_status'])

        # Read original image bytes
        item.original_image.open('rb')
        original_bytes = item.original_image.read()
        item.original_image.close()

        # 1. Background removal using rembg
        processed_bytes = None
        try:
            from rembg import remove
            processed_bytes = remove(original_bytes)
        except Exception as bg_err:
            # Fallback to original image if rembg fails
            processed_bytes = original_bytes

        # Save processed image to ImageField
        original_name = os.path.basename(item.original_image.name)
        base_name, _ = os.path.splitext(original_name)
        processed_filename = f"{base_name}_no_bg.png"
        
        item.processed_image.save(
            processed_filename,
            ContentFile(processed_bytes),
            save=False
        )

        # 2. Extract dominant color & color name
        try:
            hex_code, color_name = extract_dominant_color_from_image(processed_bytes)
            item.dominant_color = hex_code
            item.color_name = color_name
        except Exception:
            item.dominant_color = '#000000'
            item.color_name = 'Grey'

        # 3. FashionCLIP zero-shot classification (pre-fill suggestions)
        try:
            from .classifier import classify_garment

            result = classify_garment(processed_bytes)
            log_msg = (
                f"[FashionCLIP DEBUG] item_id={item.id} classification result: "
                f"category='{result.get('category')}' (conf={result.get('category_confidence', 0):.4f}), "
                f"occasions={result.get('occasions')}"
            )
            print(log_msg)
            logger.info(log_msg)
            if result.get("category"):
                item.ai_suggested_category = result["category"]
            if result.get("occasions"):
                item.ai_suggested_occasions = result["occasions"]
        except Exception as clip_err:
            err_msg = f"[FashionCLIP DEBUG] item_id={item.id} classification exception: {clip_err}"
            print(err_msg)
            logger.warning(err_msg)

        item.processing_status = ClosetItem.ProcessingStatus.COMPLETED
        item.save()

    except ClosetItem.DoesNotExist:
        return f"ClosetItem with id {item_id} does not exist."
    except Exception as exc:
        try:
            item = ClosetItem.objects.get(id=item_id)
            item.processing_status = ClosetItem.ProcessingStatus.FAILED
            item.save(update_fields=['processing_status'])
        except Exception:
            pass
        raise self.retry(exc=exc, countdown=5)
