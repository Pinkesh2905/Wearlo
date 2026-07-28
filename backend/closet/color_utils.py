import colorsys
from typing import Tuple
from colorthief import ColorThief
from PIL import Image
import io

CANONICAL_COLORS = {
    'Black': (0, 0, 0),
    'White': (255, 255, 255),
    'Grey': (128, 128, 128),
    'Red': (220, 38, 38),
    'Orange': (249, 115, 22),
    'Yellow': (234, 179, 8),
    'Green': (34, 197, 94),
    'Blue': (59, 130, 246),
    'Navy': (30, 58, 138),
    'Purple': (168, 85, 247),
    'Pink': (236, 72, 153),
    'Brown': (120, 53, 15),
}

def rgb_to_hex(rgb: Tuple[int, int, int]) -> str:
    """Converts RGB tuple to hex string #RRGGBB."""
    return f"#{rgb[0]:02x}{rgb[1]:02x}{rgb[2]:02x}"

def rgb_to_hsv_normalized(rgb: Tuple[int, int, int]) -> Tuple[float, float, float]:
    """Converts 0-255 RGB tuple to HSV floats in [0,1]."""
    r, g, b = [x / 255.0 for x in rgb]
    return colorsys.rgb_to_hsv(r, g, b)

def find_nearest_color_name(rgb: Tuple[int, int, int]) -> str:
    """
    Finds the closest canonical color name using HSV hue distance and brightness/saturation weighting.
    Uses Python stdlib colorsys per AGENTS.md instructions.
    """
    target_h, target_s, target_v = rgb_to_hsv_normalized(rgb)

    # Edge cases for Black, White, Grey based on value (brightness) and saturation
    if target_v < 0.15:
        return 'Black'
    if target_v > 0.85 and target_s < 0.12:
        return 'White'
    if target_s < 0.15:
        return 'Grey'

    best_match = 'Grey'
    min_distance = float('inf')

    for name, canonical_rgb in CANONICAL_COLORS.items():
        c_h, c_s, c_v = rgb_to_hsv_normalized(canonical_rgb)
        
        # Calculate circular hue difference
        hue_diff = min(abs(target_h - c_h), 1.0 - abs(target_h - c_h))
        sat_diff = abs(target_s - c_s)
        val_diff = abs(target_v - c_v)

        # Weighted distance metric
        distance = (hue_diff * 4.0) + (sat_diff * 1.5) + (val_diff * 1.0)
        
        if distance < min_distance:
            min_distance = distance
            best_match = name

    return best_match

def extract_dominant_color_from_image(image_bytes: bytes) -> Tuple[str, str]:
    """
    Extracts dominant color hex and canonical color name using colorthief and colorsys.
    Ignores fully transparent pixels if PNG.
    Returns (hex_code, color_name).
    """
    # Open image with Pillow to handle RGBA transparent background from rembg
    img = Image.open(io.BytesIO(image_bytes))
    
    if img.mode in ('RGBA', 'LA') or (img.mode == 'P' and 'transparency' in img.info):
        # Convert transparent background to RGB or filter out transparent pixels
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

    dominant_rgb = color_thief.get_color(quality=1)
    hex_code = rgb_to_hex(dominant_rgb)
    color_name = find_nearest_color_name(dominant_rgb)

    return hex_code, color_name
