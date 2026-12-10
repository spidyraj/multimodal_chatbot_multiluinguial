from pydantic import BaseModel
from typing import Optional

class TaskCreate(BaseModel):
    title: str
    content: Optional[str] = None

class TaskOut(BaseModel):
    id: int
    title: str
    content: Optional[str]
    created_at: str
    project_id: int
