"""
FashionCLIP zero-shot garment classifier.

Uses the pretrained patrickjohncyh/fashion-clip model from Hugging Face
for local inference only — no paid API calls, no model training.

The model is loaded lazily as a singleton on the first call to
classify_garment() and stays resident in the Celery worker process
for all subsequent tasks.
"""

import io
import logging
from typing import Any

from PIL import Image

logger = logging.getLogger(__name__)

# Singleton model references — loaded once per worker process
_model: Any = None
_processor: Any = None

# Label sets matching the existing fixed taxonomy
CATEGORY_LABELS: list[str] = [
    "Top",
    "Bottom",
    "Dress",
    "Outerwear",
    "Shoes",
    "Accessory",
]

OCCASION_LABELS: list[str] = [
    "Casual",
    "Work",
    "Date",
    "Formal",
    "Travel",
]


def _ensure_model_loaded() -> None:
    """Lazy-load FashionCLIP model + processor once per process."""
    global _model, _processor
    if _model is not None:
        return

    logger.info("Loading FashionCLIP model (patrickjohncyh/fashion-clip)…")
    try:
        from transformers import CLIPModel, CLIPProcessor  # type: ignore[import-untyped]

        _model = CLIPModel.from_pretrained("patrickjohncyh/fashion-clip")
        _processor = CLIPProcessor.from_pretrained("patrickjohncyh/fashion-clip")
        _model.eval()
        logger.info("FashionCLIP model loaded successfully.")
    except Exception:
        logger.exception("Failed to load FashionCLIP model.")
        raise


def _zero_shot_classify(
    image: Image.Image,
    candidate_labels: list[str],
) -> list[tuple[str, float]]:
    """
    Run zero-shot CLIP classification on an image against candidate text labels.

    Returns a list of (label, probability) tuples sorted descending by score.
    """
    import torch  # type: ignore[import-untyped]

    assert _model is not None and _processor is not None

    text_inputs = [f"a photo of {label.lower()} clothing" for label in candidate_labels]
    inputs = _processor(
        text=text_inputs,
        images=image,
        return_tensors="pt",
        padding=True,
    )

    with torch.no_grad():
        outputs = _model(**inputs)

    logits_per_image = outputs.logits_per_image  # shape: [1, num_labels]
    probs = logits_per_image.softmax(dim=1).squeeze(0)  # shape: [num_labels]

    scored: list[tuple[str, float]] = [
        (label, float(prob))
        for label, prob in zip(candidate_labels, probs)
    ]
    scored.sort(key=lambda x: x[1], reverse=True)
    return scored


def classify_garment(image_bytes: bytes) -> dict[str, Any]:
    """
    Classify a garment image using FashionCLIP zero-shot inference.

    Returns a dict with:
        - category: str | None — top category if confidence >= threshold, else None
        - category_confidence: float — raw confidence of the top category match
        - occasions: list[str] | None — occasions above threshold, else None
        - occasion_confidences: list[float] — raw confidences for returned occasions

    If the model isn't available or inference fails, returns all-None gracefully.
    """
    from django.conf import settings

    threshold: float = getattr(settings, "FASHIONCLIP_CONFIDENCE_THRESHOLD", 0.4)

    result: dict[str, Any] = {
        "category": None,
        "category_confidence": 0.0,
        "occasions": None,
        "occasion_confidences": [],
    }

    try:
        _ensure_model_loaded()

        image = Image.open(io.BytesIO(image_bytes)).convert("RGB")

        # --- Category classification ---
        category_scores = _zero_shot_classify(image, CATEGORY_LABELS)
        top_category, top_cat_conf = category_scores[0]

        result["category_confidence"] = top_cat_conf
        if top_cat_conf >= threshold:
            result["category"] = top_category.lower()  # match model Category.choices values

        # --- Occasion classification ---
        occasion_scores = _zero_shot_classify(image, OCCASION_LABELS)
        passing_occasions: list[str] = []
        passing_confidences: list[float] = []
        for label, conf in occasion_scores:
            if conf >= threshold:
                passing_occasions.append(label)
                passing_confidences.append(conf)

        if passing_occasions:
            result["occasions"] = passing_occasions
            result["occasion_confidences"] = passing_confidences

    except Exception:
        logger.exception("FashionCLIP classification failed — returning empty suggestions.")

    return result
