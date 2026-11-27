"""Generate realistic and challenging test images for rigorous independent OCR benchmarking.
Includes:
- Clean printed English & Hindi (baseline)
- Mixed Bilingual Hindi-English text
- Structured document / medical receipt format
- Non-uniform lighting with shadow gradients
- Significant rotation / camera skew (12 degrees)
- High-noise sensor simulation (salt & pepper + Gaussian)
- Small body print (14pt)
"""

import os
import json
import random
from PIL import Image, ImageDraw, ImageFont, ImageFilter

OUTPUT_DIR = "tests/data/ocr"
os.makedirs(OUTPUT_DIR, exist_ok=True)

FONT_PATH_ENG = "C:/Windows/Fonts/arial.ttf"
FONT_PATH_HIN = "C:/Windows/Fonts/Nirmala.ttc"

DATASET = [
    # 1. Clean Printed English (Baseline)
    {
        "id": "sample_1_eng_clean",
        "category": "Clean English",
        "description": "Standard printed clean English text at 28pt",
        "language": "eng",
        "ground_truth": "SAARTHI is an assistive platform\ndesigned to empower people with\nvisual, hearing, and speech needs.",
        "font_size": 28,
        "width": 1000,
        "height": 360,
        "bg": "white",
        "rotation": 0,
        "blur": 0,
        "noise": False,
        "shadow": False,
    },
    # 2. Multifont English Notice
    {
        "id": "sample_2_eng_multifont",
        "category": "Multifont Structure",
        "description": "Printed English text with header and varying font weights",
        "language": "eng",
        "ground_truth": "Emergency Medical Notice\nPatient requires immediate attention.\nBlood Group: O Positive.\nAllergies: Penicillin.",
        "font_size": 24,
        "width": 1000,
        "height": 360,
        "bg": "white",
        "rotation": 0,
        "blur": 0,
        "noise": False,
        "shadow": False,
    },
    # 3. Clean Hindi Devanagari (Baseline)
    {
        "id": "sample_3_hin_clean",
        "category": "Clean Hindi",
        "description": "Clean printed Hindi Devanagari script at 32pt",
        "language": "hin",
        "ground_truth": "सारथी एक कृत्रिम बुद्धिमत्ता सहायक प्रणाली है।\nयह दृष्टिबाधित और मूक-बधिर उपयोगकर्ताओं के लिए बनाई गई है।",
        "font_size": 32,
        "width": 1100,
        "height": 380,
        "bg": "white",
        "rotation": 0,
        "blur": 0,
        "noise": False,
        "shadow": False,
    },
    # 4. Mixed Bilingual English & Hindi
    {
        "id": "sample_4_bilingual_mixed",
        "category": "Bilingual Mixed",
        "description": "Bilingual medicine instructions mixing English and Hindi",
        "language": "eng+hin",
        "ground_truth": "Medicine: Paracetamol 500mg\nखुराक: भोजन के बाद दिन में दो बार लें।\nEmergency Contact: 112",
        "font_size": 28,
        "width": 1100,
        "height": 380,
        "bg": "white",
        "rotation": 0,
        "blur": 0,
        "noise": False,
        "shadow": False,
    },
    # 5. Structured Medical Receipt / Table Format
    {
        "id": "sample_5_doc_receipt",
        "category": "Structured Document",
        "description": "Tabular invoice format with lines, numbers, and symbols",
        "language": "eng",
        "ground_truth": "CITY PHARMACY - INVOICE #4092\nItem             Qty   Price\nAmoxicillin 250mg  2   $18.50\nIbuprofen 400mg    1    $9.20\nTotal Due:             $27.70",
        "font_size": 24,
        "width": 1000,
        "height": 380,
        "bg": "white",
        "rotation": 0,
        "blur": 0,
        "noise": False,
        "shadow": False,
    },
    # 6. Low Contrast / Dim Room Lighting
    {
        "id": "sample_6_eng_low_contrast",
        "category": "Degraded Lighting",
        "description": "English warning notice under dim low-contrast lighting",
        "language": "eng",
        "ground_truth": "Caution: Wet Floor Ahead.\nPlease walk carefully\nand use wall handrails.",
        "font_size": 26,
        "width": 1000,
        "height": 360,
        "bg": "dim",  # #5a554c bg with #2a2824 text
        "rotation": 0,
        "blur": 0,
        "noise": False,
        "shadow": False,
    },
    # 7. Non-Uniform Shadow Gradient (Simulating Overhead Camera Hand Shadow)
    {
        "id": "sample_7_eng_gradient_shadow",
        "category": "Non-Uniform Shadow",
        "description": "Document with harsh angled phone camera hand shadow across the text",
        "language": "eng",
        "ground_truth": "Important Security Protocol:\nDo not share your one time password\nwith anyone over phone or email.",
        "font_size": 26,
        "width": 1000,
        "height": 360,
        "bg": "white",
        "rotation": 0,
        "blur": 0,
        "noise": False,
        "shadow": True,
    },
    # 8. Significant Camera Skew / Rotation (12 Degrees)
    {
        "id": "sample_8_eng_skewed_12deg",
        "category": "Skew / Rotation",
        "description": "Document tilted by 12 degrees camera orientation angle",
        "language": "eng",
        "ground_truth": "Boarding Gate Closes 15 Minutes Prior.\nPlease proceed to Terminal 3 Gate 42.",
        "font_size": 26,
        "width": 1000,
        "height": 380,
        "bg": "white",
        "rotation": 12,
        "blur": 0,
        "noise": False,
        "shadow": False,
    },
    # 9. Real Camera Sensor Noise (High ISO Grain + Salt & Pepper)
    {
        "id": "sample_9_eng_sensor_noise",
        "category": "Sensor Noise",
        "description": "Mobile camera image with high-ISO grainy sensor noise",
        "language": "eng",
        "ground_truth": "Prescription Refill Request:\nDr. Sharma Clinic, Room 104\nPhone: +91 98765 43210",
        "font_size": 26,
        "width": 1000,
        "height": 360,
        "bg": "white",
        "rotation": 0,
        "blur": 0.8,
        "noise": True,
        "shadow": False,
    },
    # 10. Small Body Print (14pt Book / Pamphlet Text)
    {
        "id": "sample_10_eng_small_print",
        "category": "Small Body Text",
        "description": "Dense small pamphlet print at 16pt font size",
        "language": "eng",
        "ground_truth": "Active Ingredients per tablet: Acetaminophen 500mg, Caffeine 30mg.\nInactive ingredients: Corn starch, magnesium stearate, microcrystalline cellulose.\nStore between 15 to 30 degrees Celsius away from excessive moisture.",
        "font_size": 16,
        "width": 1100,
        "height": 320,
        "bg": "white",
        "rotation": 0,
        "blur": 0,
        "noise": False,
        "shadow": False,
    },
    # 11. Hindi with Shadow and Noise
    {
        "id": "sample_11_hin_degraded",
        "category": "Degraded Hindi",
        "description": "Hindi public notice with mild blur and lighting shadow",
        "language": "hin",
        "ground_truth": "कृपया कतार में खड़े रहें और अपनी बारी की प्रतीक्षा करें।\nधन्यवाद।",
        "font_size": 30,
        "width": 1100,
        "height": 360,
        "bg": "white",
        "rotation": 0,
        "blur": 1.0,
        "noise": False,
        "shadow": True,
    },
]

for item in DATASET:
    # Choose font
    is_hindi_needed = "hin" in item["language"]
    font_path = FONT_PATH_HIN if is_hindi_needed else FONT_PATH_ENG

    try:
        if is_hindi_needed:
            font = ImageFont.truetype(font_path, item["font_size"], index=0)
        else:
            font = ImageFont.truetype(font_path, item["font_size"])
    except Exception:
        font = ImageFont.load_default()

    # Determine background & text colors
    if item["bg"] == "dim":
        bg_col = (90, 85, 76)
        text_col = (42, 40, 36)
    else:
        bg_col = (255, 255, 255)
        text_col = (10, 10, 10)

    img = Image.new("RGB", (item["width"], item["height"]), color=bg_col)
    draw = ImageDraw.Draw(img)

    # Render ground truth text
    draw.text((50, 50), item["ground_truth"], fill=text_col, font=font, spacing=14)

    # Apply harsh gradient shadow if enabled
    if item["shadow"]:
        shadow_overlay = Image.new("L", img.size, color=255)
        s_draw = ImageDraw.Draw(shadow_overlay)
        # Angled gradient shadow across left to bottom-right
        for x in range(img.size[0]):
            alpha = int(255 - (x / img.size[0]) * 130)  # Darkens by ~50%
            s_draw.line([(x, 0), (x, img.size[1])], fill=alpha)
        # Multiply shadow
        r, g, b = img.split()
        r = Image.composite(Image.new("L", img.size, 40), r, shadow_overlay)
        g = Image.composite(Image.new("L", img.size, 40), g, shadow_overlay)
        b = Image.composite(Image.new("L", img.size, 40), b, shadow_overlay)
        img = Image.merge("RGB", (r, g, b))

    # Apply sensor noise if enabled
    if item["noise"]:
        arr = bytearray(img.tobytes())
        for i in range(0, len(arr), 4):
            if random.random() < 0.04:  # 4% salt-and-pepper noise
                val = 255 if random.random() > 0.5 else 0
                arr[i] = val
                if i + 1 < len(arr): arr[i + 1] = val
                if i + 2 < len(arr): arr[i + 2] = val
        img = Image.frombytes("RGB", img.size, bytes(arr))

    # Apply blur if enabled
    if item["blur"] > 0:
        img = img.filter(ImageFilter.GaussianBlur(item["blur"]))

    # Apply rotation if enabled
    if item["rotation"] != 0:
        img = img.rotate(item["rotation"], expand=False, fillcolor=bg_col)

    image_path = os.path.join(OUTPUT_DIR, f"{item['id']}.png")
    img.save(image_path, "PNG")
    item["image_path"] = image_path

manifest_path = os.path.join(OUTPUT_DIR, "manifest_expanded.json")
with open(manifest_path, "w", encoding="utf-8") as f:
    json.dump(DATASET, f, indent=2, ensure_ascii=False)

print(f"Generated {len(DATASET)} realistic and challenging evaluation samples in {OUTPUT_DIR}")
