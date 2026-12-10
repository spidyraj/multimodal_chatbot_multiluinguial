from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import List, Dict, Any, Optional
from auth.security import get_current_user
from db.models import User
from services.generation_service import GenerationService
from services.code_executor_service import CodeExecutorService
from services.guardrails_service import GuardrailsService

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

@router.post("/generate/pdf")
def generate_pdf(
    req: PDFGenerateRequest,
    current_user: User = Depends(get_current_user)
):
    """Generate free PDF document."""
    try:
        return GenerationService.generate_pdf(req.title, req.content, req.table_data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"PDF generation failed: {str(e)}")

@router.post("/generate/excel")
def generate_excel(
    req: ExcelGenerateRequest,
    current_user: User = Depends(get_current_user)
):
    """Generate free Excel workbook (.xlsx)."""
    try:
        return GenerationService.generate_excel(req.title, req.sheets_data)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Excel generation failed: {str(e)}")

@router.post("/generate/docx")
def generate_docx(
    req: DocxGenerateRequest,
    current_user: User = Depends(get_current_user)
):
    """Generate free Word document (.docx)."""
    try:
        return GenerationService.generate_docx(req.title, req.content)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Docx generation failed: {str(e)}")

@router.post("/execute")
def execute_code(
    req: CodeExecuteRequest,
    current_user: User = Depends(get_current_user)
):
    """Execute code in a sandboxed environment with strict guardrails."""
    if req.language.lower() != "python":
        raise HTTPException(status_code=400, detail="Currently only Python sandboxed execution is supported.")

    result = CodeExecutorService.execute_python(req.code, timeout_seconds=req.timeout or 5)
    return result
