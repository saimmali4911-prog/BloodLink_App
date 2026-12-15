import re
from typing import Dict, List, Optional, Tuple

DONOR_TO: Dict[str, List[str]] = {
    "O-": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
    "O+": ["O+", "A+", "B+", "AB+"],
    "A-": ["A-", "A+", "AB-", "AB+"],
    "A+": ["A+", "AB+"],
    "B-": ["B-", "B+", "AB-", "AB+"],
    "B+": ["B+", "AB+"],
    "AB-": ["AB-", "AB+"],
    "AB+": ["AB+"],
}

GROUP_RE = re.compile(r"\b(ab|a|b|o)\s*(\+|-|pos(?:itive)?|neg(?:ative)?)\b", re.I)

KB_ENTRIES: List[Tuple[Tuple[str, ...], str]] = [
    (
        ("compatib", "match", "universal", "who can give", "who can receive"),
        "Compatibility depends on the ABO group and the Rh factor. O- is the most widely compatible red-cell donor group and AB+ the most widely compatible recipient group. Cross-matching at a blood bank always confirms compatibility before transfusion.",
    ),
    (
        ("rh", "rhd", "positive", "negative", "protein"),
        "The Rh factor (RhD) is a protein on red blood cells. People with it are Rh-positive (+) and people without it are Rh-negative (-). Rh-negative patients are usually matched with Rh-negative red cells.",
    ),
    (
        ("gap", "how often", "interval", "wait", "days", "months", "next donation"),
        "The waiting period between donations is set by the donation centre and depends on the donation type and national guidelines. Ask the blood bank staff what interval applies to you.",
    ),
    (
        ("before", "prepare", "preparation", "eat", "drink", "cnic", "eligibility", "fit"),
        "Final eligibility is decided by the donation centre. Eat a balanced meal, drink plenty of water, and carry your CNIC. Always inform the centre staff about any medicines or health conditions.",
    ),
    (
        ("verify", "verification", "report", "admin", "badge"),
        "Blood Link administrators verify only the blood group stated on your uploaded lab report. Verification is not a certificate of medical fitness to donate.",
    ),
    (
        ("privacy", "phone", "number", "contact", "share"),
        "Your phone number is shared with a recipient only after you accept their blood request.",
    ),
]


def _list_groups(groups: List[str]) -> str:
    if len(groups) <= 1:
        return "".join(groups)
    return f"{', '.join(groups[:-1])} and {groups[-1]}"


def find_groups(text: str) -> List[str]:
    found: List[str] = []
    for match in GROUP_RE.finditer(text):
        abo = match.group(1).upper()
        raw_rh = match.group(2).lower()
        rh = "-" if raw_rh == "-" or raw_rh.startswith("n") else "+"
        candidate = f"{abo}{rh}"
        if candidate in DONOR_TO and candidate not in found:
            found.append(candidate)
    return found


def answer_question(question: str) -> dict:
    groups = find_groups(question)
    donor = groups[0] if len(groups) >= 1 else None
    recipient = groups[1] if len(groups) >= 2 else None

    if donor and recipient:
        compatible = recipient in DONOR_TO[donor]
        text = (
            f"Yes. By ABO and RhD rules, {donor} red cells can go to {_list_groups(DONOR_TO[donor])} recipients. Cross-matching at a blood bank still confirms the match."
            if compatible
            else f"No. By ABO and RhD rules, {donor} red cells are not compatible with {recipient}. A blood bank confirms any match."
        )
        return {
            "text": text,
            "chips": {"title": f"{donor} donor can give to", "groups": DONOR_TO[donor]},
        }

    if donor:
        return {
            "text": f"By ABO and RhD rules, {donor} red cells can go to {_list_groups(DONOR_TO[donor])} recipients. A blood bank still confirms the match.",
            "chips": {"title": f"{donor} donor can give to", "groups": DONOR_TO[donor]},
        }

    q = question.lower()
    best_score = 0
    best_answer: Optional[str] = None
    for keywords, answer in KB_ENTRIES:
        score = sum(1 for kw in keywords if kw in q)
        if score > best_score:
            best_score = score
            best_answer = answer

    if best_answer:
        return {"text": best_answer}

    return {
        "text": "I can explain blood-group compatibility, the Rh factor, and general donation preparation. Try asking about a specific blood group (for example: Can O+ give to B+?)."
    }
