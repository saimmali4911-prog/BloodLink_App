# Blood Link AI & OCR Service

Python FastAPI microservice providing:
1. **BloodCare AI (`/chat`)**: Educational-only RAG/knowledge-base assistant for blood-group compatibility, Rh factor, and general donation preparation. Never approves donations or transfusions.
2. **OCR Extraction (`/ocr/extract`)**: Extracts text from uploaded donor blood-group reports (PDF/JPG/PNG) to assist administrators during verification review.

## Run Locally

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```
