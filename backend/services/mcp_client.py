"""
MCP Client adapter for connecting the backend to the standalone MCP SERVER.

Uses the official `mcp` stdio client when available, and falls back to
importing `MCP SERVER/tools` directly with `MCP_GENERATED_DIR` configured so
generated files are always served from `backend/static/generated`.
"""

import asyncio
import json
import os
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
        execute_python,
        generate_chart,
        generate_docx,
        generate_excel,
        generate_pdf,
    )

    dispatch = {
        "generate_chart": generate_chart,
        "generate_pdf": generate_pdf,
        "generate_excel": generate_excel,
        "generate_docx": generate_docx,
        "execute_python": execute_python,
    }
    fn = dispatch.get(tool_name)
    if fn is None:
        raise ValueError(f"Unknown MCP tool: {tool_name}")
    return fn(**arguments)


def call_mcp_tool(tool_name: str, arguments: Dict[str, Any]) -> Dict[str, Any]:
    """
    Invoke a tool on the standalone MCP SERVER.
    Prefers MCP stdio protocol when `mcp` is installed; otherwise uses local
    `MCP SERVER/tools` fallback so development works without extra setup.
    """
    try:
        import mcp  # noqa: F401
        return asyncio.run(_call_mcp_stdio(tool_name, arguments))
    except ImportError:
        return _call_local_fallback(tool_name, arguments)
    except RuntimeError:
        # Inside an active event loop (e.g. FastAPI async context), fall back cleanly
        return _call_local_fallback(tool_name, arguments)
