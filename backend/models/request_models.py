from pydantic import BaseModel
from typing import List, Optional

class ChatRequest(BaseModel):
    question: str
    chat_history: Optional[List[List[str]]] = []
    mode: Optional[str] = "natural"  # "natural" or "document"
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
