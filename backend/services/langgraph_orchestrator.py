"""
LangGraph-powered query & tool orchestration for Query Vault.

Graph topology:
  START -> guardrails -> router
    router == "blocked"      -> END
    router == "tool"         -> mcp_tools -> (tts if handled else document_rag / general_chat)
    router == "document_rag" -> document_rag -> tts -> END
    router == "general_chat" -> general_chat -> tts -> END
"""

import json
import os
import re
import uuid
from typing import Any, Dict, List, Optional, Tuple, TypedDict

from gtts import gTTS
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain_groq import ChatGroq
from langchain_pinecone import PineconeVectorStore

from services.guardrails_service import GuardrailsService
from services.mcp_client import call_mcp_tool


class AgentState(TypedDict, total=False):
    question: str
    safe_question: str
    user_id: int
    mode: str
    language: str
    namespace: Optional[str]
    chat_history: List[Tuple[str, str]]
    custom_instructions: Optional[str]
    blocked: bool
    route: str
    tool_handled: bool
    tool_used: Optional[str]
    answer: str
    audio_url: Optional[str]


TOOL_CLASSIFIER_PROMPT = """You are the Tool Decision Engine for Query Vault.
Analyze the user's latest query and decide whether an MCP action tool is needed.

Available MCP Tools:
1. "generate_chart": User asks to plot, chart, graph, or visualize data (bar, horizontal_bar, line, area, scatter, pie).
2. "generate_pdf": User explicitly asks to create, generate, download, or export a PDF document or report.
3. "generate_excel": User explicitly asks to create, generate, build, or download a spreadsheet, Excel (.xlsx), or CSV.
4. "generate_docx": User explicitly asks to create, generate, or download a Word document (.docx).
5. "execute_python": User explicitly asks to run, execute, test, or evaluate Python code and see its output.
6. "none": Normal conversation, Q&A, document querying, or explaining concepts without file/chart/code execution.

User Question: {question}

Respond ONLY with valid JSON (no markdown backticks):
{{
  "tool": "generate_chart" | "generate_pdf" | "generate_excel" | "generate_docx" | "execute_python" | "none",
  "title": "Descriptive title if applicable",
  "chart_type": "bar" | "horizontal_bar" | "line" | "area" | "scatter" | "pie" | null,
  "code": "Python code if tool is execute_python, else null"
}}"""

TOOL_KEYWORDS = (
    "generate",
    "create",
    "make a pdf",
    "make an excel",
    "make a sheet",
    "plot",
    "chart",
    "graph",
    "visualize",
    "run code",
    "execute",
    "export",
    "download pdf",
    "download excel",
    "calculate with python",
)


class LangGraphOrchestrator:
    """Stateful LangGraph workflow routing between Guardrails, MCP tools, RAG, and TTS."""

    def __init__(self, llm: ChatGroq, embeddings: Any, index_name: str):
        self.llm = llm
        self.embeddings = embeddings
        self.index_name = index_name
        self.classifier_chain = (
            ChatPromptTemplate.from_template(TOOL_CLASSIFIER_PROMPT)
            | self.llm
            | StrOutputParser()
        )
        self.graph = self._build_graph()

    def _guardrails_node(self, state: AgentState) -> AgentState:
        question = state["question"]
        is_safe, error_msg = GuardrailsService.validate_input(question)
        if not is_safe:
            return {
                "blocked": True,
                "answer": (
                    "🛡️ **Query Vault Guardrails Alert:** Request blocked by security policy.\n\n"
                    f"*Reason:* {error_msg}"
                ),
                "audio_url": None,
            }
        return {
            "blocked": False,
            "safe_question": GuardrailsService.mask_pii(question),
        }

    def _router_node(self, state: AgentState) -> AgentState:
        if state.get("blocked"):
            return {"route": "blocked"}

        q_lower = state["safe_question"].lower()
        if any(kw in q_lower for kw in TOOL_KEYWORDS):
            return {"route": "tool"}

        if state.get("mode") == "document":
            return {"route": "document_rag"}
        return {"route": "general_chat"}

    def _mcp_tools_node(self, state: AgentState) -> AgentState:
        question = state["safe_question"]
        language = state.get("language", "English")

        try:
            raw = self.classifier_chain.invoke({"question": question})
            cleaned = re.sub(r"^```json\s*|^```\s*|\s*```$", "", raw.strip(), flags=re.MULTILINE).strip()
            decision = json.loads(cleaned)
            tool = decision.get("tool", "none")
            title = decision.get("title") or "Query Vault Export"

            if tool == "none":
                return {"tool_handled": False}

            if tool == "execute_python":
                code = decision.get("code")
                if not code or not code.strip():
                    match = re.search(r"```(?:python)?\s*([\s\S]*?)\s*```", question)
                    code = match.group(1) if match else question
                res = call_mcp_tool("execute_python", {"code": code})
                if res.get("success"):
                    msg = f"✅ **Code Executed Successfully ({res['duration_ms']}ms):**\n```\n{res['stdout']}\n```"
                else:
                    msg = f"❌ **Execution Error ({res.get('duration_ms', 0)}ms):**\n```\n{res.get('stderr', '')}\n```"
                answer = (
                    f"{msg}\n\n"
                    f'<<<CANVAS:type="code" title="Executed Python Script" language="python">>>\n'
                    f"{code}\n<<<END_CANVAS>>>"
                )
                return {"tool_handled": True, "tool_used": "execute_python", "answer": answer}

            if tool == "generate_chart":
                chart_type = decision.get("chart_type") or "bar"
                spec_prompt = (
                    f"Extract or create realistic structured chart data for '{title}' ({chart_type}) "
                    f"based on: '{question}'. Return ONLY valid JSON with keys: "
                    '{"labels": ["A", "B"], "series": {"Series 1": [10, 20]}, "x_label": "", "y_label": "", "subtitle": ""}.'
                )
                raw_spec = self.llm.invoke(spec_prompt).content
                cleaned_spec = re.sub(r"^```json\s*|^```\s*|\s*```$", "", raw_spec.strip(), flags=re.MULTILINE).strip()
                spec = json.loads(cleaned_spec)
                chart_info = call_mcp_tool(
                    "generate_chart",
                    {
                        "title": title,
                        "chart_type": chart_type,
                        "labels": spec.get("labels", ["Category A", "Category B"]),
                        "series": spec.get("series", {"Value": [10, 20]}),
                        "x_label": spec.get("x_label", ""),
                        "y_label": spec.get("y_label", ""),
                        "subtitle": spec.get("subtitle", ""),
                    },
                )
                answer = (
                    f"📈 **Generated Chart:** [{chart_info['filename']}]({chart_info['download_url']})\n\n"
                    f"Your **{chart_type}** chart **{title}** has been generated following Query Vault style rules."
                )
                return {"tool_handled": True, "tool_used": "generate_chart", "answer": answer}

            if tool == "generate_pdf":
                content_prompt = (
                    f"Write detailed, structured content using #, ## headings and - bullets for a PDF titled "
                    f"'{title}' based on: '{question}'. Reply in {language}."
                )
                doc_content = self.llm.invoke(content_prompt).content
                pdf_info = call_mcp_tool("generate_pdf", {"title": title, "content": doc_content})
                answer = (
                    f"📄 **Generated PDF Document:** [{pdf_info['filename']}]({pdf_info['download_url']})\n\n"
                    f"Your document **{title}** has been compiled and is ready for download.\n\n"
                    f'<<<CANVAS:type="document" title="{title}">>>\n{doc_content}\n<<<END_CANVAS>>>'
                )
                return {"tool_handled": True, "tool_used": "generate_pdf", "answer": answer}

            if tool == "generate_excel":
                table_prompt = (
                    f"Create a structured data table for '{title}' based on: '{question}'. "
                    "Return ONLY CSV rows with headers in row 1 followed by 5 to 15 rows."
                )
                raw_table = self.llm.invoke(table_prompt).content
                rows = []
                for line in raw_table.split("\n"):
                    clean = line.strip()
                    if clean and not clean.startswith("```"):
                        if "|" in clean:
                            cells = [c.strip() for c in clean.split("|") if c.strip() and not c.strip().startswith("---")]
                            if cells:
                                rows.append(cells)
                        elif "," in clean:
                            rows.append([c.strip() for c in clean.split(",")])
                if not rows:
                    rows = [["ID", "Name", "Category", "Value"], ["1", "Sample Item", "Standard", 100]]
                excel_info = call_mcp_tool(
                    "generate_excel",
                    {"title": title, "sheets_data": {title[:25]: rows}},
                )
                table_md = "\n".join([" | ".join(str(c) for c in r) for r in rows[:6]])
                answer = (
                    f"📊 **Generated Excel Spreadsheet:** [{excel_info['filename']}]({excel_info['download_url']})\n\n"
                    f"Your workbook **{title}.xlsx** with {max(len(rows) - 1, 0)} data rows has been created.\n\n"
                    f'<<<CANVAS:type="excel" title="{title}">>>\n{table_md}\n<<<END_CANVAS>>>'
                )
                return {"tool_handled": True, "tool_used": "generate_excel", "answer": answer}

            if tool == "generate_docx":
                content_prompt = (
                    f"Write detailed content using #, ## headings and - bullets for a Word document titled "
                    f"'{title}' based on: '{question}'. Reply in {language}."
                )
                doc_content = self.llm.invoke(content_prompt).content
                docx_info = call_mcp_tool("generate_docx", {"title": title, "content": doc_content})
                answer = (
                    f"📝 **Generated Word Document:** [{docx_info['filename']}]({docx_info['download_url']})\n\n"
                    f"Your document **{title}.docx** has been created and is ready for download.\n\n"
                    f'<<<CANVAS:type="document" title="{title}">>>\n{doc_content}\n<<<END_CANVAS>>>'
                )
                return {"tool_handled": True, "tool_used": "generate_docx", "answer": answer}

        except Exception as exc:
            print(f"LangGraph MCP tool node error: {exc}")

        return {"tool_handled": False}

    def _document_rag_node(self, state: AgentState) -> AgentState:
        safe_question = state["safe_question"]
        language = state.get("language", "English")
        target_namespace = state.get("namespace") or f"user_{state['user_id']}"

        try:
            vectorstore = PineconeVectorStore.from_existing_index(
                index_name=self.index_name,
                embedding=self.embeddings,
                namespace=target_namespace,
            )
            docs = vectorstore.similarity_search(safe_question, k=4)
            if not docs:
                answer = (
                    "This information is not present in the uploaded documents. "
                    "Please upload or index relevant documents first."
                )
            else:
                doc_context = "\n\n".join(
                    [f"[Excerpt {i + 1}]: {d.page_content}" for i, d in enumerate(docs)]
                )
                strict_prompt = ChatPromptTemplate.from_messages([
                    (
                        "system",
                        (
                            f"You are a strict Document Assistant. Reply in {language}.\n"
                            "STRICT GROUNDING RULE: Answer the user's question ONLY and ENTIRELY based on the provided Document Context below.\n"
                            "If the answer cannot be found directly in the Document Context, you MUST respond exactly:\n"
                            "'This information is not present in the uploaded documents.'\n"
                            "Do NOT guess, hypothesize, or use outside general knowledge.\n\n"
                            f"Document Context:\n{doc_context}"
                        ),
                    ),
                    ("human", "{question}"),
                ])
                chain = strict_prompt | self.llm | StrOutputParser()
                answer = chain.invoke({"question": safe_question})
        except Exception as exc:
            print(f"Strict Document RAG error: {exc}")
            answer = "This information is not present in the uploaded documents."

        return {"answer": answer or "I'm sorry, I couldn't generate a response."}

    def _general_chat_node(self, state: AgentState) -> AgentState:
        language = state.get("language", "English")
        custom_instructions = state.get("custom_instructions")
        chat_history = state.get("chat_history") or []
        safe_question = state["safe_question"]

        base_prompt = (
            "आप एक स्वाभाविक, बुद्धिमान और सहायक AI साथी हैं। स्वाभाविक और स्पष्ट हिंदी में बातचीत करें।"
            if language == "Hindi"
            else "You are Query Vault, a brilliant, natural, and helpful AI assistant. Answer conversationally, insightfully, and naturally in English."
        )
        canvas_instruction = (
            "\n\n[CANVAS & ARTIFACTS CAPABILITY]\n"
            "When the user requests writing code, generating documents/reports, structuring spreadsheets/tables, or creating diagrams, "
            "provide your natural conversational explanation and enclose the primary deliverable inside a Canvas Block using this exact syntax:\n"
            '<<<CANVAS:type="code" title="Descriptive Title" language="python">>>\n'
            "# code content here\n"
            "<<<END_CANVAS>>>\n"
            'For reports/documents use type="document", for spreadsheets use type="excel".\n'
            "The Query Vault web app automatically extracts Canvas blocks into an interactive side-by-side workspace with live code execution and PDF/Excel export."
        )
        system_prompt = base_prompt + canvas_instruction
        if custom_instructions and custom_instructions.strip():
            system_prompt = f"{system_prompt}\n\nProject Specific Custom Instructions:\n{custom_instructions.strip()}"

        messages_payload = [("system", system_prompt)]
        for user_turn, bot_turn in chat_history[-6:]:
            if user_turn:
                messages_payload.append(("human", user_turn))
            if bot_turn:
                messages_payload.append(("ai", bot_turn))
        messages_payload.append(("human", "{question}"))

        gen_prompt = ChatPromptTemplate.from_messages(messages_payload)
        gen_chain = gen_prompt | self.llm | StrOutputParser()
        answer = gen_chain.invoke({"question": safe_question})
        return {"answer": answer or "I'm sorry, I couldn't generate a response."}

    def _tts_node(self, state: AgentState) -> AgentState:
        answer_text = state.get("answer", "")
        language = state.get("language", "English")
        audio_url = None
        try:
            clean_speech = re.sub(r"<<<CANVAS:[\s\S]*?<<<END_CANVAS>>>", "", answer_text).strip()
            if clean_speech:
                audio_filename = f"{uuid.uuid4()}.mp3"
                audio_path = os.path.join("static", "audio", audio_filename)
                os.makedirs(os.path.dirname(audio_path), exist_ok=True)
                tts = gTTS(text=clean_speech[:300], lang="hi" if language == "Hindi" else "en")
                tts.save(audio_path)
                audio_url = f"/static/audio/{audio_filename}"
        except Exception:
            audio_url = None
        return {"audio_url": audio_url}

    @staticmethod
    def _route_after_router(state: AgentState) -> str:
        return state.get("route", "general_chat")

    @staticmethod
    def _route_after_tools(state: AgentState) -> str:
        if state.get("tool_handled"):
            return "tts"
        return "document_rag" if state.get("mode") == "document" else "general_chat"

    def _build_graph(self):
        from langgraph.graph import END, START, StateGraph

        builder = StateGraph(AgentState)
        builder.add_node("guardrails", self._guardrails_node)
        builder.add_node("router", self._router_node)
        builder.add_node("mcp_tools", self._mcp_tools_node)
        builder.add_node("document_rag", self._document_rag_node)
        builder.add_node("general_chat", self._general_chat_node)
        builder.add_node("tts", self._tts_node)

        builder.add_edge(START, "guardrails")
        builder.add_edge("guardrails", "router")
        builder.add_conditional_edges(
            "router",
            self._route_after_router,
            {
                "blocked": END,
                "tool": "mcp_tools",
                "document_rag": "document_rag",
                "general_chat": "general_chat",
            },
        )
        builder.add_conditional_edges(
            "mcp_tools",
            self._route_after_tools,
            {
                "tts": "tts",
                "document_rag": "document_rag",
                "general_chat": "general_chat",
            },
        )
        builder.add_edge("document_rag", "tts")
        builder.add_edge("general_chat", "tts")
        builder.add_edge("tts", END)
        return builder.compile()

    def run(
        self,
        question: str,
        chat_history: List[Tuple[str, str]],
        user_id: int,
        language: str = "English",
        namespace: Optional[str] = None,
        custom_instructions: Optional[str] = None,
        mode: str = "natural",
    ) -> Dict[str, Any]:
        result = self.graph.invoke(
            {
                "question": question,
                "chat_history": chat_history,
                "user_id": user_id,
                "language": language,
                "namespace": namespace,
                "custom_instructions": custom_instructions,
                "mode": mode,
            }
        )
        return {
            "answer": result.get("answer", "I'm sorry, I couldn't generate a response."),
            "audio_url": result.get("audio_url"),
        }
