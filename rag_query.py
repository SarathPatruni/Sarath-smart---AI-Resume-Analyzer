from rag_setup import get_collection, get_embedding_model

def query_relevant_context(resume_text: str, n_results: int = 3) -> str:
    if n_results < 1:
        raise ValueError("n_results must be greater than zero.")

    collection = get_collection()
    result_count = collection.count()
    if not result_count:
        return ""

    query_embedding = get_embedding_model().encode([resume_text[:1000]]).tolist()
    results = collection.query(
        query_embeddings=query_embedding,
        n_results=min(n_results, result_count),
        where={"type": "job_description"},
    )
    documents = results["documents"][0] if results.get("documents") else []
    return "\n\n".join(document for document in documents if document)