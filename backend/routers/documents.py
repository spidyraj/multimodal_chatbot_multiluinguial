from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, Form
from typing import List
from models.request_models import ChatRequest, ChatResumeRequest
from db.models import User
from db.mongo import (
    save_chat_turn_mongo,
    mongo_get_or_create_conversation,
    mongo_save_conversation_message,
)
from db.redis_store import append_chat_turn_redis, get_session_context_with_fallback
from services.rag_service import RAGService
from auth.security import get_current_user
import os

router = APIRouter()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
PINECONE_API_KEY = os.getenv("PINECONE_API_KEY")
PINECONE_INDEX_NAME = os.getenv("PINECONE_INDEX_NAME", "queryvault")

rag_service = RAGService(
    groq_api_key=GROQ_API_KEY,
    pinecone_api_key=PINECONE_API_KEY,
    index_name=PINECONE_INDEX_NAME
)


@router.post("/upload")
async def upload_documents(
    files: List[UploadFile] = File(...),
    mode: str = Form("replace"),
    current_user: User = Depends(get_current_user),
):
    try:
        result = rag_service.process_files(files, current_user.id, mode=mode)
        return {"message": result, "mode": mode}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/chat")
async def chat(
    request: ChatRequest,
    language: str = "English",
    current_user: User = Depends(get_current_user),
):
    history = [tuple(msg) for msg in (request.chat_history or [])]
    chat_mode = getattr(request, "mode", "natural") or "natural"
    req_lang = getattr(request, "language", language) or language
    approval_mode = getattr(request, "approval_mode", "auto") or "auto"
    sess_id = (getattr(request, "session_id", None) or "").strip() or f"user_{current_user.id}_{chat_mode}"

    # Stateless context hydration: if client didn't pass history, load from Redis -> MongoDB
    if not history:
        cached_msgs, _ = get_session_context_with_fallback(current_user.id, sess_id, limit=20)
        history = [
            (m.get("content", "") if m.get("role") == "user" else "", m.get("content", "") if m.get("role") == "bot" else "")
            for m in cached_msgs
        ]

    try:
        response = rag_service.get_response(
            question=request.question,
            chat_history=history,
            user_id=current_user.id,
            language=req_lang,
            custom_instructions=request.custom_instructions,
            mode=chat_mode,
            approval_mode=approval_mode,
        )
        # Persist to MongoDB & Redis (per-user, per-chat, per-session)
        if not response.get("requires_approval"):
            conv = mongo_get_or_create_conversation(current_user.id, title="document")
            mongo_save_conversation_message(conv["id"], "user", request.question)
            mongo_save_conversation_message(conv["id"], "bot", response["answer"])
            try:
                save_chat_turn_mongo(
                    user_id=current_user.id,
                    username=current_user.username,
                    session_id=sess_id,
                    chat_title=request.question[:60],
                    mode=chat_mode,
                    language=req_lang,
                    user_message=request.question,
                    bot_message=response["answer"],
                    metadata={"audio_url": response.get("audio_url")},
                )
            except Exception as mongo_exc:
                print(f"MongoDB save warning: {mongo_exc}")
            try:
                append_chat_turn_redis(
                    user_id=current_user.id,
                    session_id=sess_id,
                    user_message=request.question,
                    bot_message=response["answer"],
                    mode=chat_mode,
                    language=req_lang,
                    metadata={"audio_url": response.get("audio_url")},
                )
            except Exception as redis_exc:
                print(f"Redis save warning: {redis_exc}")
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/chat/resume")
async def chat_resume(
    request: ChatResumeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Resume a paused Custom-mode LangGraph tool generation after user picks options/approves."""
    if rag_service.orchestrator is None:
        raise HTTPException(status_code=400, detail="LangGraph orchestrator is not active.")
    try:
        response = rag_service.orchestrator.resume(
            thread_id=request.thread_id,
            approved=request.approved,
            custom_instruction=request.custom_instruction,
        )
        conv = get_or_create_conversation(db, current_user, source="document")
        save_message(db, conv.id, "bot", response["answer"])
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

