from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from db.session import get_db
from db.models import User, Conversation, Message
from auth.security import get_current_user
from typing import List, Optional
from pydantic import BaseModel
from datetime import datetime

router = APIRouter()


class MessageOut(BaseModel):
    id: int
    role: str
    content: str
    created_at: datetime
    source: str  # "document" or "audio"

    class Config:
        from_attributes = True


@router.get("/history")
def get_chat_history(
    limit: int = 50,
    source: str = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Return the last `limit` messages for the current user.
    Optionally filter by source: ?source=document or ?source=audio
    """
    query = (
        db.query(Message, Conversation.title.label("source"))
        .join(Conversation, Message.conversation_id == Conversation.id)
        .filter(Conversation.user_id == current_user.id)
    )
    if source:
        query = query.filter(Conversation.title == source)

    rows = query.order_by(Message.created_at.asc()).limit(limit).all()

    return [
        {
            "id": msg.id,
            "role": msg.role,
            "content": msg.content,
            "created_at": msg.created_at,
            "source": src
        }
        for msg, src in rows
    ]


@router.delete("/history")
def clear_chat_history(
    source: str = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Clear chat history for the current user. Optionally filter by source."""
    try:
        convs_query = db.query(Conversation).filter(Conversation.user_id == current_user.id)
        if source:
            convs_query = convs_query.filter(Conversation.title == source)
        convs = convs_query.all()
        for conv in convs:
            db.query(Message).filter(Message.conversation_id == conv.id).delete()
            db.delete(conv)
        db.commit()
        return {"message": "Chat history cleared"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


class ConversationProjectUpdate(BaseModel):
    project_id: Optional[int] = None


@router.get("/")
def list_conversations(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    convs = (
        db.query(Conversation)
        .filter(
            Conversation.user_id == current_user.id,
            (Conversation.is_deleted == False) | (Conversation.is_deleted == None)
        )
        .order_by(Conversation.created_at.desc())
        .all()
    )
    return [
        {
            "id": c.id,
            "title": c.title,
            "project_id": c.project_id,
            "is_pinned": bool(getattr(c, "is_pinned", False)),
            "created_at": c.created_at,
            "message_count": len(c.messages) if c.messages else 0
        }
        for c in convs
    ]


@router.post("/{conversation_id}/pin")
def toggle_conversation_pin(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    conv = (
        db.query(Conversation)
        .filter(Conversation.id == conversation_id, Conversation.user_id == current_user.id)
        .first()
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    current_pin = bool(getattr(conv, "is_pinned", False))
    conv.is_pinned = not current_pin
    db.commit()
    db.refresh(conv)
    return {"id": conv.id, "is_pinned": conv.is_pinned}


class ConversationTitleUpdate(BaseModel):
    title: str


@router.put("/{conversation_id}/title")
def update_conversation_title(
    conversation_id: int,
    payload: ConversationTitleUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    conv = (
        db.query(Conversation)
        .filter(Conversation.id == conversation_id, Conversation.user_id == current_user.id)
        .first()
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    conv.title = payload.title.strip()
    db.commit()
    db.refresh(conv)
    return {"id": conv.id, "title": conv.title}


@router.put("/{conversation_id}/project")
def update_conversation_project(
    conversation_id: int,
    payload: ConversationProjectUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    conv = (
        db.query(Conversation)
        .filter(Conversation.id == conversation_id, Conversation.user_id == current_user.id)
        .first()
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    conv.project_id = payload.project_id
    db.commit()
    db.refresh(conv)
    return {"id": conv.id, "project_id": conv.project_id}


@router.delete("/{conversation_id}")
def delete_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    conv = (
        db.query(Conversation)
        .filter(Conversation.id == conversation_id, Conversation.user_id == current_user.id)
        .first()
    )
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found")

    # Soft delete
    conv.is_deleted = True
    conv.is_pinned = False
    db.commit()
    return {"message": "Conversation deleted", "id": conversation_id}
