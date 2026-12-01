# AI Resume Analyzer

Compare a text-based PDF resume with a job description using Google Gemini.
The analysis includes an explainable category score, resume evidence, job-specific
skill gaps, evidence-linked recommendations, and fact-preserving bullet rewrites
when the source bullet can be verified.
By default, it uses Gemini 2.5 Flash-Lite for faster, lower-cost analysis. Set
`GEMINI_MODEL` in `.env` to use another model available to your API key.

## Requirements

- Python 3.10 or 3.11
- Node.js and npm
- A Google AI API key with access to the configured Gemini model

## Setup

1. Create a root `.env` file from `.env.example` and set `GOOGLE_API_KEY`.
2. Install the backend dependencies and start the API from the repository root:

   ```powershell
   py -m venv .venv
   .\.venv\Scripts\Activate.ps1
   pip install -r requirements.txt
   uvicorn app:app --reload --port 8000
   ```

3. In a second terminal, install and start the frontend:

   ```powershell
   cd frontend
   npm install
   npm run typecheck
   npm run dev
   ```

4. Open the local URL printed by Vite (normally `http://localhost:5173`).

The backend accepts PDF uploads up to 10 MB and job descriptions up to 5,000
characters. It checks the uploaded PDF and returns a 400 error for unreadable or
image-only resumes; OCR is not currently supported. Set `CORS_ORIGINS` in the
backend `.env` to a comma-separated list of allowed frontend origins when using
a different frontend host. Set `VITE_API_URL` in `frontend/.env` if the backend
is not at `http://localhost:8000`.

Resume text and the job description are sent to the configured Google Gemini
API for analysis. Do not upload documents unless you are authorized to share
their contents with that service. Recent scores and job-description text are
stored locally in the browser to support comparing the same resume across roles.
Scores are AI-generated guidance, not guaranteed ATS results or predictions of
hiring outcomes.

Temporary Gemini 503 responses are retried twice automatically. If the service
remains unavailable, wait a few seconds and try again; confirm `GEMINI_MODEL`
in `.env` names a model available to your API key.

## Analysis scoring

Gemini returns a requirement-by-requirement assessment; the backend computes
scores from that evidence rather than accepting model-generated scores.
Supported requirements receive full credit, partial evidence receives half
credit, and requirements not evidenced in the readable resume receive no
documented-match credit. This is an assessment of resume evidence, not proof
that a candidate lacks a skill. Each essential requirement has weight 2.0,
preferred requirements weight 1.25, and other stated requirements weight 1.0.

The category weights are technical skills 35%, relevant experience 30%,
projects 20%, and education/other role requirements 15%. The overall score is
the weighted average of assessed categories, with category weights
renormalized when a job description has no applicable requirement in a
category. An overall score of 70 or above is labeled SHORTLIST; lower scores
are labeled REJECT. These are consistent comparison labels, not hiring
predictions or ATS scores.

Backend input, Gemini request, response-validation, and error events are logged
with request IDs. Logs include the uploaded filename and text/job-description
lengths, but never resume text, job-description contents, or API keys.

Run the backend checks with:

```powershell
.\air\Scripts\python.exe -m unittest discover -s tests -v
```
