from google import genai
from config import Config
import json
import re

client = genai.Client(api_key=Config.API_KEY)

def analyze_with_gemini(resume_text: str, context: str) -> dict:
    prompt = f"""
You are an expert AI Resume Screener.

JOB CONTEXT:
{context}

RESUME:
{resume_text}

TASK:
- Compare resume with job context
- Be strict
- Respond with ONLY valid JSON
- No markdown
- No extra text

FORMAT:
{{
  "match_score": 0-100,
  "decision": "SHORTLIST" or "REJECT",
  "explanation": "Reason"
}}
"""

    try:
        response = client.models.generate_content(
            model="models/gemini-flash-latest",
            contents=prompt
        )

        raw = response.text.strip()
        match = re.search(r"\{.*\}", raw, re.DOTALL)

        if not match:
            return {
                "match_score": 0,
                "decision": "ERROR",
                "explanation": raw
            }

        return json.loads(match.group())

    except Exception as e:
        return {
            "match_score": 0,
            "decision": "ERROR",
            "explanation": str(e)
        }
