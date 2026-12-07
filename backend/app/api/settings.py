from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from pydantic import BaseModel
from ..config import settings as app_config
from ..database.connection import get_db
from ..database.models import AppSettings, User
from .dependencies import get_current_user

router = APIRouter()

class SettingsUpdate(BaseModel):
    llm_provider: str
    model_name: str
    embedding_model: str
    retrieval_top_k: int
    similarity_threshold: float
    simple_language: bool


RETIRED_GEMINI_MODELS = {"gemini-2.5-flash", "gemini-2.0-flash"}


def _default_gemini_model() -> str:
    configured = (app_config.GEMINI_MODEL or "").strip()
    if configured.startswith("gemini") and configured not in RETIRED_GEMINI_MODELS:
        return configured
    return "gemini-flash-lite-latest"


def _normalize_gemini_settings(setting: AppSettings) -> bool:
    """Ensure settings rows use Google Gemini instead of legacy local/other providers."""
    changed = False
    if setting.llm_provider != "Gemini":
        setting.llm_provider = "Gemini"
        changed = True
    current_model = (setting.model_name or "").strip()
    if not current_model.startswith("gemini") or current_model in RETIRED_GEMINI_MODELS:
        setting.model_name = _default_gemini_model()
        changed = True
    return changed


@router.get("/")
def get_settings(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    setting = db.query(AppSettings).filter(AppSettings.user_id == current_user.id).first()
    if not setting:
        setting = AppSettings(
            user_id=current_user.id,
            llm_provider="Gemini",
            model_name=_default_gemini_model(),
        )
        db.add(setting)
        db.commit()
        db.refresh(setting)
    elif _normalize_gemini_settings(setting):
        db.commit()
        db.refresh(setting)
    return setting

@router.put("/")
def update_settings(settings_data: SettingsUpdate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    setting = db.query(AppSettings).filter(AppSettings.user_id == current_user.id).first()
    if not setting:
        setting = AppSettings(user_id=current_user.id)
        db.add(setting)
    
    setting.llm_provider = "Gemini"
    candidate_model = (settings_data.model_name or "").strip()
    setting.model_name = (
        candidate_model
        if candidate_model.startswith("gemini") and candidate_model not in RETIRED_GEMINI_MODELS
        else _default_gemini_model()
    )
    setting.embedding_model = settings_data.embedding_model
    setting.retrieval_top_k = settings_data.retrieval_top_k
    setting.similarity_threshold = settings_data.similarity_threshold
    setting.simple_language = settings_data.simple_language
    
    db.commit()
    db.refresh(setting)
    return setting
