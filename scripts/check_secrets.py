"""Local pre-push secret scanner to block accidental credential leaks before git push."""

from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path

SECRET_PATTERNS = [
    ("Groq API Key", re.compile(r"gsk_[A-Za-z0-9]{20,}")),
    ("Pinecone API Key", re.compile(r"pcsk_[A-Za-z0-9_]{20,}")),
    ("Supabase Publishable/Secret Key", re.compile(r"sb_(?:publishable|secret)_[A-Za-z0-9_-]{16,}")),
    ("MongoDB URI with password", re.compile(r"mongodb\+srv://[^:\s]+:(?!<db_password>)[^@\s]+@")),
    ("Redis URI with password", re.compile(r"rediss?://[^:\s]+:(?!<password>)[^@\s]+@")),
    ("PostgreSQL URI with password", re.compile(r"postgres(?:ql)?://[^:\s]+:(?!\[YOUR-DATABASE-PASSWORD\]|password|root@)[^@\s]+@(?!localhost)")),
    ("Private Key Header", re.compile(r"-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----")),
]

IGNORE_FILES = {
    "backend/.env.template",
    "README.md",
    ".gitleaks.toml",
    "scripts/check_secrets.py",
}


def scan_tracked_files() -> int:
    out = subprocess.check_output(["git", "ls-files"], text=True, encoding="utf-8")
    findings = []

    for rel_path in out.splitlines():
        norm = rel_path.replace("\\", "/")
        if norm in IGNORE_FILES or norm.endswith((".png", ".jpg", ".jpeg", ".ico", ".woff2", ".pdf", ".docx", ".xlsx")):
            continue
        if Path(norm).name.startswith(".env") and not norm.endswith(".env.template"):
            findings.append((norm, 0, "Tracked .env file"))
            continue

        p = Path(rel_path)
        if not p.is_file():
            continue
        try:
            text = p.read_text(encoding="utf-8", errors="ignore")
        except Exception:
            continue

        for line_no, line in enumerate(text.splitlines(), start=1):
            for label, rx in SECRET_PATTERNS:
                if rx.search(line):
                    findings.append((norm, line_no, label))

    if findings:
        print("\n[BLOCKED] Potential secret leak detected before git push:")
        for path, line_no, label in findings:
            loc = f"{path}:{line_no}" if line_no else path
            print(f"  - {loc} -> {label}")
        print("\nRemove or move secrets into ignored .env files before pushing.\n")
        return 1

    print("[OK] Pre-push secret scan passed (no secrets in tracked files).")
    return 0


if __name__ == "__main__":
    sys.exit(scan_tracked_files())
