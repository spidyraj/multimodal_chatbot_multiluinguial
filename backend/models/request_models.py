from pydantic import BaseModel
from typing import List, Optional

class ChatRequest(BaseModel):
    question: str
    chat_history: Optional[List[List[str]]] = []
    mode: Optional[str] = "natural"  # "natural" or "document"
    language: Optional[str] = "English"
    custom_instructions: Optional[str] = None
    approval_mode: Optional[str] = "auto"  # "auto" or "custom"
    session_id: Optional[str] = None
    attachment_paths: Optional[List[str]] = None


class ChatResumeRequest(BaseModel):
    thread_id: str
    approved: bool = True
    custom_instruction: Optional[str] = None
    language: Optional[str] = "English"


class YouTubeChatRequest(BaseModel):
    url: str
    question: str
    chat_history: Optional[List[List[str]]] = []
    language: Optional[str] = "English"

class YouTubeSummaryRequest(BaseModel):
    url: str
    language: Optional[str] = "English"

class ProjectCreate(BaseModel):
    name: str
    instruction: str
    description: Optional[str] = None
