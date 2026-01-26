import os
from dotenv import load_dotenv

load_dotenv()

class Config:
    API_KEY = os.getenv("GOOGLE_API_KEY")
    EMBEDDING_MODEL = "all-MiniLM-L6-v2"
    CHROMA_PATH = "./chroma_db"
    if not API_KEY:
        raise ValueError("GOOGLE_API_KEY not found in environment")
