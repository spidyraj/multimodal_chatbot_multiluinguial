import os
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from typing import List
from db.models import User
from db.mongo import (
    mongo_list_projects,
    mongo_create_project,
    mongo_get_project,
    mongo_update_project,
    mongo_toggle_project_pin,
    mongo_delete_project,
    mongo_add_project_files,
    mongo_delete_project_file,
    mongo_get_conversation,
    mongo_create_conversation,
    mongo_save_conversation_message,
    mongo_toggle_conversation_pin,
    mongo_get_conversation_messages,
)
from models.project_schema import (
    ProjectCreate, ProjectUpdate, ProjectOut, ProjectFileOut,
    ProjectChatRequest,
)
from auth.security import get_current_user
from services.rag_service import RAGService
from services.storage_service import upload_bytes_to_supabase

router = APIRouter()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
PINECONE_API_KEY = os.getenv("PINECONE_API_KEY")
PINECONE_INDEX_NAME = os.getenv("PINECONE_INDEX_NAME", "queryvault")

rag_service = RAGService(
    groq_api_key=GROQ_API_KEY,
    pinecone_api_key=PINECONE_API_KEY,
    index_name=PINECONE_INDEX_NAME,
)


@router.get("/", response_model=List[ProjectOut])
def list_projects(current_user: User = Depends(get_current_user)):
    return mongo_list_projects(current_user.id)


@router.post("/", response_model=ProjectOut, status_code=status.HTTP_201_CREATED)
def create_project(
    payload: ProjectCreate,
    current_user: User = Depends(get_current_user),
):
    return mongo_create_project(
        user_id=current_user.id,
        name=payload.name,
        description=payload.description or "",
        instruction=payload.instruction or "",
        icon=payload.icon or "sparkles",
        color=payload.color or "indigo",
        is_pinned=True if payload.is_pinned is None else payload.is_pinned,
    )


@router.get("/{project_id}", response_model=ProjectOut)
def get_project(
    project_id: int,
    current_user: User = Depends(get_current_user),
):
    project = mongo_get_project(current_user.id, project_id)
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return project


@router.put("/{project_id}", response_model=ProjectOut)
def update_project(
    project_id: int,
    payload: ProjectUpdate,
    current_user: User = Depends(get_current_user),
):
    updates = {
        "name": payload.name.strip() if payload.name is not None else None,
        "description": payload.description.strip() if payload.description is not None else None,
        "instruction": payload.instruction.strip() if payload.instruction is not None else None,
        "icon": payload.icon.strip() if payload.icon is not None else None,
        "color": payload.color.strip() if payload.color is not None else None,
        "is_pinned": payload.is_pinned,
    }
    project = mongo_update_project(current_user.id, project_id, updates)
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return project


@router.post("/{project_id}/pin", response_model=ProjectOut)
def toggle_project_pin(
    project_id: int,
    current_user: User = Depends(get_current_user),
):
    project = mongo_toggle_project_pin(current_user.id, project_id)
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return project


@router.post("/{project_id}/conversations/{conversation_id}/pin")
def toggle_project_conversation_pin(
    project_id: int,
    conversation_id: int,
    current_user: User = Depends(get_current_user),
):
    res = mongo_toggle_conversation_pin(current_user.id, conversation_id, project_id=project_id)
    if not res:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
    return res


@router.delete("/{project_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project(
    project_id: int,
    current_user: User = Depends(get_current_user),
):
    project = mongo_get_project(current_user.id, project_id)
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    # Soft-delete only: keep Pinecone vectors intact so soft-deleted projects can be restored.
    mongo_delete_project(current_user.id, project_id)
    return


@router.post("/{project_id}/files", response_model=List[ProjectFileOut])
async def upload_project_files(
    project_id: int,
    files: List[UploadFile] = File(...),
    current_user: User = Depends(get_current_user),
):
    project = mongo_get_project(current_user.id, project_id)
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    try:
        rag_service.process_files(files, current_user.id, mode="add", namespace=f"project_{project_id}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"File indexing failed: {str(e)}")

    import re
    import uuid
    uploads_dir = os.path.abspath(os.path.join("static", "uploads"))
    os.makedirs(uploads_dir, exist_ok=True)

    files_meta = []
    for file in files:
        raw_name = os.path.basename(file.filename or "file")
        safe_name = re.sub(r"[^a-zA-Z0-9._-]+", "_", raw_name) or "file"
        ext = os.path.splitext(raw_name)[1].upper().replace(".", "") or "FILE"
        size = 0
        file_url = None
        try:
            file.file.seek(0)
            data = file.file.read()
            size = len(data)
            unique_name = f"{uuid.uuid4().hex[:10]}_{safe_name}"
            cloud_url = upload_bytes_to_supabase(
                data,
                remote_folder=f"projects/{project_id}",
                filename=unique_name,
                content_type=file.content_type,
            )
            if cloud_url:
                file_url = cloud_url
            else:
                with open(os.path.join(uploads_dir, unique_name), "wb") as out_f:
                    out_f.write(data)
                file_url = f"/static/uploads/{unique_name}"
        except Exception as upload_exc:
            print(f"Project file upload warning ({raw_name}): {upload_exc}")
            size = 0
        files_meta.append({
            "filename": raw_name,
            "file_size": size,
            "file_type": ext,
            "file_url": file_url,
        })

    return mongo_add_project_files(project_id, files_meta)


@router.delete("/{project_id}/files/{file_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_project_file(
    project_id: int,
    file_id: int,
    current_user: User = Depends(get_current_user),
):
    deleted = mongo_delete_project_file(current_user.id, project_id, file_id)
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project or file not found")
    return


@router.post("/{project_id}/chat")
async def chat_in_project(
    project_id: int,
    request: ProjectChatRequest,
    current_user: User = Depends(get_current_user),
):
    project = mongo_get_project(current_user.id, project_id)
    if not project:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    conversation = None
    if request.conversation_id:
        conversation = mongo_get_conversation(current_user.id, request.conversation_id, project_id=project_id)

    if not conversation:
        conv_title = request.question.strip()[:40] or "New Chat"
        conversation = mongo_create_conversation(
            user_id=current_user.id,
            title=conv_title,
            project_id=project_id,
        )

    history = [tuple(msg) for msg in (request.chat_history or [])]

    try:
        response = rag_service.get_response(
            question=request.question,
            chat_history=history,
            user_id=current_user.id,
            language=request.language or "English",
            namespace=f"project_{project_id}",
            custom_instructions=project.get("instruction"),
        )

        if response.get("requires_approval"):
            return {
                "answer": response["answer"],
                "audio_url": None,
                "requires_approval": True,
                "thread_id": response.get("thread_id"),
                "pending_action": response.get("pending_action"),
                "conversation_id": conversation["id"],
                "conversation_title": conversation["title"],
            }

        mongo_save_conversation_message(conversation["id"], "user", request.question)
        mongo_save_conversation_message(conversation["id"], "bot", response["answer"])

        return {
            "answer": response["answer"],
            "audio_url": response.get("audio_url"),
            "conversation_id": conversation["id"],
            "conversation_title": conversation["title"],
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/{project_id}/conversations/{conversation_id}/messages")
def get_project_conversation_messages(
    project_id: int,
    conversation_id: int,
    current_user: User = Depends(get_current_user),
):
    messages = mongo_get_conversation_messages(current_user.id, conversation_id, project_id=project_id)
    if messages is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found")
    return messages
