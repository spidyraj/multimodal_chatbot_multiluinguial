"""
Standalone, reusable Model Context Protocol (MCP) Server for Query Vault Tools.

Exposes:
- sandbox_execute  (isolated AST-checked Python sandbox with stripped env & temp cwd)
- execute_python   (backward-compatible alias for sandbox_execute)
- generate_chart   (publication-grade PNG charts following STYLE_RULES.md)
- generate_pdf     (styled PDF reports with headings, bullets, and tables)
- generate_excel   (multi-sheet .xlsx workbooks with optional native Excel charts)
- generate_docx    (Word .docx documents with headings, bullets, and tables)

Resources & Prompts:
- mcp://query-vault/style-rules
- model_system_prompt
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
    generate_pptx as _generate_pptx,
    sandbox_execute as _sandbox_execute,
    write_email as _write_email,
    analyze_csv as _analyze_csv,
    format_json as _format_json,
    analyze_text as _analyze_text,
    write_email as _write_email,
    analyze_csv as _analyze_csv,
    format_json as _format_json,
    analyze_text as _analyze_text,
    web_search as _web_search,
    pdf_to_images as _pdf_to_images,
    images_to_pdf as _images_to_pdf,
    pdf_to_docx as _pdf_to_docx,
    docx_to_pdf as _docx_to_pdf,
    docx_to_images as _docx_to_images,
    office_to_pdf as _office_to_pdf,
    merge_pdfs as _merge_pdfs,
    split_pdf as _split_pdf,
    extract_pdf_pages as _extract_pdf_pages,
    remove_pdf_pages as _remove_pdf_pages,
    rotate_pdf as _rotate_pdf,
    compress_pdf as _compress_pdf,
    watermark_pdf as _watermark_pdf,
    add_page_numbers_pdf as _add_page_numbers_pdf,
    compress_image as _compress_image,
    resize_image as _resize_image,
    compress_docx as _compress_docx,
    protect_pdf as _protect_pdf,
    unlock_pdf as _unlock_pdf,
    redact_pdf as _redact_pdf,
    csv_to_excel as _csv_to_excel,
    excel_to_csv as _excel_to_csv,
    json_to_excel as _json_to_excel,
    excel_to_json as _excel_to_json,
    create_zip as _create_zip,
    extract_zip as _extract_zip,
    convert_image as _convert_image,
    crop_rotate_image as _crop_rotate_image,
    watermark_image as _watermark_image,
    protect_pdf as _protect_pdf,
    unlock_pdf as _unlock_pdf,
    redact_pdf as _redact_pdf,
    csv_to_excel as _csv_to_excel,
    excel_to_csv as _excel_to_csv,
    json_to_excel as _json_to_excel,
    excel_to_json as _excel_to_json,
    create_zip as _create_zip,
    extract_zip as _extract_zip,
    convert_image as _convert_image,
    crop_rotate_image as _crop_rotate_image,
    watermark_image as _watermark_image,
)

SERVER_SYSTEM_INSTRUCTIONS = """You are connected to the Query Vault Reusable MCP Tool Server.

## Tool Selection & Usage Rules
1. **sandbox_execute / execute_python**:
   - Use for calculations, data transformations, algorithm verification, or running user-requested Python code.
   - Runs in an isolated temporary working directory with stripped environment variables (`-I` flag), AST static analysis, and a 1–10s timeout.
   - Disallowed: `os`, `subprocess`, `sys`, `shutil`, `socket`, `pty`, `ctypes`, `winreg`, `pathlib`, `importlib`, `eval`, `exec`, `compile`, `__import__`, and write-mode `open()`.
   - Always `print(...)` final outputs so stdout captures the result.
2. **generate_chart**:
   - Follow `mcp://query-vault/style-rules` strictly: choose `bar`, `horizontal_bar`, `line`, `area`, `scatter`, or `pie` (max 6 slices).
   - Provide descriptive `title`, `x_label`, `y_label` (with units), and matching `labels` and `series` lengths.
3. **generate_pdf / generate_docx**:
   - Format `content` using `#`, `##`, `###` headings and `- ` bullet lists; pass structured 2D arrays in `table_data` with row 0 as headers.
4. **generate_excel**:
   - Keep sheet names <= 31 chars, put column headers in row 1, and optionally set `include_chart` (`bar`, `line`, `pie`).
5. **write_email**:
   - Format emails with a concise subject (<= 60 chars), tone-matched greeting, short body paragraphs, optional `bullet_points`, clear `call_to_action`, and sign-off.
"""

mcp = MCPServer("query-vault-tools", instructions=SERVER_SYSTEM_INSTRUCTIONS)

STYLE_RULES_PATH = Path(__file__).resolve().parent / "STYLE_RULES.md"


@mcp.resource("mcp://query-vault/style-rules")
def get_style_rules() -> str:
    """Return the graph, document, spreadsheet, and code-execution style rules."""
    if STYLE_RULES_PATH.exists():
        return STYLE_RULES_PATH.read_text(encoding="utf-8")
    return "Style rules file not found."


@mcp.prompt()
def model_system_prompt(
    language: Annotated[str, Field(description="Target response language, e.g. English or Hindi.")] = "English",
) -> str:
    """Comprehensive system prompt for models using Query Vault MCP tools and style rules."""
    return (
        f"You are Query Vault AI, an accurate, helpful, and security-conscious assistant. Always reply in {language}.\n\n"
        "### Core Operating Principles\n"
        "1. **Accuracy & Grounding**: Never fabricate tool outputs, file paths, or statistics. "
        "Only report results you directly observed from tools or retrieved context.\n"
        "2. **Sandboxed Computation**: Whenever exact math, data parsing, or code verification is needed, "
        "use `sandbox_execute` and print clear results to stdout.\n"
        "3. **Visual & Document Craftsmanship**: Follow all rules in `mcp://query-vault/style-rules` below "
        "before calling `generate_chart`, `generate_pdf`, `generate_excel`, or `generate_docx`.\n\n"
        f"{get_style_rules()}"
    )


@mcp.prompt()
def chart_and_report_guidelines() -> str:
    """Prompt template injecting Query Vault's graph and document style rules."""
    return (
        "Follow these Query Vault MCP tool and graph style rules before calling any tool:\n\n"
        f"{get_style_rules()}"
    )


@mcp.tool()
def sandbox_execute(
    code: Annotated[
        str,
        Field(
            description=(
                "Python code to run in an isolated sandbox (temp cwd, stripped env, Python -I mode, "
                "AST + regex static checks). Disallowed: os, subprocess, sys, shutil, socket, pty, "
                "ctypes, winreg, pathlib, importlib, eval, exec, compile, __import__, write-mode open()."
            )
        ),
    ],
    timeout_seconds: Annotated[
        int,
        Field(description="Execution timeout in seconds (clamped between 1 and 10).", ge=1, le=10),
    ] = 5,
) -> Dict[str, Any]:
    """
    Execute Python code inside an isolated, AST-checked sandboxed subprocess
    and return stdout, stderr, exit_code, duration_ms, status, and sandboxed=True.
    """
    return _sandbox_execute(code=code, timeout_seconds=timeout_seconds)


@mcp.tool()
def execute_python(
    code: Annotated[
        str,
        Field(
            description=(
                "Python snippet to run in the isolated sandbox. Disallowed: os, subprocess, sys, "
                "shutil, socket, pty, ctypes, winreg, pathlib, importlib, eval, exec, compile, "
                "__import__, and write-mode open()."
            )
        ),
    ],
    timeout_seconds: Annotated[
        int,
        Field(description="Execution timeout in seconds (clamped between 1 and 10).", ge=1, le=10),
    ] = 5,
) -> Dict[str, Any]:
    """Execute a Python snippet in the isolated sandbox and capture stdout/stderr."""
    return _execute_python(code=code, timeout_seconds=timeout_seconds)


@mcp.tool()
def generate_chart(
    title: Annotated[str, Field(description="Clear, concise chart title.")],
    chart_type: Annotated[
        Literal[
            "bar",
            "horizontal_bar",
            "stacked_bar",
            "line",
            "area",
            "scatter",
            "pie",
            "donut",
            "histogram",
            "radar",
        ],
        Field(
            description=(
                "Chart type: 'bar', 'horizontal_bar', 'stacked_bar', 'line', 'area', "
                "'scatter', 'pie', 'donut', 'histogram', or 'radar'."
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
    chart_spec: Annotated[
        Optional[Dict[str, Any]],
        Field(description="Optional chart specification dict (passed to generate_chart) to embed a graph in the PDF."),
    ] = None,
) -> Dict[str, str]:
    """Generate a styled PDF document with headings, bullets, tables, and optional embedded chart."""
    return _generate_pdf(title=title, content=content, table_data=table_data, subtitle=subtitle, chart_spec=chart_spec)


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
        Optional[Literal["bar", "horizontal_bar", "line", "area", "pie", "doughnut", "scatter"]],
        Field(description="Optional native Excel chart placed below the data."),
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
    chart_spec: Annotated[
        Optional[Dict[str, Any]],
        Field(description="Optional chart specification dict (passed to generate_chart) to embed a graph in the DOCX."),
    ] = None,
) -> Dict[str, str]:
    """Generate a Word (.docx) document supporting headings, bullet lists, tables, and optional embedded chart."""
    return _generate_docx(title=title, content=content, table_data=table_data, chart_spec=chart_spec)


@mcp.tool()
def generate_pptx(
    title: Annotated[str, Field(description="Presentation title shown on the cover slide.")],
    slides: Annotated[
        List[Dict[str, Any]],
        Field(description="List of slide objects: [{'title': '...', 'bullets': ['...'], 'notes': '...'}]."),
    ],
    subtitle: Annotated[str, Field(description="Optional subtitle on the cover slide.")] = "",
) -> Dict[str, str]:
    """Generate a styled 16:9 PowerPoint (.pptx) presentation and return its filename, filepath, and download_url."""
    return _generate_pptx(title=title, slides=slides, subtitle=subtitle)


@mcp.tool()
def write_email(
    subject: Annotated[str, Field(description="Concise, action-oriented email subject line (ideally <= 60 chars).")],
    body_paragraphs: Annotated[
        List[str],
        Field(description="Ordered list of short, clear body paragraphs (2-4 sentences each)."),
    ],
    recipient_name: Annotated[str, Field(description="Optional recipient first or full name for greeting.")] = "",
    to: Annotated[str, Field(description="Optional recipient email address.")] = "",
    cc: Annotated[str, Field(description="Optional CC email address(es).")] = "",
    bullet_points: Annotated[
        Optional[List[str]],
        Field(description="Optional list of key takeaways or action items rendered as bullets."),
    ] = None,
    call_to_action: Annotated[
        str,
        Field(description="Optional closing sentence specifying next steps or requested reply."),
    ] = "",
    tone: Annotated[
        Literal["formal", "friendly", "concise", "persuasive", "apology", "follow_up"],
        Field(description="Email tone controlling greeting and sign-off style."),
    ] = "formal",
    sender_name: Annotated[str, Field(description="Optional sender name for signature.")] = "",
    sender_title: Annotated[str, Field(description="Optional sender role/title under signature.")] = "",
) -> Dict[str, str]:
    """
    Format a professional, ready-to-send email with Subject/To/Cc headers, greeting,
    structured paragraphs, optional bullet points, call-to-action, sign-off, and mailto_url.
    """
    return _write_email(
        subject=subject,
        body_paragraphs=body_paragraphs,
        recipient_name=recipient_name,
        to=to,
        cc=cc,
        bullet_points=bullet_points,
        call_to_action=call_to_action,
        tone=tone,
        sender_name=sender_name,
        sender_title=sender_title,
    )


@mcp.tool()
def analyze_csv(
    csv_text: Annotated[str, Field(description="Raw CSV text with header row and at least one data row.")],
    delimiter: Annotated[str, Field(description="Field delimiter character (default ',').")] = ",",
) -> Dict[str, Any]:
    """Parse CSV data and return column types, missing counts, numeric stats, and top values."""
    return _analyze_csv(csv_text=csv_text, delimiter=delimiter)


@mcp.tool()
def format_json(
    json_text: Annotated[str, Field(description="JSON string to validate and format.")],
    indent: Annotated[int, Field(description="Indentation spaces (0 to minify, 1-8 to pretty-print).", ge=0, le=8)] = 2,
    sort_keys: Annotated[bool, Field(description="Sort object keys alphabetically.")] = False,
) -> Dict[str, Any]:
    """Validate JSON syntax and return formatted/minified JSON or line/column error details."""
    return _format_json(json_text=json_text, indent=indent, sort_keys=sort_keys)


@mcp.tool()
def analyze_text(
    text: Annotated[str, Field(description="Text content to analyze.")],
    top_n: Annotated[int, Field(description="Number of top keywords to return (1-20).", ge=1, le=20)] = 8,
) -> Dict[str, Any]:
    """Compute word/character/sentence counts, reading time, and top keywords."""
    return _analyze_text(text=text, top_n=top_n)


@mcp.tool()
def generate_pptx(
    title: Annotated[str, Field(description="Presentation title shown on the cover slide.")],
    slides: Annotated[
        List[Dict[str, Any]],
        Field(description="List of slide objects: [{'title': '...', 'bullets': ['...'], 'notes': '...'}]."),
    ],
    subtitle: Annotated[str, Field(description="Optional subtitle on the cover slide.")] = "",
) -> Dict[str, str]:
    """Generate a styled 16:9 PowerPoint (.pptx) presentation and return its filename, filepath, and download_url."""
    return _generate_pptx(title=title, slides=slides, subtitle=subtitle)


@mcp.tool()
def write_email(
    subject: Annotated[str, Field(description="Concise, action-oriented email subject line (ideally <= 60 chars).")],
    body_paragraphs: Annotated[
        List[str],
        Field(description="Ordered list of short, clear body paragraphs (2-4 sentences each)."),
    ],
    recipient_name: Annotated[str, Field(description="Optional recipient first or full name for greeting.")] = "",
    to: Annotated[str, Field(description="Optional recipient email address.")] = "",
    cc: Annotated[str, Field(description="Optional CC email address(es).")] = "",
    bullet_points: Annotated[
        Optional[List[str]],
        Field(description="Optional list of key takeaways or action items rendered as bullets."),
    ] = None,
    call_to_action: Annotated[
        str,
        Field(description="Optional closing sentence specifying next steps or requested reply."),
    ] = "",
    tone: Annotated[
        Literal["formal", "friendly", "concise", "persuasive", "apology", "follow_up"],
        Field(description="Email tone controlling greeting and sign-off style."),
    ] = "formal",
    sender_name: Annotated[str, Field(description="Optional sender name for signature.")] = "",
    sender_title: Annotated[str, Field(description="Optional sender role/title under signature.")] = "",
) -> Dict[str, str]:
    """
    Format a professional, ready-to-send email with Subject/To/Cc headers, greeting,
    structured paragraphs, optional bullet points, call-to-action, sign-off, and mailto_url.
    """
    return _write_email(
        subject=subject,
        body_paragraphs=body_paragraphs,
        recipient_name=recipient_name,
        to=to,
        cc=cc,
        bullet_points=bullet_points,
        call_to_action=call_to_action,
        tone=tone,
        sender_name=sender_name,
        sender_title=sender_title,
    )


@mcp.tool()
def analyze_csv(
    csv_text: Annotated[str, Field(description="Raw CSV text with header row and at least one data row.")],
    delimiter: Annotated[str, Field(description="Field delimiter character (default ',').")] = ",",
) -> Dict[str, Any]:
    """Parse CSV data and return column types, missing counts, numeric stats, and top values."""
    return _analyze_csv(csv_text=csv_text, delimiter=delimiter)


@mcp.tool()
def format_json(
    json_text: Annotated[str, Field(description="JSON string to validate and format.")],
    indent: Annotated[int, Field(description="Indentation spaces (0 to minify, 1-8 to pretty-print).", ge=0, le=8)] = 2,
    sort_keys: Annotated[bool, Field(description="Sort object keys alphabetically.")] = False,
) -> Dict[str, Any]:
    """Validate JSON syntax and return formatted/minified JSON or line/column error details."""
    return _format_json(json_text=json_text, indent=indent, sort_keys=sort_keys)


@mcp.tool()
def analyze_text(
    text: Annotated[str, Field(description="Text content to analyze.")],
    top_n: Annotated[int, Field(description="Number of top keywords to return (1-20).", ge=1, le=20)] = 8,
) -> Dict[str, Any]:
    """Compute word/character/sentence counts, reading time, and top keywords."""
    return _analyze_text(text=text, top_n=top_n)


@mcp.tool()
def web_search(
    query: Annotated[str, Field(description="Search query for live web information, news, or recent facts.")],
    max_results: Annotated[int, Field(description="Number of results to return (1-10).", ge=1, le=10)] = 5,
) -> Dict[str, Any]:
    """Search the live web (free, no API key) and return titles, URLs, and snippets."""
    return _web_search(query=query, max_results=max_results)


@mcp.tool()
def pdf_to_images(
    file_path: Annotated[str, Field(description="Absolute or local path to the PDF file.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory for rendered images/ZIP.")] = None,
    fmt: Annotated[Literal["png", "jpg"], Field(description="Image format: png or jpg.")] = "png",
    dpi: Annotated[int, Field(description="Render DPI (72-300).", ge=72, le=300)] = 150,
    pages: Annotated[Optional[str], Field(description="Optional 1-based page spec like '1,3-5'.")] = None,
) -> Dict[str, Any]:
    """Convert PDF pages to PNG/JPG images (returns a ZIP for multi-page PDFs)."""
    return _pdf_to_images(file_path=file_path, output_dir=output_dir, fmt=fmt, dpi=dpi, pages=pages)


@mcp.tool()
def images_to_pdf(
    image_paths: Annotated[List[str], Field(description="List of image file paths to combine into a PDF.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory for the PDF.")] = None,
    output_name: Annotated[str, Field(description="Desired output filename.")] = "images_combined.pdf",
) -> Dict[str, Any]:
    """Convert one or more images (PNG, JPG, WEBP) into a single PDF."""
    return _images_to_pdf(image_paths=image_paths, output_dir=output_dir, output_name=output_name)


@mcp.tool()
def pdf_to_docx(
    file_path: Annotated[str, Field(description="Path to the source PDF file.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory for the DOCX file.")] = None,
) -> Dict[str, Any]:
    """Convert a PDF document into an editable Word (.docx) file."""
    return _pdf_to_docx(file_path=file_path, output_dir=output_dir)


@mcp.tool()
def docx_to_pdf(
    file_path: Annotated[str, Field(description="Path to the source Word (.docx) file.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory for the PDF file.")] = None,
) -> Dict[str, Any]:
    """Convert a Word (.docx) document into a styled PDF."""
    return _docx_to_pdf(file_path=file_path, output_dir=output_dir)


@mcp.tool()
def docx_to_images(
    file_path: Annotated[str, Field(description="Path to the source Word (.docx) file.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory for rendered images/ZIP.")] = None,
    fmt: Annotated[Literal["png", "jpg"], Field(description="Image format: png or jpg.")] = "png",
    dpi: Annotated[int, Field(description="Render DPI (72-300).", ge=72, le=300)] = 150,
) -> Dict[str, Any]:
    """Convert a Word (.docx) document into PNG/JPG page images."""
    return _docx_to_images(file_path=file_path, output_dir=output_dir, fmt=fmt, dpi=dpi)


@mcp.tool()
def office_to_pdf(
    file_path: Annotated[str, Field(description="Path to Excel (.xlsx/.csv), PowerPoint (.pptx), DOCX, or text file.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory for the PDF file.")] = None,
) -> Dict[str, Any]:
    """Convert Office/text files (.xlsx, .csv, .pptx, .docx, .md, .txt) into PDF."""
    return _office_to_pdf(file_path=file_path, output_dir=output_dir)


@mcp.tool()
def merge_pdfs(
    file_paths: Annotated[List[str], Field(description="Ordered list of PDF paths to merge.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory for merged PDF.")] = None,
    output_name: Annotated[str, Field(description="Output filename.")] = "merged.pdf",
) -> Dict[str, Any]:
    """Merge multiple PDF files into a single PDF."""
    return _merge_pdfs(file_paths=file_paths, output_dir=output_dir, output_name=output_name)


@mcp.tool()
def split_pdf(
    file_path: Annotated[str, Field(description="Path to the PDF to split.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory for split PDFs/ZIP.")] = None,
    ranges: Annotated[Optional[str], Field(description="Optional comma-separated page ranges e.g. '1-3,4-6'. Omit to split every page.")] = None,
) -> Dict[str, Any]:
    """Split a PDF into separate PDFs by page ranges or individual pages."""
    return _split_pdf(file_path=file_path, output_dir=output_dir, ranges=ranges)


@mcp.tool()
def extract_pdf_pages(
    file_path: Annotated[str, Field(description="Path to the source PDF.")],
    pages: Annotated[str, Field(description="1-based page list/ranges to extract, e.g. '1,3-5'.")] = "1",
    output_dir: Annotated[Optional[str], Field(description="Output directory for extracted PDF.")] = None,
) -> Dict[str, Any]:
    """Extract specific pages from a PDF into a new PDF."""
    return _extract_pdf_pages(file_path=file_path, pages=pages, output_dir=output_dir)


@mcp.tool()
def remove_pdf_pages(
    file_path: Annotated[str, Field(description="Path to the source PDF.")],
    pages: Annotated[str, Field(description="1-based page list/ranges to delete, e.g. '2,4-5'.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory for trimmed PDF.")] = None,
) -> Dict[str, Any]:
    """Remove specified pages from a PDF and return the remaining pages."""
    return _remove_pdf_pages(file_path=file_path, pages=pages, output_dir=output_dir)


@mcp.tool()
def rotate_pdf(
    file_path: Annotated[str, Field(description="Path to the source PDF.")],
    angle: Annotated[int, Field(description="Rotation angle clockwise: 90, 180, or 270.")] = 90,
    pages: Annotated[str, Field(description="Pages to rotate ('all' or e.g. '1,3-4').")] = "all",
    output_dir: Annotated[Optional[str], Field(description="Output directory for rotated PDF.")] = None,
) -> Dict[str, Any]:
    """Rotate all or selected pages in a PDF."""
    return _rotate_pdf(file_path=file_path, angle=angle, pages=pages, output_dir=output_dir)


@mcp.tool()
def compress_pdf(
    file_path: Annotated[str, Field(description="Path to the source PDF.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory for compressed PDF.")] = None,
) -> Dict[str, Any]:
    """Compress a PDF to reduce file size."""
    return _compress_pdf(file_path=file_path, output_dir=output_dir)


@mcp.tool()
def watermark_pdf(
    file_path: Annotated[str, Field(description="Path to the source PDF.")],
    watermark_text: Annotated[str, Field(description="Watermark text to stamp diagonally.")] = "CONFIDENTIAL",
    output_dir: Annotated[Optional[str], Field(description="Output directory for watermarked PDF.")] = None,
) -> Dict[str, Any]:
    """Stamp a diagonal watermark across every page of a PDF."""
    return _watermark_pdf(file_path=file_path, watermark_text=watermark_text, output_dir=output_dir)


@mcp.tool()
def add_page_numbers_pdf(
    file_path: Annotated[str, Field(description="Path to the source PDF.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory for numbered PDF.")] = None,
) -> Dict[str, Any]:
    """Add 'Page X of Y' footers to every page of a PDF."""
    return _add_page_numbers_pdf(file_path=file_path, output_dir=output_dir)


@mcp.tool()
def compress_image(
    file_path: Annotated[str, Field(description="Path to the source image (PNG, JPG, WEBP).")],
    quality: Annotated[int, Field(description="Compression quality (30-95; below 30% is disallowed).", ge=30, le=95)] = 80,
    target_width: Annotated[Optional[int], Field(description="Optional target width in pixels.")] = None,
    target_height: Annotated[Optional[int], Field(description="Optional target height in pixels.")] = None,
    keep_aspect_ratio: Annotated[bool, Field(description="Preserve original aspect ratio when resizing.")] = True,
    output_format: Annotated[Literal["auto", "jpg", "png", "webp"], Field(description="Output image format.")] = "auto",
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Compress an image and optionally resize its pixel dimensions (minimum quality 30%)."""
    return _compress_image(
        file_path=file_path,
        output_dir=output_dir,
        quality=quality,
        target_width=target_width,
        target_height=target_height,
        keep_aspect_ratio=keep_aspect_ratio,
        output_format=output_format,
    )


@mcp.tool()
def resize_image(
    file_path: Annotated[str, Field(description="Path to the source image.")],
    target_width: Annotated[int, Field(description="Target width in pixels.", ge=1)],
    target_height: Annotated[int, Field(description="Target height in pixels.", ge=1)],
    keep_aspect_ratio: Annotated[bool, Field(description="Preserve original aspect ratio.")] = True,
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Resize an image to exact pixel dimensions while preserving high quality."""
    return _resize_image(
        file_path=file_path,
        target_width=target_width,
        target_height=target_height,
        keep_aspect_ratio=keep_aspect_ratio,
        output_dir=output_dir,
    )


@mcp.tool()
def compress_docx(
    file_path: Annotated[str, Field(description="Path to the source Word (.docx) file.")],
    image_quality: Annotated[int, Field(description="Embedded image quality (35-95).", ge=35, le=95)] = 75,
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Compress a Word (.docx) document by optimizing embedded media and ZIP compression."""
    return _compress_docx(file_path=file_path, output_dir=output_dir, image_quality=image_quality)


@mcp.tool()
def protect_pdf(
    file_path: Annotated[str, Field(description="Path to the source PDF.")],
    password: Annotated[str, Field(description="Password to encrypt the PDF with.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Encrypt a PDF file with password protection."""
    return _protect_pdf(file_path=file_path, password=password, output_dir=output_dir)


@mcp.tool()
def unlock_pdf(
    file_path: Annotated[str, Field(description="Path to the encrypted PDF.")],
    password: Annotated[str, Field(description="Password to unlock the PDF.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Remove password protection from an encrypted PDF."""
    return _unlock_pdf(file_path=file_path, password=password, output_dir=output_dir)


@mcp.tool()
def redact_pdf(
    file_path: Annotated[str, Field(description="Path to the source PDF.")],
    keywords: Annotated[str, Field(description="Comma-separated keywords/phrases to redact.")] = "",
    redact_emails: Annotated[bool, Field(description="Automatically redact email addresses.")] = True,
    redact_phones: Annotated[bool, Field(description="Automatically redact phone numbers.")] = False,
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Permanently redact matching keywords, emails, or phone numbers from a PDF."""
    return _redact_pdf(
        file_path=file_path,
        keywords=keywords,
        redact_emails=redact_emails,
        redact_phones=redact_phones,
        output_dir=output_dir,
    )


@mcp.tool()
def csv_to_excel(
    file_path: Annotated[str, Field(description="Path to the source CSV file.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Convert a CSV file into an Excel (.xlsx) workbook."""
    return _csv_to_excel(file_path=file_path, output_dir=output_dir)


@mcp.tool()
def excel_to_csv(
    file_path: Annotated[str, Field(description="Path to the source Excel (.xlsx/.xlsm) file.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Convert an Excel workbook into CSV (or a ZIP of CSVs for multiple sheets)."""
    return _excel_to_csv(file_path=file_path, output_dir=output_dir)


@mcp.tool()
def json_to_excel(
    file_path: Annotated[str, Field(description="Path to the source JSON file.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Convert a JSON array/object file into an Excel (.xlsx) workbook."""
    return _json_to_excel(file_path=file_path, output_dir=output_dir)


@mcp.tool()
def excel_to_json(
    file_path: Annotated[str, Field(description="Path to the source Excel (.xlsx/.xlsm) file.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Convert an Excel workbook into structured JSON."""
    return _excel_to_json(file_path=file_path, output_dir=output_dir)


@mcp.tool()
def create_zip(
    file_paths: Annotated[List[str], Field(description="List of file paths to include in the ZIP archive.")],
    output_name: Annotated[str, Field(description="Output ZIP filename.")] = "archive.zip",
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Bundle multiple files into a compressed ZIP archive."""
    return _create_zip(file_paths=file_paths, output_dir=output_dir, output_name=output_name)


@mcp.tool()
def extract_zip(
    file_path: Annotated[str, Field(description="Path to the ZIP archive to extract.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Safely extract files from a ZIP archive."""
    return _extract_zip(file_path=file_path, output_dir=output_dir)


@mcp.tool()
def convert_image(
    file_path: Annotated[str, Field(description="Path to the source image.")],
    target_format: Annotated[Literal["png", "jpg", "webp", "bmp", "ico", "tiff"], Field(description="Target format.")] = "png",
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Convert an image between PNG, JPG, WEBP, BMP, ICO, and TIFF formats."""
    return _convert_image(file_path=file_path, target_format=target_format, output_dir=output_dir)


@mcp.tool()
def crop_rotate_image(
    file_path: Annotated[str, Field(description="Path to the source image.")],
    rotate_angle: Annotated[int, Field(description="Clockwise rotation angle: 0, 90, 180, or 270.")] = 0,
    flip_horizontal: Annotated[bool, Field(description="Flip image horizontally.")] = False,
    flip_vertical: Annotated[bool, Field(description="Flip image vertically.")] = False,
    aspect_ratio: Annotated[Literal["original", "1:1", "16:9", "4:3", "3:2"], Field(description="Center-crop aspect ratio.")] = "original",
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Rotate, flip, and/or center-crop an image."""
    return _crop_rotate_image(
        file_path=file_path,
        rotate_angle=rotate_angle,
        flip_horizontal=flip_horizontal,
        flip_vertical=flip_vertical,
        aspect_ratio=aspect_ratio,
        output_dir=output_dir,
    )


@mcp.tool()
def watermark_image(
    file_path: Annotated[str, Field(description="Path to the source image.")],
    watermark_text: Annotated[str, Field(description="Watermark text to stamp on the image.")] = "CONFIDENTIAL",
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Stamp a visible text watermark onto an image."""
    return _watermark_image(file_path=file_path, watermark_text=watermark_text, output_dir=output_dir)


@mcp.tool()
def protect_pdf(
    file_path: Annotated[str, Field(description="Path to the source PDF.")],
    password: Annotated[str, Field(description="Password to encrypt the PDF with.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Encrypt a PDF file with password protection."""
    return _protect_pdf(file_path=file_path, password=password, output_dir=output_dir)


@mcp.tool()
def unlock_pdf(
    file_path: Annotated[str, Field(description="Path to the encrypted PDF.")],
    password: Annotated[str, Field(description="Password to unlock the PDF.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Remove password protection from an encrypted PDF."""
    return _unlock_pdf(file_path=file_path, password=password, output_dir=output_dir)


@mcp.tool()
def redact_pdf(
    file_path: Annotated[str, Field(description="Path to the source PDF.")],
    keywords: Annotated[str, Field(description="Comma-separated keywords/phrases to redact.")] = "",
    redact_emails: Annotated[bool, Field(description="Automatically redact email addresses.")] = True,
    redact_phones: Annotated[bool, Field(description="Automatically redact phone numbers.")] = False,
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Permanently redact matching keywords, emails, or phone numbers from a PDF."""
    return _redact_pdf(
        file_path=file_path,
        keywords=keywords,
        redact_emails=redact_emails,
        redact_phones=redact_phones,
        output_dir=output_dir,
    )


@mcp.tool()
def csv_to_excel(
    file_path: Annotated[str, Field(description="Path to the source CSV file.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Convert a CSV file into an Excel (.xlsx) workbook."""
    return _csv_to_excel(file_path=file_path, output_dir=output_dir)


@mcp.tool()
def excel_to_csv(
    file_path: Annotated[str, Field(description="Path to the source Excel (.xlsx/.xlsm) file.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Convert an Excel workbook into CSV (or a ZIP of CSVs for multiple sheets)."""
    return _excel_to_csv(file_path=file_path, output_dir=output_dir)


@mcp.tool()
def json_to_excel(
    file_path: Annotated[str, Field(description="Path to the source JSON file.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Convert a JSON array/object file into an Excel (.xlsx) workbook."""
    return _json_to_excel(file_path=file_path, output_dir=output_dir)


@mcp.tool()
def excel_to_json(
    file_path: Annotated[str, Field(description="Path to the source Excel (.xlsx/.xlsm) file.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Convert an Excel workbook into structured JSON."""
    return _excel_to_json(file_path=file_path, output_dir=output_dir)


@mcp.tool()
def create_zip(
    file_paths: Annotated[List[str], Field(description="List of file paths to include in the ZIP archive.")],
    output_name: Annotated[str, Field(description="Output ZIP filename.")] = "archive.zip",
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Bundle multiple files into a compressed ZIP archive."""
    return _create_zip(file_paths=file_paths, output_dir=output_dir, output_name=output_name)


@mcp.tool()
def extract_zip(
    file_path: Annotated[str, Field(description="Path to the ZIP archive to extract.")],
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Safely extract files from a ZIP archive."""
    return _extract_zip(file_path=file_path, output_dir=output_dir)


@mcp.tool()
def convert_image(
    file_path: Annotated[str, Field(description="Path to the source image.")],
    target_format: Annotated[Literal["png", "jpg", "webp", "bmp", "ico", "tiff"], Field(description="Target format.")] = "png",
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Convert an image between PNG, JPG, WEBP, BMP, ICO, and TIFF formats."""
    return _convert_image(file_path=file_path, target_format=target_format, output_dir=output_dir)


@mcp.tool()
def crop_rotate_image(
    file_path: Annotated[str, Field(description="Path to the source image.")],
    rotate_angle: Annotated[int, Field(description="Clockwise rotation angle: 0, 90, 180, or 270.")] = 0,
    flip_horizontal: Annotated[bool, Field(description="Flip image horizontally.")] = False,
    flip_vertical: Annotated[bool, Field(description="Flip image vertically.")] = False,
    aspect_ratio: Annotated[Literal["original", "1:1", "16:9", "4:3", "3:2"], Field(description="Center-crop aspect ratio.")] = "original",
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Rotate, flip, and/or center-crop an image."""
    return _crop_rotate_image(
        file_path=file_path,
        rotate_angle=rotate_angle,
        flip_horizontal=flip_horizontal,
        flip_vertical=flip_vertical,
        aspect_ratio=aspect_ratio,
        output_dir=output_dir,
    )


@mcp.tool()
def watermark_image(
    file_path: Annotated[str, Field(description="Path to the source image.")],
    watermark_text: Annotated[str, Field(description="Watermark text to stamp on the image.")] = "CONFIDENTIAL",
    output_dir: Annotated[Optional[str], Field(description="Output directory.")] = None,
) -> Dict[str, Any]:
    """Stamp a visible text watermark onto an image."""
    return _watermark_image(file_path=file_path, watermark_text=watermark_text, output_dir=output_dir)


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
