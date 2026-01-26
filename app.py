from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn


from pdf_parser import extract_text_from_pdf
from text_cleaning import clean_text
from rag_setup import add_job_description_to_db
from rag_query import query_relevant_context
from llm_engine import analyze_with_gemini

from fastapi.middleware.cors import CORSMiddleware



app = FastAPI(title="AI Resume Analyzer")


from fastapi.middleware.cors import CORSMiddleware

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {"message": "AI Resume Analyzer is Running!"}

# 2. Main Endpoint
@app.post("/analyze_resume")
async def analyze_resume(
    resume_file: UploadFile = File(...),
    job_description: str = Form(...)
):
    resume_text = extract_text_from_pdf(resume_file)
    
    context = add_job_description_to_db(job_description)
    result = analyze_with_gemini(resume_text, context)

    return result

  
    try:

        print("--- Step 1: Parsing PDF ---")
        raw_text = await extract_text_from_pdf(resume_file)
        

        print("--- Step 2: Cleaning Text ---")
        resume_text = clean_text(raw_text)
        if not resume_text:
            raise HTTPException(status_code=400, detail="Resume is empty or unreadable.")

        print("--- Step 3: Updating Vector DB with JD ---")
        add_job_description_to_db(job_description, hiring_rules)

        
        print("--- Step 4: Retrieving Relevant Context ---")
        context = query_relevant_context(resume_text)

        print("--- Step 5: Asking Gemini ---")
        result = analyze_with_gemini(resume_text, context)

        return result

    except Exception as e:
        print(f"Error: {e}")
        raise HTTPException(status_code=500, detail=str(e))


if __name__ == "__main__":
    uvicorn.run("app:app", host="0.0.0.0", port=8000, reload=True)