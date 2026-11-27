import sys
import os

sys.path.insert(0, os.path.abspath("backend"))

from app.services.scene.translator import translate_scene_to_hindi

test_cases = [
    ("A person pointing at another person.", "A person pointing at another person."),
    ("A dog sitting next to a bicycle.", "A dog sitting next to a bicycle."),
    ("A group of people walking around a bus.", "A group of people walking around a bus."),
    ("A bird standing near a lake.", "A bird standing near a lake."),
    ("The image appears to show a person pointing at another person.", "With prefix: A person pointing at another person."),
    ("The image appears to show a dog sitting next to a bicycle.", "With prefix: A dog sitting next to a bicycle."),
    ("The image appears to show a group of people walking around a bus.", "With prefix: A group of people walking around a bus."),
    ("The image appears to show a bird standing near a lake.", "With prefix: A bird standing near a lake."),
    ("Some unsupported sentence with xyz terms.", "Unsupported fallback check")
]

for text, label in test_cases:
    res = translate_scene_to_hindi(text)
    print(f"[{label}]")
    print(f"  Input:  {text}")
    print(f"  Output: {res}\n")
