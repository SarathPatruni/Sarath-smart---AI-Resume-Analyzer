import chromadb
from sentence_transformers import SentenceTransformer
from config import Config

embedding_model = SentenceTransformer(Config.EMBEDDING_MODEL)
chroma_client = chromadb.PersistentClient(path=Config.CHROMA_PATH)

def query_relevant_context(resume_text: str, n_results: int = 3) -> str:
    try:
        collection = chroma_client.get_collection("resume_analysis")
    except:
        return ""
    
    query_embedding = embedding_model.encode([resume_text[:1000]]).tolist()
    
    results = collection.query(
        query_embeddings=query_embedding,
        n_results=n_results
    )

    documents = results['documents'][0]

    return "\n\n".join(documents)