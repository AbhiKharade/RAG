import chromadb
from chromadb.config import Settings as ChromaSettings
from sentence_transformers import SentenceTransformer
from typing import List, Dict, Any, Tuple
from ..config import settings
import os

class VectorStore:
    def __init__(self, db_dir: str = settings.CHROMA_DB_DIR, embedding_model_name: str = settings.embedding_model):
        # Ensure DB dir exists
        os.makedirs(db_dir, exist_ok=True)
        
        self.client = chromadb.PersistentClient(
            path=db_dir,
            settings=ChromaSettings(anonymized_telemetry=False)
        )
        self.collection_name = "rag_documents"
        self.collection = self.client.get_or_create_collection(name=self.collection_name)
        
        # Load embedding model
        self.embedding_model_name = embedding_model_name
        self.encoder = SentenceTransformer(embedding_model_name)

    def get_embeddings(self, texts: List[str]) -> List[List[float]]:
        embeddings = self.encoder.encode(texts, show_progress_bar=False)
        return embeddings.tolist()

    def add_chunks(self, chunks: List[Dict[str, Any]]):
        if not chunks:
            return

        texts = [chunk["text"] for chunk in chunks]
        metadatas = [chunk["metadata"] for chunk in chunks]
        ids = [chunk["id"] for chunk in chunks]
        
        embeddings = self.get_embeddings(texts)

        self.collection.add(
            ids=ids,
            embeddings=embeddings,
            metadatas=metadatas,
            documents=texts
        )

    def search(self, query: str, top_k: int = 5, where: Dict[str, Any] = None) -> Tuple[List[str], List[Dict[str, Any]], List[float]]:
        query_embedding = self.get_embeddings([query])[0]
        
        kwargs = {
            "query_embeddings": [query_embedding],
            "n_results": top_k,
            "include": ['documents', 'metadatas', 'distances']
        }
        if where:
            kwargs["where"] = where
            
        results = self.collection.query(**kwargs)
        
        if not results['documents'] or not results['documents'][0]:
            return [], [], []

        # Chroma returns distances (lower is better, depending on distance metric, default L2). 
        # Convert distances to similarity score (e.g., cosine similarity roughly 1 - distance/2 if normalized)
        # Assuming L2 distance for now, we'll invert it for a simple similarity proxy or just use raw distance
        # To make it simple: similarity = 1 / (1 + distance)
        
        documents = results['documents'][0]
        metadatas = results['metadatas'][0]
        distances = results['distances'][0]
        
        # Chroma's default 'l2' metric returns squared L2 distance.
        # Calculate similarity as 1 / (1 + distance) to ensure it stays between 0 and 1
        similarities = [1.0 / (1.0 + d) for d in distances]
        
        return documents, metadatas, similarities

    def delete_document(self, document_id: str):
        self.collection.delete(
            where={"document_id": document_id}
        )

# Singleton instance
vector_store = VectorStore()
