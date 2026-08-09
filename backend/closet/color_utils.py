import io
import colorsys
from typing import Tuple, List, Optional
import numpy as np
from skimage import color
from colorthief import ColorThief
from PIL import Image

# Expanded fashion-relevant palette (64 named colors)
FASHION_COLOR_PALETTE = {
    # Neutrals & Monochrome
    'Black': (18, 18, 18),
    'Charcoal': (54, 69, 79),
    'Slate': (112, 128, 144),
    'Grey': (142, 142, 147),
    'Silver': (192, 192, 192),
    'Off-White': (245, 245, 240),
    'Ivory': (255, 255, 240),
    'White': (255, 255, 255),
    # Earth Tones & Browns
    'Beige': (225, 218, 199),
    'Sand': (210, 190, 155),
    'Khaki': (195, 176, 145),
    'Camel': (193, 154, 107),
    'Tan': (210, 180, 140),
    'Taupe': (140, 120, 105),
    'Cognac': (154, 70, 36),
    'Brown': (101, 55, 30),
    'Espresso': (48, 30, 24),
    # Blues
    'Navy': (20, 35, 65),
    'Midnight Blue': (25, 25, 112),
    'Indigo': (43, 58, 103),
    'Denim Blue': (43, 84, 126),
    'Cobalt': (0, 71, 171),
    'Royal Blue': (65, 105, 225),
    'Steel Blue': (70, 130, 180),
    'Sky Blue': (135, 206, 235),
    'Baby Blue': (180, 215, 240),
    'Teal': (0, 128, 128),
    'Cyan': (0, 168, 204),
    # Greens
    'Forest Green': (31, 81, 43),
    'Hunter Green': (20, 52, 34),
    'Emerald': (46, 139, 87),
    'Olive': (107, 114, 43),
    'Olive Drab': (85, 107, 47),
    'Army Green': (75, 83, 32),
    'Sage': (158, 174, 156),
    'Mint': (162, 222, 186),
    'Green': (34, 160, 75),
    # Reds & Warm Tones
    'Burgundy': (115, 15, 45),
    'Maroon': (90, 15, 25),
    'Wine': (114, 47, 55),
    'Ruby': (178, 34, 52),
    'Red': (215, 35, 35),
    'Crimson': (180, 20, 40),
    'Rust': (183, 65, 14),
    'Terracotta': (204, 93, 63),
    'Copper': (184, 115, 51),
    'Coral': (240, 110, 95),
    'Peach': (255, 185, 150),
    'Orange': (245, 120, 20),
    # Yellows & Golds
    'Mustard': (212, 160, 23),
    'Ochre': (204, 136, 34),
    'Gold': (212, 175, 55),
    'Yellow': (245, 210, 30),
    # Pinks & Purples
    'Blush': (235, 180, 185),
    'Rose': (225, 130, 150),
    'Dusty Rose': (195, 135, 145),
    'Mauve': (160, 120, 145),
    'Pink': (240, 120, 170),
    'Fuchsia': (200, 40, 140),
    'Plum': (95, 45, 85),
    'Eggplant': (65, 30, 60),
    'Purple': (130, 60, 170),
    'Lavender': (190, 170, 215),
    'Lilac': (195, 155, 205),
}

# Alias for backwards compatibility
CANONICAL_COLORS = FASHION_COLOR_PALETTE

# Precompute CIELAB values for all palette colors once at module load
_PALETTE_NAMES: List[str] = list(FASHION_COLOR_PALETTE.keys())
_PALETTE_RGB_ARRAY: np.ndarray = (
    np.array([FASHION_COLOR_PALETTE[name] for name in _PALETTE_NAMES], dtype=np.uint8).reshape(-1, 1, 3)
    / 255.0
)
_PALETTE_LAB_ARRAY: np.ndarray = color.rgb2lab(_PALETTE_RGB_ARRAY)


def rgb_to_hex(rgb: Tuple[int, int, int]) -> str:
    """Converts RGB tuple (0-255) to hex string #RRGGBB."""
    return f"#{rgb[0]:02x}{rgb[1]:02x}{rgb[2]:02x}"


def find_nearest_color_name(rgb: Tuple[int, int, int]) -> str:
    """
    Finds the closest canonical fashion color name using CIEDE2000 distance
    in CIELAB color space (via scikit-image).

    CIEDE2000 accounts for human perceptual non-linearities, avoiding the
    systematic grey/navy bias of raw Euclidean RGB or HSV distance for muted
    and desaturated tones (e.g. olive, camel, mustard, sage, burgundy).
    """
    # Normalize RGB to [0.0, 1.0] and convert to CIELAB (1, 1, 3)
    query_rgb = np.array([[rgb]], dtype=np.uint8) / 255.0
    query_lab = color.rgb2lab(query_rgb)

    # Compute CIEDE2000 perceptual color difference against all palette items
    # query_lab is (1, 1, 3), _PALETTE_LAB_ARRAY is (N, 1, 3)
    delta_e_values = color.deltaE_ciede2000(query_lab, _PALETTE_LAB_ARRAY)
    best_match_idx = int(np.argmin(delta_e_values))

    return _PALETTE_NAMES[best_match_idx]


def select_best_swatch(
    palette: Optional[List[Tuple[int, int, int]]],
    dominant: Tuple[int, int, int],
) -> Tuple[int, int, int]:
    """
    Selects the best-lit, most saturated swatch from colorthief candidate swatches.
    Rejects underexposed shadow pixels (V < 0.12) and blown-out glare (V > 0.96 with low S).
    Falls back to dominant color if no candidate swatch outperforms.
    """
    if not palette:
        return dominant

    best_swatch: Optional[Tuple[int, int, int]] = None
    best_score: float = -1.0

    for rgb in palette:
        r, g, b = [x / 255.0 for x in rgb]
        h, s, v = colorsys.rgb_to_hsv(r, g, b)

        # Discard extreme shadow artifacts or pure blown-out highlights
        if v < 0.12 or (v > 0.96 and s < 0.08):
            continue

        # Score balances high saturation with well-lit mid-tones (V around 0.35 - 0.80)
        lighting_factor = 1.0 - (abs(v - 0.55) ** 1.5)
        score = (s * 1.5) + (lighting_factor * 0.5)

        if score > best_score:
            best_score = score
            best_swatch = rgb

    # If a well-lit candidate with sufficient chromaticity was found, return it
    if best_swatch is not None and best_score > 0.15:
        return best_swatch

    return dominant


def extract_dominant_color_from_image(image_bytes: bytes) -> Tuple[str, str]:
    """
    Extracts dominant color hex and canonical fashion color name.
    Uses ColorThief with multi-swatch palette candidate extraction and
    CIEDE2000 perceptual matching in CIELAB space.

    Returns (hex_code, color_name).
    """
    # Open image with Pillow to handle RGBA transparent background from rembg
    img = Image.open(io.BytesIO(image_bytes))

    if img.mode in ('RGBA', 'LA') or (img.mode == 'P' and 'transparency' in img.info):
        # Flatten transparent background over white to isolate garment pixels
        bg = Image.new('RGB', img.size, (255, 255, 255))
        if img.mode != 'RGBA':
            img = img.convert('RGBA')
        bg.paste(img, mask=img.split()[3])
        buffer = io.BytesIO()
        bg.save(buffer, format='JPEG')
        buffer.seek(0)
        color_thief = ColorThief(buffer)
    else:
        buffer = io.BytesIO(image_bytes)
        color_thief = ColorThief(buffer)

    # 1. Primary dominant swatch
    dominant_rgb = color_thief.get_color(quality=1)

    # 2. Multi-swatch candidate palette to avoid shadows/glare skewing
    try:
        candidate_palette = color_thief.get_palette(color_count=6, quality=1)
    except Exception:
        candidate_palette = None

    selected_rgb = select_best_swatch(candidate_palette, dominant_rgb)

    hex_code = rgb_to_hex(selected_rgb)
    color_name = find_nearest_color_name(selected_rgb)

    return hex_code, color_name
