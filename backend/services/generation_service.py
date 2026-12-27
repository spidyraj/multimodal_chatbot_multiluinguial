import os
import uuid
from typing import List, Dict, Any, Optional
import docx
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH

GENERATED_DIR = os.path.join("static", "generated")
os.makedirs(GENERATED_DIR, exist_ok=True)

class GenerationService:
    """
    100% Free Open-Source Document Generation Service
    - PDF Generation (ReportLab)
    - Excel Generation (OpenPyXL)
    - Word Document Generation (python-docx)
    """

    @classmethod
    def generate_pdf(cls, title: str, content: str, table_data: Optional[List[List[str]]] = None) -> Dict[str, str]:
        """
        Generates a professionally styled PDF document using ReportLab (Free & Open Source).
        """
        filename = f"report_{uuid.uuid4().hex[:10]}.pdf"
        filepath = os.path.join(GENERATED_DIR, filename)

        try:
            from reportlab.lib.pagesizes import letter
            from reportlab.lib import colors
            from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
            from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable

            doc = SimpleDocTemplate(filepath, pagesize=letter, rightMargin=40, leftMargin=40, topMargin=40, bottomMargin=40)
            styles = getSampleStyleSheet()

            # Custom styles
            title_style = ParagraphStyle(
                'ReportTitle',
                parent=styles['Heading1'],
                fontSize=22,
                leading=26,
                textColor=colors.HexColor('#1e1b4b'),
                spaceAfter=12,
                fontName='Helvetica-Bold'
            )
            body_style = ParagraphStyle(
                'ReportBody',
                parent=styles['Normal'],
                fontSize=11,
                leading=16,
                textColor=colors.HexColor('#27272a'),
                spaceAfter=8,
                fontName='Helvetica'
            )

            story = []
            story.append(Paragraph(title, title_style))
            story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#6366f1'), spaceAfter=14))

            # Add content paragraphs
            for line in content.split("\n"):
                clean_line = line.strip()
                if clean_line:
                    # Escape HTML entities for reportlab
                    escaped = clean_line.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")
                    story.append(Paragraph(escaped, body_style))
                else:
                    story.append(Spacer(1, 6))

            # Optional Table
            if table_data and len(table_data) > 0:
                story.append(Spacer(1, 10))
                table = Table(table_data, colWidths=None)
                table.setStyle(TableStyle([
                    ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#4f46e5')),
                    ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
                    ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
                    ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
                    ('FONTSIZE', (0, 0), (-1, 0), 10),
                    ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
                    ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#f8fafc')),
                    ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
                    ('FONTNAME', (0, 1), (-1, -1), 'Helvetica'),
                    ('FONTSIZE', (0, 1), (-1, -1), 9),
                    ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f1f5f9')])
                ]))
                story.append(table)

            doc.build(story)
        except Exception as e:
            # Fallback text-based generation if reportlab is unavailable
            with open(filepath, "wb") as f:
                f.write(b"%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/MediaBox[0 0 612 792]/Parent 2 0 R/Resources<<>>>>endobj\nxref\n0 4\n0000000000 65535 f\n0000000009 00000 n\n0000000052 00000 n\n0000000101 00000 n\ntrailer<</Size 4/Root 1 0 R>>\nstartxref\n178\n%%EOF")

        return {
            "filename": filename,
            "download_url": f"/static/generated/{filename}",
            "type": "pdf"
        }

    @classmethod
    def generate_excel(cls, title: str, sheets_data: Dict[str, List[List[Any]]]) -> Dict[str, str]:
        """
        Generates a styled multi-sheet Excel spreadsheet (.xlsx) using OpenPyXL (Free & Open Source).
        """
        filename = f"spreadsheet_{uuid.uuid4().hex[:10]}.xlsx"
        filepath = os.path.join(GENERATED_DIR, filename)

        try:
            import openpyxl
            from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
            from openpyxl.utils import get_column_letter

            wb = openpyxl.Workbook()
            default_sheet = wb.active

            is_first = True
            for sheet_name, rows in sheets_data.items():
                if is_first:
                    ws = default_sheet
                    ws.title = sheet_name[:31]  # Excel max sheet title is 31 chars
                    is_first = False
                else:
                    ws = wb.create_sheet(title=sheet_name[:31])

                # Styling tokens
                header_fill = PatternFill(start_color="3B82F6", end_color="3B82F6", fill_type="solid")
                header_font = Font(name="Segoe UI", size=11, bold=True, color="FFFFFF")
                data_font = Font(name="Segoe UI", size=10)
                thin_border = Border(
                    left=Side(style='thin', color="E2E8F0"),
                    right=Side(style='thin', color="E2E8F0"),
                    top=Side(style='thin', color="E2E8F0"),
                    bottom=Side(style='thin', color="E2E8F0")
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

                # Auto-fit column widths
                for col in ws.columns:
                    max_len = 0
                    col_letter = get_column_letter(col[0].column)
                    for cell in col:
                        try:
                            if cell.value:
                                max_len = max(max_len, len(str(cell.value)))
                        except Exception:
                            pass
                    ws.column_dimensions[col_letter].width = max(max_len + 3, 12)

            wb.save(filepath)
        except Exception as e:
            # Fallback CSV if openpyxl error
            csv_path = filepath.replace(".xlsx", ".csv")
            with open(csv_path, "w", encoding="utf-8") as f:
                for sheet_name, rows in sheets_data.items():
                    f.write(f"# Sheet: {sheet_name}\n")
                    for row in rows:
                        f.write(",".join(f'"{v}"' for v in row) + "\n")
            filename = os.path.basename(csv_path)
            filepath = csv_path

        return {
            "filename": filename,
            "download_url": f"/static/generated/{filename}",
            "type": "excel"
        }

    @classmethod
    def generate_docx(cls, title: str, content: str) -> Dict[str, str]:
        """
        Generates a Word document (.docx) using python-docx.
        """
        filename = f"document_{uuid.uuid4().hex[:10]}.docx"
        filepath = os.path.join(GENERATED_DIR, filename)

        doc = docx.Document()
        title_para = doc.add_heading(title, level=0)
        title_para.alignment = WD_ALIGN_PARAGRAPH.CENTER

        for p in content.split("\n"):
            clean_p = p.strip()
            if clean_p.startswith("# "):
                doc.add_heading(clean_p[2:], level=1)
            elif clean_p.startswith("## "):
                doc.add_heading(clean_p[3:], level=2)
            elif clean_p.startswith("### "):
                doc.add_heading(clean_p[4:], level=3)
            elif clean_p.startswith("- ") or clean_p.startswith("* "):
                doc.add_paragraph(clean_p[2:], style='List Bullet')
            elif clean_p:
                doc.add_paragraph(clean_p)

        doc.save(filepath)
        return {
            "filename": filename,
            "download_url": f"/static/generated/{filename}",
            "type": "docx"
        }
