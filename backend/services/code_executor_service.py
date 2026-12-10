import sys
import time
import subprocess
from typing import Dict, Any
from services.guardrails_service import GuardrailsService

class CodeExecutorService:
    """
    Sandboxed Code Execution Engine
    - Multi-layer guardrails checking before execution
    - Subprocess isolation with strict timeout
    - Stdout and Stderr capture with execution timing
    """

    @classmethod
    def execute_python(cls, code: str, timeout_seconds: int = 5) -> Dict[str, Any]:
        """
        Executes a Python code snippet in a sandboxed subprocess.
        """
        # 1. Guardrail static analysis
        is_safe, error_msg = GuardrailsService.sanitize_code_for_execution(code)
        if not is_safe:
            return {
                "success": False,
                "stdout": "",
                "stderr": f"Guardrail Error: {error_msg}",
                "exit_code": 1,
                "duration_ms": 0,
                "status": "blocked_by_guardrails"
            }

        python_executable = sys.executable or "python"
        start_time = time.perf_counter()

        try:
            # Execute in non-interactive isolated subprocess
            process = subprocess.run(
                [python_executable, "-c", code],
                capture_output=True,
                text=True,
                timeout=max(1, min(timeout_seconds, 10)),  # max 10s clamp
            )
            duration_ms = round((time.perf_counter() - start_time) * 1000, 2)

            return {
                "success": process.returncode == 0,
                "stdout": process.stdout,
                "stderr": process.stderr,
                "exit_code": process.returncode,
                "duration_ms": duration_ms,
                "status": "success" if process.returncode == 0 else "error"
            }
        except subprocess.TimeoutExpired:
            duration_ms = round((time.perf_counter() - start_time) * 1000, 2)
            return {
                "success": False,
                "stdout": "",
                "stderr": f"Execution timed out after {timeout_seconds} seconds.",
                "exit_code": -1,
                "duration_ms": duration_ms,
                "status": "timeout"
            }
        except Exception as e:
            duration_ms = round((time.perf_counter() - start_time) * 1000, 2)
            return {
                "success": False,
                "stdout": "",
                "stderr": str(e),
                "exit_code": -1,
                "duration_ms": duration_ms,
                "status": "runtime_exception"
            }
