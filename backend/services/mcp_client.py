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


async def _call_mcp_http(url: str, tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
    from mcp import ClientSession
    from mcp.client.streamable_http import streamable_http_client

    async with streamable_http_client(url) as streams:
        read, write = streams[0], streams[1]
        async with ClientSession(read, write) as session:
            await session.initialize()
            result = await session.call_tool(tool_name, arguments=arguments)
            if result.content:
                text = getattr(result.content[0], "text", None)
                if text:
                    try:
                        return json.loads(text)
                    except json.JSONDecodeError:
                        return {"raw_text": text}
            return {}


async def _call_mcp_stdio(tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
    from mcp import ClientSession, StdioServerParameters
    from mcp.client.stdio import stdio_client

    env = os.environ.copy()
    env["MCP_GENERATED_DIR"] = _ensure_generated_dir()

    server_params = StdioServerParameters(
        command=sys.executable or "python",
        args=[str(MCP_SERVER_SCRIPT)],
        env=env,
    )

    async with stdio_client(server_params) as (read, write):
        async with ClientSession(read, write) as session:
            await session.initialize()
            result = await session.call_tool(tool_name, arguments=arguments)
            if result.content:
                text = getattr(result.content[0], "text", None)
                if text:
                    try:
                        return json.loads(text)
                    except json.JSONDecodeError:
                        return {"raw_text": text}
            return {}


def _call_local_fallback(tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
    _ensure_generated_dir()
    mcp_dir_str = str(MCP_SERVER_DIR)
    if mcp_dir_str not in sys.path:
        sys.path.insert(0, mcp_dir_str)

    from tools import (
        analyze_csv,
        analyze_text,
        execute_python,
        format_json,
        generate_chart,
        generate_docx,
        generate_excel,
        generate_pdf,
        generate_pptx,
        sandbox_execute,
        web_search,
        write_email,
    )

    dispatch = {
        "analyze_csv": analyze_csv,
        "analyze_text": analyze_text,
        "format_json": format_json,
        "generate_chart": generate_chart,
        "generate_pdf": generate_pdf,
        "generate_excel": generate_excel,
        "generate_docx": generate_docx,
        "generate_pptx": generate_pptx,
        "execute_python": execute_python,
        "sandbox_execute": sandbox_execute,
        "web_search": web_search,
        "write_email": write_email,
    }
    fn = dispatch.get(tool_name)
    if fn is None:
        raise ValueError(f"Unknown MCP tool: {tool_name}")
    return fn(**arguments)


def _sync_generated_file(result: Dict[str, Any]) -> Dict[str, Any]:
    """Ensure any generated file returned by an external MCP server is present in backend/static/generated."""
    filepath = result.get("filepath")
    filename = result.get("filename")
    if filepath and filename:
        src = Path(filepath)
        dest_dir = Path(_ensure_generated_dir())
        dest = dest_dir / filename
        if src.exists() and src.resolve() != dest.resolve():
            shutil.copy2(src, dest)
            result["filepath"] = str(dest)
    return result


def call_mcp_tool(tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
    """
    Invoke a tool on the standalone MCP SERVER.
    1. Uses Streamable HTTP when `MCP_SERVER_URL` is configured.
    2. Otherwise uses MCP stdio client when `mcp` is installed.
    3. Falls back to local `MCP SERVER/tools` if inside an active event loop or `mcp` is unavailable.
    """
    mcp_url = os.getenv("MCP_SERVER_URL", "").strip()
    try:
        import mcp  # noqa: F401
        if mcp_url:
            return _sync_generated_file(asyncio.run(_call_mcp_http(mcp_url, tool_name, arguments)))
        return _sync_generated_file(asyncio.run(_call_mcp_stdio(tool_name, arguments)))
    except ImportError:
        return _sync_generated_file(_call_local_fallback(tool_name, arguments))
    except Exception:
        return _sync_generated_file(_call_local_fallback(tool_name, arguments))
