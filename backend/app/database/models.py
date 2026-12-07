from sqlalchemy import Column, Integer, String, DateTime, Float, ForeignKey, Boolean
from sqlalchemy.sql import func
from .connection import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String, unique=True, index=True)
    full_name = Column(String)
    password_hash = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class Document(Base):
    __tablename__ = "documents"

    id = Column(String, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    file_name = Column(String, index=True)
    file_type = Column(String)
    upload_date = Column(DateTime(timezone=True), server_default=func.now())
    num_chunks = Column(Integer, default=0)
    processing_status = Column(String, default="Uploading")

class ChatSession(Base):
    __tablename__ = "chat_sessions"

    id = Column(String, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    title = Column(String)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(String, ForeignKey("chat_sessions.id"))
    role = Column(String) # "user" or "ai"
    content = Column(String)
    source_type = Column(String, nullable=True) # "document", "online", "mixed"
    sources = Column(String, nullable=True) # JSON serialized sources list
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class AppSettings(Base):
    __tablename__ = "settings"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"))
    llm_provider = Column(String, default="Gemini")
    model_name = Column(String, default="gemini-flash-lite-latest")
    embedding_model = Column(String, default="sentence-transformers/all-MiniLM-L6-v2")
    retrieval_top_k = Column(Integer, default=5)
    similarity_threshold = Column(Float, default=0.0)
    simple_language = Column(Boolean, default=False)
