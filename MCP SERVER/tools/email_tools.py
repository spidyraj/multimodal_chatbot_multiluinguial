"""Reusable, properly formatted email composition tool for the MCP server."""

from typing import Dict, List, Literal, Optional
from urllib.parse import quote

EmailTone = Literal["formal", "friendly", "concise", "persuasive", "apology", "follow_up"]

SIGN_OFFS: Dict[str, str] = {
    "formal": "Sincerely,",
    "friendly": "Warm regards,",
    "concise": "Best,",
    "persuasive": "Best regards,",
    "apology": "With sincere apologies,",
    "follow_up": "Looking forward to hearing from you,",
}


def write_email(
    subject: str,
    body_paragraphs: List[str],
    recipient_name: str = "",
    to: str = "",
    cc: str = "",
    bullet_points: Optional[List[str]] = None,
    call_to_action: str = "",
    tone: EmailTone = "formal",
    sender_name: str = "",
    sender_title: str = "",
) -> Dict[str, str]:
    """
    Format a structured, ready-to-send email with greeting, body paragraphs,
    optional bullet points, call-to-action, sign-off, and mailto link.
    """
    clean_subject = subject.strip()
    if not clean_subject:
        raise ValueError("'subject' cannot be empty.")

    paragraphs = [p.strip() for p in body_paragraphs if p and p.strip()]
    if not paragraphs:
        raise ValueError("'body_paragraphs' must contain at least one non-empty paragraph.")

    if recipient_name.strip():
        greeting = f"Hi {recipient_name.strip()}," if tone in ("friendly", "concise") else f"Dear {recipient_name.strip()},"
    else:
        greeting = "Hello," if tone in ("friendly", "concise") else "Dear Team,"

    body_sections: List[str] = [greeting, ""]
    for p in paragraphs:
        body_sections.append(p)
        body_sections.append("")

    if bullet_points:
        clean_bullets = [b.strip().lstrip("-* ") for b in bullet_points if b and b.strip()]
        if clean_bullets:
            for item in clean_bullets:
                body_sections.append(f"- {item}")
            body_sections.append("")

    if call_to_action.strip():
        body_sections.append(call_to_action.strip())
        body_sections.append("")

    sign_off = SIGN_OFFS.get(tone, "Best regards,")
    body_sections.append(sign_off)
    if sender_name.strip():
        body_sections.append(sender_name.strip())
    if sender_title.strip():
        body_sections.append(sender_title.strip())

    email_body = "\n".join(body_sections).strip()

    header_lines: List[str] = []
    if to.strip():
        header_lines.append(f"To: {to.strip()}")
    if cc.strip():
        header_lines.append(f"Cc: {cc.strip()}")
    header_lines.append(f"Subject: {clean_subject}")

    formatted_email = "\n".join(header_lines) + "\n\n" + email_body
    mailto_target = quote(to.strip())
    mailto_url = f"mailto:{mailto_target}?subject={quote(clean_subject)}&body={quote(email_body)}"

    return {
        "type": "email",
        "tone": tone,
        "to": to.strip(),
        "cc": cc.strip(),
        "subject": clean_subject,
        "body": email_body,
        "formatted_email": formatted_email,
        "mailto_url": mailto_url,
    }
