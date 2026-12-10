"""
Standalone, reusable Model Context Protocol (MCP) Server for Query Vault Tools.

Exposes:
- generate_chart   (publication-grade PNG charts following STYLE_RULES.md)
- generate_pdf     (styled PDF reports with headings, bullets, and tables)
- generate_excel   (multi-sheet .xlsx workbooks with optional native Excel charts)
- generate_docx    (Word .docx documents with headings, bullets, and tables)
- execute_python   (guardrail-checked sandboxed Python execution)

Resources & Prompts:
- mcp://query-vault/style-rules
- chart_and_report_guidelines

Can be connected to any MCP-compatible client (Antigravity, Claude Desktop,
Cursor, LangGraph MCP adapters, or custom Python/Node clients) via stdio or HTTP.
"""

import argparse
from pathlib import Path
from typing import Annotated, Any, Dict, List, Literal, Optional

try:
    from mcp.server.mcpserver import MCPServer
except ImportError:  # mcp 1.x fallback
    from mcp.server.fastmcp import FastMCP as MCPServer
from pydantic import Field

from tools import (
    execute_python as _execute_python,
    generate_chart as _generate_chart,
    generate_docx as _generate_docx,
    generate_excel as _generate_excel,
    generate_pdf as _generate_pdf,
)

mcp = MCPServer("query-vault-tools")

STYLE_RULES_PATH = Path(__file__).resolve().parent / "STYLE_RULES.md"


@mcp.resource("mcp://query-vault/style-rules")
def get_style_rules() -> str:
    """Return the graph, document, spreadsheet, and code-execution style rules."""
    if STYLE_RULES_PATH.exists():
        return STYLE_RULES_PATH.read_text(encoding="utf-8")
    return "Style rules file not found."


@mcp.prompt()
def chart_and_report_guidelines() -> str:
    """Prompt template injecting Query Vault's graph and document style rules."""
    return (
        "Follow these Query Vault MCP tool and graph style rules before calling any tool:\n\n"
        f"{get_style_rules()}"
    )


@mcp.tool()
def generate_chart(
    title: Annotated[str, Field(description="Clear, concise chart title.")],
    chart_type: Annotated[
        Literal["bar", "horizontal_bar", "line", "area", "scatter", "pie"],
        Field(
            description=(
                "Chart type: 'bar' for discrete categories, 'horizontal_bar' for long labels/rankings, "
                "'line' for time-series trends, 'area' for cumulative trends, 'scatter' for correlations, "
                "'pie' for proportions (single series, auto-grouped to max 6 slices)."
            )
        ),
    ],
    labels: Annotated[
        List[str],
        Field(description="Category labels or x-axis values matching the length of each series."),
    ],
    series: Annotated[
        Dict[str, List[float]],
        Field(
            description=(
                "Mapping of series name to numeric values, e.g. {'Revenue': [120, 150], 'Cost': [80, 95]}. "
                "Pie charts allow only 1 series."
            )
        ),
    ],
    x_label: Annotated[str, Field(description="Optional x-axis label with units.")] = "",
    y_label: Annotated[str, Field(description="Optional y-axis label with units.")] = "",
    subtitle: Annotated[str, Field(description="Optional muted subtitle for context or timeframe.")] = "",
    palette: Annotated[
        Literal["indigo", "emerald", "warm", "categorical"],
        Field(description="Color palette ('categorical' is colorblind-safe Okabe-Ito inspired)."),
    ] = "indigo",
    theme: Annotated[
        Literal["light", "dark"],
        Field(description="Canvas theme ('light' white/slate or 'dark' deep slate)."),
    ] = "light",
    show_values: Annotated[
        bool,
        Field(description="Annotate data values directly on bars, points, or pie slices."),
    ] = True,
    show_grid: Annotated[
        bool,
        Field(description="Show subtle dashed gridlines on the value axis."),
    ] = True,
    dpi: Annotated[
        int,
        Field(description="Output PNG resolution (clamped between 100 and 300).", ge=100, le=300),
    ] = 200,
) -> Dict[str, Any]:
    """
    Generate a styled PNG chart following Query Vault graph style rules (clean spines,
    typography hierarchy, auto-rotated dense labels, and curated color palettes).
    """
    return _generate_chart(
        title=title,
        chart_type=chart_type,
        labels=labels,
        series=series,
        x_label=x_label,
        y_label=y_label,
        subtitle=subtitle,
        palette=palette,
        theme=theme,
        show_values=show_values,
        show_grid=show_grid,
        dpi=dpi,
    )


@mcp.tool()
def generate_pdf(
    title: Annotated[str, Field(description="Document title shown at the top of the PDF.")],
    content: Annotated[
        str,
        Field(description="Body text; supports '#', '##', '###' headings and '- ' / '* ' bullet lists."),
    ],
    table_data: Annotated[
        Optional[List[List[str]]],
        Field(description="Optional 2D table rows where row 0 is the header row."),
    ] = None,
    subtitle: Annotated[
        str,
        Field(description="Optional muted subtitle below the main title."),
    ] = "",
) -> Dict[str, str]:
    """Generate a styled PDF document and return its filename, filepath, and download_url."""
    return _generate_pdf(title=title, content=content, table_data=table_data, subtitle=subtitle)


@mcp.tool()
def generate_excel(
    title: Annotated[str, Field(description="Workbook title (also used as embedded chart title if enabled).")],
    sheets_data: Annotated[
        Dict[str, List[List[Any]]],
        Field(
            description=(
                "Mapping of sheet name (max 31 chars) to 2D rows; row 0 must be column headers "
                "(auto-styled and frozen)."
            )
        ),
    ],
    include_chart: Annotated[
        Optional[Literal["bar", "line", "pie"]],
        Field(description="Optional native Excel chart ('bar', 'line', or 'pie') placed below the data."),
    ] = None,
) -> Dict[str, str]:
    """Generate a styled multi-sheet Excel (.xlsx) workbook with optional embedded native chart."""
    return _generate_excel(title=title, sheets_data=sheets_data, include_chart=include_chart)


@mcp.tool()
def generate_docx(
    title: Annotated[str, Field(description="Document title centered at the top of the Word file.")],
    content: Annotated[
        str,
        Field(description="Body text; supports '#', '##', '###' headings and '- ' / '* ' bullet lists."),
    ],
    table_data: Annotated[
        Optional[List[List[str]]],
        Field(description="Optional 2D table rows where row 0 is bolded as the header row."),
    ] = None,
) -> Dict[str, str]:
    """Generate a Word (.docx) document supporting headings, bullet lists, and optional tables."""
    return _generate_docx(title=title, content=content, table_data=table_data)


@mcp.tool()
def execute_python(
    code: Annotated[
        str,
        Field(
            description=(
                "Python snippet to run. Disallowed: os, subprocess, sys, shutil, socket, pty, "
                "ctypes, winreg, eval, exec, __import__, and write-mode open()."
            )
        ),
    ],
    timeout_seconds: Annotated[
        int,
        Field(description="Execution timeout in seconds (clamped between 1 and 10).", ge=1, le=10),
    ] = 5,
) -> Dict[str, Any]:
    """Execute a Python snippet in a guardrail-checked isolated subprocess and capture stdout/stderr."""
    return _execute_python(code=code, timeout_seconds=timeout_seconds)


def main() -> None:
    parser = argparse.ArgumentParser(description="Query Vault Reusable MCP Server")
    parser.add_argument(
        "--transport",
        choices=["stdio", "sse", "streamable-http"],
        default="stdio",
        help="MCP transport protocol (default: stdio)",
    )
    parser.add_argument("--host", default="127.0.0.1", help="Host for HTTP/SSE transports")
    parser.add_argument("--port", type=int, default=8001, help="Port for HTTP/SSE transports")
    args = parser.parse_args()

    if args.transport == "stdio":
        mcp.run(transport="stdio")
    else:
        try:
            mcp.run(transport=args.transport, host=args.host, port=args.port)
        except TypeError:  # mcp 1.x fallback
            mcp.settings.host = args.host
            mcp.settings.port = args.port
            mcp.run(transport=args.transport)


if __name__ == "__main__":
    main()
