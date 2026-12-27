"""Sandboxed Python code execution tools for the MCP server."""

import ast
import os
import re
import subprocess
import sys
import tempfile
import time
from typing import Any, Dict, Optional, Tuple


FORBIDDEN_PATTERNS = [
    r"\bimport\s+(os|subprocess|sys|shutil|socket|pty|ctypes|winreg|pathlib|importlib)\b",
    r"\bfrom\s+(os|subprocess|sys|shutil|socket|pty|ctypes|winreg|pathlib|importlib)\s+import\b",
    r"\b__import__\s*\(",
    r"\beval\s*\(",
    r"\bexec\s*\(",
    r"\bcompile\s*\(",
    r"\bopen\s*\([^)]*['\"][wa\+]",
]

FORBIDDEN_MODULES = {
    "os",
    "subprocess",
    "sys",
    "shutil",
    "socket",
    "pty",
    "ctypes",
    "winreg",
    "pathlib",
    "importlib",
}
FORBIDDEN_CALLS = {
    "eval", "exec", "compile", "__import__", "breakpoint",
    "open", "getattr", "setattr", "delattr", "globals", "locals", "vars",
}


def sanitize_code(code: str) -> Tuple[bool, Optional[str]]:
    """
    Validate submitted Python code using both regex heuristics and AST inspection
    to block disallowed modules, dynamic code execution, and write-mode file I/O.
    """
    for pattern in FORBIDDEN_PATTERNS:
        if re.search(pattern, code):
            return False, "Security sandbox: Disallowed module or system call detected in code."

    try:
        tree = ast.parse(code)
    except SyntaxError as exc:
        return False, f"Syntax error before execution: {exc.msg} (line {exc.lineno})"

    for node in ast.walk(tree):
        if isinstance(node, ast.Import):
            for alias in node.names:
                root_mod = alias.name.split(".")[0]
                if root_mod in FORBIDDEN_MODULES:
                    return False, f"Security sandbox: Import of '{root_mod}' is disallowed."
        elif isinstance(node, ast.ImportFrom):
            root_mod = (node.module or "").split(".")[0]
            if root_mod in FORBIDDEN_MODULES:
                return False, f"Security sandbox: Import from '{root_mod}' is disallowed."
        elif isinstance(node, ast.Call) and isinstance(node.func, ast.Name):
            if node.func.id in FORBIDDEN_CALLS:
                return False, f"Security sandbox: Call to '{node.func.id}()' is disallowed."

    return True, None


def _run_isolated_python(code: str, timeout_seconds: int = 5) -> Dict[str, Any]:
    """Run Python in an isolated temporary directory with a stripped environment."""
    is_safe, error_msg = sanitize_code(code)
    if not is_safe:
        return {
            "success": False,
            "stdout": "",
            "stderr": f"Guardrail Error: {error_msg}",
            "exit_code": 1,
            "duration_ms": 0,
            "status": "blocked_by_guardrails",
            "sandboxed": True,
        }

    python_executable = sys.executable or "python"
    clamped_timeout = max(1, min(timeout_seconds, 10))
    start_time = time.perf_counter()

    # Strip sensitive environment variables (API keys, DB URLs, tokens) from sandbox child
    safe_env = {
        "PATH": os.environ.get("PATH", ""),
        "SYSTEMROOT": os.environ.get("SYSTEMROOT", ""),
        "TEMP": os.environ.get("TEMP", ""),
        "TMP": os.environ.get("TMP", ""),
        "PYTHONDONTWRITEBYTECODE": "1",
        "PYTHONNOUSERSITE": "1",
        "PYTHONIOENCODING": "utf-8",
    }

    # Shim blocking web-server entrypoints (Flask, FastAPI/Uvicorn, HTTPServer)
    # so backend framework apps validate routes cleanly inside the sandbox.
    shim_parts = []
    if "Flask(" in code and ".run(" in code:
        shim_parts.append(
            "try:\n"
            "    import flask as _qv_flask\n"
            "    def _qv_flask_run(self, *args, **kwargs):\n"
            "        routes = [f'{list(r.methods)} {r.rule}' for r in self.url_map.iter_rules() if r.rule != '/static/<path:filename>']\n"
            "        print('Flask app validated in sandbox!')\n"
            "        print('Registered routes:', routes)\n"
            "    _qv_flask.Flask.run = _qv_flask_run\n"
            "except Exception:\n"
            "    pass\n"
        )
    if "uvicorn" in code and ".run(" in code:
        shim_parts.append(
            "try:\n"
            "    import uvicorn as _qv_uvicorn\n"
            "    def _qv_uvicorn_run(app, *args, **kwargs):\n"
            "        routes = [f'{list(getattr(r, \"methods\", []))} {getattr(r, \"path\", \"\")}' for r in getattr(app, 'routes', []) if hasattr(r, 'path')]\n"
            "        print('FastAPI/ASGI app validated in sandbox!')\n"
            "        print('Registered routes:', routes)\n"
            "    _qv_uvicorn.run = _qv_uvicorn_run\n"
            "except Exception:\n"
            "    pass\n"
        )
    if "serve_forever" in code:
        shim_parts.append(
            "try:\n"
            "    import socketserver as _qv_ss\n"
            "    def _qv_serve_forever(self, *args, **kwargs):\n"
            "        print('HTTP server validated in sandbox on:', getattr(self, 'server_address', ('localhost', 0)))\n"
            "    _qv_ss.BaseServer.serve_forever = _qv_serve_forever\n"
            "except Exception:\n"
            "    pass\n"
        )
    effective_code = ("\n".join(shim_parts) + "\n" + code) if shim_parts else code

    try:
        with tempfile.TemporaryDirectory(prefix="qv_sandbox_") as sandbox_dir:
            process = subprocess.run(
                [python_executable, "-I", "-c", effective_code],
                cwd=sandbox_dir,
                env=safe_env,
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
                "sandboxed": True,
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
            "sandboxed": True,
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
            "sandboxed": True,
        }


def sandbox_execute(code: str, timeout_seconds: int = 5) -> Dict[str, Any]:
    """
    Execute Python code inside an isolated, AST-checked sandboxed subprocess
    with stripped environment variables, isolated temp cwd, and strict timeout.
    """
    return _run_isolated_python(code=code, timeout_seconds=timeout_seconds)


def execute_python(code: str, timeout_seconds: int = 5) -> Dict[str, Any]:
    """Alias for sandbox_execute for backward compatibility with existing callers."""
    return _run_isolated_python(code=code, timeout_seconds=timeout_seconds)
