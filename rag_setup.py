import chromadb
from sentence_transformers import SentenceTransformer
from config import Config

# Lazy load the embedding model
embedding_model = None
chroma_client = None

def get_embedding_model():
    global embedding_model
    if embedding_model is None:
        print("Loading Embedding Model...")
        embedding_model = SentenceTransformer(Config.EMBEDDING_MODEL)
    return embedding_model

def get_chroma_client():
    global chroma_client
    if chroma_client is None:
        chroma_client = chromadb.PersistentClient(path=Config.CHROMA_PATH)
    return chroma_client

def get_collection():
    return get_chroma_client().get_or_create_collection(name="resume_analysis")


def add_job_description_to_db(job_text: str, hiring_rules: str = ""):
    collection = get_collection()
    documents = [job_text]
    ids = ["job_description"]
    metadatas = [{"type": "job_description"}]
    if hiring_rules:
        documents.append(hiring_rules)
        ids.append("hiring_rules")
        metadatas.append({"type": "hiring_rules"})

    embeddings = get_embedding_model().encode(documents).tolist()
    collection.upsert(
        documents=documents,
        embeddings=embeddings,
        ids=ids,
        metadatas=metadatas,
    )