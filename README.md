<div align="center">

# ⚡ QUERY VAULT 2.0
### Enterprise Multimodal Intelligence, Guardrailed RAG & Interactive Canvas Platform

[![FastAPI](https://img.shields.io/badge/Backend-FastAPI_0.110+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![Next.js](https://img.shields.io/badge/Frontend-Next.js_14-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org)
[![Groq](https://img.shields.io/badge/Inference-Groq_LLaMA_3.3_70B-F05A28?style=for-the-badge)](https://groq.com)
[![Pinecone](https://img.shields.io/badge/Vector_DB-Pinecone_Serverless-000000?style=for-the-badge&logo=pinecone&logoColor=white)](https://pinecone.io)
[![LangGraph](https://img.shields.io/badge/Orchestration-LangGraph-1C3C3C?style=for-the-badge)](https://langchain-ai.github.io/langgraph/)
[![MCP](https://img.shields.io/badge/Protocol-MCP_2.x-6366F1?style=for-the-badge)](https://modelcontextprotocol.io)
[![Cybersecurity](https://img.shields.io/badge/Security-OWASP_Hardened-10B981?style=for-the-badge&logo=shield&logoColor=white)](#-cyber-security--ai-guardrails)
[![License](https://img.shields.io/badge/License-MIT-blue?style=for-the-badge)](LICENSE)

<p align="center">
  <b>Dual-Engine Vector Retrieval • Whisper Audio Speech-to-Text • LangGraph + Reusable MCP Server • iLovePDF-Style Utility Suite • Universal Sandboxed File Attachments • Interactive Canvas • Studio Default &amp; Minecraft Pixel Themes with 3D Mascot</b>
</p>

[🌐 Live Application](https://multimodal-chatbot-multiluinguial.vercel.app/) • [📖 System Architecture](#-system-architecture) • [🕸️ LangGraph & MCP](#-langgraph-orchestration--reusable-mcp-server) • [🛡️ Cyber Security](#-cyber-security--ai-guardrails) • [🛠️ Tool Suite](#-automated-tool-calling--free-generation-suite) • [🎨 Theme Motion Engine](#-quad-theme-morphing--3d-voxel-motion)

---

</div>

## 📑 Table of Contents
- [Executive Overview](#-executive-overview)
- [System Architecture & Flow Graphs](#-system-architecture)
- [Cyber Security & AI Guardrails](#-cyber-security--ai-guardrails)
- [Automated Tool Calling & Free Generation Suite](#-automated-tool-calling--free-generation-suite)
- [LangGraph Orchestration & Reusable MCP Server](#-langgraph-orchestration--reusable-mcp-server)
- [Interactive Canvas Workspace](#-interactive-canvas-workspace)
- [Dual-RAG Intelligence Pipelines](#-dual-rag-intelligence-pipelines)
- [Quad-Theme Morphing & 3D Voxel Motion](#-quad-theme-morphing--3d-voxel-motion)
- [36-Glyph Project Workspaces](#-36-glyph-project-workspaces)
- [API Reference Specifications](#-api-reference-specifications)
- [Environment Configuration & Deployment](#-environment-configuration--deployment)
- [Industrial Standards & Clean Code Architecture](#-industrial-standards--clean-code-architecture)

---

## 🌟 Executive Overview

**Query Vault 2.0** is an enterprise-grade, multimodal AI platform designed for high-concurrency neural knowledge extraction, live speech-to-text intelligence, sandboxed computation, and programmatic document synthesis. Built with a decoupled **modular micro-component frontend** in Next.js 14 and an **asynchronous FastAPI backend**, it combines state-of-the-art LLMs (Groq LLaMA 3.3-70B) with strict defense-in-depth security guardrails and free open-source file generation tools.

---

## 🏛️ System Architecture

### 📊 End-to-End Enterprise Flowchart
```mermaid
flowchart TB
    subgraph Client_Layer ["Client Layer (Next.js 14 App Router)"]
        UI["🖥️ Responsive UI + Session TTL Persistence"]
        ThemeEng["🎨 Dual-Theme Engine (Studio Default / Minecraft + Sounds & Tic-Tac-Toe)"]
        Motion["🧱 Ambient Background Motion & 3D Baby-Genie Mascot"]
        CanvasUI["📋 Interactive Canvas, File Previews & Live Sandbox"]
        UtilityUI["🛠️ iLovePDF-Style Utility Studio & Skills Builder"]
        SidebarUI["📁 36-Glyph Projects & Modular Sidebar"]
    end

    subgraph Security_Perimeter ["Security Perimeter (OWASP Guardrails)"]
        WAF["🛡️ OWASP Security Headers (nosniff, DENY, XSS)"]
        CORS["🔒 Strict Origin CORS Control"]
        AuthMid["🔑 JWT Bearer Authentication"]
        InputSan["🧹 PII Masker & Prompt Injection Detector"]
    end

    subgraph API_Gateway ["FastAPI Asynchronous Gateway"]
        AuthRouter["/auth — User Registration & Login"]
        DocsRouter["/docs & /upload — Vector RAG Pipeline"]
        AudioRouter["/audio — Whisper Transcription & Speech RAG"]
        ConvRouter["/conversations — Chat History & Pinning"]
        ProjRouter["/projects — 36-Glyph Project Workspaces"]
        ToolsRouter["/tools — PDF, Excel, Docx & Code Execution"]
    end

    subgraph Intelligence_Core ["Multimodal Intelligence Core"]
        ToolRouter["🧠 LangGraph StateGraph & MCP Client"]
        LLM["⚡ Groq LLaMA 3.3-70B Versatile"]
        Whisper["🎙️ Groq Whisper Large-v3 Verbose"]
        Embeddings["🧬 HuggingFace all-MiniLM-L6-v2 (384-dim)"]
        TTS["🔊 Neural Speech Synthesis (gTTS)"]
    end

    subgraph Tool_Engines ["Standalone MCP SERVER (MCP SERVER/)"]
        ChartGen["📈 Styled Chart Generator (Matplotlib)"]
        PySandbox["💻 Sandboxed Subprocess Python Runner (Clamped 10s)"]
        ReportLab["📄 Free PDF/PPTX/DOCX/Excel Suite (ReportLab, PyMuPDF, OpenPyXL, python-docx)"]
        PdfUtility["🛠️ Utility Suite (Merge, Split, Compress, Security, Image & Data/ZIP)"]
        WebTools["🌐 Live Web Search (DDGS) & Email/Text Utilities"]
    end

    subgraph Storage_Layer ["Storage & Vector Persistence"]
        Postgres[(🗄️ PostgreSQL via SQLAlchemy)]
        Pinecone[(🌲 Pinecone Serverless Namespaces)]
        FAISS[(⚡ In-Memory FAISS Temporal Store)]
        StaticStore[(📁 Static Artifacts & Generated Media)]
    end

    Client_Layer --> Security_Perimeter
    Security_Perimeter --> API_Gateway
    API_Gateway --> Intelligence_Core
    Intelligence_Core --> Tool_Engines
    Intelligence_Core --> Storage_Layer
    Tool_Engines --> StaticStore
```

### 💬 Sequence Diagram: Prompt Processing & Automatic Tool Dispatch
```mermaid
sequenceDiagram
    autonumber
    actor User as 👤 User
    participant FE as 🖥️ Next.js Client
    participant GW as 🛡️ Security Gateway
    participant Guard as 🛡️ Guardrails Service
    participant TD as 🧠 Tool Dispatcher
    participant Tool as ⚙️ Tool Engine (PDF/Excel/Code)
    participant RAG as 🌲 Pinecone Vector DB
    participant LLM as ⚡ Groq LLaMA 3.3

    User->>FE: Submits Query ("Generate sales Excel sheet" OR "Run calculation")
    FE->>GW: POST /chat (with Bearer JWT)
    GW->>Guard: Input Sanitization & Threat Analysis
    
    alt Prompt Injection / Dangerous Command Detected
        Guard-->>FE: 400 Blocked: Security Policy Violation
    else Safe Request Verified
        Guard->>Guard: Mask Sensitive PII (Emails, Keys, Numbers)
        Guard->>TD: Evaluate Intent for Automated Tools
        
        alt Requires Tool Execution
            TD->>Tool: Execute Sandboxed Code OR Generate File
            Tool-->>TD: Binary Output / Terminal Stream
            TD->>FE: Formatted Answer + Canvas Block + Download URL
        else Conversational or Document Retrieval
            TD->>RAG: Similarity Search in User/Project Namespace
            RAG-->>LLM: Context Chunks + Chat History
            LLM-->>FE: Streamed Multilingual Response + Speech Synthesis
        end
    end

    opt Has Canvas Artifact
        FE->>FE: Mounts Slide-Out Canvas Panel for Live Editing & Export
    end
```

---

## 🛡️ Cyber Security & AI Guardrails

Query Vault 2.0 incorporates enterprise defense-in-depth principles:

### 1. OWASP Security Middleware
- **`X-Content-Type-Options: nosniff`**: Prevents MIME-type sniffing vulnerabilities.
- **`X-Frame-Options: DENY`**: Protects against clickjacking attacks.
- **`X-XSS-Protection: 1; mode=block`**: Prevents reflected cross-site scripting.
- **`Referrer-Policy: strict-origin-when-cross-origin`**: Protects referrer leakages.

### 2. Multi-Tenant Vector Namespace Isolation
```
Pinecone Database Index: "queryvault"
 ├── namespace: "user_{user_id}"       <-- Isolated user personal documents
 └── namespace: "project_{project_id}"  <-- Isolated project team documents
```
- Queries strictly pass `target_namespace`, eliminating cross-tenant data bleed.

### 3. AI Safety & Injection Guardrails
- **Prompt Injection Defense**: Evaluates inputs against heuristics (`ignore previous instructions`, `DAN mode`, `override system rules`).
- **Destructive Command Filtering**: Blocks dangerous shell and system deletion patterns (`rm -rf`, `mkfs`, `format c:`, reverse shells).
- **Automated PII Masking**: Automatically redacts API keys, credit card numbers, phone numbers, and emails before transmitting to external LLM providers.
- **IDOR Protection**: All database queries enforce strict ownership verification (`user_id == current_user.id`).
- **File Upload Whitelisting**: Strict extension inspection (`.pdf`, `.docx`, `.txt`, `.mp3`, `.wav`, `.m4a`) and hard size clamping (25MB for docs, 50MB for audio) to prevent Denial of Service (DoS) memory exhaustion.

---

## 🛠️ Automated Tool Calling & Free Generation Suite

The **LangGraph Orchestrator** automatically routes user intent to the appropriate **MCP SERVER** tool or RAG pipeline:

| Tool | Trigger | Backend Engine | Output | Cost |
| :--- | :--- | :--- | :--- | :--- |
| **Chart / Graph Generator** | *"Plot a bar/line/pie chart..."* | Matplotlib (`STYLE_RULES.md`) | Publication-grade PNG charts with light/dark themes & curated palettes | **100% Free** |
| **PDF Generator** | *"Create a PDF report..."* | ReportLab 5.0 | High-resolution formatted PDF with headings, bullets & tables | **100% Free** |
| **Excel Generator** | *"Build an Excel sheet..."* | OpenPyXL 3.1 | Formatted `.xlsx` workbook with frozen headers, auto-widths & optional native charts | **100% Free** |
| **Word Generator** | *"Generate a Word doc..."* | python-docx | Clean `.docx` with headings, bullet structures & tables | **100% Free** |
| **Code Runner** | *"Run this Python script..."* | Sandboxed Subprocess | Live stdout/stderr output, runtime in ms, exit codes | **100% Free** |
| **Vector RAG** | *"According to my docs..."* | Pinecone / FAISS | Semantic similarity grounded retrieval | Serverless |

### Sandboxed Subprocess Code Execution
```python
# Disallowed libraries are intercepted before execution:
FORBIDDEN = ["os", "subprocess", "sys", "shutil", "socket", "ctypes"]
# Subprocess runs with clamped 5-10s timeout, non-interactive shell, and isolated memory.
```

---

## 📋 Interactive Canvas Workspace

Inspired by modern AI artifact workspaces (Claude Artifacts & OpenAI Canvas):
- **Live Slide-Out Drawer**: Appears on the right side of the screen when code, spreadsheets, or documents are generated.
- **In-Browser Code Execution**: Edit Python code live in the editor and click **▶ Run Code** to see real-time terminal output.
- **1-Click Export**: Convert any Canvas artifact into a downloadable **PDF** or **Excel (.xlsx)** spreadsheet with a single click.
- **Structured Syntax**: Handled through standardized canvas tags:
  ```markdown
  <<<CANVAS:type="code" title="Data Analysis" language="python">>>
  import math
  print("Pi squared:", math.pi ** 2)
  <<<END_CANVAS>>>
  ```

---

## 🔄 Dual-RAG Intelligence Pipelines

```mermaid
graph LR
    subgraph Doc_RAG ["📄 Pipeline 1: Persistent Document Vector RAG"]
        D1[PDF/DOCX/TXT] --> D2[Text Extraction]
        D2 --> D3[1000-char Chunks + 100-overlap]
        D3 --> D4[all-MiniLM-L6-v2 Embeddings]
        D4 --> D5[(Pinecone Serverless Namespace)]
    end

    subgraph Audio_RAG ["🎙️ Pipeline 2: Temporal Audio Whisper RAG"]
        A1[MP3/WAV/M4A/OGG] --> A2[Groq Whisper-large-v3]
        A2 --> A3[Verbose JSON Timestamping]
        A3 --> A4[5-Segment Temporal Windowing]
        A4 --> A5[(In-Memory FAISS Vector Store)]
    end
```

---

## 🎨 Dual-Theme Morphing, Ambient Motion &amp; Minecraft Arcade

Query Vault features 2 refined visual modes switchable with 1 click from the header:

### 1. ✨ Studio Default
- Clean, high-contrast production workspace with subtle drifting ambient background shapes (`VoxelMotionEffect`), a Three.js Baby-Genie 3D mascot (`AssistantMascot3D`), and a distraction-free chat experience.
- Full chat productivity controls: **Message Queueing**, **Stop &amp; Retry**, **Inline Question Edit**, **Thumbs Up/Down Feedback**, **Prev/Next Response Navigator**, **Universal Sandboxed File Attachments**, and **2-hour `sessionStorage` TTL persistence** across refreshes.

### 2. 🧱 Minecraft / 8-Bit Pixel Mode
- **Authentic Minecraft GUI**: 0px sharp corners, beveled stone inventory slots, drifting 8-bit pixel sprites in the background, and synthesized Web Audio game click/XP sound packs (`Classic Block`, `Retro 8-Bit`, `XP Orb`, `Muted`).
- **Minecraft Tic-Tac-Toe**: Built-in Pickaxe vs Creeper Bot (or 2-Player) mini-game with winning strike-through cut line, score tracker, and game audio.

---

## 👥 36-Glyph Project Workspaces

Organize conversations into isolated project environments:
- **36 Unique SVG Faces**: Robot, Brain, Rocket, Atom, Flame, Diamond, Lock, and more.
- **8 Dynamic Animations**: `pulse`, `spin`, `bounce`, `float`, `wave`, `shake`, `ping`, `heartbeat`.
- **Auto-Face Selector**: Guarantees sequential unique face assignment across up to 500 projects without duplicates.
- **Isolated Memory**: Each project possesses its own isolated Pinecone namespace (`project_{id}`) and custom system instructions.

---

## 🕸️ LangGraph Orchestration & Reusable MCP Server

Query Vault 2.0 separates its AI workflow orchestration (**LangGraph** in `backend/`) from its reusable tool execution layer (**Model Context Protocol Server** in `MCP SERVER/`).

### 🔁 LangGraph + MCP Execution Flow

```mermaid
flowchart LR
    Start([User Query]) --> Guardrails["🛡️ guardrails_node<br/>(Prompt Injection + PII Masking)"]
    Guardrails --> Router{"🔀 router_node<br/>(Intent & Mode Check)"}

    Router -->|"blocked"| EndBlocked([Return Security Alert])
    Router -->|"tool keywords"| MCPNode["🔌 mcp_tools_node<br/>(LLM JSON Classifier)"]
    Router -->|"mode == document"| DocRAG["📚 document_rag_node<br/>(Pinecone Strict Grounding)"]
    Router -->|"general chat"| GenChat["💬 general_chat_node<br/>(Conversational + Canvas)"]

    MCPNode -->|"calls MCP tool"| MCPClient["📡 mcp_client.py<br/>(MCP stdio / local fallback)"]
    MCPClient <-->|"MCP Protocol"| MCPServer["🧰 MCP SERVER/server.py<br/>(FastMCP / MCPServer 2.x)"]

    MCPNode -->|"tool == none"| DocRAG
    MCPNode -->|"tool == none"| GenChat
    MCPNode -->|"tool handled"| TTS["🔊 tts_node (gTTS)"]
    DocRAG --> TTS
    GenChat --> TTS
    TTS --> EndDone([Return Answer + Audio + Artifact URL])
```

### 🧰 Standalone MCP Server (`MCP SERVER/`)

Located in `MCP SERVER/`, this server is **completely decoupled** from `backend/` so any MCP-compatible application (Query Vault backend, Claude Desktop, Cursor, Antigravity, or external LangGraph agents) can reuse the exact same tools.

| Type | Name | Description |
| :--- | :--- | :--- |
| **Tool** | `generate_chart` | Renders publication-grade PNG charts (`bar`, `horizontal_bar`, `stacked_bar`, `line`, `area`, `scatter`, `pie`, `donut`, `histogram`, `radar`) using `matplotlib` following `STYLE_RULES.md`. |
| **Tool** | `generate_pdf` / `generate_docx` / `generate_excel` / `generate_pptx` | Compiles styled PDF, Word, multi-sheet Excel (with native charts), and PowerPoint decks 100% free. |
| **Tool** | `sandbox_execute` / `execute_python` | Runs Python snippets in an isolated `-I` subprocess (`1–10s` timeout; blocks `os`, `subprocess`, `sys`, `socket`, `eval`, `exec`, etc.). |
| **Tool** | `web_search` / `write_email` / `analyze_csv` / `format_json` / `analyze_text` | Free DuckDuckGo web search with clickable source links, structured email drafting, and data/text utilities. |
| **Tool** | **PDF Organize &amp; Edit** | `merge_pdfs`, `split_pdf`, `extract_pdf_pages`, `remove_pdf_pages`, `rotate_pdf`, `watermark_pdf`, `add_page_numbers_pdf`. |
| **Tool** | **PDF Security** | `protect_pdf` (password lock), `unlock_pdf`, `redact_pdf` (keywords, emails, phone numbers). |
| **Tool** | **Compression &amp; Resize** | `compress_pdf`, `compress_image` (pixel resize + min 30% quality floor), `resize_image`, `compress_docx`. |
| **Tool** | **Image &amp; File Conversions** | `pdf_to_images`, `images_to_pdf`, `pdf_to_docx`, `docx_to_pdf`, `docx_to_images`, `office_to_pdf`, `convert_image`, `crop_rotate_image`, `watermark_image`. |
| **Tool** | **Data &amp; Archives** | `csv_to_excel`, `excel_to_csv`, `json_to_excel`, `excel_to_json`, `create_zip`, `extract_zip`. |
| **Resource** | `mcp://query-vault/style-rules` | Serves [MCP SERVER/STYLE_RULES.md](MCP%20SERVER/STYLE_RULES.md) to any connected client/LLM. |
| **Prompt** | `chart_and_report_guidelines` | Injects the chart, document, and sandbox style rules into an agent prompt. |

### 🎨 Graph & Style Rules (`MCP SERVER/STYLE_RULES.md`)
- **Chart Selection**: `bar` for categories, `horizontal_bar` for long labels/rankings, `line`/`area` for time series, `scatter` for correlations, `pie` capped at 6 slices (tail grouped into `"Other"`).
- **Themes & Palettes**: Supports `light` and `dark` themes, plus `indigo`, `emerald`, `warm`, and colorblind-safe `categorical` palettes.
- **Typography & Layout**: Clean top/right spine removal, subtle dashed gridlines (`alpha=0.28`), auto-rotated dense x-labels, `10x6` aspect ratio, `100–300` DPI (default `200`).

### 🔌 Connecting External Applications
- **Stdio Transport** (local clients & Query Vault backend):
  `MCP_GENERATED_DIR` controls where artifacts are saved (the backend sets it to `backend/static/generated`).
  ```json
  {
    "mcpServers": {
      "query-vault-tools": {
        "command": "C:\\Users\\Divyanshu\\Downloads\\multimodal_chatbot_multiluinguial\\MCP SERVER\\.venv\\Scripts\\python.exe",
        "args": ["C:\\Users\\Divyanshu\\Downloads\\multimodal_chatbot_multiluinguial\\MCP SERVER\\server.py"]
      }
    }
  }
  ```
- **Streamable HTTP Transport** (shared/remote apps):
  ```powershell
  .\.venv\Scripts\python.exe server.py --transport streamable-http --host 127.0.0.1 --port 8001
  ```

---

## 📡 API Reference Specifications

### Authentication
- `POST /auth/register` — Register a new account with email validation & bcrypt hash.
- `POST /auth/login` — Authenticate and receive a JWT Bearer token.

### Documents & RAG
- `POST /upload` (and `/docs/upload`) — Upload files for neural vector indexing (PDF, DOCX, TXT).
- `POST /chat` (and `/docs/chat`) — Multilingual RAG conversational inference.

### Whisper Audio
- `POST /audio/transcribe` (and `/audio/upload`) — Transcribe audio recording with word-level timestamps.
- `POST /audio/chat` — Temporal timestamp-aware audio conversational RAG.

### AI Tools & Free Generation (MCP + LangGraph)
- **Standalone Reusable MCP Server (`MCP SERVER/server.py`)**: Exposes `generate_chart`, `generate_pdf`, `generate_excel`, `generate_docx`, and `execute_python`, plus `mcp://query-vault/style-rules` resource and `chart_and_report_guidelines` prompt (see [MCP SERVER/STYLE_RULES.md](MCP%20SERVER/STYLE_RULES.md)).
- **LangGraph Orchestrator (`backend/services/langgraph_orchestrator.py`)**: Stateful `StateGraph` routing between Guardrails, MCP tools (via `backend/services/mcp_client.py`), strict Document RAG, General Chat, and TTS.
- `POST /tools/generate/pdf` — Compile styled PDF document with tables.
- `POST /tools/generate/excel` — Compile styled `.xlsx` workbook with auto-columns.
- `POST /tools/generate/docx` — Compile formatted Word document.
- `POST /tools/generate/skill` — AI-assisted custom `/slash` skill builder.
- `POST /tools/execute` — Execute Python/JS/Frontend code in a sandboxed runner.
- `POST /tools/inspect-file` — Save and inspect any uploaded chat attachment in an isolated Python sandbox (or return preview metadata/URL).
- `POST /tools/utility/run` — Execute iLovePDF-style document, compression, security, image, and data/ZIP MCP utility tools.
- `POST /chat/resume` — Resume LangGraph `interrupt` custom-generation workflows.

---

## ⚙️ Environment Configuration & Deployment

### Backend `.env` Configuration
```env
# Database
DATABASE_URL=

# AI Inference Keys
GROQ_API_KEY=
PINECONE_API_KEY=
PINECONE_INDEX_NAME=

# Authentication & Security
JWT_SECRET_KEY=
FRONTEND_URL=
```

### Installation Steps

```bash
# 1. Clone repository
git clone https://github.com/spidyraj/multimodal_chatbot_multiluinguial.git
cd multimodal_chatbot_multiluinguial

# 2. Setup Backend
cd backend
python -m venv venv
# Windows:
.\venv\Scripts\activate
# Linux/macOS:
source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000

# 3. Setup Standalone MCP Server (optional for external apps; backend invokes it via stdio)
cd "../MCP SERVER"
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
# Run over stdio or HTTP:
# .\.venv\Scripts\python.exe server.py --transport streamable-http --host 127.0.0.1 --port 8001

# 4. Setup Frontend
cd ../frontend
npm install
npm run dev
```

Visit **`http://localhost:3000/chat`** to access Query Vault 2.0!

---

## 🏛️ Industrial Standards & Clean Code Architecture

- **Clean Decoupled Modularity**: Frontend split into focused, single-responsibility components under `app/chat/components/` and strict typing under `types/chat.ts`.
- **Zero-Error Type Safety**: Verified with `npx tsc --noEmit` with 0 warnings.
- **OWASP Compliance**: Secure credential hashing with bcrypt, sanitized inputs, rate limits, and cross-site scripting prevention.
- **Graceful Offline Fallbacks**: LocalStorage synchronization keeps conversations accessible even during network interruptions.

---

<div align="center">
  <b>Designed & Engineered by Divyanshu Raj</b><br/>
  <sub>Query Vault 2.0 • Enterprise Multimodal RAG Suite</sub>
</div>
