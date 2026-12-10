import os
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
from db.session import get_db
from db.models import Project, ProjectFile, Conversation, Message, User
from models.project_schema import (
    ProjectCreate, ProjectUpdate, ProjectOut, ProjectFileOut,
    ProjectConversationOut, ProjectChatRequest
)
from auth.security import get_current_user
from services.rag_service import RAGService

router = APIRouter()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
PINECONE_API_KEY = os.getenv("PINECONE_API_KEY")
PINECONE_INDEX_NAME = os.getenv("PINECONE_INDEX_NAME", "queryvault")

rag_service = RAGService(
    groq_api_key=GROQ_API_KEY,
    pinecone_api_key=PINECONE_API_KEY,
    index_name=PINECONE_INDEX_NAME
)


def format_project_out(project: Project) -> dict:
    return {
        "id": project.id,
        "name": project.name,
        "description": project.description,
        "instruction": project.instruction,
        "icon": getattr(project, "icon", "sparkles") or "sparkles",
        "color": getattr(project, "color", "indigo") or "indigo",
        "is_pinned": bool(getattr(project, "is_pinned", True)),
        "created_at": project.created_at,
        "files": [
            {
                "id": f.id,
                "project_id": f.project_id,
                "filename": f.filename,
                "file_size": f.file_size,
                "file_type": f.file_type,
                "created_at": f.created_at,
            }
            for f in (project.files or [])
        ],
        "conversations": [
            {
                "id": c.id,
                "title": c.title,
                "is_pinned": bool(getattr(c, "is_pinned", False)),
                "created_at": c.created_at,
                "message_count": len(c.messages) if c.messages else 0,
            }
            for c in (project.conversations or [])
        ]
    }


@router.get("/", response_model=List[ProjectOut])
def list_projects(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    projects = (
        db.query(Project)
        .filter(Project.owner_id == current_user.id)
        .order_by(Project.created_at.desc())
        .all()
    )
    return [format_project_out(p) for p in projects]


@router.post("/", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = Project(
        name=payload.name.strip(),
        description=(payload.description or "").strip(),
        instruction=(payload.instruction or "").strip(),
        icon=(payload.icon or "sparkles").strip(),
        color=(payload.color or "indigo").strip(),
        is_pinned=True if payload.is_pinned is None else payload.is_pinned,
        owner_id=current_user.id,
    )
    db.add(project)
    db.commit()
    db.refresh(project)
    return format_project_out(project)


@router.get("/{project_id}", response_model=ProjectOut)
def get_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.owner_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return format_project_out(project)


@router.put("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: int,
    payload: ProjectUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.owner_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    if payload.name is not None:
        project.name = payload.name.strip()
    if payload.description is not None:
        project.description = payload.description.strip()
    if payload.instruction is not None:
        project.instruction = payload.instruction.strip()
    if payload.icon is not None:
        project.icon = payload.icon.strip()
    if payload.color is not None:
        project.color = payload.color.strip()
    if payload.is_pinned is not None:
        project.is_pinned = payload.is_pinned

    db.commit()
    db.refresh(project)
    return format_project_out(project)


@router.post("/{project_id}/pin", response_model=ProjectOut)
def toggle_project_pin(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.owner_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    current_pin = bool(getattr(project, "is_pinned", True))
    project.is_pinned = not current_pin
    db.commit()
    db.refresh(project)
    return format_project_out(project)


@router.post("/{project_id}/conversations/{conversation_id}/pin")
def toggle_project_conversation_pin(
    project_id: int,
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    conv = (
        db.query(Conversation)
        .filter(
            Conversation.id == conversation_id,
            Conversation.project_id == project_id,
            Conversation.user_id == current_user.id
        )
        .first()
    )
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")

    current_pin = bool(getattr(conv, "is_pinned", False))
    conv.is_pinned = not current_pin
    db.commit()
    db.refresh(conv)
    return {"id": conv.id, "is_pinned": conv.is_pinned}


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.owner_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    # Clean up Pinecone vectors for this project
    try:
        rag_service.index.delete(delete_all=True, namespace=f"project_{project_id}")
    except Exception as e:
        print(f"Warning deleting pinecone project namespace: {e}")

    db.delete(project)
    db.commit()
    return


@router.post("/{project_id}/files", response_model=List[ProjectFileOut])
async def upload_project_files(
    project_id: int,
    files: List[UploadFile] = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.owner_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    # Index into Pinecone under project_{project_id}
    try:
        rag_service.process_files(files, current_user.id, mode="add", namespace=f"project_{project_id}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"File indexing failed: {str(e)}")

    saved_files = []
    for file in files:
        ext = os.path.splitext(file.filename)[1].upper().replace(".", "") or "FILE"
        size = 0
        try:
            file.file.seek(0, os.SEEK_END)
            size = file.file.tell()
            file.file.seek(0)
        except Exception:
            size = 1024

        pfile = ProjectFile(
            project_id=project.id,
            filename=file.filename,
            file_size=size,
            file_type=ext
        )
        db.add(pfile)
        saved_files.append(pfile)

    db.commit()
    for pf in saved_files:
        db.refresh(pf)

    return saved_files


@router.delete("/{project_id}/files/{file_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project_file(
    project_id: int,
    file_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    # Verify project exists and belongs to the authenticated user (prevents IDOR)
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.owner_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found or unauthorized")

    pfile = (
        db.query(ProjectFile)
        .filter(ProjectFile.id == file_id, ProjectFile.project_id == project.id)
        .first()
    )
    if not pfile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File not found")

    db.delete(pfile)
    db.commit()
    return



@router.post("/{project_id}/chat")
async def chat_in_project(
    project_id: int,
    request: ProjectChatRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    project = (
        db.query(Project)
        .filter(Project.id == project_id, Project.owner_id == current_user.id)
        .first()
    )
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    # Retrieve or create Conversation
    conversation = None
    if request.conversation_id:
        conversation = (
            db.query(Conversation)
            .filter(
                Conversation.id == request.conversation_id,
                Conversation.project_id == project.id,
                Conversation.user_id == current_user.id
            )
            .first()
        )

    if not conversation:
        # Generate title from question (first 40 chars)
        conv_title = request.question.strip()[:40] or "New Chat"
        conversation = Conversation(
            user_id=current_user.id,
            project_id=project.id,
            title=conv_title
        )
        db.add(conversation)
        db.commit()
        db.refresh(conversation)

    history = [tuple(msg) for msg in (request.chat_history or [])]

    try:
        response = rag_service.get_response(
            question=request.question,
            chat_history=history,
            user_id=current_user.id,
            language=request.language or "English",
            namespace=f"project_{project.id}",
            custom_instructions=project.instruction
        )

        user_msg = Message(conversation_id=conversation.id, role="user", content=request.question)
        bot_msg = Message(conversation_id=conversation.id, role="bot", content=response["answer"])
        db.add(user_msg)
        db.add(bot_msg)
        db.commit()

        return {
            "answer": response["answer"],
            "audio_url": response.get("audio_url"),
            "conversation_id": conversation.id,
            "conversation_title": conversation.title
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{project_id}/conversations/{conversation_id}/messages")
def get_project_conversation_messages(
    project_id: int,
    conversation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    conversation = (
        db.query(Conversation)
        .filter(
            Conversation.id == conversation_id,
            Conversation.project_id == project_id,
            Conversation.user_id == current_user.id
        )
        .first()
    )
    if not conversation:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")

    messages = (
        db.query(Message)
        .filter(Message.conversation_id == conversation.id)
        .order_by(Message.created_at.asc())
        .all()
    )
    return [
        {
            "id": m.id,
            "role": m.role,
            "content": m.content,
            "created_at": m.created_at
        }
        for m in messages
    ]
