import os
import uuid
import requests
from langchain_groq import ChatGroq
from langchain_core.output_parsers import StrOutputParser
from langchain_core.prompts import ChatPromptTemplate
from langchain.chains import ConversationalRetrievalChain
from langchain_community.vectorstores import FAISS
from langchain.docstore.document import Document
from langchain_huggingface import HuggingFaceEmbeddings
from gtts import gTTS

from db.mongo import save_audio_session_mongo, get_audio_session_mongo
from db.redis_store import cache_audio_session_redis, get_audio_session_redis
from services.guardrails_service import GuardrailsService
from services.storage_service import upload_file_to_supabase


from collections import OrderedDict

class AudioService:
    def __init__(self, api_key: str):
        self.api_key = api_key
        self.llm = ChatGroq(model_name=os.getenv("GROQ_MODEL", "openai/gpt-oss-120b"), groq_api_key=api_key)
        self.embeddings = HuggingFaceEmbeddings(model_name="sentence-transformers/all-MiniLM-L6-v2")
        # In-memory session store bounded to max 100 sessions to prevent memory leaks
        self.sessions: OrderedDict = OrderedDict()
        self.max_sessions: int = 100


    def _transcribe_audio(self, file_bytes: bytes, filename: str) -> dict:
        """Send audio bytes to Groq Whisper API; returns transcript text + timestamped segments."""
        headers = {"Authorization": f"Bearer {self.api_key}"}
        ext = os.path.splitext(filename)[1].lower().lstrip(".")
        mime = f"audio/{ext}" if ext in ["mp3", "wav", "m4a", "ogg", "webm"] else "audio/mpeg"
        data = {
            "model": os.getenv("GROQ_WHISPER_MODEL", "whisper-large-v3-turbo"),
            "response_format": "verbose_json",
        }
        files = {"file": (filename, file_bytes, mime)}
        response = requests.post(
            "https://api.groq.com/openai/v1/audio/transcriptions",
            headers=headers,
            data=data,
            files=files,
            timeout=60,
        )
        if response.status_code != 200:
            raise Exception(f"Groq Whisper API error: {response.text}")
        result = response.json()
        segments = [
            {
                "start": round(s.get("start", 0), 1),
                "end": round(s.get("end", 0), 1),
                "text": s.get("text", "").strip()
            }
            for s in result.get("segments", [])
        ]
        return {"text": result.get("text", "").strip(), "segments": segments}

    def _build_vector_store(self, transcript: str, segments: list = None) -> FAISS:
        """Build FAISS from segments (with timestamps) or fallback to word-chunked transcript."""
        documents = []

        if segments:
            # Group adjacent segments into batches of 5 for richer context
            batch_size = 5
            for i in range(0, len(segments), batch_size):
                batch = segments[i:i + batch_size]
                start = batch[0]['start']
                mins = int(start // 60)
                secs = int(start % 60)
                timestamp = f"[{mins:02d}:{secs:02d}]"
                text = " ".join(s['text'] for s in batch)
                documents.append(Document(page_content=f"{timestamp} {text}"))
        else:
            # Fallback: chunk full transcript by words
            chunk_size = 600
            overlap = 60
            words = transcript.split()
            i = 0
            while i < len(words):
                documents.append(Document(page_content=" ".join(words[i:i + chunk_size])))
                i += chunk_size - overlap

        if not documents:
            documents.append(Document(page_content=transcript.strip() or "(Empty audio transcript)"))
        return FAISS.from_documents(documents, self.embeddings)

    def process_audio(self, file_bytes: bytes, filename: str, language: str = "English", user_id: int = None) -> dict:
        """
        Full pipeline: transcribe → summarize → build vector store → return session.
        Returns: {session_id, transcript, summary, segments}
        """
        transcription = self._transcribe_audio(file_bytes, filename)
        transcript = transcription["text"]
        segments = transcription["segments"]

        summary_prompt = ChatPromptTemplate.from_messages([
            ("system", f"You are a professional content summarizer. Create a comprehensive, well-structured summary in {language}. Include key points, main topics, and important details."),
            ("human", "Please summarize this audio transcript:\n\n{transcript}")
        ])
        summary_chain = summary_prompt | self.llm | StrOutputParser()
        summary = summary_chain.invoke({"transcript": transcript})

        vector_store = self._build_vector_store(transcript, segments)
        session_id = str(uuid.uuid4())

        # LRU eviction if max capacity reached
        if len(self.sessions) >= self.max_sessions:
            self.sessions.popitem(last=False)

        self.sessions[session_id] = {
            "user_id": user_id,
            "transcript": transcript,
            "vector_store": vector_store,
            "filename": filename
        }

        payload = {
            "session_id": session_id,
            "user_id": user_id,
            "filename": filename,
            "transcript": transcript,
            "segments": segments,
            "summary": summary,
        }
        try:
            cache_audio_session_redis(session_id, payload)
        except Exception:
            pass
        try:
            save_audio_session_mongo(session_id, filename, transcript, segments, summary, user_id=user_id)
        except Exception:
            pass

        return {"session_id": session_id, "transcript": transcript, "summary": summary, "segments": segments}


    def chat(self, session_id: str, question: str, chat_history: list, language: str = "English", user_id: int = None) -> dict:
        """Chat with the audio content using RAG (stateless: recovers from Redis/MongoDB on miss, enforces ownership)."""
        is_safe, err_msg = GuardrailsService.validate_input(question)
        if not is_safe:
            return {"answer": f"🛡️ **Query Vault Guardrails Alert:** {err_msg}", "audio_url": None}
        safe_question = GuardrailsService.mask_pii(question)

        if session_id not in self.sessions:
            recovered = get_audio_session_redis(session_id)
            if not recovered:
                recovered = get_audio_session_mongo(session_id)
                if recovered:
                    try:
                        cache_audio_session_redis(session_id, recovered)
                    except Exception:
                        pass
            if not recovered:
                return {"answer": "Session expired. Please re-upload the audio file.", "audio_url": None}
            owner_id = recovered.get("user_id")
            if user_id is not None and owner_id is not None and owner_id != user_id:
                return {"answer": "Access denied: audio session belongs to another user.", "audio_url": None}
            rebuilt_vs = self._build_vector_store(
                recovered.get("transcript", ""),
                recovered.get("segments") or [],
            )
            if len(self.sessions) >= self.max_sessions:
                self.sessions.popitem(last=False)
            self.sessions[session_id] = {
                "user_id": owner_id,
                "transcript": recovered.get("transcript", ""),
                "vector_store": rebuilt_vs,
                "filename": recovered.get("filename", "audio"),
            }
        else:
            owner_id = self.sessions[session_id].get("user_id")
            if user_id is not None and owner_id is not None and owner_id != user_id:
                return {"answer": "Access denied: audio session belongs to another user.", "audio_url": None}

        system_prompt = f"You are a professional AI Assistant. Reply in {language} and always reference timestamps if mentioned."
        if language == "Hindi":
            system_prompt = "आप एक पेशेवर एआई सहायक हैं। कृपया हिंदी में उत्तर दें।"

        vector_store = self.sessions[session_id]["vector_store"]
        template = f"""{system_prompt}
Answer questions based on the audio transcript context below.
Context: {{context}}
Question: {{question}}
"""
        prompt = ChatPromptTemplate.from_template(template)
        chain = ConversationalRetrievalChain.from_llm(
            llm=self.llm,
            retriever=vector_store.as_retriever(search_kwargs={"k": 6}),
            combine_docs_chain_kwargs={"prompt": prompt}
        )
        history = [tuple(msg) for msg in chat_history]
        response = chain.invoke({"question": safe_question, "chat_history": history})
        answer_text = GuardrailsService.sanitize_output(response["answer"])

        # TTS (non-fatal if gTTS fails)
        audio_url = None
        try:
            audio_filename = f"audio_{uuid.uuid4()}.mp3"
            audio_path = os.path.join("static", "audio", audio_filename)
            os.makedirs(os.path.dirname(audio_path), exist_ok=True)
            tts_lang = "hi" if language == "Hindi" else "en"
            clean_tts = answer_text.replace("*", "").replace("#", "").replace("`", "")[:1200]
            if clean_tts.strip():
                gTTS(text=clean_tts, lang=tts_lang).save(audio_path)
                cloud_audio_url = upload_file_to_supabase(audio_path, "audio", audio_filename, "audio/mpeg")
                audio_url = cloud_audio_url or f"/static/audio/{audio_filename}"
        except Exception as tts_exc:
            print(f"Audio TTS warning: {tts_exc}")

        return {"answer": answer_text, "audio_url": audio_url}
