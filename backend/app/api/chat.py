from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
import json
from pydantic import BaseModel
from sqlalchemy.orm import Session
from ..database.connection import get_db
from ..database.models import ChatMessage, AppSettings, ChatSession, User
from .dependencies import get_current_user
from ..rag.pipeline import rag_pipeline

router = APIRouter()


class ChatRequest(BaseModel):
    query: str
    session_id: str = "default"


def _resolve_session(
    db: Session,
    requested_session_id: str,
    user_id: int,
    create_title_from: str | None = None,
) -> ChatSession | None:
    """Resolve a user-owned chat session, scoping colliding IDs (like 'default') per user."""
    existing = db.query(ChatSession).filter(ChatSession.id == requested_session_id).first()
    if existing and existing.user_id == user_id:
        return existing

    target_id = requested_session_id
    if existing and existing.user_id != user_id:
        target_id = f"{requested_session_id}_user_{user_id}"
        scoped = (
            db.query(ChatSession)
            .filter(ChatSession.id == target_id, ChatSession.user_id == user_id)
            .first()
        )
        if scoped:
            return scoped

    if create_title_from is None:
        return None

    title = create_title_from[:30] + ("..." if len(create_title_from) > 30 else "")
    session = ChatSession(id=target_id, user_id=user_id, title=title)
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


@router.post("/")
def chat(request: ChatRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    settings = db.query(AppSettings).filter(AppSettings.user_id == current_user.id).first()
    if not settings:
        settings = AppSettings(user_id=current_user.id)
        db.add(settings)
        db.commit()

    session = _resolve_session(db, request.session_id, current_user.id, create_title_from=request.query)

    try:
        response = rag_pipeline.query(
            query=request.query,
            provider=settings.llm_provider,
            model=settings.model_name,
            top_k=settings.retrieval_top_k,
            similarity_threshold=settings.similarity_threshold,
            simple_language=settings.simple_language,
            user_id=current_user.id
        )

        user_msg = ChatMessage(session_id=session.id, role="user", content=request.query)
        ai_msg = ChatMessage(
            session_id=session.id,
            role="ai",
            content=response["answer"],
            source_type=response["source_type"],
            sources=json.dumps(response.get("sources", [])),
        )
        db.add(user_msg)
        db.add(ai_msg)
        db.commit()

        return response

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/stream")
def chat_stream(request: ChatRequest, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    settings = db.query(AppSettings).filter(AppSettings.user_id == current_user.id).first()
    if not settings:
        settings = AppSettings(user_id=current_user.id)
        db.add(settings)
        db.commit()

    session = _resolve_session(db, request.session_id, current_user.id, create_title_from=request.query)

    try:
        gen = rag_pipeline.query(
            query=request.query,
            provider=settings.llm_provider,
            model=settings.model_name,
            top_k=settings.retrieval_top_k,
            similarity_threshold=settings.similarity_threshold,
            simple_language=settings.simple_language,
            user_id=current_user.id,
            stream=True
        )

        def stream_and_save():
            full_answer = ""
            source_type = "online"
            sources_list = []
            for item_str in gen:
                item = json.loads(item_str)
                if item["type"] == "meta":
                    source_type = item["source_type"]
                    sources_list = item.get("sources", [])
                elif item["type"] == "chunk":
                    full_answer += item["content"]
                yield item_str

            user_msg = ChatMessage(session_id=session.id, role="user", content=request.query)
            ai_msg = ChatMessage(
                session_id=session.id,
                role="ai",
                content=full_answer,
                source_type=source_type,
                sources=json.dumps(sources_list),
            )
            db.add(user_msg)
            db.add(ai_msg)
            db.commit()

        return StreamingResponse(stream_and_save(), media_type="application/x-ndjson")

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/history")
def get_history(session_id: str = "default", db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    session = _resolve_session(db, session_id, current_user.id)
    if not session:
        return []
    return db.query(ChatMessage).filter(ChatMessage.session_id == session.id).order_by(ChatMessage.created_at.asc()).all()


@router.get("/sessions")
def get_sessions(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return db.query(ChatSession).filter(ChatSession.user_id == current_user.id).order_by(ChatSession.created_at.desc()).all()


@router.delete("/sessions/{session_id}")
def delete_session(session_id: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    session = _resolve_session(db, session_id, current_user.id)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    db.query(ChatMessage).filter(ChatMessage.session_id == session.id).delete()
    db.delete(session)
    db.commit()
    return {"message": "Session deleted successfully"}
