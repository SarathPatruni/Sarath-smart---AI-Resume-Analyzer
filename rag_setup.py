import chromadb 
from sentence_transformers import SentenceTransformer
from config import Config
import uuid


print("Loading Embedding Model...")
embedding_model = SentenceTransformer(Config.EMBEDDING_MODEL)

chroma_client = chromadb.PersistentClient(path=Config.CHROMA_PATH)

def get_collection():
    return chroma_client.get_or_create_collection(name="resume_analysis")

def add_job_description_to_db(job_text: str, hiring_rules: str = ""):
    collection = get_collection()

    try:
        # chroma_client.delete_collection("resume_analysis")
        collection = chroma_client.create_collection("resume_analysis")

    except:
        pass

    documents = [job_text]
    if hiring_rules:
        documents.append(hiring_rules)

    embeddings = embedding_model.encode(documents).tolist()

    ids = [str(uuid.uuid4()) for _ in documents]
    collection.add(
        documents=documents,
        embeddings=embeddings,
        ids = ids,
        metadatas=[{"type": "job_description"}, {"type": "hiring_rules"}] if hiring_rules else [{"type": "job_description"}]

    )
    print("Job Description stored in Vector DB successfully.")