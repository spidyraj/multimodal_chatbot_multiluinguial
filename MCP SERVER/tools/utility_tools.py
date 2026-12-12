"""Feasible, zero-dependency everyday utility tools for the MCP server."""

import csv
import io
import json
import re
import statistics
from collections import Counter
from typing import Any, Dict, List


def analyze_csv(csv_text: str, delimiter: str = ",") -> Dict[str, Any]:
    """
    Parse CSV text and compute column profiles: row/column count, missing values,
    numeric stats (min, max, mean, median), and top categorical values.
    """
    if not csv_text or not csv_text.strip():
        raise ValueError("'csv_text' cannot be empty.")

    reader = csv.reader(io.StringIO(csv_text.strip()), delimiter=delimiter)
    rows = [r for r in reader if any(cell.strip() for cell in r)]
    if len(rows) < 2:
        raise ValueError("CSV must contain a header row and at least one data row.")

    headers = [h.strip() or f"col_{i + 1}" for i, h in enumerate(rows[0])]
    data_rows = rows[1:]
    num_cols = len(headers)

    columns: Dict[str, Dict[str, Any]] = {}
    for col_idx, col_name in enumerate(headers):
        raw_vals = [r[col_idx].strip() if col_idx < len(r) else "" for r in data_rows]
        non_empty = [v for v in raw_vals if v != ""]
        missing = len(raw_vals) - len(non_empty)

        numeric_vals: List[float] = []
        for v in non_empty:
            try:
                numeric_vals.append(float(v.replace(",", "")))
            except ValueError:
                pass

        if non_empty and len(numeric_vals) == len(non_empty):
            columns[col_name] = {
                "type": "numeric",
                "non_empty": len(non_empty),
                "missing": missing,
                "min": min(numeric_vals),
                "max": max(numeric_vals),
                "mean": round(statistics.mean(numeric_vals), 4),
                "median": round(statistics.median(numeric_vals), 4),
            }
        else:
            top = Counter(non_empty).most_common(5)
            columns[col_name] = {
                "type": "text",
                "non_empty": len(non_empty),
                "missing": missing,
                "unique": len(set(non_empty)),
                "top_values": [{"value": k, "count": c} for k, c in top],
            }

    return {
        "type": "csv_analysis",
        "row_count": len(data_rows),
        "column_count": num_cols,
        "headers": headers,
        "columns": columns,
    }


def format_json(json_text: str, indent: int = 2, sort_keys: bool = False) -> Dict[str, Any]:
    """Validate and pretty-print (or minify when indent=0) JSON text."""
    if not json_text or not json_text.strip():
        raise ValueError("'json_text' cannot be empty.")

    try:
        parsed = json.loads(json_text)
    except json.JSONDecodeError as exc:
        return {
            "valid": False,
            "error": f"{exc.msg} (line {exc.lineno}, column {exc.colno})",
            "formatted": "",
        }

    formatted = (
        json.dumps(parsed, separators=(",", ":"), sort_keys=sort_keys, ensure_ascii=False)
        if indent <= 0
        else json.dumps(parsed, indent=min(indent, 8), sort_keys=sort_keys, ensure_ascii=False)
    )
    return {
        "valid": True,
        "root_type": type(parsed).__name__,
        "formatted": formatted,
    }


def analyze_text(text: str, top_n: int = 8) -> Dict[str, Any]:
    """Compute word count, character count, sentence count, reading time, and top keywords."""
    if not text or not text.strip():
        raise ValueError("'text' cannot be empty.")

    words = re.findall(r"\b[a-zA-Z0-9']+\b", text)
    sentences = [s for s in re.split(r"[.!?]+", text) if s.strip()]
    stop_words = {
        "the", "a", "an", "and", "or", "but", "in", "on", "at", "to", "for",
        "of", "with", "by", "is", "are", "was", "were", "be", "been", "it",
        "this", "that", "as", "from", "not", "you", "your", "we", "our",
    }
    keywords = [w.lower() for w in words if len(w) > 2 and w.lower() not in stop_words]
    top_keywords = [{"word": w, "count": c} for w, c in Counter(keywords).most_common(max(1, min(top_n, 20)))]

    word_count = len(words)
    reading_minutes = round(word_count / 200.0, 2)

    return {
        "type": "text_analysis",
        "word_count": word_count,
        "char_count": len(text),
        "char_count_no_spaces": len(re.sub(r"\s+", "", text)),
        "sentence_count": len(sentences),
        "estimated_reading_minutes": reading_minutes,
        "top_keywords": top_keywords,
    }
