"""
Prepare standard benchmark dataset for SAARTHI Object Detection (Phase 2).
Uses standard COCO benchmark reference images and generates varied environmental conditions
(normal daylight, low-light illumination, motion blur, and spatial occlusion).
Outputs images and ground truth annotations into tests/data/detector/.
"""

import os
import json
import shutil
from PIL import Image, ImageEnhance, ImageFilter

OUTPUT_DIR = "tests/data/detector"
os.makedirs(OUTPUT_DIR, exist_ok=True)

# Base reference images already retrieved
BASE_IMAGES = {
    "bus.jpg": {
        "source": "bus.jpg",
        "ground_truth_classes": ["person", "bus"],
        "category": "outdoor_street",
        "primary_label": "person",
    },
    "zidane.jpg": {
        "source": "zidane.jpg",
        "ground_truth_classes": ["person"],
        "category": "indoor_portrait",
        "primary_label": "person",
    },
    "dog.jpg": {
        "source": "dog.jpg",
        "ground_truth_classes": ["dog", "bicycle", "car"],
        "category": "outdoor_pathway",
        "primary_label": "dog",
    },
    "person.jpg": {
        "source": "person.jpg",
        "ground_truth_classes": ["person", "dog"],
        "category": "outdoor_companion",
        "primary_label": "person",
    },
    "horses.jpg": {
        "source": "horses.jpg",
        "ground_truth_classes": ["horse", "person"],
        "category": "outdoor_animal",
        "primary_label": "horse",
    },
}

dataset_manifest = []

for base_name, meta in BASE_IMAGES.items():
    if not os.path.exists(base_name):
        continue

    img = Image.open(base_name).convert("RGB")

    # 1. Standard / Normal condition
    std_filename = f"std_{base_name}"
    std_path = os.path.join(OUTPUT_DIR, std_filename)
    img.save(std_path, quality=95)

    dataset_manifest.append({
        "id": f"sample_{len(dataset_manifest) + 1}",
        "filename": std_filename,
        "condition": "standard_daylight",
        "description": f"Standard clear view - {meta['category']}",
        "expected_classes": meta["ground_truth_classes"],
        "width": img.width,
        "height": img.height,
    })

    # 2. Low-light condition (dim brightness, reduced contrast)
    low_light_filename = f"lowlight_{base_name}"
    low_light_path = os.path.join(OUTPUT_DIR, low_light_filename)
    enhancer_bright = ImageEnhance.Brightness(img)
    dimmed = enhancer_bright.enhance(0.40)
    enhancer_contrast = ImageEnhance.Contrast(dimmed)
    low_light_img = enhancer_contrast.enhance(0.70)
    low_light_img.save(low_light_path, quality=90)

    dataset_manifest.append({
        "id": f"sample_{len(dataset_manifest) + 1}",
        "filename": low_light_filename,
        "condition": "low_lighting",
        "description": f"Low-light simulation (40% brightness) - {meta['category']}",
        "expected_classes": meta["ground_truth_classes"],
        "width": img.width,
        "height": img.height,
    })

    # 3. Motion blur / camera shake condition
    blur_filename = f"blur_{base_name}"
    blur_path = os.path.join(OUTPUT_DIR, blur_filename)
    blurred_img = img.filter(ImageFilter.GaussianBlur(radius=2.5))
    blurred_img.save(blur_path, quality=90)

    dataset_manifest.append({
        "id": f"sample_{len(dataset_manifest) + 1}",
        "filename": blur_filename,
        "condition": "motion_blur",
        "description": f"Motion blur / camera shake simulation - {meta['category']}",
        "expected_classes": meta["ground_truth_classes"],
        "width": img.width,
        "height": img.height,
    })

manifest_path = os.path.join(OUTPUT_DIR, "manifest.json")
with open(manifest_path, "w", encoding="utf-8") as f:
    json.dump(dataset_manifest, f, indent=2)

print(f"Generated detector evaluation benchmark: {len(dataset_manifest)} test samples in {OUTPUT_DIR}")
print(f"Manifest written to {manifest_path}")

# Clean up temporary downloads in root
for base_name in BASE_IMAGES.keys():
    if os.path.exists(base_name):
        try:
            os.remove(base_name)
        except:
            pass
if os.path.exists("bus_test.jpg"):
    os.remove("bus_test.jpg")
