import json
import os
import re
from typing import Dict, Any, Optional, Tuple
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser

from services.generation_service import GenerationService
from services.code_executor_service import CodeExecutorService

class ToolDispatcher:
    """
    Intelligent Tool Selection & Execution Router
    Automatically decides whether the user query requires a specific tool:
    - 'generate_pdf' -> Free PDF generation
    - 'generate_excel' -> Free Excel workbook generation
    - 'generate_docx' -> Free Word document generation
    - 'execute_code' -> Sandboxed code execution
    - 'rag_chat' -> Standard RAG knowledge retrieval & conversation
    """

    TOOL_DETECTION_PROMPT = """You are the Tool Decision Engine for Query Vault.
Analyze the user's latest query and conversation context to determine if they are requesting an action tool.

Available Tools:
1. "generate_pdf": User explicitly asks to create, generate, download, or export a PDF document, report, or guide.
2. "generate_excel": User explicitly asks to create, generate, build, or download a spreadsheet, Excel file (.xlsx), CSV, or tabular data workbook.
3. "generate_docx": User explicitly asks to create, generate, or download a Word document (.docx).
4. "execute_code": User explicitly asks to run, execute, test, or evaluate a Python script/code snippet and see its output.
5. "none": Normal conversation, question answering, document querying, general discussion, or explaining concepts without asking to generate files or run code.

User Question: {question}

Respond ONLY with a JSON object in this exact schema, with no markdown backticks and no extra commentary:
{{
  "tool": "generate_pdf" | "generate_excel" | "generate_docx" | "execute_code" | "none",
  "reason": "Brief explanation",
  "parameters": {{
     "title": "Document or spreadsheet title if applicable",
     "code": "Python code to execute if tool is execute_code, else null"
  }}
}}"""

    def __init__(self, groq_api_key: str):
        self.llm = ChatGroq(model_name=os.getenv("GROQ_MODEL", "openai/gpt-oss-120b"), groq_api_key=groq_api_key, temperature=0.1)
        self.classifier_chain = (
            ChatPromptTemplate.from_template(self.TOOL_DETECTION_PROMPT)
            | self.llm
            | StrOutputParser()
        )

    def route_and_execute(self, question: str, language: str = "English") -> Tuple[bool, Optional[Dict[str, Any]]]:
        """
        Determines if a tool is needed, executes it, and returns (was_tool_handled, tool_result_data).
        """
        # Fast regex pre-check to avoid LLM call for plain greetings or short questions
        q_lower = question.lower()
        tool_keywords = ["generate", "create", "make a pdf", "make an excel", "make a sheet", "run code", "execute", "export", "download pdf", "download excel", "calculate with python"]
        if not any(k in q_lower for k in tool_keywords):
            return False, None

        try:
            raw_decision = self.classifier_chain.invoke({"question": question})
            # Clean possible markdown wrap
            cleaned = re.sub(r"^```json\s*", "", raw_decision.strip())
            cleaned = re.sub(r"^```\s*", "", cleaned)
            cleaned = re.sub(r"\s*```$", "", cleaned)
            decision = json.loads(cleaned)

            tool = decision.get("tool", "none")
            params = decision.get("parameters", {}) or {}
            title = params.get("title") or "Query Vault Export"

            if tool == "execute_code":
                code = params.get("code")
                # If LLM didn't extract the code cleanly from params, extract from question
                if not code or len(code.strip()) == 0:
                    code_match = re.search(r"```(?:python)?\s*([\s\S]*?)\s*```", question)
                    code = code_match.group(1) if code_match else question

                exec_result = CodeExecutorService.execute_python(code)
                output_msg = ""
                if exec_result.get("success"):
                    output_msg = f"✅ **Code Executed Successfully ({exec_result['duration_ms']}ms):**\n```\n{exec_result['stdout']}\n```"
                else:
                    output_msg = f"❌ **Execution Error ({exec_result['duration_ms']}ms):**\n```\n{exec_result['stderr']}\n```"

                answer = (
                    f"{output_msg}\n\n"
                    f"<<<CANVAS:type=\"code\" title=\"Executed Python Script\" language=\"python\">>>\n"
                    f"{code}\n"
                    f"<<<END_CANVAS>>>"
                )
                return True, {"answer": answer, "tool_used": "execute_code", "exec_result": exec_result}

            elif tool == "generate_pdf":
                # Generate content using LLM
                content_prompt = f"Write the detailed, comprehensive content for a document titled '{title}' based on this user request: '{question}'. Format with clear sections and headings. Reply in {language}."
                doc_content = self.llm.invoke(content_prompt).content
                pdf_info = GenerationService.generate_pdf(title, doc_content)

                answer = (
                    f"📄 **Generated PDF Document:** [{pdf_info['filename']}]({pdf_info['download_url']})\n\n"
                    f"Your document **{title}** has been compiled and is ready for download.\n\n"
                    f"<<<CANVAS:type=\"document\" title=\"{title}\">>>\n"
                    f"{doc_content}\n"
                    f"<<<END_CANVAS>>>"
                )
                return True, {"answer": answer, "tool_used": "generate_pdf", "file_info": pdf_info}

            elif tool == "generate_excel":
                # Generate structured spreadsheet table using LLM
                table_prompt = f"Create a structured data table for '{title}' based on this request: '{question}'. Return ONLY a CSV-style output with headers in row 1, followed by 5 to 15 rows of realistic data. No commentary."
                raw_table = self.llm.invoke(table_prompt).content
                rows = []
                for line in raw_table.split("\n"):
                    clean = line.strip()
                    if clean and not clean.startswith("```"):
                        if "|" in clean:
                            cells = [c.strip() for c in clean.split("|") if c.strip() and not c.strip().startswith("---")]
                            if cells: rows.append(cells)
                        elif "," in clean:
                            rows.append([c.strip() for c in clean.split(",")])

                if not rows:
                    rows = [["ID", "Name", "Category", "Value"], ["1", "Sample Item", "Standard", "100"]]

                excel_info = GenerationService.generate_excel(title, {title[:25]: rows})
                table_md = "\n".join([" | ".join(str(c) for c in r) for r in rows[:6]])

                answer = (
                    f"📊 **Generated Excel Spreadsheet:** [{excel_info['filename']}]({excel_info['download_url']})\n\n"
                    f"Your workbook **{title}.xlsx** with {len(rows)-1} data rows has been created and formatted.\n\n"
                    f"<<<CANVAS:type=\"excel\" title=\"{title}\">>>\n"
                    f"{table_md}\n"
                    f"<<<END_CANVAS>>>"
                )
                return True, {"answer": answer, "tool_used": "generate_excel", "file_info": excel_info}

            elif tool == "generate_docx":
                content_prompt = f"Write the detailed content for a formal Word document titled '{title}' based on: '{question}'. Format with clear sections. Reply in {language}."
                doc_content = self.llm.invoke(content_prompt).content
                docx_info = GenerationService.generate_docx(title, doc_content)

                answer = (
                    f"📝 **Generated Word Document:** [{docx_info['filename']}]({docx_info['download_url']})\n\n"
                    f"Your document **{title}.docx** has been created and is ready for download.\n\n"
                    f"<<<CANVAS:type=\"document\" title=\"{title}\">>>\n"
                    f"{doc_content}\n"
                    f"<<<END_CANVAS>>>"
                )
                return True, {"answer": answer, "tool_used": "generate_docx", "file_info": docx_info}

        except Exception as e:
            print(f"ToolDispatcher error: {e}")
            return False, None

        return False, None
