import os
from fastapi import APIRouter, UploadFile, File, Form, HTTPException, Depends
from services.audio_service import AudioService
from db.models import User
from db.mongo import (
    save_chat_turn_mongo,
    mongo_get_or_create_conversation,
    mongo_save_conversation_message,
)
from db.redis_store import append_chat_turn_redis
from auth.security import get_current_user
from pydantic import BaseModel
from typing import List

router = APIRouter()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
audio_service = AudioService(api_key=GROQ_API_KEY)


class AudioChatRequest(BaseModel):
    session_id: str
    question: str
    chat_history: List[List[str]] = []
    language: str = "English"


MAX_AUDIO_SIZE = 50 * 1024 * 1024  # 50 MB
ALLOWED_AUDIO_EXTENSIONS = {".mp3", ".wav", ".m4a", ".ogg", ".webm"}


@router.post("/transcribe")
@router.post("/upload")
async def upload_audio(
    file: UploadFile = File(...),
    language: str = Form("English"),
    current_user: User = Depends(get_current_user),
):
    """Upload an audio file, transcribe it with Whisper, and return summary + session_id for chat."""
    safe_filename = os.path.basename(file.filename or "audio.mp3")
    ext = os.path.splitext(safe_filename)[1].lower()
    if ext not in ALLOWED_AUDIO_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported audio format. Allowed formats: MP3, WAV, M4A, OGG, WEBM."
        )

    try:
        file_bytes = await file.read()
        if len(file_bytes) > MAX_AUDIO_SIZE:
            raise HTTPException(
                status_code=400,
                detail=f"Audio file exceeds maximum allowed size of 50MB."
            )
        result = audio_service.process_audio(file_bytes, safe_filename, language, user_id=current_user.id)
        return result
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))



@router.post("/chat")
async def audio_chat(
    request: AudioChatRequest,
    current_user: User = Depends(get_current_user),
):
    """Chat with the uploaded audio using RAG."""
    try:
        result = audio_service.chat(
            session_id=request.session_id,
            question=request.question,
            chat_history=request.chat_history,
            language=request.language,
            user_id=current_user.id,
        )
        # Persist Q&A to MongoDB & Redis (per-user, per-session)
        conv = mongo_get_or_create_conversation(current_user.id, title="audio")
        mongo_save_conversation_message(conv["id"], "user", request.question)
        mongo_save_conversation_message(conv["id"], "bot", result["answer"])
        try:
            save_chat_turn_mongo(
                user_id=current_user.id,
                username=current_user.username,
                session_id=f"audio_{request.session_id}",
                chat_title=f"Audio: {request.question[:50]}",
                mode="audio",
                language=request.language or "English",
                user_message=request.question,
                bot_message=result["answer"],
                metadata={"audio_session_id": request.session_id, "audio_url": result.get("audio_url")},
            )
        except Exception as mongo_exc:
            print(f"MongoDB audio save warning: {mongo_exc}")
        try:
            append_chat_turn_redis(
                user_id=current_user.id,
                session_id=f"audio_{request.session_id}",
                user_message=request.question,
                bot_message=result["answer"],
                mode="audio",
                language=request.language or "English",
                metadata={"audio_session_id": request.session_id, "audio_url": result.get("audio_url")},
            )
        except Exception as redis_exc:
            print(f"Redis audio save warning: {redis_exc}")
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
