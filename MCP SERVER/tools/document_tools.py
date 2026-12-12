"""Reusable document generation tools (PDF, Excel, Word) for the MCP server."""

import os
import re
import uuid
from pathlib import Path
from typing import Any, Dict, List, Literal, Optional

import docx
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.shared import Inches


def get_output_dir() -> Path:
    """Return the configured directory for generated files, creating it if needed."""
    configured = os.environ.get("MCP_GENERATED_DIR")
    if configured:
        base_dir = Path(configured)
    else:
        repo_backend_static = Path(__file__).resolve().parent.parent.parent / "backend" / "static" / "generated"
        base_dir = repo_backend_static if repo_backend_static.parent.exists() else Path(__file__).resolve().parent.parent / "generated"
    base_dir.mkdir(parents=True, exist_ok=True)
    return base_dir


_PDF_UNICODE_MAP = str.maketrans({
    "\u202f": " ",   # narrow no-break space
    "\u00a0": " ",   # non-breaking space
    "\u2009": " ",   # thin space
    "\u200b": "",    # zero-width space
    "\u2010": "-",   # hyphen
    "\u2011": "-",   # non-breaking hyphen
    "\u2012": "-",   # figure dash
    "\u2013": "-",   # en dash
    "\u2014": " - ", # em dash
    "\u2018": "'",   # left single quote
    "\u2019": "'",   # right single quote
    "\u201c": '"',   # left double quote
    "\u201d": '"',   # right double quote
    "\u2026": "...", # ellipsis
    "\u2248": "~",   # approx
    "\u2192": "->",  # right arrow
    "\u2264": "<=",  # <=
    "\u2265": ">=",  # >=
})


def _sanitize_for_pdf(text: str) -> str:
    """Replace Unicode punctuation/spaces unsupported by Helvetica so no square boxes appear."""
    normalized = text.translate(_PDF_UNICODE_MAP)
    return normalized.encode("latin-1", errors="ignore").decode("latin-1")


def _escape_xml(text: str) -> str:
    safe = _sanitize_for_pdf(text)
    return safe.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def _md_inline_to_rml(text: str) -> str:
    """Escape XML entities and convert inline Markdown (**bold**, *italic*, `code`) to ReportLab tags."""
    escaped = _escape_xml(text)
    escaped = re.sub(r"\*\*(.+?)\*\*", r"<b>\1</b>", escaped)
    escaped = re.sub(r"(?<!\*)\*([^*]+?)\*(?!\*)", r"<i>\1</i>", escaped)
    escaped = re.sub(r"`([^`]+?)`", r"<font name='Courier'>\1</font>", escaped)
    return escaped


def _normalize_multiline_md_tables(text: str) -> str:
    """Join wrapped Markdown table lines (e.g. cells split across newlines by LLMs) into single-line rows."""
    lines = text.split("\n")
    out: List[str] = []
    i = 0
    expected_pipes = 0
    while i < len(lines):
        line = lines[i]
        stripped = line.strip()
        if stripped.startswith("|"):
            buf = stripped
            if expected_pipes == 0 and buf.endswith("|"):
                expected_pipes = buf.count("|")
            while (not buf.endswith("|") or (expected_pipes > 0 and buf.count("|") < expected_pipes)) and i + 1 < len(lines):
                nxt = lines[i + 1].strip()
                if not nxt or nxt.startswith("#"):
                    break
                buf = buf + " " + nxt
                i += 1
            out.append(buf)
        else:
            expected_pipes = 0
            out.append(line)
        i += 1
    return "\n".join(out)


def _strip_prepared_by(text: str) -> str:
    """Remove unwanted 'Prepared by Query Vault AI ...' footers and raw markdown image links."""
    cleaned = re.sub(
        r"^\s*\*?(?:Prepared|Generated)\s+by\s+Query\s+Vault.*?\*?\s*$",
        "",
        text,
        flags=re.IGNORECASE | re.MULTILINE,
    )
    cleaned = re.sub(r"^\s*!\[[^\]]*\]\([^)]+\)\s*$", "", cleaned, flags=re.MULTILINE)
    return cleaned.strip()


def _build_pdf_table(
    rows: List[List[str]],
    colors: Any,
    Table: Any,
    TableStyle: Any,
    Paragraph: Any = None,
    styles: Any = None,
    available_width: float = 532.0,
) -> Any:
    if not rows:
        return None
    num_cols = max(len(r) for r in rows)
    normalized = [r + [""] * (num_cols - len(r)) for r in rows]

    if Paragraph is not None and styles is not None:
        from reportlab.lib.styles import ParagraphStyle

        hdr_style = ParagraphStyle(
            "TblHdr",
            parent=styles["Normal"],
            fontName="Helvetica-Bold",
            fontSize=9.5,
            leading=12,
            textColor=colors.whitesmoke,
        )
        cell_style = ParagraphStyle(
            "TblCell",
            parent=styles["Normal"],
            fontName="Helvetica",
            fontSize=9,
            leading=12,
            textColor=colors.HexColor("#1e293b"),
        )
        rendered_rows = [
            [
                Paragraph(_md_inline_to_rml(str(c)), hdr_style if r_idx == 0 else cell_style)
                for c in row
            ]
            for r_idx, row in enumerate(normalized)
        ]
    else:
        rendered_rows = normalized

    col_widths = [available_width / max(num_cols, 1)] * num_cols
    table = Table(rendered_rows, colWidths=col_widths, repeatRows=1)
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#4f46e5")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.whitesmoke),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("ALIGN", (0, 0), (-1, -1), "LEFT"),
                ("TOPPADDING", (0, 0), (-1, -1), 6),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
                ("LEFTPADDING", (0, 0), (-1, -1), 7),
                ("RIGHTPADDING", (0, 0), (-1, -1), 7),
                ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#f8fafc")),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f1f5f9")]),
            ]
        )
    )
    return table


def _render_chart_image(chart_spec: Optional[Dict[str, Any]]) -> Optional[str]:
    """Render an optional chart_spec dict to a PNG file path via generate_chart."""
    if not chart_spec:
        return None
    from .chart_tools import generate_chart

    info = generate_chart(**chart_spec)
    return info.get("filepath")


def generate_pdf(
    title: str,
    content: str,
    table_data: Optional[List[List[str]]] = None,
    subtitle: str = "",
    chart_spec: Optional[Dict[str, Any]] = None,
) -> Dict[str, str]:
    """Generate a styled PDF document using ReportLab with headings, bullets, tables, and optional chart."""
    output_dir = get_output_dir()
    filename = f"report_{uuid.uuid4().hex[:10]}.pdf"
    filepath = output_dir / filename

    try:
        from reportlab.lib import colors
        from reportlab.lib.pagesizes import letter
        from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
        from reportlab.platypus import HRFlowable, Image, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

        doc = SimpleDocTemplate(
            str(filepath),
            pagesize=letter,
            rightMargin=40,
            leftMargin=40,
            topMargin=40,
            bottomMargin=40,
        )
        styles = getSampleStyleSheet()

        title_style = ParagraphStyle(
            "ReportTitle",
            parent=styles["Heading1"],
            fontSize=22,
            leading=26,
            textColor=colors.HexColor("#1e1b4b"),
            spaceAfter=6 if subtitle else 12,
            fontName="Helvetica-Bold",
        )
        subtitle_style = ParagraphStyle(
            "ReportSubtitle",
            parent=styles["Normal"],
            fontSize=10,
            leading=14,
            textColor=colors.HexColor("#64748b"),
            spaceAfter=10,
            fontName="Helvetica",
        )
        h1_style = ParagraphStyle(
            "SectionH1",
            parent=styles["Heading2"],
            fontSize=15,
            leading=20,
            textColor=colors.HexColor("#1e1b4b"),
            spaceBefore=10,
            spaceAfter=6,
            fontName="Helvetica-Bold",
        )
        h2_style = ParagraphStyle(
            "SectionH2",
            parent=styles["Heading3"],
            fontSize=12.5,
            leading=17,
            textColor=colors.HexColor("#312e81"),
            spaceBefore=8,
            spaceAfter=4,
            fontName="Helvetica-Bold",
        )
        body_style = ParagraphStyle(
            "ReportBody",
            parent=styles["Normal"],
            fontSize=10.5,
            leading=15.5,
            textColor=colors.HexColor("#27272a"),
            spaceAfter=6,
            fontName="Helvetica",
        )
        bullet_style = ParagraphStyle(
            "ReportBullet",
            parent=body_style,
            leftIndent=16,
            firstLineIndent=-8,
            spaceAfter=4,
        )

        story: List[Any] = [Paragraph(_escape_xml(title), title_style)]
        if subtitle:
            story.append(Paragraph(_escape_xml(subtitle), subtitle_style))
        story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor("#6366f1"), spaceAfter=14))

        md_table_rows: List[List[str]] = []

        def _flush_md_table() -> None:
            if md_table_rows:
                story.append(Spacer(1, 6))
                tbl = _build_pdf_table(list(md_table_rows), colors, Table, TableStyle, Paragraph, styles)
                if tbl is not None:
                    story.append(tbl)
                story.append(Spacer(1, 8))
                md_table_rows.clear()

        for line in _normalize_multiline_md_tables(_strip_prepared_by(content)).split("\n"):
            clean_line = line.strip()
            if clean_line.startswith("|") and "|" in clean_line[1:]:
                cells = [c.strip() for c in clean_line.strip("|").split("|")]
                if cells and not all(re.fullmatch(r"[-:\s]+", c) for c in cells if c):
                    md_table_rows.append(cells)
                continue

            _flush_md_table()

            if not clean_line or re.fullmatch(r"[-*_]{3,}", clean_line):
                story.append(Spacer(1, 5))
            elif clean_line.startswith("### "):
                story.append(Paragraph(_md_inline_to_rml(clean_line[4:]), h2_style))
            elif clean_line.startswith("## "):
                story.append(Paragraph(_md_inline_to_rml(clean_line[3:]), h2_style))
            elif clean_line.startswith("# "):
                story.append(Paragraph(_md_inline_to_rml(clean_line[2:]), h1_style))
            elif clean_line.startswith("- ") or clean_line.startswith("* "):
                story.append(Paragraph(f"&bull; {_md_inline_to_rml(clean_line[2:])}", bullet_style))
            else:
                story.append(Paragraph(_md_inline_to_rml(clean_line), body_style))

        _flush_md_table()

        if table_data:
            story.append(Spacer(1, 10))
            tbl = _build_pdf_table(table_data, colors, Table, TableStyle, Paragraph, styles)
            if tbl is not None:
                story.append(tbl)

        chart_path = _render_chart_image(chart_spec)
        if chart_path and os.path.exists(chart_path):
            story.append(Spacer(1, 12))
            story.append(Image(chart_path, width=480, height=288))

        doc.build(story)
    except Exception:
        with open(filepath, "wb") as f:
            f.write(
                b"%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n"
                b"2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n"
                b"3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Resources<<>>>>endobj\n"
                b"xref\n0 4\n0000000000 65535 f\n0000000009 00000 n\n0000000052 00000 n\n"
                b"0000000101 00000 n\ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n178\n%%EOF"
            )

    return {
        "filename": filename,
        "filepath": str(filepath),
        "download_url": f"/static/generated/{filename}",
        "type": "pdf",
    }


def _attach_excel_chart(ws: Any, chart_kind: str, title: str, num_rows: int, num_cols: int) -> None:
    if num_rows < 2 or num_cols < 2:
        return
    from openpyxl.chart import AreaChart, BarChart, DoughnutChart, LineChart, PieChart, Reference, ScatterChart

    if chart_kind == "line":
        chart = LineChart()
    elif chart_kind == "area":
        chart = AreaChart()
    elif chart_kind == "pie":
        chart = PieChart()
    elif chart_kind in ("donut", "doughnut"):
        chart = DoughnutChart()
    elif chart_kind == "scatter":
        chart = ScatterChart()
    elif chart_kind == "horizontal_bar":
        chart = BarChart()
        chart.type = "bar"
        chart.grouping = "clustered"
    else:
        chart = BarChart()
        chart.type = "col"
        chart.grouping = "clustered"

    chart.title = title
    chart.style = 10
    chart.width = 16
    chart.height = 10

    max_data_col = 2 if chart_kind in ("pie", "donut", "doughnut") else num_cols
    data_ref = Reference(ws, min_col=2, min_row=1, max_col=max_data_col, max_row=num_rows)
    cats_ref = Reference(ws, min_col=1, min_row=2, max_row=num_rows)
    chart.add_data(data_ref, titles_from_data=True)
    chart.set_categories(cats_ref)
    ws.add_chart(chart, f"A{num_rows + 3}")


def generate_excel(
    title: str,
    sheets_data: Dict[str, List[List[Any]]],
    include_chart: Optional[
        Literal["bar", "horizontal_bar", "line", "area", "pie", "doughnut", "scatter"]
    ] = None,
) -> Dict[str, str]:
    """Generate a styled multi-sheet Excel workbook (.xlsx) with optional embedded chart."""
    output_dir = get_output_dir()
    filename = f"spreadsheet_{uuid.uuid4().hex[:10]}.xlsx"
    filepath = output_dir / filename

    try:
        import openpyxl
        from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
        from openpyxl.utils import get_column_letter

        wb = openpyxl.Workbook()
        default_sheet = wb.active

        is_first = True
        for sheet_name, rows in sheets_data.items():
            if is_first:
                ws = default_sheet
                ws.title = sheet_name[:31]
                is_first = False
            else:
                ws = wb.create_sheet(title=sheet_name[:31])

            header_fill = PatternFill(start_color="3B82F6", end_color="3B82F6", fill_type="solid")
            header_font = Font(name="Segoe UI", size=11, bold=True, color="FFFFFF")
            data_font = Font(name="Segoe UI", size=10)
            thin_border = Border(
                left=Side(style="thin", color="E2E8F0"),
                right=Side(style="thin", color="E2E8F0"),
                top=Side(style="thin", color="E2E8F0"),
                bottom=Side(style="thin", color="E2E8F0"),
            )

            for r_idx, row in enumerate(rows, 1):
                for c_idx, val in enumerate(row, 1):
                    cell = ws.cell(row=r_idx, column=c_idx, value=val)
                    cell.border = thin_border
                    if r_idx == 1:
                        cell.fill = header_fill
                        cell.font = header_font
                        cell.alignment = Alignment(horizontal="center", vertical="center")
                    else:
                        cell.font = data_font
                        if isinstance(val, (int, float)):
                            cell.alignment = Alignment(horizontal="right")
                        else:
                            cell.alignment = Alignment(horizontal="left")

            if rows:
                ws.freeze_panes = "A2"

            for col in ws.columns:
                max_len = 0
                col_letter = get_column_letter(col[0].column)
                for cell in col:
                    if cell.value is not None:
                        max_len = max(max_len, len(str(cell.value)))
                ws.column_dimensions[col_letter].width = max(12, min(max_len + 4, 48))

            if include_chart and rows:
                _attach_excel_chart(ws, include_chart, title, len(rows), len(rows[0]))

        wb.save(str(filepath))
    except Exception:
        csv_path = filepath.with_suffix(".csv")
        with open(csv_path, "w", encoding="utf-8") as f:
            for sheet_name, rows in sheets_data.items():
                f.write(f"# Sheet: {sheet_name}\n")
                for row in rows:
                    f.write(",".join(f'"{v}"' for v in row) + "\n")
        filepath = csv_path
        filename = csv_path.name

    return {
        "filename": filename,
        "filepath": str(filepath),
        "download_url": f"/static/generated/{filename}",
        "type": "excel",
    }


def generate_docx(
    title: str,
    content: str,
    table_data: Optional[List[List[str]]] = None,
    chart_spec: Optional[Dict[str, Any]] = None,
) -> Dict[str, str]:
    """Generate a Word document (.docx) with headings, bullets, inline/explicit tables, and optional chart."""
    output_dir = get_output_dir()
    filename = f"document_{uuid.uuid4().hex[:10]}.docx"
    filepath = output_dir / filename

    doc = docx.Document()
    title_para = doc.add_heading(title, level=0)
    title_para.alignment = WD_ALIGN_PARAGRAPH.CENTER

    def _add_formatted_runs(para: Any, text: str) -> None:
        for part in re.split(r"(\*\*[^*]+\*\*)", text):
            if not part:
                continue
            if part.startswith("**") and part.endswith("**"):
                run = para.add_run(part[2:-2])
                run.bold = True
            else:
                para.add_run(part)

    def _add_word_table(rows: List[List[str]]) -> None:
        if not rows:
            return
        num_cols = len(rows[0])
        table = doc.add_table(rows=len(rows), cols=num_cols)
        table.style = "Table Grid"
        for r_idx, row in enumerate(rows):
            for c_idx, val in enumerate(row[:num_cols]):
                cell = table.cell(r_idx, c_idx)
                cell.text = str(val)
                if r_idx == 0:
                    for run in cell.paragraphs[0].runs:
                        run.bold = True

    md_table_rows: List[List[str]] = []

    for line in _strip_prepared_by(content).split("\n"):
        clean_p = line.strip()
        if clean_p.startswith("|") and "|" in clean_p[1:]:
            cells = [c.strip().replace("**", "") for c in clean_p.strip("|").split("|")]
            if cells and not all(re.fullmatch(r"[-:\s]+", c) for c in cells if c):
                md_table_rows.append(cells)
            continue

        if md_table_rows:
            _add_word_table(md_table_rows)
            md_table_rows.clear()

        if clean_p.startswith("# "):
            doc.add_heading(clean_p[2:].replace("**", ""), level=1)
        elif clean_p.startswith("## "):
            doc.add_heading(clean_p[3:].replace("**", ""), level=2)
        elif clean_p.startswith("### "):
            doc.add_heading(clean_p[4:].replace("**", ""), level=3)
        elif clean_p.startswith("- ") or clean_p.startswith("* "):
            _add_formatted_runs(doc.add_paragraph(style="List Bullet"), clean_p[2:])
        elif clean_p and not re.fullmatch(r"[-*_]{3,}", clean_p):
            _add_formatted_runs(doc.add_paragraph(), clean_p)

    if md_table_rows:
        _add_word_table(md_table_rows)

    if table_data and len(table_data) > 0:
        _add_word_table(table_data)

    chart_path = _render_chart_image(chart_spec)
    if chart_path and os.path.exists(chart_path):
        doc.add_picture(chart_path, width=Inches(6.0))

    doc.save(str(filepath))

    return {
        "filename": filename,
        "filepath": str(filepath),
        "download_url": f"/static/generated/{filename}",
        "type": "docx",
    }


def generate_pptx(
    title: str,
    slides: List[Dict[str, Any]],
    subtitle: str = "",
) -> Dict[str, str]:
    """
    Generate a styled 16:9 PowerPoint (.pptx) presentation using python-pptx.
    Each slide dict supports: {"title": str, "bullets": List[str], "notes"?: str}.
    """
    from pptx import Presentation
    from pptx.dml.color import RGBColor
    from pptx.util import Inches, Pt

    output_dir = get_output_dir()
    filename = f"presentation_{uuid.uuid4().hex[:10]}.pptx"
    filepath = output_dir / filename

    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)

    # Slide 1: Styled Title Slide
    blank_layout = prs.slide_layouts[6]
    title_slide = prs.slides.add_slide(blank_layout)
    bg = title_slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = RGBColor(15, 23, 42)  # #0F172A

    tb = title_slide.shapes.add_textbox(Inches(1.0), Inches(2.3), Inches(11.3), Inches(1.8))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.text = title
    p.font.size = Pt(40)
    p.font.bold = True
    p.font.color.rgb = RGBColor(248, 250, 252)

    if subtitle:
        sub_tb = title_slide.shapes.add_textbox(Inches(1.0), Inches(4.1), Inches(11.3), Inches(1.0))
        sub_tf = sub_tb.text_frame
        sub_tf.word_wrap = True
        sp = sub_tf.paragraphs[0]
        sp.text = subtitle
        sp.font.size = Pt(20)
        sp.font.color.rgb = RGBColor(148, 163, 184)

    # Content Slides
    for slide_spec in slides:
        slide = prs.slides.add_slide(blank_layout)
        sbg = slide.background.fill
        sbg.solid()
        sbg.fore_color.rgb = RGBColor(17, 24, 39)

        s_title = str(slide_spec.get("title") or "Slide")
        bullets = [str(b).strip() for b in (slide_spec.get("bullets") or []) if str(b).strip()]

        header_box = slide.shapes.add_textbox(Inches(0.9), Inches(0.6), Inches(11.5), Inches(1.0))
        htf = header_box.text_frame
        htf.word_wrap = True
        hp = htf.paragraphs[0]
        hp.text = s_title
        hp.font.size = Pt(28)
        hp.font.bold = True
        hp.font.color.rgb = RGBColor(96, 165, 250)

        body_width = Inches(6.2) if (slide_spec.get("chart") or slide_spec.get("table")) else Inches(11.3)
        if bullets:
            body_box = slide.shapes.add_textbox(Inches(1.0), Inches(1.8), body_width, Inches(4.9))
            btf = body_box.text_frame
            btf.word_wrap = True
            for idx, bullet in enumerate(bullets):
                bp = btf.paragraphs[0] if idx == 0 else btf.add_paragraph()
                bp.text = f"• {bullet}"
                bp.font.size = Pt(18)
                bp.font.color.rgb = RGBColor(226, 232, 240)
                bp.space_after = Pt(10)

        slide_table = slide_spec.get("table")
        if slide_table and len(slide_table) > 0 and len(slide_table[0]) > 0:
            t_left = Inches(7.3) if bullets else Inches(1.0)
            t_width = Inches(5.2) if bullets else Inches(11.3)
            tbl_shape = slide.shapes.add_table(len(slide_table), len(slide_table[0]), t_left, Inches(1.8), t_width, Inches(3.8))
            tbl = tbl_shape.table
            for r_i, row in enumerate(slide_table):
                for c_i, val in enumerate(row[:len(slide_table[0])]):
                    cell = tbl.cell(r_i, c_i)
                    cell.text = str(val)
                    for p in cell.text_frame.paragraphs:
                        p.font.size = Pt(13)
                        p.font.bold = r_i == 0
                        p.font.color.rgb = RGBColor(248, 250, 252)

        slide_chart = slide_spec.get("chart")
        chart_path = _render_chart_image(slide_chart)
        if chart_path and os.path.exists(chart_path):
            c_left = Inches(7.3) if bullets else Inches(2.4)
            c_width = Inches(5.3) if bullets else Inches(8.5)
            slide.shapes.add_picture(chart_path, c_left, Inches(1.8), width=c_width)

        notes = slide_spec.get("notes")
        if notes:
            slide.notes_slide.notes_text_frame.text = str(notes)

    prs.save(str(filepath))

    return {
        "filename": filename,
        "filepath": str(filepath),
        "download_url": f"/static/generated/{filename}",
        "type": "pptx",
    }
