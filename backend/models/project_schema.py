from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime

class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None
    instruction: Optional[str] = None
    icon: Optional[str] = "sparkles"
    color: Optional[str] = "indigo"
    is_pinned: Optional[bool] = True

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    instruction: Optional[str] = None
    icon: Optional[str] = None
    color: Optional[str] = None
    is_pinned: Optional[bool] = None

class ProjectFileOut(BaseModel):
    id: int
    project_id: int
    filename: str
    file_size: int
    file_type: str
    file_url: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True

class ProjectConversationOut(BaseModel):
    id: int
    title: str
    is_pinned: bool = False
    created_at: datetime
    message_count: int = 0

    class Config:
        from_attributes = True

class ProjectOut(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    instruction: Optional[str] = None
    icon: Optional[str] = "sparkles"
    color: Optional[str] = "indigo"
    is_pinned: bool = True
    created_at: datetime
    files: List[ProjectFileOut] = []
    conversations: List[ProjectConversationOut] = []

    class Config:
        from_attributes = True

class ProjectChatRequest(BaseModel):
    question: str
    chat_history: Optional[List[List[str]]] = []
    conversation_id: Optional[int] = None
    language: Optional[str] = "English"
