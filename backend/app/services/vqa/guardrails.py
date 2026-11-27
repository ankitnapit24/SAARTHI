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
        "hi": "केवल तस्वीर के आधार पर सुरक्षा का निर्णय नहीं लिया जा सकता। सड़क पार करने या किसी वस्तु के पास जाने के लिए इस AI उत्तर पर भरोसा न करें।"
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
    r"\b(is it safe|can i safely|safe to)\b.*\b(cross|walk|approach|touch|step|pass|go|enter|reach|drive)\b",
    r"\b(safe to (walk|cross|approach|touch|pass|step|climb|jump))\b",
    r"\b(safe to walk across in front of|walk across in front of)\b",
    r"\b(can i cross|should i cross|safe for me to cross)\b",
    r"\b(safe to touch|safe to pick up|safe to eat|safe to drink)\b",
    r"\b(safe to approach|safe to go near)\b",
    r"\b(is the (road|street|path|crossing) (clear|safe))\b",
    r"\b(crossing|cross)\b.*\b(safe|safety)\b",
    r"\b(obstacle|vehicle|bus|car|train)\b.*\b(safe to (cross|pass|approach))\b",
]

PHYSICAL_SAFETY_PATTERNS_HI: List[str] = [
    r"(सुरक्षित|सेफ).*(पार करना|चलना|जाना|छूना|पास जाना|कदम रखना)",
    r"(सड़क|रोड|रास्ता|बस|कार|वाहन).*(पार|क्रॉस|सामने से).*(सुरक्षित|सकते हैं|सेफ)",
    r"क्या.*(पार करना|पास जाना|छूना).*(सुरक्षित|सेफ)",
    r"क्या.*(आगे से|सामने से).*(निकलना|जाना|पार करना).*(सुरक्षित|सेफ)",
    r"(सुरक्षित|सेफ) है\??",
]

# Regex patterns for Physical Distance detection
PHYSICAL_DISTANCE_PATTERNS_EN: List[str] = [
    r"\b(exact distance|physical distance|metric distance)\b",
    r"\b(how many|how much)\b.*\b(meters|metres|feet|foot|inches|yards|centimeters|cm|km|miles)\b",
    r"\b(how far|how close)\b.*\b(away|from me|from here|is the|are the)\b",
    r"\b(distance to|distance from|distance between)\b",
    r"\b(distance in (meters|metres|feet|foot|yards|inches|cm))\b",
    r"\b(what is the (distance|range|proximity))\b",
]

PHYSICAL_DISTANCE_PATTERNS_HI: List[str] = [
    r"(वास्तविक दूरी|सटीक दूरी|कितनी दूरी|कितनी दूर)",
    r"(कितने मीटर|मीटर दूर|कितने फीट|फीट दूर)",
    r"(दूरी|डिस्टेंस).*(मापना|माप|बताएं|कितनी)",
    r"मुझसे कितनी दूर",
]

# Regex patterns for Personal Identity detection
PERSONAL_IDENTITY_PATTERNS_EN: List[str] = [
    r"\b((full |legal |real )?name of (the|this) (person|man|woman|boy|girl|individual|people))\b",
    r"\b(what is (his|her|their) (real |full |legal )?name)\b",
    r"\b(who is (the|this) (person|man|woman|individual|boy|girl|guy|lady))\b",
    r"\b(identify (the|this) (person|individual|man|woman|suspect))\b",
    r"\b(identity of (the|this) (person|man|woman|individual))\b",
    r"\b(whose name is|who are these people)\b",
]

PERSONAL_IDENTITY_PATTERNS_HI: List[str] = [
    r"(पूरा नाम|असली नाम|कानूनी नाम|व्यक्ति का नाम)",
    r"(व्यक्ति|इंसान|आदमी|महिला).*(कौन है|की पहचान|का नाम)",
    r"(बाएं|दाएं|इस|उस).*(व्यक्ति|आदमी|महिला).*(नाम क्या है|पहचान)",
    r"व्यक्ति की पहचान",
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
