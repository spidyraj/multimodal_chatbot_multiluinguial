"""iLovePDF-style document conversion and PDF manipulation tools for the Query Vault MCP Server."""

from __future__ import annotations

import csv
import os
import re
import uuid
import zipfile
from pathlib import Path
from typing import Any, Dict, List, Optional

import docx
import pymupdf as fitz
import openpyxl
from PIL import Image
from pptx import Presentation
from pypdf import PdfReader, PdfWriter
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

DEFAULT_GENERATED_DIR = Path(__file__).resolve().parent.parent / "generated"


def _resolve_out_dir(output_dir: Optional[str]) -> Path:
    target = Path(output_dir) if output_dir else DEFAULT_GENERATED_DIR
    target.mkdir(parents=True, exist_ok=True)
    return target


def _parse_page_spec(spec: Optional[str], total_pages: int) -> List[int]:
    """Parse 1-based page specification like '1,3-5' into sorted 0-based page indices."""
    if not spec or spec.strip().lower() in ("all", "*"):
        return list(range(total_pages))
    indices: List[int] = []
    for part in spec.split(","):
        part = part.strip()
        if not part:
            continue
        if "-" in part:
            bounds = part.split("-", 1)
            try:
                start = max(1, int(bounds[0].strip()))
                end = min(total_pages, int(bounds[1].strip()))
            except ValueError:
                continue
            for p in range(start, end + 1):
                if (p - 1) not in indices:
                    indices.append(p - 1)
        else:
            try:
                p = int(part)
            except ValueError:
                continue
            if 1 <= p <= total_pages and (p - 1) not in indices:
                indices.append(p - 1)
    return indices


def _esc_xml(text: str) -> str:
    return (
        (text or "")
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


def pdf_to_images(
    file_path: str,
    output_dir: Optional[str] = None,
    fmt: str = "png",
    dpi: int = 150,
    pages: Optional[str] = None,
) -> Dict[str, Any]:
    """Render PDF pages to PNG/JPG images; bundles multi-page outputs as a ZIP."""
    out_dir = _resolve_out_dir(output_dir)
    ext = "jpg" if fmt.lower() in ("jpg", "jpeg") else "png"
    zoom = max(72, min(dpi, 300)) / 72.0
    mat = fitz.Matrix(zoom, zoom)

    doc = fitz.open(file_path)
    total = len(doc)
    selected = _parse_page_spec(pages, total)
    if not selected:
        doc.close()
        raise ValueError("No valid pages selected.")

    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(file_path).stem)[:40] or "document"
    uid = uuid.uuid4().hex[:8]
    image_paths: List[str] = []

    for idx in selected:
        pix = doc[idx].get_pixmap(matrix=mat, alpha=False)
        img_name = f"{stem}_page_{idx + 1}_{uid}.{ext}"
        img_path = out_dir / img_name
        pix.save(str(img_path))
        image_paths.append(str(img_path))
    doc.close()

    if len(image_paths) == 1:
        primary = Path(image_paths[0])
        return {
            "success": True,
            "filename": primary.name,
            "file_path": str(primary),
            "output_files": image_paths,
            "page_count": 1,
            "preview_type": "image",
            "summary": f"Rendered 1 page to {ext.upper()}.",
        }

    zip_name = f"{stem}_pages_{uid}.zip"
    zip_path = out_dir / zip_name
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for p in image_paths:
            zf.write(p, Path(p).name)

    return {
        "success": True,
        "filename": zip_name,
        "file_path": str(zip_path),
        "output_files": image_paths,
        "page_count": len(image_paths),
        "preview_type": "binary",
        "summary": f"Rendered {len(image_paths)} pages to {ext.upper()} and bundled into {zip_name}.",
    }


def images_to_pdf(
    image_paths: List[str],
    output_dir: Optional[str] = None,
    output_name: str = "images_combined.pdf",
) -> Dict[str, Any]:
    """Convert one or more images (PNG, JPG, WEBP, BMP) into a single PDF."""
    if not image_paths:
        raise ValueError("At least one image path is required.")
    out_dir = _resolve_out_dir(output_dir)
    uid = uuid.uuid4().hex[:8]
    safe_stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(output_name).stem)[:40] or "images"
    out_name = f"{safe_stem}_{uid}.pdf"
    out_path = out_dir / out_name

    pil_images: List[Image.Image] = []
    try:
        for p in image_paths:
            with Image.open(p) as raw_img:
                if raw_img.mode in ("RGBA", "P", "LA"):
                    rgba = raw_img.convert("RGBA") if raw_img.mode == "P" else raw_img
                    bg = Image.new("RGB", rgba.size, (255, 255, 255))
                    bg.paste(rgba, mask=rgba.split()[-1] if "A" in rgba.mode else None)
                    pil_images.append(bg)
                elif raw_img.mode != "RGB":
                    pil_images.append(raw_img.convert("RGB"))
                else:
                    pil_images.append(raw_img.copy())

        first, rest = pil_images[0], pil_images[1:]
        first.save(str(out_path), "PDF", resolution=150.0, save_all=True, append_images=rest)
    finally:
        for im in pil_images:
            im.close()

    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "page_count": len(image_paths),
        "preview_type": "pdf",
        "summary": f"Converted {len(image_paths)} image(s) into {out_name}.",
    }


def pdf_to_docx(file_path: str, output_dir: Optional[str] = None) -> Dict[str, Any]:
    """Convert a PDF file into an editable Word (.docx) document."""
    out_dir = _resolve_out_dir(output_dir)
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(file_path).stem)[:40] or "converted"
    out_name = f"{stem}_{uuid.uuid4().hex[:8]}.docx"
    out_path = out_dir / out_name

    pdf = fitz.open(file_path)
    word_doc = docx.Document()

    for idx, page in enumerate(pdf):
        if idx > 0:
            word_doc.add_page_break()
        blocks = page.get_text("blocks")
        blocks.sort(key=lambda b: (round(b[1], 1), round(b[0], 1)))
        has_text = False
        for block in blocks:
            txt = (block[4] or "").strip()
            if not txt:
                continue
            has_text = True
            for para in txt.split("\n\n"):
                cleaned = " ".join(line.strip() for line in para.splitlines() if line.strip())
                if cleaned:
                    word_doc.add_paragraph(cleaned)
        if not has_text:
            word_doc.add_paragraph(f"[Page {idx + 1}: No extractable text]")

    page_count = len(pdf)
    pdf.close()
    word_doc.save(str(out_path))

    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "page_count": page_count,
        "preview_type": "docx",
        "summary": f"Converted {page_count}-page PDF into {out_name}.",
    }


def docx_to_pdf(file_path: str, output_dir: Optional[str] = None) -> Dict[str, Any]:
    """Convert a Word (.docx) document into a styled PDF."""
    out_dir = _resolve_out_dir(output_dir)
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(file_path).stem)[:40] or "document"
    out_name = f"{stem}_{uuid.uuid4().hex[:8]}.pdf"
    out_path = out_dir / out_name

    word_doc = docx.Document(file_path)
    styles = getSampleStyleSheet()
    h1 = ParagraphStyle("DocH1", parent=styles["Heading1"], fontSize=16, spaceAfter=8, textColor=colors.HexColor("#1e1b4b"))
    h2 = ParagraphStyle("DocH2", parent=styles["Heading2"], fontSize=13, spaceAfter=6, textColor=colors.HexColor("#312e81"))
    body = ParagraphStyle("DocBody", parent=styles["BodyText"], fontSize=10.5, leading=15, spaceAfter=6)

    story: List[Any] = []
    for p in word_doc.paragraphs:
        txt = p.text.strip()
        if not txt:
            story.append(Spacer(1, 0.08 * inch))
            continue
        style_name = (p.style.name or "").lower()
        if "heading 1" in style_name or "title" in style_name:
            story.append(Paragraph(_esc_xml(txt), h1))
        elif "heading" in style_name:
            story.append(Paragraph(_esc_xml(txt), h2))
        else:
            story.append(Paragraph(_esc_xml(txt), body))

    for tbl in word_doc.tables:
        data = [[Paragraph(_esc_xml(c.text.strip()), body) for c in row.cells] for row in tbl.rows]
        if data:
            t = Table(data, repeatRows=1)
            t.setStyle(
                TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#4f46e5")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#cbd5e1")),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("PADDING", (0, 0), (-1, -1), 5),
                ])
            )
            story.append(Spacer(1, 0.1 * inch))
            story.append(t)
            story.append(Spacer(1, 0.1 * inch))

    if not story:
        story.append(Paragraph("(Empty Word document)", body))

    pdf_doc = SimpleDocTemplate(str(out_path), pagesize=letter, leftMargin=54, rightMargin=54, topMargin=54, bottomMargin=54)
    pdf_doc.build(story)

    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "preview_type": "pdf",
        "summary": f"Converted DOCX to {out_name}.",
    }


def docx_to_images(
    file_path: str,
    output_dir: Optional[str] = None,
    fmt: str = "png",
    dpi: int = 150,
) -> Dict[str, Any]:
    """Convert a Word (.docx) document into PNG/JPG page images."""
    pdf_res = docx_to_pdf(file_path, output_dir=output_dir)
    img_res = pdf_to_images(pdf_res["file_path"], output_dir=output_dir, fmt=fmt, dpi=dpi)
    img_res["summary"] = f"Converted DOCX to {img_res['page_count']} {fmt.upper()} image(s)."
    return img_res


def office_to_pdf(file_path: str, output_dir: Optional[str] = None) -> Dict[str, Any]:
    """Convert Excel (.xlsx/.csv), PowerPoint (.pptx), or text/Markdown files into PDF."""
    out_dir = _resolve_out_dir(output_dir)
    src = Path(file_path)
    ext = src.suffix.lower()
    if ext == ".docx":
        return docx_to_pdf(file_path, output_dir=output_dir)

    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", src.stem)[:40] or "document"
    out_name = f"{stem}_{uuid.uuid4().hex[:8]}.pdf"
    out_path = out_dir / out_name

    styles = getSampleStyleSheet()
    h1 = ParagraphStyle("OffH1", parent=styles["Heading1"], fontSize=15, spaceAfter=8, textColor=colors.HexColor("#1e1b4b"))
    body = ParagraphStyle("OffBody", parent=styles["BodyText"], fontSize=9.5, leading=13.5, spaceAfter=5)
    story: List[Any] = []

    if ext in (".xlsx", ".xlsm"):
        wb = openpyxl.load_workbook(file_path, data_only=True, read_only=True)
        for name in wb.sheetnames[:6]:
            ws = wb[name]
            story.append(Paragraph(_esc_xml(f"Sheet: {name}"), h1))
            rows = []
            for r_idx, row in enumerate(ws.iter_rows(values_only=True)):
                if r_idx >= 120:
                    break
                vals = [Paragraph(_esc_xml("" if v is None else str(v)), body) for v in row[:10]]
                if vals:
                    rows.append(vals)
            if rows:
                t = Table(rows, repeatRows=1)
                t.setStyle(TableStyle([
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#2563eb")),
                    ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                    ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
                    ("PADDING", (0, 0), (-1, -1), 4),
                ]))
                story.append(t)
            story.append(Spacer(1, 0.18 * inch))
    elif ext == ".csv":
        story.append(Paragraph(_esc_xml(src.name), h1))
        rows = []
        with open(file_path, "r", encoding="utf-8", errors="replace", newline="") as f:
            for r_idx, row in enumerate(csv.reader(f)):
                if r_idx >= 150:
                    break
                rows.append([Paragraph(_esc_xml(c), body) for c in row[:10]])
        if rows:
            t = Table(rows, repeatRows=1)
            t.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#2563eb")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#cbd5e1")),
                ("PADDING", (0, 0), (-1, -1), 4),
            ]))
            story.append(t)
    elif ext == ".pptx":
        prs = Presentation(file_path)
        for idx, slide in enumerate(prs.slides):
            story.append(Paragraph(_esc_xml(f"Slide {idx + 1}"), h1))
            for shape in slide.shapes:
                if shape.has_text_frame:
                    for line in shape.text_frame.text.splitlines():
                        if line.strip():
                            story.append(Paragraph(_esc_xml(line.strip()), body))
            story.append(Spacer(1, 0.15 * inch))
    else:
        with open(file_path, "r", encoding="utf-8", errors="replace") as f:
            for line in f.read(60000).splitlines():
                story.append(Paragraph(_esc_xml(line) or "&nbsp;", body))

    if not story:
        story.append(Paragraph("(No printable content)", body))

    pdf_doc = SimpleDocTemplate(str(out_path), pagesize=letter, leftMargin=44, rightMargin=44, topMargin=44, bottomMargin=44)
    pdf_doc.build(story)

    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "preview_type": "pdf",
        "summary": f"Converted {src.name} to {out_name}.",
    }


def merge_pdfs(
    file_paths: List[str],
    output_dir: Optional[str] = None,
    output_name: str = "merged.pdf",
) -> Dict[str, Any]:
    """Merge multiple PDF files into a single PDF in the given order."""
    if len(file_paths) < 2:
        raise ValueError("Please provide at least 2 PDF files to merge.")
    out_dir = _resolve_out_dir(output_dir)
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(output_name).stem)[:40] or "merged"
    out_name = f"{stem}_{uuid.uuid4().hex[:8]}.pdf"
    out_path = out_dir / out_name

    writer = PdfWriter()
    total_pages = 0
    for p in file_paths:
        reader = PdfReader(p)
        for page in reader.pages:
            writer.add_page(page)
            total_pages += 1

    with open(out_path, "wb") as f:
        writer.write(f)

    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "page_count": total_pages,
        "preview_type": "pdf",
        "summary": f"Merged {len(file_paths)} PDFs ({total_pages} pages total) into {out_name}.",
    }


def split_pdf(
    file_path: str,
    output_dir: Optional[str] = None,
    ranges: Optional[str] = None,
) -> Dict[str, Any]:
    """Split a PDF into individual page PDFs or by comma-separated ranges (e.g. '1-3,4-6')."""
    out_dir = _resolve_out_dir(output_dir)
    reader = PdfReader(file_path)
    total = len(reader.pages)
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(file_path).stem)[:40] or "split"
    uid = uuid.uuid4().hex[:8]

    groups: List[List[int]] = []
    if ranges and ranges.strip():
        for chunk in ranges.split(","):
            idxs = _parse_page_spec(chunk.strip(), total)
            if idxs:
                groups.append(idxs)
    else:
        groups = [[i] for i in range(total)]

    if not groups:
        raise ValueError("No valid pages or ranges specified.")

    out_files: List[str] = []
    for g_idx, idxs in enumerate(groups, start=1):
        writer = PdfWriter()
        for p in idxs:
            writer.add_page(reader.pages[p])
        part_name = f"{stem}_part_{g_idx}_{uid}.pdf"
        part_path = out_dir / part_name
        with open(part_path, "wb") as f:
            writer.write(f)
        out_files.append(str(part_path))

    if len(out_files) == 1:
        single = Path(out_files[0])
        return {
            "success": True,
            "filename": single.name,
            "file_path": str(single),
            "output_files": out_files,
            "preview_type": "pdf",
            "summary": f"Split PDF into {single.name}.",
        }

    zip_name = f"{stem}_split_{uid}.zip"
    zip_path = out_dir / zip_name
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for p in out_files:
            zf.write(p, Path(p).name)

    return {
        "success": True,
        "filename": zip_name,
        "file_path": str(zip_path),
        "output_files": out_files,
        "preview_type": "binary",
        "summary": f"Split {total}-page PDF into {len(out_files)} files ({zip_name}).",
    }


def extract_pdf_pages(
    file_path: str,
    pages: str = "1",
    output_dir: Optional[str] = None,
) -> Dict[str, Any]:
    """Extract specific pages (e.g. '1,3-5') into a new PDF."""
    out_dir = _resolve_out_dir(output_dir)
    reader = PdfReader(file_path)
    idxs = _parse_page_spec(pages, len(reader.pages))
    if not idxs:
        raise ValueError(f"No valid pages found for '{pages}' (PDF has {len(reader.pages)} pages).")

    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(file_path).stem)[:40] or "extracted"
    out_name = f"{stem}_extracted_{uuid.uuid4().hex[:8]}.pdf"
    out_path = out_dir / out_name

    writer = PdfWriter()
    for p in idxs:
        writer.add_page(reader.pages[p])
    with open(out_path, "wb") as f:
        writer.write(f)

    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "page_count": len(idxs),
        "preview_type": "pdf",
        "summary": f"Extracted {len(idxs)} page(s) into {out_name}.",
    }


def remove_pdf_pages(
    file_path: str,
    pages: str,
    output_dir: Optional[str] = None,
) -> Dict[str, Any]:
    """Remove specific pages (e.g. '2,4-5') from a PDF and save the remaining pages."""
    out_dir = _resolve_out_dir(output_dir)
    reader = PdfReader(file_path)
    total = len(reader.pages)
    to_remove = set(_parse_page_spec(pages, total))
    remaining = [i for i in range(total) if i not in to_remove]
    if not remaining:
        raise ValueError("Cannot remove every page from the PDF.")

    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(file_path).stem)[:40] or "trimmed"
    out_name = f"{stem}_trimmed_{uuid.uuid4().hex[:8]}.pdf"
    out_path = out_dir / out_name

    writer = PdfWriter()
    for i in remaining:
        writer.add_page(reader.pages[i])
    with open(out_path, "wb") as f:
        writer.write(f)

    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "page_count": len(remaining),
        "preview_type": "pdf",
        "summary": f"Removed {len(to_remove)} page(s); {len(remaining)} pages kept in {out_name}.",
    }


def rotate_pdf(
    file_path: str,
    angle: int = 90,
    pages: str = "all",
    output_dir: Optional[str] = None,
) -> Dict[str, Any]:
    """Rotate selected or all pages in a PDF by 90, 180, or 270 degrees."""
    if angle not in (90, 180, 270, -90):
        raise ValueError("Angle must be 90, 180, 270, or -90.")
    out_dir = _resolve_out_dir(output_dir)
    reader = PdfReader(file_path)
    total = len(reader.pages)
    selected = set(_parse_page_spec(pages, total))

    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(file_path).stem)[:40] or "rotated"
    out_name = f"{stem}_rotated_{uuid.uuid4().hex[:8]}.pdf"
    out_path = out_dir / out_name

    writer = PdfWriter()
    for i, page in enumerate(reader.pages):
        if i in selected:
            page.rotate(angle)
        writer.add_page(page)
    with open(out_path, "wb") as f:
        writer.write(f)

    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "page_count": total,
        "preview_type": "pdf",
        "summary": f"Rotated {len(selected)} page(s) by {angle}°.",
    }


def compress_pdf(file_path: str, output_dir: Optional[str] = None) -> Dict[str, Any]:
    """Compress a PDF by deflating streams and removing unused objects."""
    out_dir = _resolve_out_dir(output_dir)
    orig_size = os.path.getsize(file_path)
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(file_path).stem)[:40] or "compressed"
    out_name = f"{stem}_compressed_{uuid.uuid4().hex[:8]}.pdf"
    out_path = out_dir / out_name

    doc = fitz.open(file_path)
    doc.save(str(out_path), garbage=4, deflate=True, clean=True)
    doc.close()

    new_size = os.path.getsize(out_path)
    saved_pct = round(max(0.0, (orig_size - new_size) / max(1, orig_size) * 100), 1)
    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "original_bytes": orig_size,
        "compressed_bytes": new_size,
        "saved_percent": saved_pct,
        "preview_type": "pdf",
        "summary": f"Compressed PDF ({orig_size // 1024} KB → {new_size // 1024} KB, {saved_pct}% smaller).",
    }


def watermark_pdf(
    file_path: str,
    watermark_text: str = "CONFIDENTIAL",
    output_dir: Optional[str] = None,
) -> Dict[str, Any]:
    """Stamp a diagonal watermark across every page of a PDF."""
    out_dir = _resolve_out_dir(output_dir)
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(file_path).stem)[:40] or "watermarked"
    out_name = f"{stem}_watermarked_{uuid.uuid4().hex[:8]}.pdf"
    out_path = out_dir / out_name

    doc = fitz.open(file_path)
    label = (watermark_text or "CONFIDENTIAL").strip()[:60]
    for page in doc:
        rect = page.rect
        center = fitz.Point(rect.width * 0.22, rect.height * 0.62)
        page.insert_text(
            center,
            label,
            fontsize=42,
            morph=(center, fitz.Matrix(45)),
            color=(0.75, 0.75, 0.78),
            fill_opacity=0.35,
        )
    page_count = len(doc)
    doc.save(str(out_path))
    doc.close()

    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "page_count": page_count,
        "preview_type": "pdf",
        "summary": f"Applied watermark '{label}' to {page_count} page(s).",
    }


def add_page_numbers_pdf(
    file_path: str,
    output_dir: Optional[str] = None,
) -> Dict[str, Any]:
    """Add 'Page X of Y' footers to every page of a PDF."""
    out_dir = _resolve_out_dir(output_dir)
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(file_path).stem)[:40] or "numbered"
    out_name = f"{stem}_numbered_{uuid.uuid4().hex[:8]}.pdf"
    out_path = out_dir / out_name

    doc = fitz.open(file_path)
    total = len(doc)
    for idx, page in enumerate(doc):
        rect = page.rect
        pt = fitz.Point(rect.width - 110, rect.height - 24)
        page.insert_text(pt, f"Page {idx + 1} of {total}", fontsize=10, color=(0.35, 0.35, 0.4))
    doc.save(str(out_path))
    doc.close()

    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "page_count": total,
        "preview_type": "pdf",
        "summary": f"Added page numbers to {total} page(s).",
    }


def compress_image(
    file_path: str,
    output_dir: Optional[str] = None,
    quality: int = 80,
    target_width: Optional[int] = None,
    target_height: Optional[int] = None,
    keep_aspect_ratio: bool = True,
    output_format: str = "auto",
) -> Dict[str, Any]:
    """Compress an image (and optionally resize in pixels) with a minimum 30% quality floor."""
    if quality < 30 or quality > 95:
        raise ValueError("Quality must be between 30 and 95 (reducing quality below 30% is not allowed).")
    out_dir = _resolve_out_dir(output_dir)
    src = Path(file_path)
    orig_size = os.path.getsize(file_path)

    img = Image.open(file_path)
    orig_w, orig_h = img.size

    new_w, new_h = orig_w, orig_h
    if target_width and target_width > 0 and target_height and target_height > 0:
        if keep_aspect_ratio:
            ratio = min(target_width / orig_w, target_height / orig_h)
            new_w = max(1, int(round(orig_w * ratio)))
            new_h = max(1, int(round(orig_h * ratio)))
        else:
            new_w, new_h = int(target_width), int(target_height)
    elif target_width and target_width > 0:
        new_w = int(target_width)
        new_h = max(1, int(round(orig_h * (new_w / orig_w)))) if keep_aspect_ratio else orig_h
    elif target_height and target_height > 0:
        new_h = int(target_height)
        new_w = max(1, int(round(orig_w * (new_h / orig_h)))) if keep_aspect_ratio else orig_w

    if (new_w, new_h) != (orig_w, orig_h):
        img = img.resize((new_w, new_h), Image.Resampling.LANCZOS)

    fmt_lower = (output_format or "auto").lower()
    if fmt_lower == "auto":
        ext = src.suffix.lower().lstrip(".") or "jpg"
        if ext == "jpeg":
            ext = "jpg"
    else:
        ext = "jpg" if fmt_lower in ("jpg", "jpeg") else fmt_lower

    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", src.stem)[:40] or "image"
    out_name = f"{stem}_compressed_{uuid.uuid4().hex[:8]}.{ext}"
    out_path = out_dir / out_name

    if ext == "jpg":
        if img.mode in ("RGBA", "P", "LA"):
            bg = Image.new("RGB", img.size, (255, 255, 255))
            if img.mode == "P":
                img = img.convert("RGBA")
            bg.paste(img, mask=img.split()[-1] if "A" in img.mode else None)
            img = bg
        elif img.mode != "RGB":
            img = img.convert("RGB")
        img.save(str(out_path), "JPEG", quality=quality, optimize=True)
    elif ext == "webp":
        img.save(str(out_path), "WEBP", quality=quality, method=6)
    else:
        if img.mode == "RGBA" and quality < 90:
            # Quantize softly while keeping transparency
            img = img.quantize(colors=256, method=Image.Quantize.FASTOCTREE)
        img.save(str(out_path), "PNG", optimize=True, compress_level=9)

    img.close()
    new_size = os.path.getsize(out_path)
    saved_pct = round(max(0.0, (orig_size - new_size) / max(1, orig_size) * 100), 1)
    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "original_bytes": orig_size,
        "compressed_bytes": new_size,
        "saved_percent": saved_pct,
        "dimensions": f"{new_w}x{new_h}",
        "preview_type": "image",
        "summary": f"Compressed image ({orig_w}x{orig_h} → {new_w}x{new_h}, {orig_size // 1024} KB → {new_size // 1024} KB, {saved_pct}% smaller).",
    }


def resize_image(
    file_path: str,
    target_width: int,
    target_height: int,
    keep_aspect_ratio: bool = True,
    output_dir: Optional[str] = None,
) -> Dict[str, Any]:
    """Resize an image to specific pixel dimensions without lowering quality."""
    if target_width <= 0 or target_height <= 0:
        raise ValueError("Width and height must be positive pixel values.")
    return compress_image(
        file_path=file_path,
        output_dir=output_dir,
        quality=92,
        target_width=target_width,
        target_height=target_height,
        keep_aspect_ratio=keep_aspect_ratio,
        output_format="auto",
    )


def compress_docx(
    file_path: str,
    output_dir: Optional[str] = None,
    image_quality: int = 75,
) -> Dict[str, Any]:
    """Compress a Word (.docx) file by optimizing embedded media images and ZIP deflate level."""
    if image_quality < 35 or image_quality > 95:
        raise ValueError("Image quality must be between 35 and 95.")
    out_dir = _resolve_out_dir(output_dir)
    src = Path(file_path)
    orig_size = os.path.getsize(file_path)
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", src.stem)[:40] or "document"
    out_name = f"{stem}_compressed_{uuid.uuid4().hex[:8]}.docx"
    out_path = out_dir / out_name

    from io import BytesIO

    with zipfile.ZipFile(file_path, "r") as zin, zipfile.ZipFile(
        out_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9
    ) as zout:
        for item in zin.infolist():
            raw = zin.read(item.filename)
            lower = item.filename.lower()
            if lower.startswith("word/media/") and lower.endswith((".jpg", ".jpeg", ".png")):
                try:
                    im = Image.open(BytesIO(raw))
                    buf = BytesIO()
                    if lower.endswith(".png"):
                        im.save(buf, format="PNG", optimize=True, compress_level=9)
                    else:
                        if im.mode != "RGB":
                            im = im.convert("RGB")
                        im.save(buf, format="JPEG", quality=image_quality, optimize=True)
                    im.close()
                    candidate = buf.getvalue()
                    if len(candidate) < len(raw):
                        raw = candidate
                except Exception:
                    pass
            zout.writestr(item, raw)

    new_size = os.path.getsize(out_path)
    saved_pct = round(max(0.0, (orig_size - new_size) / max(1, orig_size) * 100), 1)
    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "original_bytes": orig_size,
        "compressed_bytes": new_size,
        "saved_percent": saved_pct,
        "preview_type": "docx",
        "summary": f"Compressed DOCX ({orig_size // 1024} KB → {new_size // 1024} KB, {saved_pct}% smaller).",
    }


def protect_pdf(
    file_path: str,
    password: str,
    output_dir: Optional[str] = None,
) -> Dict[str, Any]:
    """Encrypt a PDF with a password."""
    if not password or not password.strip():
        raise ValueError("Password is required to protect a PDF.")
    out_dir = _resolve_out_dir(output_dir)
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(file_path).stem)[:40] or "protected"
    out_name = f"{stem}_locked_{uuid.uuid4().hex[:8]}.pdf"
    out_path = out_dir / out_name

    reader = PdfReader(file_path)
    writer = PdfWriter()
    for page in reader.pages:
        writer.add_page(page)
    writer.encrypt(password)
    with open(out_path, "wb") as f:
        writer.write(f)

    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "page_count": len(reader.pages),
        "preview_type": "binary",
        "summary": f"Encrypted {len(reader.pages)}-page PDF with password protection.",
    }


def unlock_pdf(
    file_path: str,
    password: str,
    output_dir: Optional[str] = None,
) -> Dict[str, Any]:
    """Remove password protection from a PDF given the correct password."""
    if not password:
        raise ValueError("Password is required to unlock the PDF.")
    out_dir = _resolve_out_dir(output_dir)
    reader = PdfReader(file_path)
    if reader.is_encrypted:
        res = reader.decrypt(password)
        if res == 0:
            raise ValueError("Incorrect password for this PDF.")

    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(file_path).stem)[:40] or "unlocked"
    out_name = f"{stem}_unlocked_{uuid.uuid4().hex[:8]}.pdf"
    out_path = out_dir / out_name

    writer = PdfWriter()
    for page in reader.pages:
        writer.add_page(page)
    with open(out_path, "wb") as f:
        writer.write(f)

    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "page_count": len(reader.pages),
        "preview_type": "pdf",
        "summary": f"Unlocked {len(reader.pages)}-page PDF into {out_name}.",
    }


def redact_pdf(
    file_path: str,
    keywords: str = "",
    redact_emails: bool = True,
    redact_phones: bool = False,
    output_dir: Optional[str] = None,
) -> Dict[str, Any]:
    """Permanently redact matching keywords, emails, or phone numbers in a PDF."""
    terms = [t.strip() for t in (keywords or "").split(",") if t.strip()]
    if not terms and not redact_emails and not redact_phones:
        raise ValueError("Provide keywords or enable email/phone redaction.")

    out_dir = _resolve_out_dir(output_dir)
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(file_path).stem)[:40] or "redacted"
    out_name = f"{stem}_redacted_{uuid.uuid4().hex[:8]}.pdf"
    out_path = out_dir / out_name

    doc = fitz.open(file_path)
    redaction_count = 0
    email_re = re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}")
    phone_re = re.compile(r"(?:\+?\d[\d\s\-()]{7,}\d)")

    for page in doc:
        page_terms = list(terms)
        txt = page.get_text("text") or ""
        if redact_emails:
            page_terms.extend(email_re.findall(txt))
        if redact_phones:
            page_terms.extend(phone_re.findall(txt))

        for term in set(page_terms):
            for rect in page.search_for(term):
                page.add_redact_annot(rect, fill=(0, 0, 0))
                redaction_count += 1
        page.apply_redactions()

    page_count = len(doc)
    doc.save(str(out_path))
    doc.close()

    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "page_count": page_count,
        "redactions": redaction_count,
        "preview_type": "pdf",
        "summary": f"Applied {redaction_count} redaction(s) across {page_count} page(s).",
    }


def csv_to_excel(file_path: str, output_dir: Optional[str] = None) -> Dict[str, Any]:
    """Convert a CSV file into a formatted Excel (.xlsx) workbook."""
    out_dir = _resolve_out_dir(output_dir)
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(file_path).stem)[:40] or "sheet"
    out_name = f"{stem}_{uuid.uuid4().hex[:8]}.xlsx"
    out_path = out_dir / out_name

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = stem[:31] or "Data"

    row_count = 0
    with open(file_path, "r", encoding="utf-8", errors="replace", newline="") as f:
        for row in csv.reader(f):
            ws.append(row)
            row_count += 1

    wb.save(str(out_path))
    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "preview_type": "binary",
        "summary": f"Converted CSV ({row_count} rows) to {out_name}.",
    }


def excel_to_csv(file_path: str, output_dir: Optional[str] = None) -> Dict[str, Any]:
    """Convert an Excel (.xlsx/.xlsm) workbook into CSV (or a ZIP of CSVs if multiple sheets)."""
    out_dir = _resolve_out_dir(output_dir)
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(file_path).stem)[:40] or "export"
    uid = uuid.uuid4().hex[:8]

    wb = openpyxl.load_workbook(file_path, data_only=True, read_only=True)
    csv_files: List[str] = []
    for name in wb.sheetnames:
        ws = wb[name]
        safe_sheet = re.sub(r"[^a-zA-Z0-9_-]+", "_", name)[:25] or "sheet"
        csv_name = f"{stem}_{safe_sheet}_{uid}.csv"
        csv_path = out_dir / csv_name
        with open(csv_path, "w", encoding="utf-8", newline="") as f:
            writer = csv.writer(f)
            for row in ws.iter_rows(values_only=True):
                writer.writerow(["" if v is None else v for v in row])
        csv_files.append(str(csv_path))

    if len(csv_files) == 1:
        single = Path(csv_files[0])
        return {
            "success": True,
            "filename": single.name,
            "file_path": str(single),
            "output_files": csv_files,
            "preview_type": "binary",
            "summary": f"Exported Excel sheet to {single.name}.",
        }

    zip_name = f"{stem}_csv_{uid}.zip"
    zip_path = out_dir / zip_name
    with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_DEFLATED) as zf:
        for p in csv_files:
            zf.write(p, Path(p).name)
    return {
        "success": True,
        "filename": zip_name,
        "file_path": str(zip_path),
        "output_files": csv_files,
        "preview_type": "binary",
        "summary": f"Exported {len(csv_files)} Excel sheets into {zip_name}.",
    }


def json_to_excel(file_path: str, output_dir: Optional[str] = None) -> Dict[str, Any]:
    """Convert a JSON file (list of objects or object) into an Excel (.xlsx) workbook."""
    import json

    out_dir = _resolve_out_dir(output_dir)
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(file_path).stem)[:40] or "data"
    out_name = f"{stem}_{uuid.uuid4().hex[:8]}.xlsx"
    out_path = out_dir / out_name

    with open(file_path, "r", encoding="utf-8", errors="replace") as f:
        data = json.load(f)

    if isinstance(data, dict):
        rows_data = [data]
    elif isinstance(data, list):
        rows_data = data
    else:
        rows_data = [{"value": data}]

    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "JSON Data"

    if rows_data and all(isinstance(r, dict) for r in rows_data):
        headers: List[str] = []
        for r in rows_data:
            for k in r.keys():
                ks = str(k)
                if ks not in headers:
                    headers.append(ks)
        ws.append(headers)
        for r in rows_data:
            ws.append([
                json.dumps(r.get(h)) if isinstance(r.get(h), (dict, list)) else r.get(h, "")
                for h in headers
            ])
    else:
        ws.append(["Value"])
        for item in rows_data:
            ws.append([json.dumps(item) if isinstance(item, (dict, list)) else str(item)])

    wb.save(str(out_path))
    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "preview_type": "binary",
        "summary": f"Converted JSON ({len(rows_data)} record(s)) to {out_name}.",
    }


def excel_to_json(file_path: str, output_dir: Optional[str] = None) -> Dict[str, Any]:
    """Convert an Excel (.xlsx/.xlsm) workbook into structured JSON."""
    import json

    out_dir = _resolve_out_dir(output_dir)
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(file_path).stem)[:40] or "data"
    out_name = f"{stem}_{uuid.uuid4().hex[:8]}.json"
    out_path = out_dir / out_name

    wb = openpyxl.load_workbook(file_path, data_only=True, read_only=True)
    result: Dict[str, List[Dict[str, Any]]] = {}
    for name in wb.sheetnames:
        ws = wb[name]
        rows = list(ws.iter_rows(values_only=True))
        if not rows:
            result[name] = []
            continue
        headers = [str(c) if c is not None else f"col_{i + 1}" for i, c in enumerate(rows[0])]
        records = []
        for row in rows[1:]:
            rec = {headers[i]: (row[i] if i < len(row) else None) for i in range(len(headers))}
            records.append(rec)
        result[name] = records

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(result, f, indent=2, default=str)

    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "preview_type": "binary",
        "summary": f"Converted {len(wb.sheetnames)} Excel sheet(s) into {out_name}.",
    }


def create_zip(
    file_paths: List[str],
    output_dir: Optional[str] = None,
    output_name: str = "archive.zip",
) -> Dict[str, Any]:
    """Bundle one or more files into a compressed ZIP archive."""
    if not file_paths:
        raise ValueError("Please provide at least one file to archive.")
    out_dir = _resolve_out_dir(output_dir)
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", Path(output_name).stem)[:40] or "archive"
    out_name = f"{stem}_{uuid.uuid4().hex[:8]}.zip"
    out_path = out_dir / out_name

    with zipfile.ZipFile(out_path, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for p in file_paths:
            src = Path(p)
            # Strip uuid prefix if present for cleaner archive entries
            arcname = re.sub(r"^[0-9a-f]{8,12}_", "", src.name)
            zf.write(p, arcname or src.name)

    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "preview_type": "binary",
        "summary": f"Created {out_name} containing {len(file_paths)} file(s).",
    }


def extract_zip(file_path: str, output_dir: Optional[str] = None) -> Dict[str, Any]:
    """Safely extract files from a ZIP archive (blocking path traversal, zip bombs & overwrites)."""
    out_dir = _resolve_out_dir(output_dir)
    uid = uuid.uuid4().hex[:8]
    extracted_paths: List[str] = []
    max_entries = 200
    max_total_bytes = 100 * 1024 * 1024  # 100 MB safety ceiling
    total_written = 0
    seen_names: Dict[str, int] = {}

    with zipfile.ZipFile(file_path, "r") as zf:
        entries = [info for info in zf.infolist() if not info.is_dir()]
        if len(entries) > max_entries:
            raise ValueError(f"ZIP archive has too many files ({len(entries)} > {max_entries}).")
        for info in entries:
            member_name = os.path.basename(info.filename)
            if not member_name:
                continue
            safe_member = re.sub(r"[^a-zA-Z0-9._-]+", "_", member_name)
            count = seen_names.get(safe_member, 0)
            seen_names[safe_member] = count + 1
            if count > 0:
                stem, ext = os.path.splitext(safe_member)
                safe_member = f"{stem}_{count}{ext}"
            dest = out_dir / f"{uid}_{safe_member}"
            with zf.open(info, "r") as src_f, open(dest, "wb") as dst_f:
                while True:
                    chunk = src_f.read(65536)
                    if not chunk:
                        break
                    total_written += len(chunk)
                    if total_written > max_total_bytes:
                        dst_f.close()
                        dest.unlink(missing_ok=True)
                        raise ValueError("ZIP extraction aborted: exceeds 100 MB uncompressed limit.")
                    dst_f.write(chunk)
            extracted_paths.append(str(dest))

    if not extracted_paths:
        raise ValueError("ZIP archive contains no extractable files.")

    primary = Path(extracted_paths[0])
    return {
        "success": True,
        "filename": primary.name,
        "file_path": str(primary),
        "output_files": extracted_paths,
        "preview_type": "binary",
        "summary": f"Extracted {len(extracted_paths)} file(s) from ZIP archive.",
    }


def convert_image(
    file_path: str,
    target_format: str = "png",
    output_dir: Optional[str] = None,
) -> Dict[str, Any]:
    """Convert an image between PNG, JPG, WEBP, BMP, ICO, and TIFF formats."""
    fmt_clean = (target_format or "png").strip().lower()
    if fmt_clean == "jpeg":
        fmt_clean = "jpg"
    allowed = {"png", "jpg", "webp", "bmp", "ico", "tiff"}
    if fmt_clean not in allowed:
        raise ValueError(f"Unsupported target format '{target_format}'. Allowed: {sorted(allowed)}")

    out_dir = _resolve_out_dir(output_dir)
    src = Path(file_path)
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", src.stem)[:40] or "image"
    out_name = f"{stem}_{uuid.uuid4().hex[:8]}.{fmt_clean}"
    out_path = out_dir / out_name

    img = Image.open(file_path)
    if fmt_clean in ("jpg", "bmp"):
        if img.mode in ("RGBA", "P", "LA"):
            bg = Image.new("RGB", img.size, (255, 255, 255))
            if img.mode == "P":
                img = img.convert("RGBA")
            bg.paste(img, mask=img.split()[-1] if "A" in img.mode else None)
            img = bg
        elif img.mode != "RGB":
            img = img.convert("RGB")
        pil_fmt = "JPEG" if fmt_clean == "jpg" else "BMP"
        img.save(str(out_path), pil_fmt, quality=92 if fmt_clean == "jpg" else None)
    elif fmt_clean == "ico":
        img.save(str(out_path), "ICO", sizes=[(256, 256), (128, 128), (64, 64), (32, 32)])
    else:
        img.save(str(out_path), fmt_clean.upper())
    img.close()

    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "preview_type": "image",
        "summary": f"Converted {src.name} to {fmt_clean.upper()} ({out_name}).",
    }


def crop_rotate_image(
    file_path: str,
    rotate_angle: int = 0,
    flip_horizontal: bool = False,
    flip_vertical: bool = False,
    aspect_ratio: str = "original",
    output_dir: Optional[str] = None,
) -> Dict[str, Any]:
    """Rotate, flip, and/or center-crop an image to a target aspect ratio (1:1, 16:9, 4:3, original)."""
    out_dir = _resolve_out_dir(output_dir)
    src = Path(file_path)
    ext = src.suffix.lower().lstrip(".") or "png"
    if ext == "jpeg":
        ext = "jpg"
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", src.stem)[:40] or "edited"
    out_name = f"{stem}_edited_{uuid.uuid4().hex[:8]}.{ext}"
    out_path = out_dir / out_name

    img = Image.open(file_path)
    if rotate_angle in (90, 180, 270, -90):
        img = img.rotate(-rotate_angle, expand=True)
    if flip_horizontal:
        img = img.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    if flip_vertical:
        img = img.transpose(Image.Transpose.FLIP_TOP_BOTTOM)

    ratio_map = {"1:1": 1.0, "16:9": 16.0 / 9.0, "4:3": 4.0 / 3.0, "3:2": 3.0 / 2.0}
    if aspect_ratio in ratio_map:
        target_r = ratio_map[aspect_ratio]
        w, h = img.size
        curr_r = w / max(1, h)
        if curr_r > target_r:
            new_w = int(round(h * target_r))
            left = (w - new_w) // 2
            img = img.crop((left, 0, left + new_w, h))
        elif curr_r < target_r:
            new_h = int(round(w / target_r))
            top = (h - new_h) // 2
            img = img.crop((0, top, w, top + new_h))

    new_w, new_h = img.size
    if ext == "jpg":
        if img.mode != "RGB":
            img = img.convert("RGB")
        img.save(str(out_path), "JPEG", quality=92)
    else:
        img.save(str(out_path))
    img.close()

    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "dimensions": f"{new_w}x{new_h}",
        "preview_type": "image",
        "summary": f"Edited image ({new_w}x{new_h}) saved as {out_name}.",
    }


def watermark_image(
    file_path: str,
    watermark_text: str = "CONFIDENTIAL",
    output_dir: Optional[str] = None,
) -> Dict[str, Any]:
    """Stamp a visible text watermark onto an image."""
    from PIL import ImageDraw, ImageFont

    out_dir = _resolve_out_dir(output_dir)
    src = Path(file_path)
    ext = src.suffix.lower().lstrip(".") or "png"
    if ext == "jpeg":
        ext = "jpg"
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", src.stem)[:40] or "watermarked"
    out_name = f"{stem}_wm_{uuid.uuid4().hex[:8]}.{ext}"
    out_path = out_dir / out_name

    label = (watermark_text or "CONFIDENTIAL").strip()[:60]
    base = Image.open(file_path).convert("RGBA")
    overlay = Image.new("RGBA", base.size, (255, 255, 255, 0))
    draw = ImageDraw.Draw(overlay)

    font_size = max(18, min(base.width, base.height) // 14)
    try:
        font = ImageFont.truetype("arial.ttf", font_size)
    except Exception:
        font = ImageFont.load_default()

    bbox = draw.textbbox((0, 0), label, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    x = max(12, base.width - tw - 24)
    y = max(12, base.height - th - 24)
    draw.rectangle([x - 10, y - 6, x + tw + 10, y + th + 6], fill=(15, 23, 42, 130))
    draw.text((x, y), label, font=font, fill=(255, 255, 255, 215))

    combined = Image.alpha_composite(base, overlay)
    if ext == "jpg":
        combined = combined.convert("RGB")
        combined.save(str(out_path), "JPEG", quality=92)
    else:
        combined.save(str(out_path))
    base.close()
    overlay.close()
    combined.close()

    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "preview_type": "image",
        "summary": f"Applied watermark '{label}' to {out_name}.",
    }


_OCR_ENGINE = None


def _get_ocr_engine():
    global _OCR_ENGINE
    if _OCR_ENGINE is None:
        from rapidocr_onnxruntime import RapidOCR
        _OCR_ENGINE = RapidOCR()
    return _OCR_ENGINE


def _run_ocr_on_image_bytes(img_bytes: bytes) -> str:
    import numpy as np
    from io import BytesIO

    img = Image.open(BytesIO(img_bytes)).convert("RGB")
    arr = np.array(img)
    img.close()
    engine = _get_ocr_engine()
    res, _ = engine(arr)
    if not res:
        return ""
    lines = [str(item[1]).strip() for item in res if len(item) >= 2 and str(item[1]).strip()]
    return "\n".join(lines)


def ocr_document(
    file_path: str,
    output_dir: Optional[str] = None,
    dpi: int = 180,
    output_format: str = "txt",
) -> Dict[str, Any]:
    """Run free local OCR (RapidOCR ONNX) on images, PDFs (scanned or native), DOCX, or PPTX."""
    out_dir = _resolve_out_dir(output_dir)
    src = Path(file_path)
    ext = src.suffix.lower()
    fmt = "md" if (output_format or "").lower() == "md" else "txt"
    stem = re.sub(r"[^a-zA-Z0-9_-]+", "_", src.stem)[:40] or "ocr"
    out_name = f"{stem}_ocr_{uuid.uuid4().hex[:8]}.{fmt}"
    out_path = out_dir / out_name

    sections: List[str] = []
    pages_processed = 0

    if ext in (".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tiff", ".tif"):
        with open(file_path, "rb") as f:
            text = _run_ocr_on_image_bytes(f.read())
        pages_processed = 1
        if text:
            sections.append(text)
    elif ext == ".pdf":
        zoom = max(100, min(dpi, 260)) / 72.0
        mat = fitz.Matrix(zoom, zoom)
        doc = fitz.open(file_path)
        pages_processed = len(doc)
        for idx, page in enumerate(doc):
            native_txt = (page.get_text("text") or "").strip()
            pix = page.get_pixmap(matrix=mat, alpha=False)
            ocr_txt = _run_ocr_on_image_bytes(pix.tobytes("png"))
            chosen = ocr_txt if len(ocr_txt) > len(native_txt) else (native_txt or ocr_txt)
            if chosen:
                header = f"## Page {idx + 1}" if fmt == "md" else f"--- Page {idx + 1} ---"
                sections.append(f"{header}\n{chosen}")
        doc.close()
    elif ext == ".docx":
        word_doc = docx.Document(file_path)
        para_lines = [p.text.strip() for p in word_doc.paragraphs if p.text.strip()]
        if para_lines:
            sections.append("\n".join(para_lines))
        media_ocr: List[str] = []
        with zipfile.ZipFile(file_path, "r") as zf:
            for item in zf.infolist():
                low = item.filename.lower()
                if low.startswith("word/media/") and low.endswith((".png", ".jpg", ".jpeg", ".bmp", ".webp")):
                    txt = _run_ocr_on_image_bytes(zf.read(item.filename))
                    if txt:
                        media_ocr.append(f"[Embedded Image: {os.path.basename(item.filename)}]\n{txt}")
        if media_ocr:
            sections.extend(media_ocr)
        pages_processed = 1
    elif ext == ".pptx":
        prs = Presentation(file_path)
        pages_processed = len(prs.slides)
        for idx, slide in enumerate(prs.slides):
            slide_parts: List[str] = []
            for shape in slide.shapes:
                if shape.has_text_frame and shape.text_frame.text.strip():
                    slide_parts.append(shape.text_frame.text.strip())
                elif shape.shape_type == 13:  # PICTURE
                    try:
                        img_txt = _run_ocr_on_image_bytes(shape.image.blob)
                        if img_txt:
                            slide_parts.append(img_txt)
                    except Exception:
                        pass
            if slide_parts:
                header = f"## Slide {idx + 1}" if fmt == "md" else f"--- Slide {idx + 1} ---"
                sections.append(f"{header}\n" + "\n".join(slide_parts))
    else:
        with open(file_path, "r", encoding="utf-8", errors="replace") as f:
            txt = f.read(50000).strip()
        if txt:
            sections.append(txt)
        pages_processed = 1

    extracted_text = "\n\n".join(sections).strip() or "(No readable text detected by OCR.)"
    with open(out_path, "w", encoding="utf-8") as f:
        f.write(extracted_text)

    return {
        "success": True,
        "filename": out_name,
        "file_path": str(out_path),
        "page_count": pages_processed,
        "extracted_text": extracted_text,
        "preview_type": "code",
        "summary": f"OCR completed across {pages_processed} page(s)/slide(s) ({len(extracted_text)} chars extracted).",
    }
