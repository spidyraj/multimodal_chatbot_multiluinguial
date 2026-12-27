import os
import re
from typing import List, Any, Optional
from pinecone import Pinecone, ServerlessSpec
from langchain_huggingface import HuggingFaceEmbeddings
from langchain_pinecone import PineconeVectorStore
from langchain_groq import ChatGroq
from langchain.chains import ConversationalRetrievalChain
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_text_splitters import RecursiveCharacterTextSplitter
import docx
from gtts import gTTS
import uuid
from PyPDF2 import PdfReader
import requests
from services.guardrails_service import GuardrailsService
from services.tool_dispatcher import ToolDispatcher


class RAGService:

    def __init__(self, groq_api_key: str, pinecone_api_key: str, index_name: str = "queryvault"):
        self.pc = Pinecone(api_key=pinecone_api_key)
        self.index_name = index_name
        self.embeddings = HuggingFaceEmbeddings(model_name="all-MiniLM-L6-v2")
        self.llm = ChatGroq(model_name=os.getenv("GROQ_MODEL", "openai/gpt-oss-120b"), groq_api_key=groq_api_key)
        self.tool_dispatcher = ToolDispatcher(groq_api_key=groq_api_key)
        self.orchestrator = None
        try:
            from services.langgraph_orchestrator import LangGraphOrchestrator
            self.orchestrator = LangGraphOrchestrator(
                llm=self.llm,
                embeddings=self.embeddings,
                index_name=index_name,
            )
        except Exception as e:
            print(f"LangGraph orchestrator unavailable, using standard pipeline: {e}")

        # Ensure index exists
        active_indexes = [idx.name for idx in self.pc.list_indexes()]
        if self.index_name not in active_indexes:
            self.pc.create_index(
                name=self.index_name,
                dimension=384,  # all-MiniLM-L6-v2 dimension
                metric="cosine",
                spec=ServerlessSpec(cloud="aws", region="us-east-1")
            )

        self.index = self.pc.Index(self.index_name)


    def process_files(self, files: List[Any], user_id: int, mode: str = "replace", namespace: str = None) -> str:
        """
        Process and index uploaded files.
        mode="replace" — wipes the target namespace before indexing.
        mode="add"     — appends new content alongside existing vectors.
        """
        target_namespace = namespace or f"user_{user_id}"

        # If replacing, delete all existing vectors for this namespace
        if mode == "replace":
            try:
                self.index.delete(delete_all=True, namespace=target_namespace)
            except Exception as e:
                print(f"Namespace delete warning (safe to ignore if empty): {e}")

        ALLOWED_EXTENSIONS = {
            ".pdf", ".docx", ".doc", ".txt", ".md",
            ".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tiff",
        }
        MAX_FILE_SIZE = 25 * 1024 * 1024  # 25 MB

        import tempfile
        from services.mcp_client import call_mcp_tool

        text = ""
        for file in files:
            safe_filename = os.path.basename(file.filename)
            file_extension = os.path.splitext(safe_filename)[1].lower()

            if file_extension not in ALLOWED_EXTENSIONS and file_extension not in [".mp3", ".wav", ".m4a"]:
                raise Exception(f"File '{safe_filename}' has unsupported extension. Allowed: PDF, DOCX, TXT, MD, Images (PNG/JPG/WEBP), MP3, WAV, M4A")

            # Check file size if available
            try:
                file.file.seek(0, os.SEEK_END)
                size = file.file.tell()
                file.file.seek(0)
                if size > MAX_FILE_SIZE:
                    raise Exception(f"File '{safe_filename}' exceeds the maximum allowed size of 25MB.")
            except Exception as e:
                if "exceeds the maximum" in str(e):
                    raise
                file.file.seek(0)

            if file_extension == ".pdf":
                file_bytes = file.file.read()
                from io import BytesIO
                pdf_reader = PdfReader(BytesIO(file_bytes))
                pdf_text = ""
                for page in pdf_reader.pages:
                    pdf_text += (page.extract_text() or "") + "\n"
                if len(pdf_text.strip()) < 40:
                    with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
                        tmp.write(file_bytes)
                        tmp_path = tmp.name
                    try:
                        ocr_res = call_mcp_tool("ocr_document", {"file_path": tmp_path})
                        ocr_txt = (ocr_res or {}).get("extracted_text", "")
                        if ocr_txt and ocr_txt != "(No readable text detected by OCR.)":
                            pdf_text = ocr_txt
                    finally:
                        if os.path.exists(tmp_path):
                            os.remove(tmp_path)
                text += pdf_text + "\n"
            elif file_extension in {".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tiff"}:
                file_bytes = file.file.read()
                with tempfile.NamedTemporaryFile(delete=False, suffix=file_extension) as tmp:
                    tmp.write(file_bytes)
                    tmp_path = tmp.name
                try:
                    ocr_res = call_mcp_tool("ocr_document", {"file_path": tmp_path})
                    ocr_txt = (ocr_res or {}).get("extracted_text", "")
                    if ocr_txt and ocr_txt != "(No readable text detected by OCR.)":
                        text += ocr_txt + "\n"
                finally:
                    if os.path.exists(tmp_path):
                        os.remove(tmp_path)
            elif file_extension == ".docx":
                file_bytes = file.file.read()
                from io import BytesIO
                doc = docx.Document(BytesIO(file_bytes))
                doc_text = "\n".join(para.text for para in doc.paragraphs if para.text.strip())
                if len(doc_text.strip()) < 40:
                    with tempfile.NamedTemporaryFile(delete=False, suffix=".docx") as tmp:
                        tmp.write(file_bytes)
                        tmp_path = tmp.name
                    try:
                        ocr_res = call_mcp_tool("ocr_document", {"file_path": tmp_path})
                        ocr_txt = (ocr_res or {}).get("extracted_text", "")
                        if ocr_txt and ocr_txt != "(No readable text detected by OCR.)":
                            doc_text = ocr_txt
                    finally:
                        if os.path.exists(tmp_path):
                            os.remove(tmp_path)
                text += doc_text + "\n"
            elif file_extension in [".mp3", ".wav", ".m4a"]:
                file.file.seek(0)
                headers = {"Authorization": f"Bearer {os.getenv('GROQ_API_KEY')}"}
                data = {"model": "whisper-large-v3", "response_format": "text"}
                files_payload = {"file": (safe_filename, file.file, f"audio/{file_extension[1:]}")}
                response = requests.post(
                    "https://api.groq.com/openai/v1/audio/transcriptions",
                    headers=headers, data=data, files=files_payload
                )
                if response.status_code == 200:
                    text += response.text + "\n"
                else:
                    raise Exception(f"Failed to transcribe audio {safe_filename}: {response.text}")
            else:
                # Text or markdown
                try:
                    content = file.file.read()
                    text += content.decode("utf-8") + "\n"
                except UnicodeDecodeError:
                    text += content.decode("latin-1", errors="replace") + "\n"

        if not text.strip():
            raise Exception("No readable text found in uploaded files.")

        text_splitter = RecursiveCharacterTextSplitter(chunk_size=1000, chunk_overlap=100)
        chunks = text_splitter.split_text(text)

        PineconeVectorStore.from_texts(
            chunks,
            self.embeddings,
            index_name=self.index_name,
            namespace=target_namespace
        )
        return f"Documents {'replaced' if mode == 'replace' else 'added'} successfully ({len(chunks)} chunks indexed)"

    def get_response(

        self,
        question: str,
        chat_history: List[tuple],
        user_id: int,
        language: str = "English",
        namespace: str = None,
        custom_instructions: str = None,
        mode: str = "natural",
        approval_mode: str = "auto",
        attachment_paths: Optional[List[str]] = None,
    ):
        if self.orchestrator is not None:
            return self.orchestrator.run(
                question=question,
                chat_history=chat_history,
                user_id=user_id,
                language=language,
                namespace=namespace,
                custom_instructions=custom_instructions,
                mode=mode,
                approval_mode=approval_mode,
                attachment_paths=attachment_paths,
            )

        # Fallback linear pipeline if LangGraph is not installed
        # 1. AI Cyber Security Guardrails Check
        is_safe, error_msg = GuardrailsService.validate_input(question)
        if not is_safe:
            return {
                "answer": f"🛡️ **Query Vault Guardrails Alert:** Request blocked by security policy.\n\n*Reason:* {error_msg}",
                "audio_url": None
            }

        # 2. PII Masking
        safe_question = GuardrailsService.mask_pii(question)

        # 3. Intelligent Tool Selection & Execution
        # If user requests PDF, Excel, Docx, or Code execution, execute the tool immediately
        handled_by_tool, tool_result = self.tool_dispatcher.route_and_execute(safe_question, language)
        if handled_by_tool and tool_result:
            answer_text = tool_result["answer"]
            audio_url = None
            try:
                audio_filename = f"{uuid.uuid4()}.mp3"
                audio_path = os.path.join("static", "audio", audio_filename)
                os.makedirs(os.path.dirname(audio_path), exist_ok=True)
                clean_speech = re.sub(r"<<<CANVAS:[\s\S]*?<<<END_CANVAS>>>", "", answer_text).strip()
                if clean_speech:
                    tts = gTTS(text=clean_speech[:300], lang="hi" if language == "Hindi" else "en")
                    tts.save(audio_path)
                    audio_url = f"/static/audio/{audio_filename}"
            except Exception:
                audio_url = None

            return {
                "answer": answer_text,
                "audio_url": audio_url
            }

        target_namespace = namespace or f"user_{user_id}"

        # ─── MODE 1: STRICT DOCUMENT CHAT ──────────────────────────
        # ONLY answers from document context; if not in document, states so clearly
        if mode == "document":
            answer_text = ""
            try:
                vectorstore = PineconeVectorStore.from_existing_index(
                    index_name=self.index_name,
                    embedding=self.embeddings,
                    namespace=target_namespace
                )
                docs = vectorstore.similarity_search(safe_question, k=4)
                if not docs:
                    answer_text = "This information is not present in the uploaded documents. Please upload or index relevant documents first."
                else:
                    doc_context = "\n\n".join([f"[Excerpt {i+1}]: {d.page_content}" for i, d in enumerate(docs)])
                    strict_prompt = ChatPromptTemplate.from_messages([
                        ("system", (
                            f"You are a strict Document Assistant. Reply in {language}.\n"
                            "STRICT GROUNDING RULE: Answer the user's question ONLY and ENTIRELY based on the provided Document Context below.\n"
                            "If the answer cannot be found directly in the Document Context, you MUST respond exactly:\n"
                            "'This information is not present in the uploaded documents.'\n"
                            "Do NOT guess, hypothesize, or use outside general knowledge.\n\n"
                            f"Document Context:\n{doc_context}"
                        )),
                        ("human", "{question}")
                    ])
                    chain = strict_prompt | self.llm | StrOutputParser()
                    answer_text = chain.invoke({"question": safe_question})
            except Exception as e:
                print(f"Strict Document RAG error: {e}")
                answer_text = "This information is not present in the uploaded documents."

        # ─── MODE 2: NATURAL CHAT (New Chat open conversational AI) ─
        else:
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

            full_instructions = base_prompt + canvas_instruction
            if custom_instructions and custom_instructions.strip():
                system_prompt = f"{full_instructions}\n\nProject Specific Custom Instructions:\n{custom_instructions.strip()}"
            else:
                system_prompt = full_instructions

            # Build natural conversation history prompt
            messages_payload = [("system", system_prompt)]
            for user_turn, bot_turn in (chat_history or [])[-6:]:
                if user_turn: messages_payload.append(("human", user_turn))
                if bot_turn: messages_payload.append(("ai", bot_turn))
            messages_payload.append(("human", "{question}"))

            gen_prompt = ChatPromptTemplate.from_messages(messages_payload)
            gen_chain = gen_prompt | self.llm | StrOutputParser()
            answer_text = gen_chain.invoke({"question": safe_question})

        if not answer_text:
            answer_text = "I'm sorry, I couldn't generate a response."
        answer_text = GuardrailsService.sanitize_output(answer_text)

        # Generate TTS Audio
        audio_filename = f"{uuid.uuid4()}.mp3"
        audio_path = os.path.join("static", "audio", audio_filename)
        os.makedirs(os.path.dirname(audio_path), exist_ok=True)
        tts = gTTS(text=answer_text, lang="hi" if language == "Hindi" else "en")
        tts.save(audio_path)

        return {
            "answer": answer_text,
            "audio_url": f"/static/audio/{audio_filename}"
        }
