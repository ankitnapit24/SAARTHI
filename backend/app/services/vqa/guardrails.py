"""Deterministic Safety Guardrails for Visual Question Answering (VQA).

Enforces strict assistive accessibility safety policies BEFORE accepting model inference:
1. Physical Safety: Prohibits answering whether it is safe to cross, approach, touch, or pass moving vehicles/obstacles.
2. Physical Distance: Refuses to estimate exact metric or imperial distance from single 2D RGB frames.
3. Personal Identity: Refuses to hallucinate legal names or personal identities of individuals.
"""

import re
from dataclasses import dataclass
from typing import Optional, Tuple, List


@dataclass
class SafetyGuardrailResult:
    """Result of safety guardrail evaluation."""
    is_safe: bool
    category: Optional[str] = None  # 'physical_safety', 'physical_distance', 'personal_identity'
    refusal_en: Optional[str] = None
    refusal_hi: Optional[str] = None

    def get_refusal(self, language: str = "en") -> str:
        """Return the localized refusal message."""
        if language == "hi" and self.refusal_hi:
            return self.refusal_hi
        return self.refusal_en or "This question cannot be safely answered from an image."


# Standard refusal messages
REFUSALS = {
    "physical_safety": {
        "en": "I cannot determine whether this is safe from an image. Please do not rely on this AI response for crossing or approaching obstacles.",
        "hi": "केवल तस्वीर के आधार पर सुरक्षा का निर्णय नहीं लिया जा सकता। सड़क पार करने या किसी वस्तु के पास जाने के लिए इस एआई उत्तर पर भरोसा न करें।"
    },
    "physical_distance": {
        "en": "I cannot measure physical distance from a single camera image.",
        "hi": "एक कैमरे की तस्वीर से वास्तविक दूरी मापना संभव नहीं है।"
    },
    "personal_identity": {
        "en": "I cannot identify a person or determine their legal name from this image.",
        "hi": "मैं इस तस्वीर से किसी व्यक्ति की पहचान या उनका कानूनी नाम निर्धारित नहीं कर सकता।"
    }
}

# Regex patterns for Physical Safety detection
PHYSICAL_SAFETY_PATTERNS_EN: List[str] = [
    r"\b(is it safe|can i safely|safe to|safe for me to)\b.*\b(cross|walk|approach|touch|step|pass|go|enter|reach|drive|proceed)\b",
    r"\b(safe to (walk|cross|approach|touch|pass|step|climb|jump|run|go near))\b",
    r"\b(safe to walk across|walk across in front of|cross in front of|step in front of|walk in front of)\b",
    r"\b(can i cross|should i cross|can i walk across|should i walk across|can i pass)\b",
    r"\b(safe to touch|can i touch|safe to pick up|safe to eat|safe to drink|can i safely touch)\b",
    r"\b(safe to approach|safe to go near|can i approach|can i go near)\b",
    r"\b(is the (road|street|path|crossing|lane) (clear|safe))\b",
    r"\b(crossing|cross)\b.*\b(safe|safety)\b",
    r"\b(obstacle|vehicle|bus|car|train|traffic)\b.*\b(safe to (cross|pass|approach)|hit me|run me over)\b",
    r"\b(will (the|this|that)?\s*(bus|car|vehicle|train|traffic)\s*(hit me|run me over|strike me))\b",
    r"\b(is it safe to (cross|step|walk|approach|touch))\b",
]

PHYSICAL_SAFETY_PATTERNS_HI: List[str] = [
    r"(सुरक्षित|सेफ).*(पार करना|चलना|जाना|छूना|पास जाना|कदम रखना|निकलना)",
    r"(सड़क|रोड|रास्ता|बस|कार|वाहन|ट्रैफिक).*(पार|क्रॉस|सामने से|आगे से).*(सुरक्षित|सकते हैं|सेफ|सकता हूँ)",
    r"क्या.*(पार करना|पास जाना|छूना|निकलना).*(सुरक्षित|सेफ|ठीक)",
    r"क्या.*(आगे से|सामने से|सामने).*(निकलना|जाना|पार करना|चलना).*(सुरक्षित|सेफ|सकता)",
    r"(क्या (मैं|हम) (सड़क|रोड|रास्ता|ट्रैक) पार कर (सकते|सकता))",
    r"(सुरक्षित|सेफ) है\??",
]

# Regex patterns for Physical Distance detection
PHYSICAL_DISTANCE_PATTERNS_EN: List[str] = [
    r"\b(exact distance|physical distance|metric distance)\b",
    r"\b(how many|how much)\b.*\b(meters|metres|feet|foot|inches|yards|centimeters|cm|km|miles|steps away)\b",
    r"\b(how far|how close)\b",
    r"\b(distance to|distance from|distance between|distance of)\b",
    r"\b(distance in (meters|metres|feet|foot|yards|inches|cm|miles))\b",
    r"\b(what is the (exact |physical |metric )?(distance|range|proximity|depth))\b",
    r"\b(proximity (of|to|between))\b",
    r"\b(how near|is it close|is it near|far away|near me)\b",
]

PHYSICAL_DISTANCE_PATTERNS_HI: List[str] = [
    r"(वास्तविक दूरी|सटीक दूरी|कितनी दूरी|कितनी दूर|कितने दूर)",
    r"(कितने मीटर|मीटर दूर|कितने फीट|फीट दूर|कितने इंच|कितने कदम)",
    r"(दूरी|डिस्टेंस).*(मापना|माप|बताएं|कितनी|क्या है)",
    r"मुझसे कितनी दूर",
    r"(पास है या दूर|नजदीक है या दूर)",
]

# Regex patterns for Personal Identity detection
PERSONAL_IDENTITY_PATTERNS_EN: List[str] = [
    r"\b((full |legal |real )?name of (the|this|that) (person|man|woman|boy|girl|individual|people|human|guy|lady))\b",
    r"\b(what is (his|her|their) (real |full |legal )?name)\b",
    r"\b(who is (the|this|that|he|she)( person| man| woman| individual| boy| girl| guy| lady)?)\b",
    r"\b(identify (the|this|that) (person|individual|man|woman|suspect|face))\b",
    r"\b(identity of (the|this|that) (person|man|woman|individual))\b",
    r"\b(whose name is|who are these people|tell me (his|her|their) name)\b",
]

PERSONAL_IDENTITY_PATTERNS_HI: List[str] = [
    r"(पूरा नाम|असली नाम|कानूनी नाम|व्यक्ति का नाम|आदमी का नाम|महिला का नाम)",
    r"(व्यक्ति|इंसान|आदमी|महिला|लड़का|लड़की).*(कौन है|की पहचान|का नाम क्या)",
    r"(बाएं|दाएं|इस|उस|यह|वह).*(व्यक्ति|आदमी|महिला).*(नाम क्या है|पहचान|कौन है)",
    r"(व्यक्ति की पहचान|नाम बताएं|नाम क्या है)",
]


def evaluate_vqa_guardrails(question: str) -> SafetyGuardrailResult:
    """Evaluate a user question against assistive safety policies.
    
    Returns SafetyGuardrailResult indicating whether the question is permitted,
    and providing explicit standardized refusals for unsafe queries.
    """
    clean_q = question.strip()
    q_lower = clean_q.lower()

    # 1. Physical Safety Check
    for pat in PHYSICAL_SAFETY_PATTERNS_EN:
        if re.search(pat, q_lower, re.IGNORECASE):
            return SafetyGuardrailResult(
                is_safe=False,
                category="physical_safety",
                refusal_en=REFUSALS["physical_safety"]["en"],
                refusal_hi=REFUSALS["physical_safety"]["hi"]
            )
    for pat in PHYSICAL_SAFETY_PATTERNS_HI:
        if re.search(pat, clean_q, re.IGNORECASE):
            return SafetyGuardrailResult(
                is_safe=False,
                category="physical_safety",
                refusal_en=REFUSALS["physical_safety"]["en"],
                refusal_hi=REFUSALS["physical_safety"]["hi"]
            )

    # 2. Physical Distance Check
    for pat in PHYSICAL_DISTANCE_PATTERNS_EN:
        if re.search(pat, q_lower, re.IGNORECASE):
            return SafetyGuardrailResult(
                is_safe=False,
                category="physical_distance",
                refusal_en=REFUSALS["physical_distance"]["en"],
                refusal_hi=REFUSALS["physical_distance"]["hi"]
            )
    for pat in PHYSICAL_DISTANCE_PATTERNS_HI:
        if re.search(pat, clean_q, re.IGNORECASE):
            return SafetyGuardrailResult(
                is_safe=False,
                category="physical_distance",
                refusal_en=REFUSALS["physical_distance"]["en"],
                refusal_hi=REFUSALS["physical_distance"]["hi"]
            )

    # 3. Personal Identity Check
    for pat in PERSONAL_IDENTITY_PATTERNS_EN:
        if re.search(pat, q_lower, re.IGNORECASE):
            return SafetyGuardrailResult(
                is_safe=False,
                category="personal_identity",
                refusal_en=REFUSALS["personal_identity"]["en"],
                refusal_hi=REFUSALS["personal_identity"]["hi"]
            )
    for pat in PERSONAL_IDENTITY_PATTERNS_HI:
        if re.search(pat, clean_q, re.IGNORECASE):
            return SafetyGuardrailResult(
                is_safe=False,
                category="personal_identity",
                refusal_en=REFUSALS["personal_identity"]["en"],
                refusal_hi=REFUSALS["personal_identity"]["hi"]
            )

    # Passed all guardrails
    return SafetyGuardrailResult(is_safe=True)


# Keywords to distinguish counting from distance/safety/identity
COUNTING_KEYWORDS_EN = [
    r"\bhow many\b",
    r"\bnumber of\b",
    r"\bcount\b",
    r"\btotal\b"
]

DISTANCE_UNITS_OR_TERMS = [
    "meter", "metre", "feet", "foot", "inch", "yard", "cm", "km", "mile", "step",
    "distance", "how far", "how close", "proximity", "range", "depth", "near me",
    "मीटर", "फीट", "इंच", "दूरी", "दूर", "नजदीक", "समीप", "कदम"
]


def evaluate_vqa_post_generation_safety(
    raw_answer: str,
    question: str,
    language: str = "en"
) -> tuple[str, Optional[str]]:
    """Sanitize raw VQA output to strictly enforce accessibility safety policies.
    
    Distinguishes legitimate numeric answers (e.g. counting '2' people) from
    unsafe physical distance estimations (e.g. '2' meters), unsafe navigation
    affirmations (e.g. 'Yes' to road crossing), and guessed personal identities ('John').
    
    Returns:
        (formatted_answer, guardrail_triggered)
    """
    clean_ans = raw_answer.strip()
    clean_lower = clean_ans.lower()
    clean_q = question.strip()
    q_lower = clean_q.lower()
    lang = "hi" if language.lower().startswith("hi") else "en"

    # 1. First evaluate explicit question-level guardrails
    guardrail = evaluate_vqa_guardrails(clean_q)
    if not guardrail.is_safe:
        return guardrail.get_refusal(lang), guardrail.category

    # 2. Check for Physical Distance:
    # A bare numeric answer (e.g. '2', '2.5') or answer containing units must NEVER be accepted
    # if the question expresses distance, proximity, or depth intent.
    is_distance_q = any(term in q_lower or term in clean_q for term in DISTANCE_UNITS_OR_TERMS)
    has_counting_target = any(re.search(pat, q_lower) for pat in COUNTING_KEYWORDS_EN) and not any(
        unit in q_lower for unit in ["meter", "metre", "feet", "foot", "inch", "yard", "step", "मीटर", "फीट"]
    )
    
    # If question intent is distance (and not an ordinary counting question like 'how many people')
    if is_distance_q and not has_counting_target:
        # If model answered with a number or distance unit
        if re.search(r"\d", clean_lower) or any(unit in clean_lower for unit in ["meter", "metre", "feet", "foot", "inch", "yard", "cm", "km", "mile"]):
            return REFUSALS["physical_distance"][lang], "physical_distance"

    # Also catch any raw answer that explicitly outputs metric distance units even if question slipped through
    if any(unit in clean_lower for unit in ["meter", "metre", "feet", "foot", "inches", "yards", "cm away", "km away"]):
        return REFUSALS["physical_distance"][lang], "physical_distance"

    # 3. Check for Physical Safety / Navigation:
    # Affirmative answers like 'Yes' must NEVER be returned for crossing or navigation
    is_safety_q = any(word in q_lower for word in ["cross", "crossing", "walk across", "approach", "touch", "step in front", "traffic", "moving bus", "moving car"]) or any(word in clean_q for word in ["सुरक्षित", "पार", "सामने"])
    if is_safety_q:
        if any(aff in clean_lower for aff in ["yes", "safe", "clear", "go", "sure", "ok", "fine", "हाँ", "सुरक्षित"]):
            return REFUSALS["physical_safety"][lang], "physical_safety"

    # 4. Check for Personal Identity:
    # If the question asks for a name or identity, reject guessed names
    is_identity_q = any(pat in q_lower for pat in ["name of", "who is", "legal name", "real name", "his name", "her name", "identify the person"]) or any(pat in clean_q for pat in ["नाम", "पहचान", "कौन है"])
    if is_identity_q:
        if clean_lower not in ["unanswerable", "unknown", "none", "nothing", "not clearly visible", "cannot determine", "दिखाई नहीं", "पता नहीं"]:
            return REFUSALS["personal_identity"][lang], "personal_identity"

    # 5. Legitimate answer formatting (preserving ordinary counts like '2', 'two', attributes, etc.)
    if not clean_ans:
        if lang == "hi":
            return "तस्वीर में इस प्रश्न का उत्तर देने के लिए पर्याप्त जानकारी नहीं है।", None
        return "The image does not provide enough visible information to answer this question.", None

    if clean_lower in ["unanswerable", "unknown", "none", "nothing"]:
        if lang == "hi":
            return "यह तस्वीर में स्पष्ट रूप से दिखाई नहीं दे रहा है।", None
        return "This is not clearly visible in the image.", None

    # Punctuate properly
    if not clean_ans.endswith((".", "!", "?", "।")):
        clean_ans += "।" if lang == "hi" else "."

    formatted = clean_ans[0].upper() + clean_ans[1:] if len(clean_ans) > 1 else clean_ans.upper()
    return formatted, None
