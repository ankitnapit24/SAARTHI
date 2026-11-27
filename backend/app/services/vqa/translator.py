"""High-fidelity Hindi translation utility for VQA questions and answers.

Translates user questions from Hindi to standard English for model inference,
and translates English VQA answers to concise, natural Devanagari Hindi.

Key Guarantees:
- Supported questions retain exact semantic meaning.
- Unsupported Hindi questions do not silently mutate into mangled English.
- Unsupported English answers do not silently leak raw English into Hindi text.
- Unknown translations return an honest, accessible fallback.
"""

import re
from typing import Dict, Tuple, List, Optional

# Supported Hindi question patterns mapped directly to standard English prompts
HINDI_TO_ENGLISH_QUESTIONS: List[Tuple[str, str]] = [
    # General scene questions
    (r"तस्वीर में क्या दिखाई दे रहा है\??", "What is visible in the image?"),
    (r"तस्वीर में क्या है\??", "What is in the image?"),
    (r"छवि में क्या है\??", "What is in the image?"),
    (r"मेरे सामने क्या(?: दिखाई दे रहा)? है\??", "What is in front of me?"),
    (r"यहाँ क्या है\??", "What is here?"),
    (r"मेज पर क्या रखा है\??", "What is on the table?"),
    (r"मौसम कैसा है\??", "What is the weather like?"),
    (r"रोशनी कैसी है\??", "What is the lighting like?"),

    # People and counts
    (r"इस तस्वीर में कितने लोग दिखाई दे रहे हैं\??", "How many people are visible in this image?"),
    (r"तस्वीर में कितने लोग दिखाई दे रहे हैं\??", "How many people are visible?"),
    (r"कितने लोग दिखाई दे रहे हैं\??", "How many people are visible?"),
    (r"कितने लोग हैं\??", "How many people are there?"),
    (r"तस्वीर में कितने लोग हैं\??", "How many people are in the picture?"),
    (r"व्यक्ति क्या कर रहा है\??", "What is the person doing?"),
    (r"लोग क्या कर रहे हैं\??", "What are the people doing?"),
    (r"लोगों ने क्या पहना(?: हुआ)? है\??", "What are the people wearing?"),
    (r"व्यक्ति ने क्या पहना(?: हुआ)? है\??", "What is the person wearing?"),
    (r"क्या मैदान में कोई व्यक्ति खड़ा है\??", "Is a person standing in the pasture?"),
    (r"क्या कोई व्यक्ति खड़ा है\??", "Is a person standing?"),

    # Vehicles and outdoor
    (r"तस्वीर में कौन सा वाहन(?: दिखाई दे रहा)? है\??", "What vehicle is visible?"),
    (r"कौन सा वाहन है\??", "What vehicle is there?"),
    (r"वाहन का रंग क्या है\??", "What color is the vehicle?"),
    (r"बस का रंग क्या है\??", "What color is the bus?"),
    (r"कार का रंग क्या है\??", "What color is the car?"),
    (r"साइकिल का रंग क्या है\??", "What color is the bicycle?"),
    (r"क्या कम रोशनी में बस दिखाई दे रही है\??", "Is the bus visible in this dim lighting?"),
    (r"क्या सड़क पर लोग चल रहे हैं\??", "Are there people walking on the street?"),

    # Animals
    (r"तस्वीर में कौन सा जानवर(?: दिखाई दे रहा)? है\??", "What animal is in the picture?"),
    (r"कौन सा जानवर है\??", "What animal is this?"),
    (r"क्या तस्वीर में कुत्ता है\??", "Is there a dog in the image?"),
    (r"कुत्ता कहाँ है\??", "Where is the dog?"),
    (r"कुत्ते का रंग क्या है\??", "What color is the dog?"),
    (r"कुत्ते के (?:पास|बगल में) क्या(?: रखा)? है\??", "What is next to the dog?"),
    (r"क्या धुंधली तस्वीर में कुत्ता दिखाई दे रहा है\??", "Is there a dog in this blurry image?"),
    (r"मैदान में कौन से जानवर(?: दिखाई दे रहे)? हैं\??", "What animals are visible in the field?"),
    (r"मैदान में क्या है\??", "What is in the field?"),
    (r"घोड़े कहाँ हैं\??", "Where are the horses?"),

    # Specific objects
    (r"बोर्ड पर क्या लिखा है\??", "What is written on the sign?"),
    (r"क्या लिखा है\??", "What is written?"),
    (r"जमीन का रंग क्या है\??", "What color is the ground?"),

    # Absent / Not visible objects
    (r"क्या तस्वीर के आसमान में कोई हवाई जहाज दिखाई दे रहा है\??", "Is there an airplane visible in the sky?"),
    (r"क्या आसमान में हवाई जहाज है\??", "Is there an airplane in the sky?"),
    (r"क्या तस्वीर में कोई हवाई जहाज है\??", "Is there an airplane in the image?"),
]

# Noun translations for template-based question translation
HINDI_NOUNS_MAP: Dict[str, str] = {
    "कुत्ता": "dog",
    "कुत्ते": "dog",
    "बिल्ली": "cat",
    "घोड़ा": "horse",
    "घोड़े": "horses",
    "पक्षी": "bird",
    "गाय": "cow",
    "बस": "bus",
    "कार": "car",
    "गाड़ी": "car",
    "साइकिल": "bicycle",
    "बाइक": "bicycle",
    "व्यक्ति": "person",
    "लोग": "people",
    "आदमी": "man",
    "महिला": "woman",
    "बच्चा": "child",
    "पेड़": "tree",
    "पौधा": "plant",
    "मेज": "table",
    "कुर्सी": "chair",
    "किताब": "book",
    "बोतल": "bottle",
    "फोन": "phone",
    "मोबाइल": "phone",
    "सूट": "suit",
    "हवाई जहाज": "airplane",
    "आसमान": "sky",
    "सड़क": "street",
    "मैदान": "field",
    "दरवाजा": "door",
    "खिड़की": "window",
}

# Vocabulary for translating concise English VQA answers into natural Devanagari Hindi
ENGLISH_TO_HINDI_ANSWERS: Dict[str, str] = {
    # Direct entities
    "bus": "बस",
    "a bus": "एक बस",
    "the bus": "बस",
    "dog": "कुत्ता",
    "a dog": "एक कुत्ता",
    "the dog": "कुत्ता",
    "bicycle": "साइकिल",
    "bike": "साइकिल",
    "a bicycle": "एक साइकिल",
    "car": "कार",
    "cars": "कारें",
    "a car": "एक कार",
    "horse": "घोड़ा",
    "horses": "घोड़े",
    "two horses": "दो घोड़े",
    "bird": "पक्षी",
    "birds": "पक्षी",
    "a bird": "एक पक्षी",
    "cat": "बिल्ली",
    "person": "व्यक्ति",
    "a person": "एक व्यक्ति",
    "people": "लोग",
    "two people": "दो लोग",
    "three people": "तीन लोग",
    "man": "पुरुष",
    "woman": "महिला",
    "child": "बच्चा",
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
    "tie": "टाई",
    "jacket": "जैकेट",
    "glasses": "चश्मा",
    "sunglasses": "धूप का चश्मा",
    "hat": "टोपी",
    "helmet": "हेलमेट",
    "shoes": "जूते",
    "airplane": "हवाई जहाज",
    "plane": "हवाई जहाज",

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
    "pink": "गुलाबी",
    "purple": "बैंगनी",
    "dark": "गहरा",
    "light": "हल्का",
    "blue and yellow": "नीला और पीला",
    "black and white": "काला और सफेद",
    "red and white": "लाल और सफेद",

    # Numbers / Counts
    "0": "शून्य",
    "1": "एक",
    "2": "दो",
    "3": "तीन",
    "4": "चार",
    "5": "पाँच",
    "6": "छह",
    "7": "सात",
    "8": "आठ",
    "9": "नौ",
    "10": "दस",
    "one": "एक",
    "two": "दो",
    "three": "तीन",
    "four": "चार",
    "five": "पाँच",
    "six": "छह",
    "seven": "सात",
    "eight": "आठ",
    "nine": "नौ",
    "ten": "दस",
    "none": "कोई नहीं",
    "zero": "शून्य",
    "many": "कई",

    # Actions / States
    "walking": "चल रहे हैं",
    "sitting": "बैठा हुआ",
    "standing": "खड़ा हुआ",
    "playing": "खेल रहे हैं",
    "grazing": "चर रहे हैं",
    "running": "दौड़ रहा है",
    "pointing": "इशारा कर रहा है",
    "eating": "खा रहा है",
    "reading": "पढ़ रहा है",

    # Yes / No / Refusal / Uncertainty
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
    "john": "अज्ञात व्यक्ति",
}


def translate_question_to_english(question_hi: str) -> Optional[str]:
    """Translate Hindi VQA questions to standard English for model inference.
    
    Returns the English prompt if supported, or None if the question is unsupported.
    Never silently outputs half-translated hybrid sentences containing raw Devanagari.
    """
    clean_q = question_hi.strip()

    # 1. Exact / Regex pattern matching against known interrogatives
    for pattern, eng_q in HINDI_TO_ENGLISH_QUESTIONS:
        if re.search(pattern, clean_q, re.IGNORECASE):
            return eng_q

    # 2. Template matching for recognizable grammatical structures
    # A. "क्या <NOUN> [दिखाई दे रहा है / है]?" -> "Is there a <NOUN> in the image?"
    m_exists = re.match(r"^क्या\s+(?:तस्वीर\s+में\s+)?(?:कोई\s+)?(.+?)\s+(?:दिखाई\s+दे\s+रहा\s+है|है)\??$", clean_q)
    if m_exists:
        raw_noun = m_exists.group(1).strip()
        if raw_noun in HINDI_NOUNS_MAP:
            return f"Is there a {HINDI_NOUNS_MAP[raw_noun]} in the image?"

    # B. "<NOUN> का रंग क्या है?" -> "What color is the <NOUN>?"
    m_color = re.match(r"^(.+?)\s+का\s+रंग\s+क्या\s+है\??$", clean_q)
    if m_color:
        raw_noun = m_color.group(1).strip()
        if raw_noun in HINDI_NOUNS_MAP:
            return f"What color is the {HINDI_NOUNS_MAP[raw_noun]}?"

    # C. "<NOUN> कहाँ है?" -> "Where is the <NOUN>?"
    m_where = re.match(r"^(.+?)\s+कहाँ\s+है\??$", clean_q)
    if m_where:
        raw_noun = m_where.group(1).strip()
        if raw_noun in HINDI_NOUNS_MAP:
            return f"Where is the {HINDI_NOUNS_MAP[raw_noun]}?"

    # D. "कितने <NOUN> हैं?" -> "How many <NOUN> are there?"
    m_count = re.match(r"^(?:तस्वीर\s+में\s+)?कितने\s+(.+?)\s+(?:दिखाई\s+दे\s+रहे\s+)?हैं\??$", clean_q)
    if m_count:
        raw_noun = m_count.group(1).strip()
        if raw_noun in HINDI_NOUNS_MAP:
            return f"How many {HINDI_NOUNS_MAP[raw_noun]} are visible?"

    # 3. If no reliable pattern matched, return None to trigger an honest fallback
    # Rather than passing Devanagari tokens that map to [UNK] in the BERT tokenizer
    return None


def translate_answer_to_hindi(answer_en: str) -> str:
    """Translate a concise English VQA answer into natural Devanagari Hindi.
    
    Guarantees that unknown English tokens never silently leak uncontextualized raw text.
    """
    if not answer_en or not answer_en.strip():
        return "छवि में कोई स्पष्ट उत्तर नहीं मिला।"

    clean_a = answer_en.strip().lower().rstrip(".").rstrip(",")

    # 1. Direct dictionary match
    if clean_a in ENGLISH_TO_HINDI_ANSWERS:
        return ENGLISH_TO_HINDI_ANSWERS[clean_a] + "।"

    # 2. Token-by-token replacement
    tokens = clean_a.split()
    translated_tokens = []
    all_translated = True

    for t in tokens:
        if t in ENGLISH_TO_HINDI_ANSWERS:
            translated_tokens.append(ENGLISH_TO_HINDI_ANSWERS[t])
        else:
            all_translated = False
            translated_tokens.append(t)

    if all_translated:
        return " ".join(translated_tokens) + "।"

    # 3. If English characters remain, provide an honest fallback indicating unrecognized phrase
    # Never silently output raw English with a Devanagari danda
    return f"पहचाना गया उत्तर: {clean_a} (सटीक हिंदी अनुवाद उपलब्ध नहीं) ।"
