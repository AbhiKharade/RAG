from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from ..database.connection import get_db
from ..database.models import Document, ChatMessage, ChatSession, User
from .dependencies import get_current_user
from collections import Counter
import datetime
import re

router = APIRouter()

STOPWORDS = {"what", "is", "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for", "with", "about", "as", "by", "of", "how", "can", "you", "my", "me", "tell", "explain", "why", "do", "does", "did", "are", "it", "this", "that", "i"}

@router.get("/")
def get_analytics(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Basic Stats
    total_documents = db.query(Document).filter(Document.user_id == current_user.id).count()
    total_chunks = db.query(func.sum(Document.num_chunks)).filter(Document.user_id == current_user.id).scalar() or 0
    
    # User's chat sessions
    user_session_ids = [s.id for s in db.query(ChatSession.id).filter(ChatSession.user_id == current_user.id).all()]
    
    if user_session_ids:
        user_msgs = db.query(ChatMessage).filter(ChatMessage.session_id.in_(user_session_ids), ChatMessage.role == "user").all()
        local_answers = db.query(ChatMessage).filter(
            ChatMessage.session_id.in_(user_session_ids),
            ChatMessage.role == "ai", 
            ChatMessage.source_type.in_(["document", "mixed"])
        ).count()
        online_answers = db.query(ChatMessage).filter(
            ChatMessage.session_id.in_(user_session_ids),
            ChatMessage.role == "ai", 
            ChatMessage.source_type == "online"
        ).count()
    else:
        user_msgs = []
        local_answers = 0
        online_answers = 0

    questions_asked = len(user_msgs)

    # Usage Over Time (last 7 days including today)
    today = datetime.datetime.now().date()
    days = [(today - datetime.timedelta(days=i)) for i in range(6, -1, -1)]
    day_names = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    
    usage_counts = {d: 0 for d in days}
    for msg in user_msgs:
        if msg.created_at:
            msg_date = msg.created_at.date()
            if msg_date in usage_counts:
                usage_counts[msg_date] += 1
                
    usage_data = [
        {"name": day_names[d.weekday()], "queries": usage_counts[d]}
        for d in days
    ]

    # Source Data
    total_answers = local_answers + online_answers
    if total_answers > 0:
        local_pct = int((local_answers / total_answers) * 100)
        online_pct = 100 - local_pct
    else:
        local_pct = 0
        online_pct = 0

    source_data = [
        {"name": "Local Documents", "value": local_pct, "color": "#22c55e"},
        {"name": "Online Knowledge", "value": online_pct, "color": "#3b82f6"}
    ]

    # Top Topics (extract words from user queries)
    word_counter = Counter()
    for msg in user_msgs:
        if msg.content:
            words = re.findall(r'\b[a-zA-Z]{3,}\b', msg.content.lower())
            for w in words:
                if w not in STOPWORDS:
                    word_counter[w] += 1
                    
    top_words = word_counter.most_common(5)
    if not top_words:
        topic_data = [{"topic": "No data yet", "count": 0}]
    else:
        topic_data = [{"topic": w.title(), "count": c} for w, c in top_words]

    return {
        "docs": total_documents,
        "chunks": total_chunks,
        "questions": questions_asked,
        "local": local_answers,
        "online": online_answers,
        "usageData": usage_data,
        "sourceData": source_data,
        "topicData": topic_data
    }
