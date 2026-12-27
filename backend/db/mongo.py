"""MongoDB Atlas client and helpers for Query Vault 2.0."""

from __future__ import annotations

import os
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from dotenv import load_dotenv

load_dotenv()

MONGODB_URI = (os.getenv("MONGODB_URI") or os.getenv("MONGO_URI") or "").strip()
MONGODB_DB_NAME = (os.getenv("MONGODB_DB_NAME") or "queryvault").strip()

_mongo_client = None
_mongo_status = "not_configured"


def init_mongo() -> str:
    """Initialize and ping MongoDB Atlas if MONGODB_URI is configured."""
    global _mongo_client, _mongo_status

    if not MONGODB_URI or "<db_password>" in MONGODB_URI:
        _mongo_status = "needs_password" if "<db_password>" in MONGODB_URI else "not_configured"
        print(f"MongoDB status: {_mongo_status}")
        return _mongo_status

    try:
        from pymongo import MongoClient

        _mongo_client = MongoClient(MONGODB_URI, serverSelectionTimeoutMS=5000)
        _mongo_client.admin.command("ping")
        db = _mongo_client[MONGODB_DB_NAME]
        db["chat_sessions"].create_index([("user_id", 1), ("session_id", 1)], unique=True)
        db["chat_sessions"].create_index([("user_id", 1), ("updated_at", -1)])
        db["chat_messages"].create_index([("user_id", 1), ("session_id", 1), ("created_at", 1)])
        db["projects"].create_index([("owner_id", 1), ("id", 1)], unique=True)
        db["project_files"].create_index([("project_id", 1), ("id", 1)], unique=True)
        db["conversations"].create_index([("user_id", 1), ("id", 1)], unique=True)
        db["messages"].create_index([("conversation_id", 1), ("created_at", 1)])
        _mongo_status = "connected"
        print(f"MongoDB connected successfully: db={MONGODB_DB_NAME}")
    except Exception as exc:
        _mongo_client = None
        _mongo_status = f"error: {exc}"
        print(f"Warning: MongoDB connection failed ({exc}).")

    return _mongo_status


def get_mongo_db():
    """Return the configured MongoDB Database instance, or None if unavailable."""
    if _mongo_client is None:
        return None
    return _mongo_client[MONGODB_DB_NAME]


def get_mongo_status() -> str:
    return _mongo_status


def mongo_insert_one(collection_name: str, document: Dict[str, Any]) -> Optional[str]:
    """Insert a document into a MongoDB collection when connected; returns inserted ID or None."""
    db = get_mongo_db()
    if db is None:
        return None
    res = db[collection_name].insert_one(dict(document))
    return str(res.inserted_id)


def save_chat_turn_mongo(
    user_id: int,
    username: str,
    session_id: str,
    chat_title: str,
    mode: str,
    language: str,
    user_message: str,
    bot_message: str,
    metadata: Optional[Dict[str, Any]] = None,
) -> bool:
    """Persist a user+bot chat turn in MongoDB scoped by user_id and session_id."""
    db = get_mongo_db()
    if db is None:
        return False

    now = datetime.now(timezone.utc)
    clean_title = (chat_title or user_message or "New Chat").strip()[:80]

    res = db["chat_sessions"].find_one_and_update(
        {"user_id": user_id, "session_id": session_id},
        {
            "$set": {
                "username": username,
                "mode": mode,
                "language": language,
                "updated_at": now,
                "last_message": (bot_message or "")[:200],
            },
            "$setOnInsert": {
                "title": clean_title,
                "created_at": now,
            },
            "$inc": {"message_count": 2},
        },
        upsert=True,
        return_document=True,
    )

    db["chat_messages"].insert_many([
        {
            "user_id": user_id,
            "username": username,
            "session_id": session_id,
            "role": "user",
            "content": user_message,
            "mode": mode,
            "language": language,
            "created_at": now,
        },
        {
            "user_id": user_id,
            "username": username,
            "session_id": session_id,
            "role": "bot",
            "content": bot_message,
            "mode": mode,
            "language": language,
            "metadata": metadata or {},
            "created_at": now,
        },
    ])
    return True


def get_chat_session_meta_mongo(user_id: int, session_id: str) -> Optional[Dict[str, Any]]:
    """Return metadata (title, message_count, etc.) for a user's chat session."""
    db = get_mongo_db()
    if db is None:
        return None
    return db["chat_sessions"].find_one({"user_id": user_id, "session_id": session_id}, {"_id": 0})


def update_chat_session_title_mongo(user_id: int, session_id: str, new_title: str) -> None:
    """Update the session title in both chat_sessions and conversations collections."""
    db = get_mongo_db()
    if db is None:
        return
    clean = (new_title or "New Chat").strip()[:80]
    db["chat_sessions"].update_one(
        {"user_id": user_id, "session_id": session_id},
        {"$set": {"title": clean, "updated_at": datetime.now(timezone.utc)}},
    )
    db["conversations"].update_one(
        {"user_id": user_id, "session_id": session_id, "is_deleted": {"$ne": True}},
        {"$set": {"title": clean}},
    )


def list_user_chat_sessions_mongo(user_id: int, limit: int = 50) -> List[Dict[str, Any]]:
    """List MongoDB chat sessions for a given user, newest first."""
    db = get_mongo_db()
    if db is None:
        return []
    cursor = (
        db["chat_sessions"]
        .find({"user_id": user_id, "is_deleted": {"$ne": True}}, {"_id": 0})
        .sort("updated_at", -1)
        .limit(limit)
    )
    items = []
    for doc in cursor:
        for dt_key in ("created_at", "updated_at"):
            if isinstance(doc.get(dt_key), datetime):
                doc[dt_key] = doc[dt_key].isoformat()
        items.append(doc)
    return items


def get_session_messages_mongo(user_id: int, session_id: str, limit: int = 200) -> List[Dict[str, Any]]:
    """Fetch chronological messages for a user's specific chat session."""
    db = get_mongo_db()
    if db is None:
        return []
    cursor = (
        db["chat_messages"]
        .find({"user_id": user_id, "session_id": session_id, "is_deleted": {"$ne": True}}, {"_id": 0})
        .sort("created_at", 1)
        .limit(limit)
    )
    msgs = []
    for doc in cursor:
        if isinstance(doc.get("created_at"), datetime):
            doc["created_at"] = doc["created_at"].isoformat()
        msgs.append(doc)
    return msgs


def delete_user_session_mongo(user_id: int, session_id: str) -> bool:
    """Soft-delete a user's chat session and its messages in MongoDB."""
    db = get_mongo_db()
    if db is None:
        return False
    now = datetime.now(timezone.utc)
    db["chat_messages"].update_many(
        {"user_id": user_id, "session_id": session_id},
        {"$set": {"is_deleted": True, "deleted_at": now}},
    )
    res = db["chat_sessions"].update_one(
        {"user_id": user_id, "session_id": session_id},
        {"$set": {"is_deleted": True, "deleted_at": now}},
    )
    return res.matched_count > 0


# ---------------------------------------------------------------------------
# Projects, Project Files, Conversations & Messages in MongoDB (PostgreSQL = users only)
# ---------------------------------------------------------------------------

def _require_mongo():
    db = get_mongo_db()
    if db is None:
        init_mongo()
        db = get_mongo_db()
    if db is None:
        raise RuntimeError("MongoDB is not connected.")
    return db


def _next_seq(name: str) -> int:
    from pymongo import ReturnDocument

    db = _require_mongo()
    doc = db["counters"].find_one_and_update(
        {"_id": name},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=ReturnDocument.AFTER,
    )
    return int(doc["seq"])


def _format_mongo_project(doc: Dict[str, Any]) -> Dict[str, Any]:
    db = _require_mongo()
    pid = doc["id"]
    files = list(
        db["project_files"]
        .find({"project_id": pid, "is_deleted": {"$ne": True}}, {"_id": 0})
        .sort("created_at", 1)
    )
    convs = list(
        db["conversations"]
        .find(
            {"project_id": pid, "user_id": doc["owner_id"], "is_deleted": {"$ne": True}},
            {"_id": 0},
        )
        .sort("created_at", -1)
    )
    conv_outs = []
    for c in convs:
        msg_count = db["messages"].count_documents({"conversation_id": c["id"]})
        conv_outs.append({
            "id": c["id"],
            "title": c["title"],
            "is_pinned": bool(c.get("is_pinned", False)),
            "created_at": c["created_at"],
            "message_count": msg_count,
        })
    return {
        "id": pid,
        "name": doc["name"],
        "description": doc.get("description") or "",
        "instruction": doc.get("instruction") or "",
        "icon": doc.get("icon") or "sparkles",
        "color": doc.get("color") or "indigo",
        "is_pinned": bool(doc.get("is_pinned", True)),
        "created_at": doc["created_at"],
        "files": files,
        "conversations": conv_outs,
    }


def mongo_list_projects(user_id: int) -> List[Dict[str, Any]]:
    db = _require_mongo()
    docs = list(
        db["projects"]
        .find({"owner_id": user_id, "is_deleted": {"$ne": True}}, {"_id": 0})
        .sort("created_at", -1)
    )
    return [_format_mongo_project(d) for d in docs]


def mongo_create_project(
    user_id: int,
    name: str,
    description: str = "",
    instruction: str = "",
    icon: str = "sparkles",
    color: str = "indigo",
    is_pinned: bool = True,
) -> Dict[str, Any]:
    db = _require_mongo()
    now = datetime.now(timezone.utc)
    doc = {
        "id": _next_seq("projects"),
        "owner_id": user_id,
        "name": name.strip(),
        "description": (description or "").strip(),
        "instruction": (instruction or "").strip(),
        "icon": (icon or "sparkles").strip(),
        "color": (color or "indigo").strip(),
        "is_pinned": bool(is_pinned),
        "created_at": now,
    }
    db["projects"].insert_one(dict(doc))
    return _format_mongo_project(doc)


def mongo_get_project(user_id: int, project_id: int) -> Optional[Dict[str, Any]]:
    db = _require_mongo()
    doc = db["projects"].find_one({"id": project_id, "owner_id": user_id, "is_deleted": {"$ne": True}}, {"_id": 0})
    return _format_mongo_project(doc) if doc else None


def mongo_update_project(user_id: int, project_id: int, updates: Dict[str, Any]) -> Optional[Dict[str, Any]]:
    db = _require_mongo()
    clean = {k: v for k, v in updates.items() if v is not None}
    if clean:
        db["projects"].update_one({"id": project_id, "owner_id": user_id, "is_deleted": {"$ne": True}}, {"$set": clean})
    return mongo_get_project(user_id, project_id)


def mongo_toggle_project_pin(user_id: int, project_id: int) -> Optional[Dict[str, Any]]:
    db = _require_mongo()
    doc = db["projects"].find_one({"id": project_id, "owner_id": user_id, "is_deleted": {"$ne": True}}, {"_id": 0})
    if not doc:
        return None
    new_pin = not bool(doc.get("is_pinned", True))
    db["projects"].update_one({"id": project_id, "owner_id": user_id}, {"$set": {"is_pinned": new_pin}})
    doc["is_pinned"] = new_pin
    return _format_mongo_project(doc)


def mongo_delete_project(user_id: int, project_id: int) -> bool:
    """Soft-delete a project, its files, and its conversations in MongoDB."""
    db = _require_mongo()
    now = datetime.now(timezone.utc)
    res = db["projects"].update_one(
        {"id": project_id, "owner_id": user_id, "is_deleted": {"$ne": True}},
        {"$set": {"is_deleted": True, "is_pinned": False, "deleted_at": now}},
    )
    if res.matched_count == 0:
        return False
    db["project_files"].update_many(
        {"project_id": project_id},
        {"$set": {"is_deleted": True, "deleted_at": now}},
    )
    db["conversations"].update_many(
        {"project_id": project_id, "user_id": user_id},
        {"$set": {"is_deleted": True, "is_pinned": False, "deleted_at": now}},
    )
    return True


def get_chat_session_meta_mongo(user_id: int, session_id: str) -> Optional[Dict[str, Any]]:
    """Return metadata (title, message_count, etc.) for a user's chat session."""
    db = get_mongo_db()
    if db is None:
        return None
    return db["chat_sessions"].find_one(
        {"user_id": user_id, "session_id": session_id, "is_deleted": {"$ne": True}},
        {"_id": 0},
    )


def update_chat_session_title_mongo(user_id: int, session_id: str, new_title: str) -> None:
    """Update the session title in both chat_sessions and conversations collections."""
    db = get_mongo_db()
    if db is None:
        return
    clean = (new_title or "New Chat").strip()[:80]
    db["chat_sessions"].update_one(
        {"user_id": user_id, "session_id": session_id},
        {"$set": {"title": clean, "updated_at": datetime.now(timezone.utc)}},
    )
    db["conversations"].update_one(
        {"user_id": user_id, "session_id": session_id, "is_deleted": {"$ne": True}},
        {"$set": {"title": clean}},
    )


def mongo_add_project_files(project_id: int, files_meta: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    db = _require_mongo()
    now = datetime.now(timezone.utc)
    inserted: List[Dict[str, Any]] = []
    for fm in files_meta:
        doc = {
            "id": _next_seq("project_files"),
            "project_id": project_id,
            "filename": fm["filename"],
            "file_size": fm.get("file_size", 0),
            "file_type": fm.get("file_type", "FILE"),
            "file_url": fm.get("file_url"),
            "created_at": now,
        }
        db["project_files"].insert_one(dict(doc))
        inserted.append(doc)
    return inserted


def mongo_delete_project_file(user_id: int, project_id: int, file_id: int) -> bool:
    db = _require_mongo()
    proj = db["projects"].find_one({"id": project_id, "owner_id": user_id, "is_deleted": {"$ne": True}}, {"id": 1})
    if not proj:
        return False
    res = db["project_files"].update_one(
        {"id": file_id, "project_id": project_id, "is_deleted": {"$ne": True}},
        {"$set": {"is_deleted": True, "deleted_at": datetime.now(timezone.utc)}},
    )
    return res.matched_count > 0


def mongo_get_or_create_conversation(
    user_id: int,
    title: str,
    project_id: Optional[int] = None,
    session_id: Optional[str] = None,
) -> Dict[str, Any]:
    db = _require_mongo()
    if session_id:
        doc = db["conversations"].find_one(
            {"user_id": user_id, "session_id": session_id, "is_deleted": {"$ne": True}},
            {"_id": 0},
        )
        if doc:
            return doc
        return mongo_create_conversation(
            user_id=user_id,
            title=title,
            project_id=project_id,
            session_id=session_id,
        )
    query: Dict[str, Any] = {"user_id": user_id, "title": title, "is_deleted": {"$ne": True}}
    if project_id is not None:
        query["project_id"] = project_id
    doc = db["conversations"].find_one(query, {"_id": 0}, sort=[("created_at", -1)])
    if doc:
        return doc
    return mongo_create_conversation(user_id=user_id, title=title, project_id=project_id)


def mongo_create_conversation(
    user_id: int,
    title: str,
    project_id: Optional[int] = None,
    session_id: Optional[str] = None,
) -> Dict[str, Any]:
    db = _require_mongo()
    doc = {
        "id": _next_seq("conversations"),
        "title": title,
        "user_id": user_id,
        "project_id": project_id,
        "session_id": session_id,
        "is_pinned": False,
        "is_deleted": False,
        "created_at": datetime.now(timezone.utc),
    }
    db["conversations"].insert_one(dict(doc))
    return doc


def mongo_get_conversation(
    user_id: int,
    conv_id: int,
    project_id: Optional[int] = None,
) -> Optional[Dict[str, Any]]:
    db = _require_mongo()
    query: Dict[str, Any] = {"id": conv_id, "user_id": user_id, "is_deleted": {"$ne": True}}
    if project_id is not None:
        query["project_id"] = project_id
    return db["conversations"].find_one(query, {"_id": 0})


def mongo_save_conversation_message(conversation_id: int, role: str, content: str) -> Dict[str, Any]:
    db = _require_mongo()
    doc = {
        "id": _next_seq("messages"),
        "conversation_id": conversation_id,
        "role": role,
        "content": content,
        "created_at": datetime.now(timezone.utc),
    }
    db["messages"].insert_one(dict(doc))
    return doc


def mongo_get_chat_history(user_id: int, limit: int = 50, source: Optional[str] = None) -> List[Dict[str, Any]]:
    db = _require_mongo()
    conv_q: Dict[str, Any] = {"user_id": user_id, "is_deleted": {"$ne": True}}
    if source:
        conv_q["title"] = source
    convs = list(db["conversations"].find(conv_q, {"id": 1, "title": 1, "_id": 0}))
    if not convs:
        return []
    title_map = {c["id"]: c["title"] for c in convs}
    msgs = list(
        db["messages"]
        .find({"conversation_id": {"$in": list(title_map.keys())}}, {"_id": 0})
        .sort("created_at", 1)
        .limit(limit)
    )
    return [
        {
            "id": m["id"],
            "role": m["role"],
            "content": m["content"],
            "created_at": m["created_at"],
            "source": title_map.get(m["conversation_id"], "document"),
        }
        for m in msgs
    ]


def mongo_clear_chat_history(user_id: int, source: Optional[str] = None) -> None:
    db = _require_mongo()
    conv_q: Dict[str, Any] = {"user_id": user_id}
    if source:
        conv_q["title"] = source
    convs = list(db["conversations"].find(conv_q, {"id": 1}))
    conv_ids = [c["id"] for c in convs]
    if conv_ids:
        db["messages"].delete_many({"conversation_id": {"$in": conv_ids}})
        db["conversations"].delete_many({"id": {"$in": conv_ids}})


def mongo_list_conversations(user_id: int) -> List[Dict[str, Any]]:
    db = _require_mongo()
    convs = list(
        db["conversations"]
        .find({"user_id": user_id, "is_deleted": {"$ne": True}}, {"_id": 0})
        .sort("created_at", -1)
    )
    out = []
    for c in convs:
        cnt = db["messages"].count_documents({"conversation_id": c["id"]})
        out.append({
            "id": c["id"],
            "title": c["title"],
            "project_id": c.get("project_id"),
            "session_id": c.get("session_id"),
            "is_pinned": bool(c.get("is_pinned", False)),
            "created_at": c["created_at"],
            "message_count": cnt,
        })
    return out


def mongo_toggle_conversation_pin(
    user_id: int,
    conv_id: int,
    project_id: Optional[int] = None,
) -> Optional[Dict[str, Any]]:
    db = _require_mongo()
    query: Dict[str, Any] = {"id": conv_id, "user_id": user_id, "is_deleted": {"$ne": True}}
    if project_id is not None:
        query["project_id"] = project_id
    doc = db["conversations"].find_one(query, {"_id": 0})
    if not doc:
        return None
    new_pin = not bool(doc.get("is_pinned", False))
    db["conversations"].update_one(query, {"$set": {"is_pinned": new_pin}})
    return {"id": conv_id, "is_pinned": new_pin}


def mongo_update_conversation_title(user_id: int, conv_id: int, title: str) -> Optional[Dict[str, Any]]:
    db = _require_mongo()
    clean_title = title.strip()
    doc = db["conversations"].find_one({"id": conv_id, "user_id": user_id, "is_deleted": {"$ne": True}}, {"_id": 0})
    if not doc:
        return None
    db["conversations"].update_one(
        {"id": conv_id, "user_id": user_id, "is_deleted": {"$ne": True}},
        {"$set": {"title": clean_title}},
    )
    if doc.get("session_id"):
        db["chat_sessions"].update_one(
            {"user_id": user_id, "session_id": doc["session_id"]},
            {"$set": {"title": clean_title[:80], "updated_at": datetime.now(timezone.utc)}},
        )
    return {"id": conv_id, "title": clean_title}


def mongo_update_conversation_project(user_id: int, conv_id: int, project_id: Optional[int]) -> Optional[Dict[str, Any]]:
    db = _require_mongo()
    res = db["conversations"].update_one(
        {"id": conv_id, "user_id": user_id, "is_deleted": {"$ne": True}},
        {"$set": {"project_id": project_id}},
    )
    if res.matched_count == 0:
        return None
    return {"id": conv_id, "project_id": project_id}


def mongo_delete_conversation(user_id: int, conv_id: int) -> bool:
    db = _require_mongo()
    now = datetime.now(timezone.utc)
    doc = db["conversations"].find_one({"id": conv_id, "user_id": user_id, "is_deleted": {"$ne": True}}, {"_id": 0})
    if not doc:
        return False
    db["conversations"].update_one(
        {"id": conv_id, "user_id": user_id},
        {"$set": {"is_deleted": True, "is_pinned": False, "deleted_at": now}},
    )
    if doc.get("session_id"):
        db["chat_sessions"].update_one(
            {"user_id": user_id, "session_id": doc["session_id"]},
            {"$set": {"is_deleted": True, "deleted_at": now}},
        )
        db["chat_messages"].update_many(
            {"user_id": user_id, "session_id": doc["session_id"]},
            {"$set": {"is_deleted": True, "deleted_at": now}},
        )
    return True


def mongo_get_conversation_messages(
    user_id: int,
    conv_id: int,
    project_id: Optional[int] = None,
) -> Optional[List[Dict[str, Any]]]:
    conv = mongo_get_conversation(user_id, conv_id, project_id=project_id)
    if not conv:
        return None
    db = _require_mongo()
    msgs = list(
        db["messages"]
        .find({"conversation_id": conv_id}, {"_id": 0})
        .sort("created_at", 1)
    )
    return [
        {
            "id": m["id"],
            "role": m["role"],
            "content": m["content"],
            "created_at": m["created_at"],
        }
        for m in msgs
    ]


def mongo_record_file_artifact(
    user_id: int,
    kind: str,
    filename: str,
    file_url: str,
    tool: str = "",
) -> Optional[str]:
    """Store only the file URL & metadata (never binary bytes) in MongoDB."""
    db = get_mongo_db()
    if db is None:
        return None
    res = db["file_artifacts"].insert_one({
        "user_id": user_id,
        "kind": kind,  # "uploaded" or "generated"
        "filename": filename,
        "file_url": file_url,
        "tool": tool,
        "is_deleted": False,
        "created_at": datetime.now(timezone.utc),
    })
    return str(res.inserted_id)


def mongo_list_file_artifacts(user_id: int, limit: int = 100) -> List[Dict[str, Any]]:
    """List saved file artifact URLs & metadata for a user (newest first)."""
    db = get_mongo_db()
    if db is None:
        return []
    cursor = (
        db["file_artifacts"]
        .find({"user_id": user_id, "is_deleted": {"$ne": True}}, {"_id": 0})
        .sort("created_at", -1)
        .limit(limit)
    )
    items: List[Dict[str, Any]] = []
    for doc in cursor:
        if isinstance(doc.get("created_at"), datetime):
            doc["created_at"] = doc["created_at"].isoformat()
        items.append(doc)
    return items


def save_audio_session_mongo(
    session_id: str,
    filename: str,
    transcript: str,
    segments: List[Dict[str, Any]],
    summary: str,
    user_id: Optional[int] = None,
) -> bool:
    """Persist audio transcription metadata/segments in MongoDB for stateless recovery."""
    db = get_mongo_db()
    if db is None:
        return False
    db["audio_sessions"].update_one(
        {"session_id": session_id},
        {
            "$set": {
                "session_id": session_id,
                "user_id": user_id,
                "filename": filename,
                "transcript": transcript,
                "segments": segments,
                "summary": summary,
                "updated_at": datetime.now(timezone.utc),
            }
        },
        upsert=True,
    )
    return True


def get_audio_session_mongo(session_id: str) -> Optional[Dict[str, Any]]:
    """Fetch a persisted audio session from MongoDB."""
    db = get_mongo_db()
    if db is None:
        return None
    return db["audio_sessions"].find_one({"session_id": session_id}, {"_id": 0})
