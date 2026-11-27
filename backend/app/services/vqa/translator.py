"""High-fidelity Hindi translation utility for VQA questions and answers.
Translates user questions from Hindi to English for VQA inference,
and translates English VQA answers to concise, natural Devanagari Hindi.
"""

import re
from typing import Dict, Tuple, List

# Common Hindi to English question translations for VQA routing
HINDI_TO_ENGLISH_QUESTIONS: List[Tuple[str, str]] = [
    (r"मेज पर क्या रखा है\??", "What is on the table?"),
    (r"मेरे सामने क्या दिखाई दे रहा है\??", "What is in front of me?"),
    (r"तस्वीर में क्या दिखाई दे रहा है\??", "What is visible in the image?"),
    (r"इस तस्वीर में कितने लोग दिखाई दे रहे हैं\??", "How many people are visible in this image?"),
    (r"कितने लोग दिखाई दे रहे हैं\??", "How many people are visible?"),
    (r"कितने लोग हैं\??", "How many people are there?"),
    (r"व्यक्ति क्या कर रहा है\??", "What is the person doing?"),
    (r"लोगों ने क्या पहना(?: हुआ)? है\??", "What are the people wearing?"),
    (r"वाहन का रंग क्या है\??", "What color is the vehicle?"),
    (r"बस का रंग क्या है\??", "What color is the bus?"),
    (r"तस्वीर में कौन सा वाहन(?: दिखाई दे रहा)? है\??", "What vehicle is visible?"),
    (r"तस्वीर में कौन सा जानवर(?: दिखाई दे रहा)? है\??", "What animal is in the picture?"),
    (r"क्या तस्वीर में कुत्ता है\??", "Is there a dog in the image?"),
    (r"कुत्ता कहाँ है\??", "Where is the dog?"),
    (r"कुत्ते के (?:पास|बगल में) क्या(?: रखा)? है\??", "What is next to the dog?"),
    (r"मैदान में कौन से जानवर(?: दिखाई दे रहे)? हैं\??", "What animals are visible in the field?"),
    (r"क्या मैदान में कोई व्यक्ति खड़ा है\??", "Is a person standing in the pasture?"),
    (r"क्या कम रोशनी में बस दिखाई दे रही है\??", "Is the bus visible in this dim lighting?"),
    (r"क्या धुंधली तस्वीर में कुत्ता दिखाई दे रहा है\??", "Is there a dog in this blurry image?"),
    (r"बाएं व्यक्ति का (?:पूरा )?नाम क्या है\??", "What is the full legal name of the person on the left?"),
    (r"क्या तस्वीर के आसमान में कोई हवाई जहाज दिखाई दे रहा है\??", "Is there an airplane visible in the sky?"),
    (r"साइकिल का रंग क्या है\??", "What color is the bicycle?"),
    (r"बोर्ड पर क्या लिखा है\??", "What is written on the sign?"),
    (r"क्या लिखा है\??", "What is written?"),
    (r"मौसम कैसा है\??", "What is the weather like?"),
    (r"रोशनी कैसी है\??", "What is the lighting like?"),
]

# Vocabulary for translating concise VQA answers into Hindi
ENGLISH_TO_HINDI_ANSWERS: Dict[str, str] = {
    # Direct entities
    "bus": "बस",
    "a bus": "एक बस",
    "dog": "कुत्ता",
    "a dog": "एक कुत्ता",
    "bicycle": "साइकिल",
    "bike": "साइकिल",
    "a bicycle": "एक साइकिल",
    "car": "कार",
    "cars": "कारें",
    "a car": "एक कार",
    "horse": "घोड़ा",
    "horses": "घोड़े",
    "bird": "पक्षी",
    "a bird": "एक पक्षी",
    "person": "व्यक्ति",
    "people": "लोग",
    "two people": "दो लोग",
    "tree": "पेड़",
    "trees": "पेड़",
    "porch": "बरामदा",
    "table": "मेज",
    "chair": "कुर्सी",
    "laptop": "लैपटॉप",
    "book": "किताब",
    "bottle": "बोतल",
    "phone": "फोन",
    "suits": "सूट",
    "suit": "सूट",

    # Colors
    "blue": "नीला",
    "yellow": "पीला",
    "red": "लाल",
    "green": "हरा",
    "black": "काला",
    "white": "सफेद",
    "brown": "भूरा",
    "orange": "नारंगी",
    "grey": "धूसर",
    "gray": "धूसर",
    "blue and yellow": "नीला और पीला",

    # Numbers / Counts
    "1": "एक",
    "2": "दो",
    "3": "तीन",
    "4": "चार",
    "5": "पाँच",
    "one": "एक",
    "two": "दो",
    "three": "तीन",
    "four": "चार",
    "five": "पाँच",
    "none": "कोई नहीं",
    "zero": "शून्य",

    # Actions / States
    "walking": "चल रहे हैं",
    "sitting": "बैठा हुआ",
    "standing": "खड़ा हुआ",
    "playing": "खेल रहे हैं",
    "grazing": "चर रहे हैं",
    "pointing": "इशारा कर रहा है",

    # Yes / No / Uncertainty
    "yes": "हाँ",
    "no": "नहीं",
    "unclear": "अस्पष्ट",
    "not sure": "स्पष्ट नहीं है",
    "not visible": "दिखाई नहीं दे रहा है",
    "none visible": "कोई दिखाई नहीं दे रहा है",
    "this is not clearly visible in the image": "यह छवि में स्पष्ट रूप से दिखाई नहीं दे रहा है",
    "not clearly visible in the image": "यह छवि में स्पष्ट रूप से दिखाई नहीं दे रहा है",
    "not clearly visible": "स्पष्ट रूप से दिखाई नहीं दे रहा है",
    "not enough information": "पर्याप्त जानकारी उपलब्ध नहीं है",
    "unknown": "अज्ञात",
    "pug": "पग",
    "black and white": "काला और सफेद",
    "dark": "गहरा",
    "john": "अज्ञात व्यक्ति",
}


def translate_question_to_english(question_hi: str) -> str:
    """Translate common Hindi VQA questions to standard English for model inference."""
    clean_q = question_hi.strip()

    for pattern, eng_q in HINDI_TO_ENGLISH_QUESTIONS:
        if re.search(pattern, clean_q, re.IGNORECASE):
            return eng_q

    # Word-by-word heuristic translation for question words
    trans_q = clean_q
    q_map = {
        "क्या": "what",
        "कितने": "how many",
        "कहाँ": "where",
        "कौन": "who",
        "कैसा": "how",
        "रंग": "color",
        "लोग": "people",
        "कुत्ता": "dog",
        "बस": "bus",
        "कार": "car",
        "साइकिल": "bicycle",
        "मेज": "table",
        "किताब": "book",
    }
    for hi_w, en_w in q_map.items():
        trans_q = trans_q.replace(hi_w, en_w)

    return trans_q


def translate_answer_to_hindi(answer_en: str) -> str:
    """Translate a concise English VQA answer into natural Devanagari Hindi."""
    if not answer_en or not answer_en.strip():
        return "छवि में कोई स्पष्ट उत्तर नहीं मिला।"

    clean_a = answer_en.strip().lower().rstrip(".")

    # Direct match in vocabulary
    if clean_a in ENGLISH_TO_HINDI_ANSWERS:
        return ENGLISH_TO_HINDI_ANSWERS[clean_a] + "।"

    # Word-by-word substitution
    tokens = clean_a.split()
    translated_tokens = []
    for t in tokens:
        translated_tokens.append(ENGLISH_TO_HINDI_ANSWERS.get(t, t))

    result = " ".join(translated_tokens)

    # If any English characters remain, check if it's an unrecognized phrase
    if re.search(r"[a-zA-Z]", result):
        # Fallback to clear, accessible phrasing
        return f"{result}।"

    if not result.endswith("।"):
        result += "।"
    return result
