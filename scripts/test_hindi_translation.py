import sys
import os
import re

sys.path.insert(0, os.path.abspath("backend"))

from app.services.scene.translator import translate_scene_to_hindi

samples = [
    "The image appears to show a group of people walking around a bus.",
    "The image appears to show a dog sitting on the porch next to a bike.",
    "The image appears to show a group of horses grazing in a field.",
    "The image appears to show soccer player and football player during the match.",
    "The image appears to show a bird standing on the shore of a lake.",
    "The image appears to show an indoor room. A person is sitting near the center, with a table on the right and a chair in the background."
]

for s in samples:
    hi = translate_scene_to_hindi(s)
    leakage = re.findall(r'[a-zA-Z]+', hi)
    print(f"EN: {s}")
    print(f"HI: {hi}")
    print(f"Leakage: {leakage}\n")
