"""Redis cache-aside store with MongoDB fallback for stateless chat context & refresh."""

from __future__ import annotations

import json
import os
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple

from dotenv import load_dotenv

from db.mongo import get_session_messages_mongo

load_dotenv()

REDIS_URL = (os.getenv("REDIS_URL") or "").strip()
try:
    REDIS_SESSION_TTL_SECONDS = max(60, int(os.getenv("REDIS_SESSION_TTL_SECONDS") or "7200"))
except ValueError:
    REDIS_SESSION_TTL_SECONDS = 7200

_redis_client = None
_redis_status = "not_configured"


def _session_key(user_id: int, session_id: str) -> str:
    return f"qv:chat:{user_id}:{session_id}"


def init_redis() -> str:
    """Initialize Redis client if REDIS_URL is configured."""
    global _redis_client, _redis_status

    if not REDIS_URL:
        _redis_status = "not_configured"
        print("Redis status: not_configured")
        return _redis_status

    try:
        import redis

        _redis_client = redis.Redis.from_url(
            REDIS_URL,
            decode_responses=True,
            socket_connect_timeout=3,
            socket_timeout=3,
        )
        _redis_client.ping()
        _redis_status = "connected"
        print(f"Redis connected successfully (TTL={REDIS_SESSION_TTL_SECONDS}s)")
    except Exception as exc:
        _redis_client = None
        _redis_status = f"error: {exc}"
        print(f"Warning: Redis connection failed ({exc}). Falling back to MongoDB directly.")

    return _redis_status


def get_redis_status() -> str:
    return _redis_status


def get_session_messages_redis(user_id: int, session_id: str) -> Optional[List[Dict[str, Any]]]:
    """Return cached session messages from Redis, or None on miss/unavailable."""
    if _redis_client is None:
        return None
    try:
        raw = _redis_client.get(_session_key(user_id, session_id))
        if not raw:
            return None
        parsed = json.loads(raw)
        return parsed if isinstance(parsed, list) else None
    except Exception:
        return None


def cache_session_messages_redis(user_id: int, session_id: str, messages: List[Dict[str, Any]]) -> bool:
    """Store full session message list in Redis with sliding TTL."""
    if _redis_client is None:
        return False
    try:
        _redis_client.set(
            _session_key(user_id, session_id),
            json.dumps(messages, default=str),
            ex=REDIS_SESSION_TTL_SECONDS,
        )
        return True
    except Exception:
        return False


def append_chat_turn_redis(
    user_id: int,
    session_id: str,
    user_message: str,
    bot_message: str,
    mode: str = "natural",
    language: str = "English",
    metadata: Optional[Dict[str, Any]] = None,
    already_in_mongo: bool = False,
) -> bool:
    """Append a user+bot turn to the Redis session cache with refreshed TTL without duplicating on miss."""
    if _redis_client is None:
        return False
    now_iso = datetime.now(timezone.utc).isoformat()
    existing = get_session_messages_redis(user_id, session_id)
    if existing is None:
        # Warm from MongoDB first; if caller already wrote this turn to MongoDB, don't append it twice.
        mongo_existing = get_session_messages_mongo(user_id, session_id, limit=200)
        if already_in_mongo and mongo_existing:
            return cache_session_messages_redis(user_id, session_id, mongo_existing[-200:])
        existing = mongo_existing
    updated = list(existing or []) + [
        {
            "role": "user",
            "content": user_message,
            "mode": mode,
            "language": language,
            "created_at": now_iso,
        },
        {
            "role": "bot",
            "content": bot_message,
            "mode": mode,
            "language": language,
            "metadata": metadata or {},
            "created_at": now_iso,
        },
    ]
    return cache_session_messages_redis(user_id, session_id, updated[-200:])


def delete_session_redis(user_id: int, session_id: str) -> bool:
    """Remove a cached session from Redis."""
    if _redis_client is None:
        return False
    try:
        _redis_client.delete(_session_key(user_id, session_id))
        return True
    except Exception:
        return False


def get_session_context_with_fallback(
    user_id: int,
    session_id: str,
    limit: int = 200,
) -> Tuple[List[Dict[str, Any]], str]:
    """
    Stateless read-through context loader:
    1. Check Redis first.
    2. If not in Redis, fetch from MongoDB and warm Redis.
    Returns (messages, source) where source is 'redis' | 'mongodb' | 'empty'.
    """
    cached = get_session_messages_redis(user_id, session_id)
    if cached is not None:
        return cached[-limit:], "redis"

    mongo_msgs = get_session_messages_mongo(user_id, session_id, limit=limit)
    if mongo_msgs:
        cache_session_messages_redis(user_id, session_id, mongo_msgs)
        return mongo_msgs, "mongodb"

    return [], "empty"


def cache_audio_session_redis(session_id: str, payload: Dict[str, Any]) -> bool:
    """Cache transcribed audio segments/transcript in Redis with TTL."""
    if _redis_client is None:
        return False
    try:
        _redis_client.set(
            f"qv:audio:{session_id}",
            json.dumps(payload, default=str),
            ex=REDIS_SESSION_TTL_SECONDS,
        )
        return True
    except Exception:
        return False


def get_audio_session_redis(session_id: str) -> Optional[Dict[str, Any]]:
    """Retrieve cached audio session from Redis."""
    if _redis_client is None:
        return None
    try:
        raw = _redis_client.get(f"qv:audio:{session_id}")
        if not raw:
            return None
        parsed = json.loads(raw)
        return parsed if isinstance(parsed, dict) else None
    except Exception:
        return None
