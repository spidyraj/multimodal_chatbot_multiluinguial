"""
MCP Client adapter for connecting the backend to the standalone MCP SERVER.

Uses the official `mcp` stdio client when available, and falls back to
importing `MCP SERVER/tools` directly with `MCP_GENERATED_DIR` configured so
generated files are always served from `backend/static/generated`.
"""

import asyncio
import json
import os
import shutil
import sys
from pathlib import Path
from typing import Any, Dict


BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent
MCP_SERVER_DIR = PROJECT_ROOT / "MCP SERVER"
MCP_SERVER_SCRIPT = MCP_SERVER_DIR / "server.py"
DEFAULT_GENERATED_DIR = BACKEND_DIR / "static" / "generated"


def _ensure_generated_dir() -> str:
    DEFAULT_GENERATED_DIR.mkdir(parents=True, exist_ok=True)
    os.environ.setdefault("MCP_GENERATED_DIR", str(DEFAULT_GENERATED_DIR))
    return os.environ["MCP_GENERATED_DIR"]


def _extract_mcp_result(result: Any) -> Dict[str, Any]:
    """Extract dict payload from an MCP CallToolResult across mcp 1.x and 2.x."""
    is_error = bool(getattr(result, "isError", False))
    structured = getattr(result, "structuredContent", None)
    if isinstance(structured, dict) and structured and not is_error:
        return structured
    content = getattr(result, "content", None) or []
    for item in content:
        text = getattr(item, "text", None)
        if text:
            if is_error:
                raise RuntimeError(text)
            try:
                parsed = json.loads(text)
                if isinstance(parsed, dict):
                    return parsed
            except json.JSONDecodeError:
                return {"raw_text": text}
    if is_error:
        raise RuntimeError("MCP tool returned an error.")
    return {}


async def _call_mcp_http(url: str, tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
    from mcp import ClientSession
    from mcp.client.streamable_http import streamable_http_client

    async with streamable_http_client(url) as streams:
        read, write = streams[0], streams[1]
        async with ClientSession(read, write) as session:
            await session.initialize()
            result = await session.call_tool(tool_name, arguments=arguments)
            parsed = _extract_mcp_result(result)
            if not parsed:
                raise RuntimeError(f"Empty response from MCP HTTP tool '{tool_name}'")
            return parsed


async def _call_mcp_stdio(tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
    from mcp import ClientSession, StdioServerParameters
    from mcp.client.stdio import stdio_client

    env = os.environ.copy()
    env["MCP_GENERATED_DIR"] = _ensure_generated_dir()

    mcp_venv_win = MCP_SERVER_DIR / ".venv" / "Scripts" / "python.exe"
    mcp_venv_unix = MCP_SERVER_DIR / ".venv" / "bin" / "python"
    python_cmd = (
        str(mcp_venv_win)
        if mcp_venv_win.exists()
        else str(mcp_venv_unix)
        if mcp_venv_unix.exists()
        else (sys.executable or "python")
    )

    server_params = StdioServerParameters(
        command=python_cmd,
        args=[str(MCP_SERVER_SCRIPT)],
        env=env,
    )

    async with stdio_client(server_params) as (read, write):
        async with ClientSession(read, write) as session:
            await session.initialize()
            result = await session.call_tool(tool_name, arguments=arguments)
            parsed = _extract_mcp_result(result)
            if not parsed:
                raise RuntimeError(f"Empty response from MCP stdio tool '{tool_name}'")
            return parsed


def _call_local_fallback(tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
    _ensure_generated_dir()
    mcp_dir_str = str(MCP_SERVER_DIR)
    if mcp_dir_str not in sys.path:
        sys.path.insert(0, mcp_dir_str)

    import tools as mcp_tools

    allowed = set(getattr(mcp_tools, "__all__", []))
    fn = getattr(mcp_tools, tool_name, None) if tool_name in allowed else None
    if fn is None or not callable(fn):
        raise ValueError(f"Unknown MCP tool: {tool_name}")
    return fn(**arguments)


def _sync_generated_file(result: Dict[str, Any]) -> Dict[str, Any]:
    """Ensure any generated file returned by an external MCP server is present in backend/static/generated."""
    filepath = result.get("filepath") or result.get("file_path")
    filename = result.get("filename")
    if filepath and filename:
        src = Path(filepath)
        dest_dir = Path(_ensure_generated_dir())
        dest = dest_dir / filename
        if src.exists() and src.resolve() != dest.resolve():
            shutil.copy2(src, dest)
            if "filepath" in result:
                result["filepath"] = str(dest)
            if "file_path" in result:
                result["file_path"] = str(dest)
    return result


def _run_coro_sync(coro_factory) -> Dict[str, Any]:
    """Run an async MCP client call safely whether or not an event loop is already running."""
    try:
        asyncio.get_running_loop()
        in_loop = True
    except RuntimeError:
        in_loop = False

    if not in_loop:
        return asyncio.run(coro_factory())

    from concurrent.futures import ThreadPoolExecutor

    with ThreadPoolExecutor(max_workers=1) as pool:
        return pool.submit(lambda: asyncio.run(coro_factory())).result()


def call_mcp_tool(tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
    """
    Invoke a tool on the standalone MCP SERVER.
    1. Uses Streamable HTTP when `MCP_SERVER_URL` is configured.
    2. Otherwise uses MCP stdio client when `mcp` is installed.
    3. Falls back to local `MCP SERVER/tools` if `mcp` is unavailable or fails.
    """
    mcp_url = os.getenv("MCP_SERVER_URL", "").strip()
    try:
        import mcp  # noqa: F401
        if mcp_url:
            return _sync_generated_file(_run_coro_sync(lambda: _call_mcp_http(mcp_url, tool_name, arguments)))
        return _sync_generated_file(_run_coro_sync(lambda: _call_mcp_stdio(tool_name, arguments)))
    except ImportError:
        return _sync_generated_file(_call_local_fallback(tool_name, arguments))
    except Exception:
        return _sync_generated_file(_call_local_fallback(tool_name, arguments))
