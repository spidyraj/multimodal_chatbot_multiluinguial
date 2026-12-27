from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, Form
from typing import List
from models.request_models import ChatRequest, ChatResumeRequest
from db.models import User
from db.mongo import (
    save_chat_turn_mongo,
    get_chat_session_meta_mongo,
    update_chat_session_title_mongo,
    mongo_get_or_create_conversation,
    mongo_save_conversation_message,
)
from db.redis_store import append_chat_turn_redis, get_session_context_with_fallback
from services.rag_service import RAGService
from auth.security import get_current_user
import os
import re

router = APIRouter()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
PINECONE_API_KEY = os.getenv("PINECONE_API_KEY")
PINECONE_INDEX_NAME = os.getenv("PINECONE_INDEX_NAME", "queryvault")

rag_service = RAGService(
    groq_api_key=GROQ_API_KEY,
    pinecone_api_key=PINECONE_API_KEY,
    index_name=PINECONE_INDEX_NAME
)


def _generate_llm_session_title(context_text: str, fallback: str) -> str:
    """Generate a concise 3-5 word session title using the configured LLM."""
    clean_fallback = (fallback or "New Chat").strip()[:45] or "New Chat"
    llm = getattr(rag_service, "llm", None)
    if llm is None:
        return clean_fallback
    try:
        prompt = (
            "Summarize the following conversation into a concise 3 to 5 word title. "
            "Return ONLY the plain title with no quotes, no markdown, and no trailing punctuation.\n\n"
            f"{context_text[:1500]}"
        )
        ai_msg = llm.invoke(prompt)
        raw = getattr(ai_msg, "content", str(ai_msg)) or ""
        title = re.sub(r'^["\'`#*:\-\s]+|["\'`#*.:!?\s]+$', "", raw.strip().splitlines()[0])
        return title[:60] if title else clean_fallback
    except Exception:
        return clean_fallback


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
            attachment_paths=request.attachment_paths,
        )
        # Persist to MongoDB & Redis (per-user, per-chat, per-session)
        if not response.get("requires_approval"):
            fallback_title = (request.question or "New Chat").strip()[:45] or "New Chat"
            conv = mongo_get_or_create_conversation(
                current_user.id,
                title=fallback_title,
                session_id=sess_id,
            )
            mongo_save_conversation_message(conv["id"], "user", request.question)
            mongo_save_conversation_message(conv["id"], "bot", response["answer"])
            try:
                save_chat_turn_mongo(
                    user_id=current_user.id,
                    username=current_user.username,
                    session_id=sess_id,
                    chat_title=fallback_title,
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
                    already_in_mongo=True,
                )
            except Exception as redis_exc:
                print(f"Redis save warning: {redis_exc}")

            # Auto-name session with LLM on 1st chat (message_count == 2) and refine on 3rd chat (message_count == 6)
            final_title = conv.get("title") or fallback_title
            try:
                meta = get_chat_session_meta_mongo(current_user.id, sess_id)
                msg_count = int((meta or {}).get("message_count") or 0)
                if msg_count == 2:
                    snippet = f"User: {request.question}\nAssistant: {response['answer'][:400]}"
                    final_title = _generate_llm_session_title(snippet, fallback_title)
                    update_chat_session_title_mongo(current_user.id, sess_id, final_title)
                elif msg_count == 6:
                    recent_msgs, _ = get_session_context_with_fallback(current_user.id, sess_id, limit=6)
                    if recent_msgs:
                        transcript = "\n".join(
                            f"{m.get('role', 'user').capitalize()}: {str(m.get('content', ''))[:240]}"
                            for m in recent_msgs[-6:]
                        )
                    else:
                        transcript = f"User: {request.question}\nAssistant: {response['answer'][:400]}"
                    final_title = _generate_llm_session_title(transcript, final_title)
                    update_chat_session_title_mongo(current_user.id, sess_id, final_title)
                elif meta and meta.get("title"):
                    final_title = meta["title"]
            except Exception as title_exc:
                print(f"Session auto-title warning: {title_exc}")

            response["session_id"] = sess_id
            response["session_title"] = final_title
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/chat/resume")
async def chat_resume(
    request: ChatResumeRequest,
    current_user: User = Depends(get_current_user),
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
        conv = mongo_get_or_create_conversation(current_user.id, title="document")
        mongo_save_conversation_message(conv["id"], "bot", response["answer"])
        return response
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

