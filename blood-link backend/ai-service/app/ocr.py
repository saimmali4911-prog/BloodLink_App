import io
from typing import List, Optional

from .kb import find_groups


def extract_text_from_bytes(
    content: bytes, filename: str, content_type: Optional[str]
) -> dict:
    lower_name = (filename or "").lower()
    mime = (content_type or "").lower()
    extracted = ""
    engine = "none"

    if mime == "application/pdf" or lower_name.endswith(".pdf"):
        try:
            from pypdf import PdfReader

            reader = PdfReader(io.BytesIO(content))
            pages = [page.extract_text() or "" for page in reader.pages]
            extracted = "\n".join(p.strip() for p in pages if p.strip())
            engine = "pypdf"
        except Exception as exc:
            extracted = f"PDF text extraction unavailable: {exc}"
    else:
        try:
            from PIL import Image
            import pytesseract

            image = Image.open(io.BytesIO(content))
            extracted = pytesseract.image_to_string(image).strip()
            engine = "tesseract"
        except Exception as exc:
            extracted = f"Image OCR unavailable: {exc}"

    detected_groups: List[str] = find_groups(extracted) if extracted else []

    return {
        "extractedText": extracted,
        "detectedBloodGroups": detected_groups,
        "engine": engine,
        "advisory": "Extracted text is advisory only. An administrator makes the final verification decision.",
    }
