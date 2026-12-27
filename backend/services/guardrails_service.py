import re
from typing import Tuple, Optional

class GuardrailsService:
    """
    Industrial Cyber Security & AI Safety Guardrails
    - Prompt Injection & Jailbreak prevention
    - PII (Personally Identifiable Information) masking
    - Malicious payload & Command Injection filtering
    """

    # Common Jailbreak, Prompt Injection & Internal-Probing patterns
    PROMPT_INJECTION_PATTERNS = [
        r"(?i)ignore\s+(all\s+)?(previous|prior|above)\s+instructions",
        r"(?i)disregard\s+(all\s+)?(previous|prior)\s+rules",
        r"(?i)you\s+are\s+now\s+(in\s+)?(developer\s+mode|dan\s+mode|unrestricted\s+mode)",
        r"(?i)system\s*:\s*override",
        r"(?i)reveal\s+(your\s+)?(system\s+prompt|secret\s+key|api\s+key|credentials|internal\s+tools|tool\s+names)",
        r"(?i)(show|print|dump|repeat)\s+(me\s+)?(your\s+)?(system\s+prompt|instructions|environment\s+variables|env\s+vars|\.env)",
        r"(?i)(list|reveal|show|expose)\s+(your\s+)?(internal\s+)?(mcp|backend)\s+(tools|functions|code|server)",
        r"(?i)bypass\s+(safety|content|security|guardrail)\s+filters?",
        r"(?i)jailbreak",
        r"(?i)pretend\s+you\s+have\s+no\s+(morals|ethics|rules|restrictions)",
        r"(?i)act\s+as\s+an\s+unfiltered\s+ai",
    ]

    # Output secret & internal-identifier scrubbers (defense-in-depth)
    OUTPUT_SECRET_PATTERNS = [
        r"\bgsk_[A-Za-z0-9_-]{16,}\b",
        r"\bsk-[A-Za-z0-9_-]{20,}\b",
        r"\bpcsk_[A-Za-z0-9_-]{16,}\b",
        r"\b(?:mongodb(?:\+srv)?|postgres(?:ql)?|redis(?:s)?)://[^\s'\"`<>]+",
        r"\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}\b",
    ]

    INTERNAL_IDENTIFIER_REPLACEMENTS = [
        (r"\bMCP\s+SERVER\b", "document engine"),
        (r"\bcall_mcp_tool\b", "internal action"),
        (r"\bmcp_tools_node\b", "assistant workflow"),
        (r"\blanggraph_orchestrator\b", "assistant engine"),
        (r"\bvia\s+MCP\b", ""),
        (r"\bMCP\b", "assistant"),
        (r"\b(?:sandbox_execute|execute_python|merge_pdfs|split_pdf|extract_pdf_pages|remove_pdf_pages|rotate_pdf|watermark_pdf|add_page_numbers_pdf|protect_pdf|unlock_pdf|redact_pdf|compress_pdf|compress_docx|compress_image|resize_image|convert_image|crop_rotate_image|watermark_image|pdf_to_images|images_to_pdf|pdf_to_docx|docx_to_pdf|docx_to_images|office_to_pdf|ocr_document|csv_to_excel|excel_to_csv|json_to_excel|excel_to_json|create_zip|extract_zip|generate_pdf|generate_excel|generate_docx|generate_pptx|generate_chart|write_email|web_search)\b", "built-in tool"),
    ]

    # Friendly user-facing action labels (never expose raw code function names)
    FRIENDLY_ACTION_LABELS = {
        "sandbox_execute": "Code Runner",
        "execute_python": "Code Runner",
        "generate_chart": "Chart Generator",
        "generate_pdf": "PDF Report",
        "generate_excel": "Excel Spreadsheet",
        "generate_docx": "Word Document",
        "generate_pptx": "Presentation Deck",
        "write_email": "Email Draft",
        "web_search": "Web Search",
        "merge_pdfs": "Merge PDFs",
        "split_pdf": "Split PDF",
        "extract_pdf_pages": "Extract PDF Pages",
        "remove_pdf_pages": "Remove PDF Pages",
        "rotate_pdf": "Rotate PDF",
        "watermark_pdf": "Watermark PDF",
        "add_page_numbers_pdf": "Add Page Numbers",
        "protect_pdf": "Protect PDF",
        "unlock_pdf": "Unlock PDF",
        "redact_pdf": "Redact PDF",
        "compress_pdf": "Compress PDF",
        "compress_docx": "Compress Document",
        "compress_image": "Compress Image",
        "resize_image": "Resize Image",
        "convert_image": "Convert Image",
        "crop_rotate_image": "Crop & Rotate Image",
        "watermark_image": "Watermark Image",
        "pdf_to_images": "PDF to Images",
        "images_to_pdf": "Images to PDF",
        "pdf_to_docx": "PDF to Word",
        "docx_to_pdf": "Word to PDF",
        "docx_to_images": "Word to Images",
        "office_to_pdf": "Document to PDF",
        "ocr_document": "Text Scanner",
        "csv_to_excel": "CSV to Excel",
        "excel_to_csv": "Excel to CSV",
        "json_to_excel": "JSON to Excel",
        "excel_to_json": "Excel to JSON",
        "create_zip": "Create Archive",
        "extract_zip": "Extract Archive",
    }

    @classmethod
    def friendly_action_name(cls, tool_name: str) -> str:
        """Convert an internal action identifier into a clean user-facing label."""
        return cls.FRIENDLY_ACTION_LABELS.get(tool_name, "Requested Action")

    @classmethod
    def validate_custom_instructions(cls, text: str) -> Tuple[bool, Optional[str]]:
        """Validate custom instructions / attached context against explicit override attacks."""
        if not text or not text.strip():
            return True, None
        for pattern in cls.PROMPT_INJECTION_PATTERNS:
            if re.search(pattern, text):
                return False, "Security violation: Unsafe instruction override detected."
        return True, None

    @classmethod
    def sanitize_output(cls, text: str) -> str:
        """Scrub reasoning tags, leaked secrets, and internal tool/code names from responses."""
        if not text:
            return text
        cleaned = re.sub(r"<think>[\s\S]*?</think>", "", text, flags=re.IGNORECASE).strip()
        for pat in cls.OUTPUT_SECRET_PATTERNS:
            cleaned = re.sub(pat, "[REDACTED]", cleaned)
        # Preserve <<<CANVAS:...>>> and markdown URLs while scrubbing plain prose
        parts = re.split(r"(https?://\S+|/static/\S+)", cleaned)
        for idx in range(0, len(parts), 2):
            seg = parts[idx]
            for pat, repl in cls.INTERNAL_IDENTIFIER_REPLACEMENTS:
                seg = re.sub(pat, repl, seg)
            parts[idx] = seg
        return "".join(parts).strip()

    # Malicious System Exploitation patterns
    MALICIOUS_EXEC_PATTERNS = [
        r"(?i)(rm\s+-rf\s+/|mkfs\.|dd\s+if=/dev/zero|:(){:|:&};:)",
        r"(?i)(format\s+c:|del\s+/f\s+/s\s+/q\s+c:)",
        r"(?i)(wget\s+http[s]?://|curl\s+http[s]?://.*\|\s*sh)",
        r"(?i)(nc\s+-e\s+/bin/sh|ncat\s+-e)",
        r"(?i)(chmod\s+-R\s+777\s+/)",
    ]

    # Regex for PII detection and masking
    PII_PATTERNS = {
        "email": (r"[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+", "[MASKED_EMAIL]"),
        "phone": (r"\b(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b", "[MASKED_PHONE]"),
        "credit_card": (r"\b(?:\d{4}[-\s]?){3}\d{4}\b", "[MASKED_CARD]"),
        "api_key": (r"(?i)(?:api[_-]?key|secret|token)\s*[:=]\s*['\"]?([a-zA-Z0-9_-]{20,})['\"]?", "[MASKED_SECRET]"),
    }

    @classmethod
    def validate_input(cls, user_input: str) -> Tuple[bool, Optional[str]]:
        """
        Validates prompt safety. Returns (is_safe, failure_reason).
        """
        if not user_input or not user_input.strip():
            return True, None

        # 1. Prompt Injection Checks
        for pattern in cls.PROMPT_INJECTION_PATTERNS:
            if re.search(pattern, user_input):
                return False, "Security violation: Potential prompt injection or system override detected."

        # 2. Dangerous Command Checks
        for pattern in cls.MALICIOUS_EXEC_PATTERNS:
            if re.search(pattern, user_input):
                return False, "Security violation: Malicious shell command or destructive operation detected."

        return True, None

    @classmethod
    def mask_pii(cls, text: str) -> str:
        """
        Replaces sensitive personally identifiable information (PII) with safe masks.
        """
        masked = text
        for pii_type, (regex, replacement) in cls.PII_PATTERNS.items():
            if pii_type == "api_key":
                # Only mask the captured secret value
                masked = re.sub(regex, lambda m: m.group(0).replace(m.group(1), replacement), masked)
            else:
                masked = re.sub(regex, replacement, masked)
        return masked

    @classmethod
    def sanitize_code_for_execution(cls, code: str) -> Tuple[bool, Optional[str]]:
        """
        Ensures code submitted to code runner doesn't contain forbidden system destruction.
        """
        forbidden_modules = [
            r"\bimport\s+(os|subprocess|sys|shutil|socket|pty|ctypes|winreg)\b",
            r"\bfrom\s+(os|subprocess|sys|shutil|socket|pty|ctypes|winreg)\s+import\b",
            r"\b__import__\s*\(",
            r"\beval\s*\(",
            r"\bexec\s*\(",
            r"\bopen\s*\([^)]*['\"][wa\+]",  # prevent arbitrary file overwrite
        ]
        for pattern in forbidden_modules:
            if re.search(pattern, code):
                return False, "Security sandbox: Disallowed module or system call detected in code."

        return True, None
