"""Free, zero-API-key web search tool for the MCP server using DuckDuckGo (ddgs)."""

from typing import Any, Dict, List


def web_search(query: str, max_results: int = 5) -> Dict[str, Any]:
    """
    Search the live web using DuckDuckGo (free, no API key required) and return
    top results with title, url, and snippet.
    """
    clean_query = (query or "").strip()
    if not clean_query:
        raise ValueError("'query' cannot be empty.")

    clamped = max(1, min(max_results, 10))
    from ddgs import DDGS

    results: List[Dict[str, str]] = []
    with DDGS() as ddgs:
        for item in ddgs.text(clean_query, max_results=clamped):
            results.append(
                {
                    "title": str(item.get("title") or "").strip(),
                    "url": str(item.get("href") or item.get("link") or "").strip(),
                    "snippet": str(item.get("body") or item.get("snippet") or "").strip(),
                }
            )

    return {
        "type": "web_search",
        "query": clean_query,
        "count": len(results),
        "results": results,
    }
