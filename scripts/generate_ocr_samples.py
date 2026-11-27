"""Generate synthetic test images with ground-truth text for OCR evaluation.
Includes clean printed text, multi-font sizes, low lighting, rotation, blur/noise, and Hindi text.
"""

import os
import json
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUTPUT_DIR = "tests/data/ocr"
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Dataset specifications with ground truth
DATASET = [
    {
        "id": "sample_1_eng_clean",
        "description": "Standard printed English clean document text",
        "language": "eng",
        "ground_truth": "SAARTHI is an assistive platform\ndesigned to empower people with\nvisual, hearing, and speech needs.",
        "font_size": 28,
        "bg_color": (255, 255, 255),
        "text_color": (0, 0, 0),
        "rotation": 0,
        "blur": 0,
    },
    {
        "id": "sample_2_eng_multifont",
        "description": "Printed English text with header and varying font sizes",
        "language": "eng",
        "ground_truth": "Emergency Medical Notice\nPatient requires immediate attention.\nBlood Group: O Positive.\nAllergies: Penicillin.",
        "font_size": 24,
        "bg_color": (255, 255, 255),
        "text_color": (20, 20, 20),
        "rotation": 0,
        "blur": 0,
    },
    {
        "id": "sample_3_eng_low_light",
        "description": "English text under low lighting with reduced contrast",
        "language": "eng",
        "ground_truth": "Caution: Wet Floor.\nPlease walk carefully\nand use handrails.",
        "font_size": 26,
        "bg_color": (110, 105, 95),  # Dim background
        "text_color": (50, 48, 45),   # Low contrast dark text
        "rotation": 0,
        "blur": 0,
    },
    {
        "id": "sample_4_eng_rotated",
        "description": "English text slightly rotated by 5 degrees",
        "language": "eng",
        "ground_truth": "Pharmacy Prescription:\nTake one tablet daily after meals.",
        "font_size": 26,
        "bg_color": (250, 250, 250),
        "text_color": (0, 0, 0),
        "rotation": 5,
        "blur": 0,
    },
    {
        "id": "sample_5_eng_blur_noise",
        "description": "English text with moderate blur and noise",
        "language": "eng",
        "ground_truth": "Departure Gate B14.\nFlight boarding starts\nin twenty minutes.",
        "font_size": 26,
        "bg_color": (245, 245, 245),
        "text_color": (15, 15, 15),
        "rotation": 0,
        "blur": 1.1,
    },
    {
        "id": "sample_6_hin_clean",
        "description": "Printed Hindi Devanagari text",
        "language": "hin",
        "ground_truth": "सारथी एक सहायक प्रणाली है।",
        "font_size": 36,
        "bg_color": (255, 255, 255),
        "text_color": (0, 0, 0),
        "rotation": 0,
        "blur": 0,
    },
]

FONT_PATH_ENG = "C:/Windows/Fonts/arial.ttf"
FONT_PATH_HIN = "C:/Windows/Fonts/Nirmala.ttc"

for item in DATASET:
    if item["language"] == "hin":
        try:
            font = ImageFont.truetype(FONT_PATH_HIN, item["font_size"], index=0)
        except Exception:
            font = ImageFont.load_default()
    else:
        try:
            font = ImageFont.truetype(FONT_PATH_ENG, item["font_size"])
        except Exception:
            font = ImageFont.load_default()

    img = Image.new("RGB", (1000, 360), color=item["bg_color"])
    draw = ImageDraw.Draw(img)

    text = item["ground_truth"]
    draw.text((50, 50), text, fill=item["text_color"], font=font, spacing=12)

    # Apply blur if specified
    if item["blur"] > 0:
        img = img.filter(ImageFilter.GaussianBlur(item["blur"]))

    # Apply rotation if specified
    if item["rotation"] != 0:
        img = img.rotate(item["rotation"], expand=False, fillcolor=item["bg_color"])

    image_path = os.path.join(OUTPUT_DIR, f"{item['id']}.png")
    img.save(image_path, "PNG")
    item["image_path"] = image_path

# Save dataset manifest
manifest_path = os.path.join(OUTPUT_DIR, "manifest.json")
with open(manifest_path, "w", encoding="utf-8") as f:
    json.dump(DATASET, f, indent=2, ensure_ascii=False)

print(f"Generated {len(DATASET)} updated evaluation images in {OUTPUT_DIR}")
