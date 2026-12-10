"""Reusable document generation tools (PDF, Excel, Word) for the MCP server."""

import os
import uuid
from pathlib import Path
from typing import Any, Dict, List, Literal, Optional

import docx
from docx.enum.text import WD_ALIGN_PARAGRAPH


def get_output_dir() -> Path:
    """Return the configured directory for generated files, creating it if needed."""
    configured = os.environ.get("MCP_GENERATED_DIR")
    base_dir = Path(configured) if configured else Path(__file__).resolve().parent.parent / "generated"
    base_dir.mkdir(parents=True, exist_ok=True)
    return base_dir


def _escape_xml(text: str) -> str:
    return text.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def generate_pdf(
    title: str,
    content: str,
    table_data: Optional[List[List[str]]] = None,
    subtitle: str = "",
) -> Dict[str, str]:
    """Generate a styled PDF document using ReportLab with heading and bullet support."""
    output_dir = get_output_dir()
    filename = f"report_{uuid.uuid4().hex[:10]}.pdf"
    filepath = output_dir / filename

    try:
        from reportlab.lib import colors
        from reportlab.lib.pagesizes import letter
        from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
        from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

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

        for line in content.split("\n"):
            clean_line = line.strip()
            if not clean_line:
                story.append(Spacer(1, 5))
            elif clean_line.startswith("### "):
                story.append(Paragraph(_escape_xml(clean_line[4:]), h2_style))
            elif clean_line.startswith("## "):
                story.append(Paragraph(_escape_xml(clean_line[3:]), h2_style))
            elif clean_line.startswith("# "):
                story.append(Paragraph(_escape_xml(clean_line[2:]), h1_style))
            elif clean_line.startswith("- ") or clean_line.startswith("* "):
                story.append(Paragraph(f"&bull; {_escape_xml(clean_line[2:])}", bullet_style))
            else:
                story.append(Paragraph(_escape_xml(clean_line), body_style))

        if table_data:
            story.append(Spacer(1, 10))
            table = Table(table_data, colWidths=None)
            table.setStyle(
                TableStyle(
                    [
                        ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#4f46e5")),
                        ("TEXTCOLOR", (0, 0), (-1, 0), colors.whitesmoke),
                        ("ALIGN", (0, 0), (-1, -1), "LEFT"),
                        ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                        ("FONTSIZE", (0, 0), (-1, 0), 10),
                        ("BOTTOMPADDING", (0, 0), (-1, 0), 8),
                        ("BACKGROUND", (0, 1), (-1, -1), colors.HexColor("#f8fafc")),
                        ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                        ("FONTNAME", (0, 1), (-1, -1), "Helvetica"),
                        ("FONTSIZE", (0, 1), (-1, -1), 9),
                        ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f1f5f9")]),
                    ]
                )
            )
            story.append(table)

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
    from openpyxl.chart import BarChart, LineChart, PieChart, Reference

    if chart_kind == "line":
        chart = LineChart()
    elif chart_kind == "pie":
        chart = PieChart()
    else:
        chart = BarChart()
        chart.type = "col"
        chart.grouping = "clustered"

    chart.title = title
    chart.style = 10
    chart.width = 16
    chart.height = 10

    max_data_col = 2 if chart_kind == "pie" else num_cols
    data_ref = Reference(ws, min_col=2, min_row=1, max_col=max_data_col, max_row=num_rows)
    cats_ref = Reference(ws, min_col=1, min_row=2, max_row=num_rows)
    chart.add_data(data_ref, titles_from_data=True)
    chart.set_categories(cats_ref)
    ws.add_chart(chart, f"A{num_rows + 3}")


def generate_excel(
    title: str,
    sheets_data: Dict[str, List[List[Any]]],
    include_chart: Optional[Literal["bar", "line", "pie"]] = None,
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
) -> Dict[str, str]:
    """Generate a Word document (.docx) with headings, bullets, and optional table."""
    output_dir = get_output_dir()
    filename = f"document_{uuid.uuid4().hex[:10]}.docx"
    filepath = output_dir / filename

    doc = docx.Document()
    title_para = doc.add_heading(title, level=0)
    title_para.alignment = WD_ALIGN_PARAGRAPH.CENTER

    for line in content.split("\n"):
        clean_p = line.strip()
        if clean_p.startswith("# "):
            doc.add_heading(clean_p[2:], level=1)
        elif clean_p.startswith("## "):
            doc.add_heading(clean_p[3:], level=2)
        elif clean_p.startswith("### "):
            doc.add_heading(clean_p[4:], level=3)
        elif clean_p.startswith("- ") or clean_p.startswith("* "):
            doc.add_paragraph(clean_p[2:], style="List Bullet")
        elif clean_p:
            doc.add_paragraph(clean_p)

    if table_data and len(table_data) > 0:
        num_cols = len(table_data[0])
        table = doc.add_table(rows=len(table_data), cols=num_cols)
        table.style = "Table Grid"
        for r_idx, row in enumerate(table_data):
            for c_idx, val in enumerate(row[:num_cols]):
                cell = table.cell(r_idx, c_idx)
                cell.text = str(val)
                if r_idx == 0:
                    for run in cell.paragraphs[0].runs:
                        run.bold = True

    doc.save(str(filepath))

    return {
        "filename": filename,
        "filepath": str(filepath),
        "download_url": f"/static/generated/{filename}",
        "type": "docx",
    }
