from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from fastapi.responses import StreamingResponse
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
import json
import os
import re
import subprocess
import sys
import tempfile
import uuid
from auth.security import get_current_user
from db.models import User
from langchain_core.messages import HumanMessage, SystemMessage
from langchain_groq import ChatGroq
from services.mcp_client import call_mcp_tool
from services.guardrails_service import GuardrailsService
from services.storage_service import upload_file_to_supabase, upload_bytes_to_supabase
from db.mongo import mongo_record_file_artifact, mongo_list_file_artifacts

router = APIRouter()

class PDFGenerateRequest(BaseModel):
    title: str = Field(..., max_length=200)
    content: str = Field(..., max_length=50000)
    table_data: Optional[List[List[str]]] = None

class ExcelGenerateRequest(BaseModel):
    title: str = Field(..., max_length=200)
    sheets_data: Dict[str, List[List[Any]]]

class DocxGenerateRequest(BaseModel):
    title: str = Field(..., max_length=200)
    content: str = Field(..., max_length=50000)

class CodeExecuteRequest(BaseModel):
    language: str = "python"
    code: str = Field(..., max_length=20000)
    timeout: Optional[int] = 5


class SkillGenerateRequest(BaseModel):
    prompt: str = Field(..., min_length=3, max_length=2000)

@router.get("/artifacts")
def list_user_artifacts(
    limit: int = 100,
    current_user: User = Depends(get_current_user),
):
    """List generated and uploaded file artifacts for the current user."""
    return {"artifacts": mongo_list_file_artifacts(current_user.id, limit=limit)}


@router.post("/generate/pdf")
def generate_pdf(
    req: PDFGenerateRequest,
    current_user: User = Depends(get_current_user)
):
    """Generate free PDF document."""
    try:
        res = call_mcp_tool("generate_pdf", {"title": req.title, "content": req.content, "table_data": req.table_data})
        return _publish_generated_urls(current_user.id, "generate_pdf", res) if isinstance(res, dict) and res.get("filename") else res
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PDF generation failed: {str(e)}")

@router.post("/generate/excel")
def generate_excel(
    req: ExcelGenerateRequest,
    current_user: User = Depends(get_current_user)
):
    """Generate free Excel workbook (.xlsx)."""
    try:
        res = call_mcp_tool("generate_excel", {"title": req.title, "sheets_data": req.sheets_data})
        return _publish_generated_urls(current_user.id, "generate_excel", res) if isinstance(res, dict) and res.get("filename") else res
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Excel generation failed: {str(e)}")

@router.post("/generate/docx")
def generate_docx(
    req: DocxGenerateRequest,
    current_user: User = Depends(get_current_user)
):
    """Generate free Word document (.docx)."""
    try:
        res = call_mcp_tool("generate_docx", {"title": req.title, "content": req.content})
        return _publish_generated_urls(current_user.id, "generate_docx", res) if isinstance(res, dict) and res.get("filename") else res
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Docx generation failed: {str(e)}")

@router.post("/execute")
def execute_code(
    req: CodeExecuteRequest,
    current_user: User = Depends(get_current_user)
):
    """Execute code in a sandboxed environment with strict guardrails."""
    lang = (req.language or "python").strip().lower()

    if lang in ("python", "py"):
        return call_mcp_tool("sandbox_execute", {"code": req.code, "timeout_seconds": req.timeout or 5})

    if lang in ("html", "htm", "css", "svg", "jsx", "tsx", "react", "markdown", "md", "mermaid"):
        return {
            "success": True,
            "stdout": f"Frontend {lang.upper()} ready for live iframe preview.",
            "stderr": "",
            "exit_code": 0,
            "duration_ms": 0,
            "status": "preview",
        }

    if lang in ("javascript", "js"):
        import shutil
        import subprocess
        import time

        node_bin = shutil.which("node")
        if not node_bin:
            return {
                "success": True,
                "stdout": "JavaScript will execute in the browser sandbox preview.",
                "stderr": "",
                "exit_code": 0,
                "duration_ms": 0,
                "status": "preview",
            }
        safe_js_env = {
            "PATH": os.environ.get("PATH", ""),
            "SYSTEMROOT": os.environ.get("SYSTEMROOT", ""),
            "TEMP": os.environ.get("TEMP", ""),
            "TMP": os.environ.get("TMP", ""),
        }
        start_time = time.perf_counter()
        try:
            with tempfile.TemporaryDirectory(prefix="qv_js_") as js_dir:
                proc = subprocess.run(
                    [node_bin, "-e", req.code],
                    cwd=js_dir,
                    env=safe_js_env,
                    capture_output=True,
                    text=True,
                    timeout=max(1, min(req.timeout or 5, 10)),
                )
            return {
                "success": proc.returncode == 0,
                "stdout": proc.stdout,
                "stderr": proc.stderr,
                "exit_code": proc.returncode,
                "duration_ms": round((time.perf_counter() - start_time) * 1000, 2),
                "status": "success" if proc.returncode == 0 else "error",
            }
        except subprocess.TimeoutExpired:
            return {
                "success": False,
                "stdout": "",
                "stderr": "JavaScript execution timed out.",
                "exit_code": -1,
                "duration_ms": round((time.perf_counter() - start_time) * 1000, 2),
                "status": "timeout",
            }

    raise HTTPException(
        status_code=400,
        detail=f"Unsupported language '{req.language}'. Supported: Python (including Flask), HTML/CSS/SVG, and JavaScript.",
    )


@router.post("/generate/skill")
def generate_skill(
    req: SkillGenerateRequest,
    current_user: User = Depends(get_current_user)
):
    """Auto-generate a structured custom skill (name, slug, description, instructions) using the active Groq model."""
    groq_key = os.getenv("GROQ_API_KEY")
    if not groq_key:
        raise HTTPException(status_code=500, detail="GROQ_API_KEY is not configured.")

    is_safe, err = GuardrailsService.validate_input(req.prompt)
    if not is_safe:
        raise HTTPException(status_code=400, detail=err)

    llm = ChatGroq(
        model_name=os.getenv("GROQ_MODEL", "openai/gpt-oss-120b"),
        groq_api_key=groq_key,
        temperature=0.2,
    )
    sys_msg = SystemMessage(
        content=(
            "You design reusable AI assistant skills. Given a user's short description, "
            "return ONLY valid JSON (no markdown backticks) with exact keys:\n"
            '{"name": "2-4 word title", "slug": "lowercase-hyphenated-slug", '
            '"description": "One concise sentence describing what the skill does.", '
            '"instructions": "Detailed, clear system prompt instructions for how the AI should behave when this /slug skill is invoked."}'
        )
    )
    try:
        raw = str(llm.invoke([sys_msg, HumanMessage(content=req.prompt)]).content).strip()
        cleaned = re.sub(r"^```json\s*|^```\s*|\s*```$", "", raw, flags=re.MULTILINE).strip()
        data = json.loads(cleaned)
        name = str(data.get("name") or "Custom Skill").strip()[:60]
        slug = re.sub(r"[^a-z0-9-]+", "-", str(data.get("slug") or name).lower()).strip("-") or "custom-skill"
        description = str(data.get("description") or f"Custom skill invoked via /{slug}").strip()
        instructions = str(data.get("instructions") or req.prompt).strip()
        return {
            "name": name,
            "slug": slug,
            "description": description,
            "instructions": instructions,
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Failed to generate skill: {str(exc)}")


_SANDBOX_FILE_INSPECT_SCRIPT = r'''
import csv
import json
import os
import sys

file_path = sys.argv[1]
ext = sys.argv[2].lower()
max_chars = int(sys.argv[3])

CODE_LANG_MAP = {
    ".py": "python", ".js": "javascript", ".jsx": "jsx", ".ts": "typescript", ".tsx": "tsx",
    ".html": "html", ".htm": "html", ".css": "css", ".svg": "svg", ".json": "json",
    ".md": "markdown", ".markdown": "markdown", ".txt": "text", ".sql": "sql",
    ".sh": "bash", ".ps1": "powershell", ".bat": "batch", ".yml": "yaml", ".yaml": "yaml",
    ".xml": "xml", ".log": "text", ".ini": "ini", ".toml": "toml", ".env": "text",
    ".c": "c", ".cpp": "cpp", ".h": "c", ".java": "java", ".go": "go", ".rs": "rust",
    ".rb": "ruby", ".php": "php",
}

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".bmp", ".ico"}

def clip(text):
    text = (text or "").strip()
    if len(text) > max_chars:
        return text[:max_chars] + "\n\n... [truncated]"
    return text

result = {
    "preview_type": "binary",
    "language": "text",
    "can_read": False,
    "extracted_text": "",
    "note": "",
}

try:
    if ext == ".pdf":
        pages = []
        try:
            import fitz
            doc = fitz.open(file_path)
            for idx, page in enumerate(doc):
                if idx >= 100:
                    break
                txt = (page.get_text("text") or "").strip()
                if txt:
                    pages.append(f"## Page {idx + 1}\n{txt}")
            doc.close()
        except Exception:
            from PyPDF2 import PdfReader
            reader = PdfReader(file_path)
            for idx, page in enumerate(reader.pages[:100]):
                txt = (page.extract_text() or "").strip()
                if txt:
                    pages.append(f"## Page {idx + 1}\n{txt}")
        combined = clip("\n\n".join(pages))
        result["preview_type"] = "pdf"
        result["language"] = "markdown"
        result["can_read"] = bool(combined)
        result["extracted_text"] = combined
        if not combined:
            result["note"] = "PDF has no extractable text (e.g. scanned/image-only). Showing PDF preview."

    elif ext == ".docx":
        import docx
        doc = docx.Document(file_path)
        parts = []
        for p in doc.paragraphs:
            if p.text.strip():
                parts.append(p.text.strip())
        for table in doc.tables[:10]:
            rows = []
            for r in table.rows[:50]:
                rows.append("| " + " | ".join(c.text.strip().replace("\n", " ") for c in r.cells) + " |")
            if rows:
                if len(rows) > 1:
                    cols = len(table.rows[0].cells)
                    rows.insert(1, "| " + " | ".join(["---"] * cols) + " |")
                parts.append("\n".join(rows))
        combined = clip("\n\n".join(parts))
        result["preview_type"] = "docx"
        result["language"] = "markdown"
        result["can_read"] = bool(combined)
        result["extracted_text"] = combined

    elif ext in (".xlsx", ".xlsm"):
        import openpyxl
        wb = openpyxl.load_workbook(file_path, data_only=True, read_only=True)
        sheets_out = []
        for name in wb.sheetnames[:5]:
            ws = wb[name]
            rows = []
            for r_idx, row in enumerate(ws.iter_rows(values_only=True)):
                if r_idx >= 120:
                    break
                vals = ["" if v is None else str(v).replace("\n", " ") for v in row[:20]]
                if any(vals):
                    rows.append("| " + " | ".join(vals) + " |")
            if rows:
                if len(rows) > 1:
                    cols = rows[0].count("|") - 1
                    rows.insert(1, "| " + " | ".join(["---"] * max(1, cols)) + " |")
                sheets_out.append(f"### Sheet: {name}\n" + "\n".join(rows))
        combined = clip("\n\n".join(sheets_out))
        result["preview_type"] = "excel"
        result["language"] = "csv"
        result["can_read"] = bool(combined)
        result["extracted_text"] = combined

    elif ext == ".csv":
        rows = []
        with open(file_path, "r", encoding="utf-8", errors="replace", newline="") as f:
            reader = csv.reader(f)
            for r_idx, row in enumerate(reader):
                if r_idx >= 150:
                    break
                rows.append("| " + " | ".join(c.replace("\n", " ") for c in row[:20]) + " |")
        if len(rows) > 1:
            cols = rows[0].count("|") - 1
            rows.insert(1, "| " + " | ".join(["---"] * max(1, cols)) + " |")
        combined = clip("\n".join(rows))
        result["preview_type"] = "excel"
        result["language"] = "csv"
        result["can_read"] = bool(combined)
        result["extracted_text"] = combined

    elif ext == ".pptx":
        from pptx import Presentation
        prs = Presentation(file_path)
        slides_out = []
        for idx, slide in enumerate(prs.slides[:40]):
            title = ""
            bullets = []
            for shape in slide.shapes:
                if shape.has_text_frame:
                    txt = shape.text_frame.text.strip()
                    if not txt:
                        continue
                    if not title and shape == slide.shapes.title:
                        title = txt
                    else:
                        for line in txt.splitlines():
                            if line.strip():
                                bullets.append(f"- {line.strip()}")
            heading = f"# {title or f'Slide {idx + 1}'}"
            slides_out.append("\n".join([heading] + bullets))
        combined = clip("\n\n---\n\n".join(slides_out))
        result["preview_type"] = "pptx"
        result["language"] = "markdown"
        result["can_read"] = bool(combined)
        result["extracted_text"] = combined

    elif ext in CODE_LANG_MAP:
        with open(file_path, "r", encoding="utf-8", errors="replace") as f:
            raw = f.read(max_chars + 1)
        result["preview_type"] = "code"
        result["language"] = CODE_LANG_MAP[ext]
        result["can_read"] = True
        result["extracted_text"] = clip(raw)

    elif ext in IMAGE_EXTS:
        result["preview_type"] = "image"
        result["can_read"] = False
        result["note"] = "Image file attached and ready for preview."

    else:
        with open(file_path, "rb") as f:
            sample = f.read(8192)
        if b"\x00" not in sample and os.path.getsize(file_path) <= 512 * 1024:
            with open(file_path, "r", encoding="utf-8", errors="replace") as f:
                raw = f.read(max_chars + 1)
            result["preview_type"] = "code"
            result["language"] = "text"
            result["can_read"] = True
            result["extracted_text"] = clip(raw)
        else:
            result["preview_type"] = "binary"
            result["can_read"] = False
            result["note"] = "Binary or unsupported format. Preview/download card available."
except Exception as exc:
    result["note"] = f"Sandbox reader could not extract text: {exc}"

print(json.dumps(result))
'''


@router.post("/inspect-file")
async def inspect_uploaded_file(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    """Save an uploaded chat attachment and inspect/read it inside an isolated Python sandbox."""
    raw_name = os.path.basename(file.filename or "attachment")
    safe_name = re.sub(r"[^a-zA-Z0-9._-]+", "_", raw_name) or "attachment"
    ext = os.path.splitext(safe_name)[1].lower()

    content = await file.read()
    max_bytes = 25 * 1024 * 1024
    if len(content) > max_bytes:
        raise HTTPException(status_code=413, detail="File exceeds 25 MB limit.")

    uploads_dir = os.path.abspath(os.path.join("static", "uploads"))
    os.makedirs(uploads_dir, exist_ok=True)
    unique_name = f"{uuid.uuid4().hex[:12]}_{safe_name}"
    saved_path = os.path.join(uploads_dir, unique_name)
    with open(saved_path, "wb") as f:
        f.write(content)

    cloud_upload_url = upload_bytes_to_supabase(
        content,
        remote_folder=f"uploads/user_{current_user.id}",
        filename=unique_name,
        content_type=file.content_type,
    )
    final_upload_url = cloud_upload_url or f"/static/uploads/{unique_name}"
    try:
        mongo_record_file_artifact(
            user_id=current_user.id,
            kind="uploaded",
            filename=raw_name,
            file_url=final_upload_url,
            tool="inspect_file",
        )
    except Exception:
        pass

    parsed: Dict[str, Any] = {
        "preview_type": "pdf" if ext == ".pdf" else "binary",
        "language": "text",
        "can_read": False,
        "extracted_text": "",
        "note": "",
    }
    try:
        with tempfile.TemporaryDirectory() as tmp_dir:
            proc = subprocess.run(
                [sys.executable, "-s", "-c", _SANDBOX_FILE_INSPECT_SCRIPT, saved_path, ext, "60000"],
                cwd=tmp_dir,
                env={"PATH": os.environ.get("PATH", ""), "SYSTEMROOT": os.environ.get("SYSTEMROOT", "")},
                capture_output=True,
                text=True,
                timeout=10,
            )
            if proc.returncode == 0 and proc.stdout.strip():
                parsed = json.loads(proc.stdout.strip().splitlines()[-1])
            elif proc.stderr.strip():
                parsed["note"] = f"Sandbox error: {proc.stderr.strip()[:300]}"
    except subprocess.TimeoutExpired:
        parsed["note"] = "Sandbox file inspection timed out."
    except Exception as exc:
        parsed["note"] = f"Sandbox inspection failed: {exc}"

    # If a PDF or image has no embedded text, try free MCP OCR automatically
    if not parsed.get("can_read") and ext in (".pdf", ".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tiff"):
        try:
            gen_dir = os.path.abspath(os.path.join("static", "generated"))
            os.makedirs(gen_dir, exist_ok=True)
            ocr_res = call_mcp_tool("ocr_document", {"file_path": saved_path, "output_dir": gen_dir})
            ocr_txt = (ocr_res or {}).get("extracted_text", "")
            if ocr_txt and ocr_txt != "(No readable text detected by OCR.)":
                parsed["extracted_text"] = ocr_txt[:24000]
                parsed["can_read"] = True
                parsed["note"] = "Text extracted via built-in OCR."
        except Exception:
            pass

    return {
        "filename": raw_name,
        "size_bytes": len(content),
        "mime_type": file.content_type or "application/octet-stream",
        "preview_type": parsed.get("preview_type", "binary"),
        "language": parsed.get("language", "text"),
        "can_read": bool(parsed.get("can_read", False)),
        "sandboxed": True,
        "extracted_text": parsed.get("extracted_text", ""),
        "download_url": final_upload_url,
        "local_path": saved_path,
        "note": parsed.get("note", ""),
    }


def _publish_generated_urls(user_id: int, tool_name: str, res: Dict[str, Any]) -> Dict[str, Any]:
    """Upload generated artifacts to Supabase Storage (fallback to /static/generated/) and record URLs in MongoDB."""
    filename = res.get("filename", "")
    gen_dir = os.path.abspath(os.path.join("static", "generated"))
    primary_local = res.get("file_path") or res.get("filepath") or os.path.join(gen_dir, filename)
    cloud_url = upload_file_to_supabase(
        primary_local,
        remote_folder=f"generated/user_{user_id}",
        filename=filename,
    )
    download_url = cloud_url or f"/static/generated/{filename}"
    try:
        mongo_record_file_artifact(
            user_id=user_id,
            kind="generated",
            filename=filename,
            file_url=download_url,
            tool=tool_name,
        )
    except Exception:
        pass

    output_urls: List[str] = []
    for p in (res.get("output_files") or []):
        bn = os.path.basename(p)
        u = upload_file_to_supabase(p, remote_folder=f"generated/user_{user_id}", filename=bn)
        output_urls.append(u or f"/static/generated/{bn}")

    return {
        **res,
        "download_url": download_url,
        "output_urls": output_urls,
    }


async def _prepare_utility_invocation(
    tool: str,
    options: str,
    files: List[UploadFile],
) -> tuple[str, Dict[str, Any], List[str]]:
    """Validate uploaded files, persist them temporarily, and build MCP tool arguments."""
    if not files:
        raise HTTPException(status_code=400, detail="Please upload at least one file.")

    try:
        opts = json.loads(options or "{}")
        if not isinstance(opts, dict):
            opts = {}
    except json.JSONDecodeError:
        opts = {}

    uploads_dir = os.path.abspath(os.path.join("static", "uploads"))
    generated_dir = os.path.abspath(os.path.join("static", "generated"))
    os.makedirs(uploads_dir, exist_ok=True)
    os.makedirs(generated_dir, exist_ok=True)

    saved_paths: List[str] = []
    for f in files:
        raw_name = os.path.basename(f.filename or "file")
        safe_name = re.sub(r"[^a-zA-Z0-9._-]+", "_", raw_name) or "file"
        data = await f.read()
        if len(data) > 25 * 1024 * 1024:
            raise HTTPException(status_code=413, detail=f"File '{raw_name}' exceeds 25 MB limit.")
        dest = os.path.join(uploads_dir, f"{uuid.uuid4().hex[:10]}_{safe_name}")
        with open(dest, "wb") as out_f:
            out_f.write(data)
        saved_paths.append(dest)

    tool_name = tool.strip()
    args: Dict[str, Any] = {"output_dir": generated_dir}

    if tool_name == "merge_pdfs":
        args["file_paths"] = saved_paths
        if opts.get("output_name"):
            args["output_name"] = str(opts["output_name"])
    elif tool_name == "images_to_pdf":
        args["image_paths"] = saved_paths
        if opts.get("output_name"):
            args["output_name"] = str(opts["output_name"])
    elif tool_name == "pdf_to_images":
        args["file_path"] = saved_paths[0]
        args["fmt"] = opts.get("fmt", "png")
        args["dpi"] = int(opts.get("dpi", 150))
        if opts.get("pages"):
            args["pages"] = str(opts["pages"])
    elif tool_name == "docx_to_images":
        args["file_path"] = saved_paths[0]
        args["fmt"] = opts.get("fmt", "png")
        args["dpi"] = int(opts.get("dpi", 150))
    elif tool_name in ("pdf_to_docx", "docx_to_pdf", "office_to_pdf", "compress_pdf", "add_page_numbers_pdf"):
        args["file_path"] = saved_paths[0]
    elif tool_name == "split_pdf":
        args["file_path"] = saved_paths[0]
        if opts.get("ranges"):
            args["ranges"] = str(opts["ranges"])
    elif tool_name in ("extract_pdf_pages", "remove_pdf_pages"):
        args["file_path"] = saved_paths[0]
        args["pages"] = str(opts.get("pages") or "1")
    elif tool_name == "rotate_pdf":
        args["file_path"] = saved_paths[0]
        args["angle"] = int(opts.get("angle", 90))
        args["pages"] = str(opts.get("pages") or "all")
    elif tool_name == "watermark_pdf":
        args["file_path"] = saved_paths[0]
        args["watermark_text"] = str(opts.get("watermark_text") or "CONFIDENTIAL")
    elif tool_name == "compress_image":
        args["file_path"] = saved_paths[0]
        quality = int(opts.get("quality", 80))
        if quality < 30 or quality > 95:
            raise HTTPException(status_code=400, detail="Image quality must be between 30% and 95%.")
        args["quality"] = quality
        if opts.get("target_width"):
            args["target_width"] = int(opts["target_width"])
        if opts.get("target_height"):
            args["target_height"] = int(opts["target_height"])
        args["keep_aspect_ratio"] = bool(opts.get("keep_aspect_ratio", True))
        args["output_format"] = str(opts.get("output_format") or "auto")
    elif tool_name == "resize_image":
        args["file_path"] = saved_paths[0]
        args["target_width"] = int(opts.get("target_width") or 800)
        args["target_height"] = int(opts.get("target_height") or 600)
        args["keep_aspect_ratio"] = bool(opts.get("keep_aspect_ratio", True))
    elif tool_name == "compress_docx":
        args["file_path"] = saved_paths[0]
        img_q = int(opts.get("image_quality", 75))
        if img_q < 35 or img_q > 95:
            raise HTTPException(status_code=400, detail="DOCX embedded image quality must be between 35% and 95%.")
        args["image_quality"] = img_q
    elif tool_name in ("protect_pdf", "unlock_pdf"):
        args["file_path"] = saved_paths[0]
        pw = str(opts.get("password") or "")
        if not pw:
            raise HTTPException(status_code=400, detail="Password is required.")
        args["password"] = pw
    elif tool_name == "redact_pdf":
        args["file_path"] = saved_paths[0]
        args["keywords"] = str(opts.get("keywords") or "")
        args["redact_emails"] = bool(opts.get("redact_emails", True))
        args["redact_phones"] = bool(opts.get("redact_phones", False))
    elif tool_name in ("csv_to_excel", "excel_to_csv", "json_to_excel", "excel_to_json", "extract_zip"):
        args["file_path"] = saved_paths[0]
    elif tool_name == "create_zip":
        args["file_paths"] = saved_paths
        if opts.get("output_name"):
            args["output_name"] = str(opts["output_name"])
    elif tool_name == "convert_image":
        args["file_path"] = saved_paths[0]
        args["target_format"] = str(opts.get("target_format") or "png")
    elif tool_name == "crop_rotate_image":
        args["file_path"] = saved_paths[0]
        args["rotate_angle"] = int(opts.get("rotate_angle") or 0)
        args["flip_horizontal"] = bool(opts.get("flip_horizontal", False))
        args["flip_vertical"] = bool(opts.get("flip_vertical", False))
        args["aspect_ratio"] = str(opts.get("aspect_ratio") or "original")
    elif tool_name == "watermark_image":
        args["file_path"] = saved_paths[0]
        args["watermark_text"] = str(opts.get("watermark_text") or "CONFIDENTIAL")
    elif tool_name == "ocr_document":
        args["file_path"] = saved_paths[0]
        args["dpi"] = int(opts.get("dpi") or 180)
        args["output_format"] = str(opts.get("output_format") or "txt")
    else:
        raise HTTPException(status_code=400, detail="Unsupported document utility requested.")

    return tool_name, args, saved_paths


@router.post("/utility/run")
async def run_document_utility(
    tool: str = Form(...),
    options: str = Form("{}"),
    files: List[UploadFile] = File(...),
    current_user: User = Depends(get_current_user),
):
    """Execute an iLovePDF-style document utility tool via the MCP server."""
    tool_name, args, _ = await _prepare_utility_invocation(tool, options, files)
    try:
        res = call_mcp_tool(tool_name, args)
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Utility execution failed: {exc}")

    if isinstance(res, dict) and res.get("error"):
        raise HTTPException(status_code=500, detail=str(res["error"]))

    filename = res.get("filename", "")
    if not filename:
        raise HTTPException(
            status_code=500,
            detail=res.get("raw_text") or "Utility completed without returning an output file.",
        )
    return _publish_generated_urls(current_user.id, tool_name, res)


@router.post("/utility/stream")
async def stream_document_utility(
    tool: str = Form(...),
    options: str = Form("{}"),
    files: List[UploadFile] = File(...),
    current_user: User = Depends(get_current_user),
):
    """Stream real-time backend progress milestones (NDJSON) while running a document utility tool."""
    tool_name, args, saved_paths = await _prepare_utility_invocation(tool, options, files)

    async def event_generator():
        yield json.dumps({"progress": 25, "stage": f"Uploaded {len(saved_paths)} file(s). Initializing..."}) + "\n"
        yield json.dumps({"progress": 50, "stage": f"Processing {tool_name.replace('_', ' ')}..."}) + "\n"
        try:
            res = await run_in_threadpool(call_mcp_tool, tool_name, args)
        except Exception as exc:
            yield json.dumps({"error": f"Utility execution failed: {exc}"}) + "\n"
            return

        if isinstance(res, dict) and res.get("error"):
            yield json.dumps({"error": str(res["error"])}) + "\n"
            return

        out_filename = res.get("filename", "")
        if not out_filename:
            yield json.dumps({"error": res.get("raw_text") or "Utility completed without returning an output file."}) + "\n"
            return

        yield json.dumps({"progress": 85, "stage": "Uploading & finalizing output..."}) + "\n"
        payload = await run_in_threadpool(_publish_generated_urls, current_user.id, tool_name, res)
        yield json.dumps({"progress": 100, "stage": "Complete!", "result": payload}) + "\n"

    return StreamingResponse(event_generator(), media_type="application/x-ndjson")
