"""Sandboxed Python code execution tool for the MCP server."""

import re
import subprocess
import sys
import time
from typing import Any, Dict, Optional, Tuple


FORBIDDEN_PATTERNS = [
    r"\bimport\s+(os|subprocess|sys|shutil|socket|pty|ctypes|winreg)\b",
    r"\bfrom\s+(os|subprocess|sys|shutil|socket|pty|ctypes|winreg)\s+import\b",
    r"\b__import__\s*\(",
    r"\beval\s*\(",
    r"\bexec\s*\(",
    r"\bopen\s*\([^)]*['\"][wa\+]",
]


def sanitize_code(code: str) -> Tuple[bool, Optional[str]]:
    """Ensure submitted Python code does not reference forbidden system modules or calls."""
    for pattern in FORBIDDEN_PATTERNS:
        if re.search(pattern, code):
            return False, "Security sandbox: Disallowed module or system call detected in code."
    return True, None


def execute_python(code: str, timeout_seconds: int = 5) -> Dict[str, Any]:
    """Execute a Python snippet in an isolated subprocess with a strict timeout."""
    is_safe, error_msg = sanitize_code(code)
    if not is_safe:
        return {
            "success": False,
            "stdout": "",
            "stderr": f"Guardrail Error: {error_msg}",
            "exit_code": 1,
            "duration_ms": 0,
            "status": "blocked_by_guardrails",
        }

    python_executable = sys.executable or "python"
    clamped_timeout = max(1, min(timeout_seconds, 10))
    start_time = time.perf_counter()

    try:
        process = subprocess.run(
            [python_executable, "-c", code],
            capture_output=True,
            text=True,
            timeout=clamped_timeout,
        )
        duration_ms = round((time.perf_counter() - start_time) * 1000, 2)
        return {
            "success": process.returncode == 0,
            "stdout": process.stdout,
            "stderr": process.stderr,
            "exit_code": process.returncode,
            "duration_ms": duration_ms,
            "status": "success" if process.returncode == 0 else "error",
        }
    except subprocess.TimeoutExpired:
        duration_ms = round((time.perf_counter() - start_time) * 1000, 2)
        return {
            "success": False,
            "stdout": "",
            "stderr": f"Execution timed out after {clamped_timeout} seconds.",
            "exit_code": -1,
            "duration_ms": duration_ms,
            "status": "timeout",
        }
    except Exception as exc:
        duration_ms = round((time.perf_counter() - start_time) * 1000, 2)
        return {
            "success": False,
            "stdout": "",
            "stderr": str(exc),
            "exit_code": -1,
            "duration_ms": duration_ms,
            "status": "runtime_exception",
        }
