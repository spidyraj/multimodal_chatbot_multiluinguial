# Query Vault MCP Tool & Graph Style Rules

These rules govern all tools exposed by the `query-vault-tools` MCP server. Any LLM or application consuming these tools should follow these conventions for consistent, publication-grade output.

---

## 1. Graph & Chart Style Rules (`generate_chart`)

### Chart Type Selection
- **`bar`**: Use for comparing discrete categories (e.g., quarterly revenue, regional sales).
- **`horizontal_bar`**: Use when category labels are long (>12 chars) or when showing ranked top-N lists.
- **`line`**: Use for continuous data and time-series trends across ordered intervals.
- **`area`**: Use for cumulative totals or volume trends over time.
- **`scatter`**: Use for relationships/correlations between two numeric variables (provide numeric `labels` or x-values).
- **`pie`**: Use only for part-of-whole proportions with **at most 6 slices** (small slices should be grouped into `"Other"`).

### Visual & Typography Standards
- **Themes**:
  - `light` (default): White canvas (`#FFFFFF`), subtle plot surface (`#F8FAFC`), dark slate text (`#0F172A`), muted subtitle/ticks (`#475569`).
  - `dark`: Deep slate canvas (`#0F172A`), plot surface (`#1E293B`), crisp light text (`#F8FAFC`), muted ticks (`#94A3B8`).
- **Palettes**:
  - `indigo` (default): `["#4F46E5", "#0EA5E9", "#10B981", "#F59E0B", "#EC4899", "#8B5CF6"]`
  - `emerald`: `["#059669", "#14B8A6", "#0284C7", "#84CC16", "#F59E0B", "#6366F1"]`
  - `warm`: `["#E11D48", "#F97316", "#F59E0B", "#8B5CF6", "#EC4899", "#06B6D4"]`
  - `categorical` (colorblind-safe): `["#0072B2", "#E69F00", "#009E73", "#CC79A7", "#56B4E9", "#D55E00"]`
- **Spines & Gridlines**:
  - Always hide the top and right spines (`spines['top']`, `spines['right']`).
  - Use subtle dashed gridlines (`alpha=0.25`) only on the value axis.
- **Labels & Legends**:
  - Always provide a clear `title` and meaningful `x_label` / `y_label` (with units when applicable).
  - Enable `show_values=True` for single-series bar/pie charts or small datasets (<=12 points) so values are readable without guessing.
  - Rotate x-axis labels automatically when there are >6 categories or long labels.
  - Place legends cleanly without overlapping data.
- **Resolution**: Default `dpi=200` (clamped `100–300`) at `10x6` inches (`16:9.6`).

---

## 2. Document Style Rules (`generate_pdf`, `generate_docx`)

- **Structure**: Use Markdown headings (`#`, `##`, `###`) and bullet lists (`- ` or `* `) in `content` so headings and lists render with proper hierarchy.
- **Tables**: Pass structured 2D arrays in `table_data` with the header row at index `0`.
- **Clarity**: Keep paragraphs concise and scannable; include a `subtitle` on PDFs when context/date/author adds value.

---

## 3. Spreadsheet Style Rules (`generate_excel`)

- **Sheet Names**: Keep sheet names <= 31 characters (Excel limit).
- **Row 1 = Headers**: Always place column headers in row 1; the header row is automatically styled and frozen (`A2`).
- **Native Charts**: Set `include_chart` to `"bar"`, `"line"`, or `"pie"` when a visual summary should accompany the data table.

---

## 4. Code Execution Rules (`execute_python`)

- **Isolation**: Runs in a non-interactive subprocess with a `1–10` second timeout (default `5s`).
- **Guardrails**: System/filesystem/network modules (`os`, `subprocess`, `sys`, `shutil`, `socket`, `pty`, `ctypes`, `winreg`), `eval`, `exec`, `__import__`, and write-mode `open()` are blocked.
- **Output**: Always `print(...)` final results to stdout so they are captured cleanly.

---

## 5. Email Formatting Rules (`write_email`)

- **Subject Line**: Keep concise and action-oriented (<= 60 characters).
- **Greeting**: Match `tone` (`Dear <Name>,` for formal/apology/follow-up; `Hi <Name>,` for friendly/concise).
- **Body**: Break into 2–4 short paragraphs; use `bullet_points` for key items, metrics, or action items.
- **Call to Action & Sign-Off**: End with a clear `call_to_action` and tone-matched sign-off (`Sincerely,`, `Warm regards,`, `Best,`, etc.).
