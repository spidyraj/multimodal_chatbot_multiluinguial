"""Supabase Storage client for uploading generated and uploaded files and returning public URLs."""

from __future__ import annotations

import mimetypes
import os
from typing import Optional

import requests
from dotenv import load_dotenv

load_dotenv()


def _supabase_config():
    url = (os.getenv("SUPABASE_URL") or os.getenv("NEXT_PUBLIC_SUPABASE_URL") or "").strip().rstrip("/")
    key = (
        os.getenv("SUPABASE_SERVICE_ROLE_KEY")
        or os.getenv("SUPABASE_KEY")
        or ""
    ).strip()
    bucket = (os.getenv("SUPABASE_STORAGE_BUCKET") or "queryvault-files").strip()
    return url, key, bucket


_BUCKET_VERIFIED = False


def _ensure_bucket(url: str, key: str, bucket: str) -> None:
    global _BUCKET_VERIFIED
    if _BUCKET_VERIFIED:
        return
    headers = {"apikey": key, "Content-Type": "application/json"}
    if key.startswith("eyJ"):
        headers["Authorization"] = f"Bearer {key}"
    try:
        r = requests.post(
            f"{url}/storage/v1/bucket",
            headers=headers,
            json={"id": bucket, "name": bucket, "public": True},
            timeout=10,
        )
        if r.status_code in (200, 201, 409):
            _BUCKET_VERIFIED = True
    except Exception:
        pass


def upload_bytes_to_supabase(
    data: bytes,
    remote_folder: str,
    filename: str,
    content_type: Optional[str] = None,
) -> Optional[str]:
    """
    Upload bytes to Supabase Storage and return the public URL.
    Returns None if Supabase Storage is not configured or upload fails (caller falls back to /static/...).
    """
    url, key, bucket = _supabase_config()
    if not url or not key:
        return None

    clean_folder = "/".join(
        seg for seg in remote_folder.replace("\\", "/").strip("/").split("/") if seg and seg not in (".", "..")
    )
    safe_filename = os.path.basename(filename or "file").replace("..", "_") or "file"
    object_path = f"{clean_folder}/{safe_filename}" if clean_folder else safe_filename
    mime = content_type or mimetypes.guess_type(safe_filename)[0] or "application/octet-stream"

    endpoint = f"{url}/storage/v1/object/{bucket}/{object_path}"
    headers = {
        "apikey": key,
        "Content-Type": mime,
        "x-upsert": "true",
    }
    if key.startswith("eyJ"):
        headers["Authorization"] = f"Bearer {key}"
    try:
        res = requests.post(endpoint, headers=headers, data=data, timeout=20)
        if res.status_code in (400, 404) and "Bucket not found" in res.text:
            _ensure_bucket(url, key, bucket)
            res = requests.post(endpoint, headers=headers, data=data, timeout=20)
        if res.status_code in (200, 201):
            return f"{url}/storage/v1/object/public/{bucket}/{object_path}"
        print(f"Supabase Storage upload notice ({res.status_code}): {res.text[:200]}")
    except Exception as exc:
        print(f"Supabase Storage upload warning: {exc}")
    return None


def upload_file_to_supabase(
    local_path: str,
    remote_folder: str,
    filename: str,
    content_type: Optional[str] = None,
) -> Optional[str]:
    """Upload a local file on disk to Supabase Storage and return its public URL."""
    if not os.path.isfile(local_path):
        return None
    with open(local_path, "rb") as f:
        return upload_bytes_to_supabase(f.read(), remote_folder, filename, content_type=content_type)
