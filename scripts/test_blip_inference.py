import os
import time
from PIL import Image
import torch
from transformers import BlipProcessor, BlipForConditionalGeneration

def test_blip():
    print("Loading BLIP model...")
    t0 = time.perf_counter()
    processor = BlipProcessor.from_pretrained("Salesforce/blip-image-captioning-base", local_files_only=True)
    model = BlipForConditionalGeneration.from_pretrained("Salesforce/blip-image-captioning-base", local_files_only=True)
    model.eval()
    print(f"Loaded BLIP model in {(time.perf_counter() - t0):.2f}s")

    test_images = [
        ("Bus", "tests/data/detector/std_bus.jpg"),
        ("Dog", "tests/data/detector/std_dog.jpg"),
        ("Horses", "tests/data/detector/std_horses.jpg"),
        ("Zidane", "tests/data/detector/std_zidane.jpg"),
        ("Eagle", "eagle.jpg")
    ]

    for label, img_path in test_images:
        if not os.path.exists(img_path):
            print(f"Skipping {img_path} (not found)")
            continue
        img = Image.open(img_path).convert("RGB")
        t_start = time.perf_counter()
        inputs = processor(img, return_tensors="pt")
        with torch.no_grad():
            out = model.generate(**inputs, max_new_tokens=40)
        caption = processor.decode(out[0], skip_special_tokens=True)
        latency = (time.perf_counter() - t_start) * 1000
        print(f"[{label}] ({img_path}):")
        print(f"  Caption: \"{caption}\"")
        print(f"  Latency: {latency:.1f}ms\n")

if __name__ == "__main__":
    test_blip()
