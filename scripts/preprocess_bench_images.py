"""Preprocess test images into letterboxed 640x640 Float32 planar tensors for ONNX Web inference.
Matches ImageLetterboxer in frontend/src/core/detector/letterbox.ts.
Pure Python standard library implementation (no numpy dependency).
"""

import os
import json
import array
from PIL import Image

INPUT_DIR = "tests/data/detector"
OUTPUT_DIR = "tests/data/detector/tensors"
os.makedirs(OUTPUT_DIR, exist_ok=True)

manifest_file = os.path.join(INPUT_DIR, "manifest.json")
with open(manifest_file, "r", encoding="utf-8") as f:
    manifest = json.load(f)

tensor_metadata = []

for item in manifest:
    img_path = os.path.join(INPUT_DIR, item["filename"])
    img = Image.open(img_path).convert("RGB")
    orig_w, orig_h = img.size

    # Compute letterboxing scale and padding for 640x640
    target_size = 640
    scale = min(target_size / orig_w, target_size / orig_h)
    new_w = int(round(orig_w * scale))
    new_h = int(round(orig_h * scale))

    resized_img = img.resize((new_w, new_h), Image.Resampling.BILINEAR)

    pad_x = (target_size - new_w) / 2.0
    pad_y = (target_size - new_h) / 2.0

    # Create padded canvas with color 114
    canvas = Image.new("RGB", (target_size, target_size), (114, 114, 114))
    canvas.paste(resized_img, (int(pad_x), int(pad_y)))

    # Get raw interleaved RGB bytes (640 * 640 * 3)
    raw_bytes = canvas.tobytes()

    # Separate into planar channels (R, then G, then B)
    r_channel = [b / 255.0 for b in raw_bytes[0::3]]
    g_channel = [b / 255.0 for b in raw_bytes[1::3]]
    b_channel = [b / 255.0 for b in raw_bytes[2::3]]

    # Combined planar buffer [1, 3, 640, 640]
    planar_floats = array.array("f", r_channel + g_channel + b_channel)

    # Save as raw float32 binary file
    bin_filename = f"{item['id']}.bin"
    bin_path = os.path.join(OUTPUT_DIR, bin_filename)
    with open(bin_path, "wb") as bf:
        planar_floats.tofile(bf)

    tensor_metadata.append({
        **item,
        "bin_path": bin_path,
        "scale": scale,
        "pad_x": pad_x,
        "pad_y": pad_y,
        "original_width": orig_w,
        "original_height": orig_h,
    })

meta_path = os.path.join(OUTPUT_DIR, "tensor_manifest.json")
with open(meta_path, "w", encoding="utf-8") as f:
    json.dump(tensor_metadata, f, indent=2)

print(f"Preprocessed {len(tensor_metadata)} images into 640x640 Float32 planar tensors.")
