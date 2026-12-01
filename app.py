import logging
import uuid

from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from starlette.requests import Request
from starlette.responses import Response
from starlette.concurrency import run_in_threadpool
import uvicorn

from config import Config
from pdf_parser import extract_text_from_pdf
from text_cleaning import clean_text
from llm_engine import (
    GeminiRateLimitError,
    GeminiServiceError,
    GeminiServiceUnavailableError,
    analyze_with_gemini,
)


logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="AI Resume Analyzer")
MAX_RESUME_SIZE = 10 * 1024 * 1024
MAX_JOB_DESCRIPTION_LENGTH = 5000

app.add_middleware(
    CORSMiddleware,
    allow_origins=Config.CORS_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def log_analysis_requests(request: Request, call_next):
    supplied_request_id = request.headers.get("X-Request-ID")
    try:
        request_id = str(uuid.UUID(supplied_request_id)) if supplied_request_id else str(uuid.uuid4())
    except ValueError:
        request_id = str(uuid.uuid4())
    request.state.request_id = request_id
    logger.info(
        "Request started request_id=%s method=%s path=%s",
        request_id,
        request.method,
        request.url.path,
    )
    try:
        response = await call_next(request)
    except Exception:
        logger.exception("Request failed request_id=%s", request_id)
        raise
    response.headers["X-Request-ID"] = request_id
    logger.info(
        "Request completed request_id=%s status=%s",
        request_id,
        response.status_code,
    )
    return response


@app.get("/")
def home():
    return {"message": "AI Resume Analyzer is Running!"}

@app.post("/analyze_resume")
async def analyze_resume(
    request: Request,
    response: Response,
    resume_file: UploadFile = File(...),
    job_description: str = Form(...),
):
    request_id = request.state.request_id
    job_description = job_description.strip()
    logger.info(
        "Analysis input received request_id=%s filename=%r job_description_length=%d",
        request_id,
        resume_file.filename or "",
        len(job_description),
    )
    if not job_description:
        raise HTTPException(
            status_code=400,
            detail="Job description cannot be empty.",
            headers={"X-Request-ID": request_id},
        )
    if len(job_description) > MAX_JOB_DESCRIPTION_LENGTH:
        raise HTTPException(status_code=413, detail="Job description exceeds 5000 characters.")

    file_bytes = await resume_file.read(MAX_RESUME_SIZE + 1)
    if len(file_bytes) > MAX_RESUME_SIZE:
        raise HTTPException(status_code=413, detail="Resume file must be 10MB or smaller.")
    if b"%PDF-" not in file_bytes[:1024]:
        raise HTTPException(status_code=400, detail="The uploaded file is not a valid PDF.")

    try:
        raw_text = await run_in_threadpool(extract_text_from_pdf, file_bytes)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    resume_text = clean_text(raw_text)
    logger.info(
        "Resume text extracted request_id=%s filename=%r extracted_text_length=%d",
        request_id,
        resume_file.filename or "",
        len(resume_text),
    )
    if not resume_text:
        logger.warning(
            "Resume text empty request_id=%s filename=%r",
            request_id,
            resume_file.filename or "",
        )
        raise HTTPException(
            status_code=400,
            detail="Resume has no readable text. Scanned or image-only PDFs are not supported; upload a text-based PDF.",
            headers={"X-Request-ID": request_id},
        )
    if not Config.API_KEY:
        raise HTTPException(
            status_code=503,
            detail="Set GOOGLE_API_KEY in the backend environment.",
            headers={"X-Request-ID": request_id},
        )

    try:
        result = await run_in_threadpool(
            analyze_with_gemini,
            resume_text,
            job_description,
            request_id,
        )
        response.headers["X-Request-ID"] = request_id
        return result
    except GeminiRateLimitError as exc:
        logger.warning("Gemini rate limited request_id=%s", request_id)
        raise HTTPException(
            status_code=429,
            detail=str(exc),
            headers={"X-Request-ID": request_id, "Retry-After": "30"},
        ) from exc
    except GeminiServiceUnavailableError as exc:
        logger.warning("Gemini unavailable request_id=%s", request_id)
        raise HTTPException(
            status_code=503,
            detail=str(exc),
            headers={"X-Request-ID": request_id, "Retry-After": "5"},
        ) from exc
    except GeminiServiceError as exc:
        logger.error(
            "Analysis service error request_id=%s error=%s",
            request_id,
            str(exc),
        )
        raise HTTPException(
            status_code=502,
            detail=str(exc),
            headers={"X-Request-ID": request_id},
        ) from exc


if __name__ == "__main__":
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)