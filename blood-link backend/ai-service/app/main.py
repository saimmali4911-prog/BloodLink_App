import os
from typing import List, Optional

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from .kb import answer_question
from .ocr import extract_text_from_bytes

app = FastAPI(
    title="Blood Link AI & OCR Service",
    version="1.0.0",
    description="Educational BloodCare AI chatbot and advisory OCR extraction for donor reports.",
)

origins = os.getenv("CORS_ORIGINS", "*").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in origins if o.strip()] or ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=500)


class ChatChips(BaseModel):
    title: str
    groups: List[str]


class ChatResponse(BaseModel):
    text: str
    chips: Optional[ChatChips] = None


@app.get("/health")
def health():
    return {"status": "ok", "service": "blood-link-ai"}


@app.post("/chat", response_model=ChatResponse)
def chat(payload: ChatRequest):
    return answer_question(payload.question.strip())


@app.post("/ocr/extract")
async def ocr_extract(file: UploadFile = File(...)):
    content = await file.read()
    if not content:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File exceeds 5 MB limit")

    return extract_text_from_bytes(
        content=content,
        filename=file.filename or "",
        content_type=file.content_type,
    )
