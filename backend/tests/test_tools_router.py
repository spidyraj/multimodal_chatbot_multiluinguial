"""API tests for /tools/inspect-file and /tools/utility/run endpoints."""

from io import BytesIO
from pathlib import Path
import sys

from fastapi import FastAPI
from fastapi.testclient import TestClient
from PIL import Image
import fitz

BACKEND_ROOT = Path(__file__).resolve().parent.parent
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from auth.security import get_current_user  # noqa: E402
from db.models import User  # noqa: E402
from routers.tools import router as tools_router  # noqa: E402

app = FastAPI()
app.include_router(tools_router, prefix="/tools")
app.dependency_overrides[get_current_user] = lambda: User(id=1, username="tester", email="t@example.com")

client = TestClient(app)


def _pdf_bytes(text: str = "Hello PDF") -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    page.insert_text((72, 72), text, fontsize=16)
    data = doc.tobytes()
    doc.close()
    return data


def _png_bytes(size=(200, 100)) -> bytes:
    buf = BytesIO()
    Image.new("RGB", size, (30, 140, 220)).save(buf, format="PNG")
    return buf.getvalue()


def test_inspect_file_text_and_pdf_and_image(monkeypatch):
    import routers.tools as tools_mod

    monkeypatch.setattr(tools_mod, "upload_bytes_to_supabase", lambda *a, **kw: None)
    monkeypatch.setattr(tools_mod, "upload_file_to_supabase", lambda *a, **kw: None)
    monkeypatch.setattr(tools_mod, "mongo_record_file_artifact", lambda *a, **kw: None)
    monkeypatch.setattr(tools_mod, "call_mcp_tool", lambda *a, **kw: {"extracted_text": ""})

    res_txt = client.post(
        "/tools/inspect-file",
        files={"file": ("notes.py", b"print('hello sandbox')\n", "text/x-python")},
    )
    assert res_txt.status_code == 200
    body_txt = res_txt.json()
    assert body_txt["can_read"] is True
    assert body_txt["preview_type"] == "code"
    assert "hello sandbox" in body_txt["extracted_text"]

    res_pdf = client.post(
        "/tools/inspect-file",
        files={"file": ("report.pdf", _pdf_bytes("Quarterly Report"), "application/pdf")},
    )
    assert res_pdf.status_code == 200
    body_pdf = res_pdf.json()
    assert body_pdf["can_read"] is True
    assert body_pdf["preview_type"] == "pdf"
    assert "Quarterly Report" in body_pdf["extracted_text"]

    res_img = client.post(
        "/tools/inspect-file",
        files={"file": ("pic.png", _png_bytes(), "image/png")},
    )
    assert res_img.status_code == 200
    body_img = res_img.json()
    assert body_img["can_read"] is False
    assert body_img["preview_type"] == "image"
    assert body_img["download_url"].startswith("/static/uploads/")


def test_utility_run_merge_and_compress_image_floor(monkeypatch):
    import routers.tools as tools_mod

    monkeypatch.setattr(tools_mod, "upload_file_to_supabase", lambda *a, **kw: None)
    monkeypatch.setattr(tools_mod, "mongo_record_file_artifact", lambda *a, **kw: None)
    pdf1 = _pdf_bytes("Page One")
    pdf2 = _pdf_bytes("Page Two")
    res_merge = client.post(
        "/tools/utility/run",
        data={"tool": "merge_pdfs", "options": "{}"},
        files=[
            ("files", ("a.pdf", pdf1, "application/pdf")),
            ("files", ("b.pdf", pdf2, "application/pdf")),
        ],
    )
    assert res_merge.status_code == 200
    assert res_merge.json()["page_count"] == 2
    assert res_merge.json()["download_url"].startswith("/static/generated/")

    # Quality below 30% must be rejected
    res_bad = client.post(
        "/tools/utility/run",
        data={"tool": "compress_image", "options": '{"quality": 15}'},
        files=[("files", ("pic.png", _png_bytes(), "image/png"))],
    )
    assert res_bad.status_code == 400

    res_ok = client.post(
        "/tools/utility/run",
        data={"tool": "compress_image", "options": '{"quality": 80, "target_width": 100}'},
        files=[("files", ("pic.png", _png_bytes((200, 100)), "image/png"))],
    )
    assert res_ok.status_code == 200
    assert res_ok.json()["dimensions"] == "100x50"
