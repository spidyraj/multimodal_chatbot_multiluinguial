# Query Vault Reusable MCP Server

A standalone [Model Context Protocol (MCP)](https://modelcontextprotocol.io/) server exposing document generation and sandboxed Python execution tools so they can be reused across any MCP-compatible application (this chatbot, LangGraph agents, Claude Desktop, Cursor, Antigravity, etc.).

## Exposed Tools

- `generate_chart(title, chart_type, labels, series, ...)` — Generates publication-grade PNG charts (`bar`, `horizontal_bar`, `line`, `area`, `scatter`, `pie`) following [STYLE_RULES.md](STYLE_RULES.md).
- `generate_pdf(title, content, table_data?, subtitle?)` — Generates a styled PDF report via ReportLab with heading, bullet, and table support.
- `generate_excel(title, sheets_data, include_chart?)` — Generates a multi-sheet `.xlsx` workbook via OpenPyXL (with frozen headers, auto-fit columns, and optional native Excel charts).
- `generate_docx(title, content, table_data?)` — Generates a `.docx` Word document via `python-docx` with headings, bullets, and tables.
- `execute_python(code, timeout_seconds=5)` — Runs Python in a guardrail-checked subprocess with a 1–10s timeout.

## Style Rules & MCP Resources

All graph, document, spreadsheet, and sandbox rules are defined in [STYLE_RULES.md](STYLE_RULES.md) and exposed directly by the server as:
- **Resource**: `mcp://query-vault/style-rules`
- **Prompt**: `chart_and_report_guidelines`

## Setup

```powershell
cd "C:\Users\Divyanshu\Downloads\multimodal_chatbot_multiluinguial\MCP SERVER"
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

## Running the Server

### 1. Stdio transport (for local MCP clients, Claude Desktop, Cursor, Antigravity)
```powershell
python server.py
```

### 2. Streamable HTTP / SSE transport (for remote or multi-app sharing)
```powershell
python server.py --transport streamable-http --host 127.0.0.1 --port 8001
```

## Configuration

- `MCP_GENERATED_DIR`: Optional directory path where generated PDF/Excel/Word files are saved. Defaults to `./generated` inside `MCP SERVER/`.
  To save directly into the chatbot backend's static folder:
  ```powershell
  $env:MCP_GENERATED_DIR="C:\Users\Divyanshu\Downloads\multimodal_chatbot_multiluinguial\backend\static\generated"
  ```

## Example MCP Client Config (`mcpServers`)

```json
{
  "mcpServers": {
    "query-vault-tools": {
      "command": "C:\\Users\\Divyanshu\\Downloads\\multimodal_chatbot_multiluinguial\\MCP SERVER\\.venv\\Scripts\\python.exe",
      "args": [
        "C:\\Users\\Divyanshu\\Downloads\\multimodal_chatbot_multiluinguial\\MCP SERVER\\server.py"
      ],
      "env": {
        "MCP_GENERATED_DIR": "C:\\Users\\Divyanshu\\Downloads\\multimodal_chatbot_multiluinguial\\backend\\static\\generated"
      }
    }
  }
}
```
