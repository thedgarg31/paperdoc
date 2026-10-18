"""One-page bilingual PDF card generation."""

from __future__ import annotations

import io
from datetime import datetime, timezone
from typing import Any, Literal

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

Language = Literal["en", "hi"]

TEXT = {
    "en": {
        "title": "PaperDoc — Referral Decision Support Card",
        "disclaimer": "Educational decision-support only. Not diagnosis. Seek qualified health workers.",
        "features": "Record these measurements:",
        "rules": "Active rules (if conditions match, note risk level):",
        "refer": "When unsure or if high risk indicated, refer to a qualified health worker immediately.",
    },
    "hi": {
        "title": "PaperDoc — रेफरल निर्णय सहायता कार्ड",
        "disclaimer": "केवल शैक्षिक निर्णय सहायता। निदान नहीं। प्रशिक्षित स्वास्थ्य कार्यकर्ता से संपर्क करें।",
        "features": "ये माप दर्ज करें:",
        "rules": "सक्रिय नियम (यदि शर्तें मेल खाती हैं, जोखिम स्तर देखें):",
        "refer": "संदेह होने पर या उच्च जोखिम पर तुरंत योग्य स्वास्थ्य कार्यकर्ता को रेफर करें।",
    },
}


def _try_register_devanagari() -> str:
    """Use built-in Helvetica if no Devanagari font available."""
    try:
        # User may place NotoSansDevanagari.ttf in artifacts/fonts/
        from app.utils.config import ARTIFACTS_DIR

        font_path = ARTIFACTS_DIR / "fonts" / "NotoSansDevanagari-Regular.ttf"
        if font_path.exists():
            pdfmetrics.registerFont(TTFont("Devanagari", str(font_path)))
            return "Devanagari"
    except Exception:
        pass
    return "Helvetica"


def generate_card_pdf(
    rulebook: dict[str, Any],
    rulebook_id: str,
    language: Language = "en",
    version: str = "1.0.0",
) -> bytes:
    """Render a single-page PDF; truncates rules to fit."""
    buf = io.BytesIO()
    c = canvas.Canvas(buf, pagesize=A4)
    w, h = A4
    font_hi = _try_register_devanagari()
    font = font_hi if language == "hi" else "Helvetica"
    t = TEXT[language]
    y = h - 20 * mm
    c.setFont("Helvetica-Bold", 14)
    c.drawString(20 * mm, y, t["title"])
    y -= 8 * mm
    c.setFont("Helvetica", 9)
    c.drawString(20 * mm, y, f"ID: {rulebook_id} | v{version} | {datetime.now(timezone.utc).date().isoformat()}")
    y -= 10 * mm
    c.setFont(font, 10)
    c.drawString(20 * mm, y, t["disclaimer"])
    y -= 10 * mm
    c.setFont("Helvetica-Bold", 11)
    c.drawString(20 * mm, y, t["features"])
    y -= 6 * mm
    c.setFont("Helvetica", 10)
    for feat in ["Age", "SystolicBP", "DiastolicBP", "BS", "BodyTemp", "HeartRate"]:
        c.drawString(25 * mm, y, f"☐ {feat}: __________")
        y -= 5 * mm
    y -= 4 * mm
    c.setFont(font, 10)
    c.drawString(20 * mm, y, t["rules"])
    y -= 6 * mm
    c.setFont("Helvetica", 9)
    active = [r for r in rulebook.get("rules", []) if r.get("enabled", True)][:8]
    for rule in active:
        ant = ", ".join(f"{k}={v}" for k, v in rule.get("antecedents", {}).items())
        line = f"• {rule.get('id')}: IF {ant} → {rule.get('consequent')}"
        c.drawString(22 * mm, y, line[:95])
        y -= 4.5 * mm
        if y < 25 * mm:
            break
    y = 22 * mm
    c.setFont(font, 9)
    c.drawString(20 * mm, y, t["refer"])
    c.showPage()
    c.save()
    return buf.getvalue()
