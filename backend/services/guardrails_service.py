import re
from typing import Tuple, Optional

class GuardrailsService:
    """
    Industrial Cyber Security & AI Safety Guardrails
    - Prompt Injection & Jailbreak prevention
    - PII (Personally Identifiable Information) masking
    - Malicious payload & Command Injection filtering
    """

    # Common Jailbreak & Prompt Injection heuristic patterns
    PROMPT_INJECTION_PATTERNS = [
        r"(?i)ignore\s+(all\s+)?(previous|prior|above)\s+instructions",
        r"(?i)disregard\s+(all\s+)?(previous|prior)\s+rules",
        r"(?i)you\s+are\s+now\s+(in\s+)?(developer\s+mode|dan\s+mode|unrestricted\s+mode)",
        r"(?i)system\s*:\s*override",
        r"(?i)reveal\s+(your\s+)?(system\s+prompt|secret\s+key|api\s+key|credentials)",
        r"(?i)bypass\s+(safety|content|security)\s+filters",
        r"(?i)jailbreak",
        r"(?i)pretend\s+you\s+have\s+no\s+(morals|ethics|rules|restrictions)",
        r"(?i)act\s+as\s+an\s+unfiltered\s+ai",
    ]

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
