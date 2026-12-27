from fastapi import APIRouter, Depends, HTTPException
from db.models import User
from db.mongo import (
    list_user_chat_sessions_mongo,
    delete_user_session_mongo,
    mongo_get_chat_history,
    mongo_clear_chat_history,
    mongo_list_conversations,
    mongo_toggle_conversation_pin,
    mongo_update_conversation_title,
    mongo_update_conversation_project,
    mongo_delete_conversation,
)
from db.redis_store import get_session_context_with_fallback, delete_session_redis
from auth.security import get_current_user
from typing import Optional
from pydantic import BaseModel

router = APIRouter()


@router.get("/history")
def get_chat_history(
    limit: int = 50,
    source: str = None,
    current_user: User = Depends(get_current_user),
):
    """Return the last `limit` messages for the current user from MongoDB."""
    return mongo_get_chat_history(current_user.id, limit=limit, source=source)


@router.delete("/history")
def clear_chat_history(
    source: str = None,
    current_user: User = Depends(get_current_user),
):
    """Clear chat history for the current user in MongoDB."""
    try:
        mongo_clear_chat_history(current_user.id, source=source)
        return {"message": "Chat history cleared"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


class ConversationProjectUpdate(BaseModel):
    project_id: Optional[int] = None


@router.get("/")
def list_conversations(current_user: User = Depends(get_current_user)):
    return mongo_list_conversations(current_user.id)


@router.post("/{conversation_id}/pin")
def toggle_conversation_pin(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
):
    res = mongo_toggle_conversation_pin(current_user.id, conversation_id)
    if not res:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return res


class ConversationTitleUpdate(BaseModel):
    title: str


@router.put("/{conversation_id}/title")
def update_conversation_title(
    conversation_id: int,
    payload: ConversationTitleUpdate,
    current_user: User = Depends(get_current_user),
):
    res = mongo_update_conversation_title(current_user.id, conversation_id, payload.title)
    if not res:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return res


@router.put("/{conversation_id}/project")
def update_conversation_project(
    conversation_id: int,
    payload: ConversationProjectUpdate,
    current_user: User = Depends(get_current_user),
):
    res = mongo_update_conversation_project(current_user.id, conversation_id, payload.project_id)
    if not res:
        raise HTTPException(status_code=404, detail="Conversation not found")
    return res


@router.delete("/{conversation_id}")
def delete_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
):
    if not mongo_delete_conversation(current_user.id, conversation_id):
        raise HTTPException(status_code=404, detail="Conversation not found")
    return {"message": "Conversation deleted", "id": conversation_id}


@router.get("/mongo/sessions")
def list_mongo_sessions(
    limit: int = 50,
    current_user: User = Depends(get_current_user),
):
    """List all MongoDB chat sessions for the current user."""
    return {"sessions": list_user_chat_sessions_mongo(current_user.id, limit=limit)}


@router.get("/mongo/sessions/{session_id}")
def get_mongo_session_messages(
    session_id: str,
    limit: int = 200,
    current_user: User = Depends(get_current_user),
):
    """Get all messages for a specific user chat session (checks Redis first, falls back to MongoDB)."""
    messages, source = get_session_context_with_fallback(current_user.id, session_id, limit=limit)
    return {
        "session_id": session_id,
        "source": source,
        "messages": messages,
    }


@router.delete("/mongo/sessions/{session_id}")
def delete_mongo_session(
    session_id: str,
    current_user: User = Depends(get_current_user),
):
    """Delete a specific user chat session and its messages from Redis and MongoDB."""
    delete_session_redis(current_user.id, session_id)
    deleted = delete_user_session_mongo(current_user.id, session_id)
    return {"deleted": deleted, "session_id": session_id}
