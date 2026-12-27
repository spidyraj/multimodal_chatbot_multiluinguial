"""Unit tests for iLovePDF-style document utility & compression tools in MCP SERVER."""

from pathlib import Path
import sys
import zipfile

import docx
import openpyxl
from PIL import Image
from pypdf import PdfReader
import pytest

MCP_ROOT = Path(__file__).resolve().parent.parent
if str(MCP_ROOT) not in sys.path:
    sys.path.insert(0, str(MCP_ROOT))

from tools.document_tools import generate_pdf  # noqa: E402
from tools.pdf_suite_tools import (  # noqa: E402
    add_page_numbers_pdf,
    compress_docx,
    compress_image,
    compress_pdf,
    convert_image,
    create_zip,
    crop_rotate_image,
    csv_to_excel,
    docx_to_images,
    docx_to_pdf,
    excel_to_csv,
    excel_to_json,
    extract_pdf_pages,
    extract_zip,
    images_to_pdf,
    json_to_excel,
    merge_pdfs,
    ocr_document,
    office_to_pdf,
    pdf_to_docx,
    pdf_to_images,
    protect_pdf,
    redact_pdf,
    remove_pdf_pages,
    resize_image,
    rotate_pdf,
    split_pdf,
    unlock_pdf,
    watermark_image,
    watermark_pdf,
)


def _make_sample_pdf(out_dir: Path, name: str = "sample.pdf", pages: int = 3) -> Path:
    import fitz

    p = out_dir / name
    doc = fitz.open()
    for i in range(1, pages + 1):
        page = doc.new_page()
        page.insert_text((72, 72), f"Sample Page {i}", fontsize=18)
    doc.save(str(p))
    doc.close()
    return p


def _make_sample_image(out_dir: Path, name: str = "sample.png", size=(400, 200)) -> Path:
    p = out_dir / name
    img = Image.new("RGB", size, color=(45, 110, 210))
    img.save(str(p))
    img.close()
    return p


def _make_sample_docx(out_dir: Path, name: str = "sample.docx", with_image: bool = False) -> Path:
    p = out_dir / name
    d = docx.Document()
    d.add_heading("Test Heading", level=1)
    d.add_paragraph("Hello from Query Vault DOCX test.")
    if with_image:
        img_p = _make_sample_image(out_dir, "embedded.jpg", size=(300, 300))
        d.add_picture(str(img_p))
    d.save(str(p))
    return p


def test_pdf_merge_split_extract_remove_rotate_compress_watermark_numbers(tmp_path: Path):
    pdf1 = _make_sample_pdf(tmp_path, "a.pdf", pages=2)
    pdf2 = _make_sample_pdf(tmp_path, "b.pdf", pages=2)

    merged = merge_pdfs([str(pdf1), str(pdf2)], output_dir=str(tmp_path))
    assert merged["success"] is True
    assert merged["page_count"] == 4
    merged_path = Path(merged["file_path"])
    assert merged_path.exists()

    extracted = extract_pdf_pages(str(merged_path), pages="1,3-4", output_dir=str(tmp_path))
    assert extracted["page_count"] == 3

    removed = remove_pdf_pages(str(merged_path), pages="2,4", output_dir=str(tmp_path))
    assert removed["page_count"] == 2

    split_res = split_pdf(str(merged_path), output_dir=str(tmp_path), ranges="1-2,3-4")
    assert split_res["success"] is True
    assert len(split_res["output_files"]) == 2
    assert Path(split_res["file_path"]).suffix == ".zip"

    rotated = rotate_pdf(str(pdf1), angle=90, pages="1", output_dir=str(tmp_path))
    assert rotated["success"] is True
    assert PdfReader(rotated["file_path"]).pages[0].get("/Rotate") == 90

    compressed = compress_pdf(str(merged_path), output_dir=str(tmp_path))
    assert compressed["success"] is True
    assert Path(compressed["file_path"]).exists()

    watermarked = watermark_pdf(str(pdf1), watermark_text="DRAFT", output_dir=str(tmp_path))
    assert watermarked["page_count"] == 2

    numbered = add_page_numbers_pdf(str(pdf1), output_dir=str(tmp_path))
    assert numbered["page_count"] == 2


def test_conversions_pdf_docx_images_office(tmp_path: Path):
    pdf = _make_sample_pdf(tmp_path, "doc.pdf", pages=2)
    imgs = pdf_to_images(str(pdf), output_dir=str(tmp_path), fmt="png", dpi=100)
    assert imgs["page_count"] == 2
    assert zipfile.is_zipfile(imgs["file_path"])

    img1 = _make_sample_image(tmp_path, "one.png")
    img2 = _make_sample_image(tmp_path, "two.png")
    img_pdf = images_to_pdf([str(img1), str(img2)], output_dir=str(tmp_path))
    assert img_pdf["page_count"] == 2
    assert Path(img_pdf["file_path"]).exists()

    to_docx = pdf_to_docx(str(pdf), output_dir=str(tmp_path))
    assert Path(to_docx["file_path"]).suffix == ".docx"

    sample_docx = _make_sample_docx(tmp_path)
    to_pdf = docx_to_pdf(str(sample_docx), output_dir=str(tmp_path))
    assert Path(to_pdf["file_path"]).suffix == ".pdf"

    d_imgs = docx_to_images(str(sample_docx), output_dir=str(tmp_path), fmt="jpg", dpi=100)
    assert d_imgs["page_count"] >= 1

    xlsx = tmp_path / "sheet.xlsx"
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.append(["Name", "Value"])
    ws.append(["Alpha", 100])
    wb.save(str(xlsx))
    off_pdf = office_to_pdf(str(xlsx), output_dir=str(tmp_path))
    assert Path(off_pdf["file_path"]).suffix == ".pdf"


def test_image_and_docx_compression_with_quality_floor(tmp_path: Path):
    img = _make_sample_image(tmp_path, "photo.jpg", size=(800, 400))

    with pytest.raises(ValueError, match="between 30 and 95"):
        compress_image(str(img), output_dir=str(tmp_path), quality=20)

    comp = compress_image(
        str(img),
        output_dir=str(tmp_path),
        quality=75,
        target_width=400,
        keep_aspect_ratio=True,
    )
    assert comp["success"] is True
    assert comp["dimensions"] == "400x200"

    resized = resize_image(
        str(img),
        target_width=200,
        target_height=100,
        keep_aspect_ratio=False,
        output_dir=str(tmp_path),
    )
    assert resized["dimensions"] == "200x100"

    d = _make_sample_docx(tmp_path, "media.docx", with_image=True)
    comp_d = compress_docx(str(d), output_dir=str(tmp_path), image_quality=70)
    assert comp_d["success"] is True
    assert Path(comp_d["file_path"]).exists()


def test_pdf_security_and_data_zip_tools(tmp_path: Path):
    import fitz
    import json

    pdf_p = tmp_path / "sensitive.pdf"
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((72, 72), "Contact alice@example.com for SECRET_KEY details.", fontsize=14)
    doc.save(str(pdf_p))
    doc.close()

    locked = protect_pdf(str(pdf_p), password="mypassword", output_dir=str(tmp_path))
    assert PdfReader(locked["file_path"]).is_encrypted is True

    unlocked = unlock_pdf(locked["file_path"], password="mypassword", output_dir=str(tmp_path))
    assert PdfReader(unlocked["file_path"]).is_encrypted is False

    redacted = redact_pdf(
        str(pdf_p),
        keywords="SECRET_KEY",
        redact_emails=True,
        output_dir=str(tmp_path),
    )
    assert redacted["redactions"] >= 2

    csv_p = tmp_path / "data.csv"
    csv_p.write_text("name,score\nAlice,95\nBob,88\n", encoding="utf-8")
    xlsx_res = csv_to_excel(str(csv_p), output_dir=str(tmp_path))
    assert Path(xlsx_res["file_path"]).suffix == ".xlsx"

    csv_back = excel_to_csv(xlsx_res["file_path"], output_dir=str(tmp_path))
    assert Path(csv_back["file_path"]).suffix == ".csv"

    json_back = excel_to_json(xlsx_res["file_path"], output_dir=str(tmp_path))
    parsed = json.loads(Path(json_back["file_path"]).read_text(encoding="utf-8"))
    assert len(next(iter(parsed.values()))) == 2

    json_p = tmp_path / "records.json"
    json_p.write_text('[{"id": 1, "item": "Book"}]', encoding="utf-8")
    j_xlsx = json_to_excel(str(json_p), output_dir=str(tmp_path))
    assert Path(j_xlsx["file_path"]).suffix == ".xlsx"

    z_res = create_zip([str(csv_p), str(json_p)], output_dir=str(tmp_path))
    assert zipfile.is_zipfile(z_res["file_path"])

    uz_res = extract_zip(z_res["file_path"], output_dir=str(tmp_path))
    assert len(uz_res["output_files"]) == 2


def test_image_utilities_convert_crop_watermark(tmp_path: Path):
    src = _make_sample_image(tmp_path, "base.png", size=(600, 300))

    conv = convert_image(str(src), target_format="webp", output_dir=str(tmp_path))
    assert Path(conv["file_path"]).suffix == ".webp"

    edited = crop_rotate_image(
        str(src),
        rotate_angle=90,
        flip_horizontal=True,
        aspect_ratio="1:1",
        output_dir=str(tmp_path),
    )
    assert edited["dimensions"] == "300x300"

    wm = watermark_image(str(src), watermark_text="QUERY VAULT", output_dir=str(tmp_path))
    assert Path(wm["file_path"]).exists()


def test_ocr_document_on_image_and_pdf(tmp_path: Path):
    from PIL import ImageDraw

    img_p = tmp_path / "ocr_sample.png"
    im = Image.new("RGB", (500, 140), (255, 255, 255))
    draw = ImageDraw.Draw(im)
    draw.text((30, 50), "QUERY VAULT OCR 2026", fill=(0, 0, 0))
    im.save(str(img_p))
    im.close()

    res_img = ocr_document(str(img_p), output_dir=str(tmp_path), output_format="txt")
    assert res_img["success"] is True
    assert Path(res_img["file_path"]).exists()
    assert "QUERY" in res_img["extracted_text"].upper() or len(res_img["extracted_text"]) > 0

    pdf_p = _make_sample_pdf(tmp_path, "ocr_doc.pdf", pages=1)
    res_pdf = ocr_document(str(pdf_p), output_dir=str(tmp_path), output_format="md")
    assert res_pdf["success"] is True
    assert "Sample Page 1" in res_pdf["extracted_text"]
