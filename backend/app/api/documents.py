import os
import shutil
import uuid
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.orm import Session
from ..database.connection import get_db
from ..database.models import Document, User
from .dependencies import get_current_user
from ..rag.document_processor import DocumentProcessor
from ..rag.vector_store import vector_store
from ..config import settings

router = APIRouter()
processor = DocumentProcessor()

@router.post("/upload")
async def upload_document(file: UploadFile = File(...), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    try:
        # Save file locally
        os.makedirs(settings.UPLOAD_DIR, exist_ok=True)
        file_id = str(uuid.uuid4())
        file_path = os.path.join(settings.UPLOAD_DIR, f"{file_id}_{file.filename}")
        
        with open(file_path, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)
            
        # Create database entry
        db_doc = Document(
            id=file_id,
            user_id=current_user.id,
            file_name=file.filename,
            file_type=file.content_type,
            processing_status="Processing"
        )
        db.add(db_doc)
        db.commit()
        db.refresh(db_doc)
        
        # Process and Chunk
        chunks = processor.process_document(file_path, file.filename, file.content_type, file_id)
        
        # Inject user_id into chunk metadata
        for chunk in chunks:
            if "metadata" not in chunk:
                chunk["metadata"] = {}
            chunk["metadata"]["user_id"] = current_user.id

        # Embed and Store in ChromaDB
        if chunks:
            vector_store.add_chunks(chunks)
            db_doc.num_chunks = len(chunks)
            db_doc.processing_status = "Completed"
        else:
            db_doc.processing_status = "Failed - No content"
            
        db.commit()
        db.refresh(db_doc)
        
        return {"message": "Upload successful", "document": db_doc}
        
    except Exception as e:
        if 'db_doc' in locals() and db_doc:
            db_doc.processing_status = "Failed"
            db.commit()
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/")
def get_documents(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(Document).filter(Document.user_id == current_user.id).order_by(Document.upload_date.desc()).all()

@router.delete("/{document_id}")
def delete_document(document_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    doc = db.query(Document).filter(Document.id == document_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
        
    # Delete from ChromaDB
    try:
        vector_store.delete_document(document_id)
    except Exception as e:
        print(f"Error deleting from vector store: {e}")
        
    # Delete file
    try:
        file_path = os.path.join(settings.UPLOAD_DIR, f"{document_id}_{doc.file_name}")
        if os.path.exists(file_path):
            os.remove(file_path)
    except Exception as e:
        print(f"Error deleting file: {e}")
        
    # Delete from DB
    db.delete(doc)
    db.commit()
    
    return {"message": "Document deleted"}
