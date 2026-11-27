import os
import time
from PIL import Image
import torch
from transformers import BlipProcessor, BlipForQuestionAnswering

model_id = "Salesforce/blip-vqa-base"
print(f"Loading {model_id} with local_files_only=True...")
t0 = time.perf_counter()

processor = BlipProcessor.from_pretrained(model_id, local_files_only=True)
model = BlipForQuestionAnswering.from_pretrained(model_id, local_files_only=True)
model.eval()

load_time = time.perf_counter() - t0
print(f"Model loaded offline in {load_time:.2f}s!")

# Test inferences on standard images
tests = [
    ("tests/data/detector/std_bus.jpg", "What is behind the people?", "bus"),
    ("tests/data/detector/std_bus.jpg", "What color is the bus?", "blue and yellow"),
    ("tests/data/detector/std_dog.jpg", "What animal is in the picture?", "dog"),
    ("tests/data/detector/std_dog.jpg", "What is next to the dog?", "bicycle"),
    ("tests/data/detector/std_zidane.jpg", "How many people are visible?", "2"),
    ("tests/data/detector/std_zidane.jpg", "What are the people wearing?", "suits")
]

for img_path, question, expected in tests:
    if not os.path.exists(img_path):
        continue
    img = Image.open(img_path).convert("RGB")
    t_start = time.perf_counter()
    inputs = processor(img, question, return_tensors="pt")
    with torch.no_grad():
        out = model.generate(**inputs, max_new_tokens=20)
    answer = processor.decode(out[0], skip_special_tokens=True).strip()
    latency = (time.perf_counter() - t_start) * 1000
    print(f"Q: \"{question}\"")
    print(f"A: \"{answer}\" (Expected ~\"{expected}\") | Latency: {latency:.1f}ms\n")
