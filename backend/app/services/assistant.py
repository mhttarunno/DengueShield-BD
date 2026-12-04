"""DengueShield AI assistant (mock provider).

``AssistantProvider`` is the integration boundary for a future LLM + RAG
pipeline. ``MockKnowledgeBaseAssistant`` answers from a curated local
knowledge base and can pull in live demo context (sites, readings, alerts)
to show how context-aware answers will work.
"""

import re
from typing import Protocol

from app.mock_data.knowledge_base import (
    FALLBACK_ANSWER, KNOWLEDGE_BASE, MEDICAL_DISCLAIMER, SOURCES, SUGGESTED_QUESTIONS,
)
from app.mock_data.knowledge_base_bn import FALLBACK_BN, KB_BN, MEDICAL_DISCLAIMER_BN, SUGGESTED_QUESTIONS_BN
from app.mock_data.translations_bn import (
    AREAS_BN, CATEGORY_LABELS_BN, DEVICE_STATUS_BN, READING_STATUS_BN, RISK_FACTOR_BN, RISK_LEVEL_BN, SENSOR_LABELS_BN,
    SITE_STATUS_BN, SPECIES_BN,
)
from app.services.alerts import ensure_alerts
from app.services.breeding_sites import get_site, list_sites
from app.services.devices import NotFoundError
from app.services.monitoring import live
from app.utils.helpers import utcnow

SITE_RE = re.compile(r"\bBS-\d{4}\b", re.I)
DEVICE_RE = re.compile(r"\bDSB-[A-Z]{3}-[A-Z0-9]+\b", re.I)
BN_DIGITS = str.maketrans("0123456789", "০১২৩৪৫৬৭৮৯")


def bn_num(value) -> str:
    """Format a number with Bengali digits (IDs such as BS-1001 are left untouched elsewhere)."""
    return f"{value:g}".translate(BN_DIGITS) if isinstance(value, float) else str(value).translate(BN_DIGITS)


class AssistantProvider(Protocol):
    name: str

    def reply(self, message: str, history: list[dict], language: str = "en") -> dict: ...


def _factor_bn(f: dict, s: dict) -> str:
    """Bengali explanation for a risk factor, built only from the site's stored data."""
    c, key = s["conditions"], f["key"]
    unreported = s["source"] == "citizen_report" and s["verification_status"] in ("pending", "under_review")
    if unreported and key in ("stagnation", "accumulation", "shade"):
        return "নাগরিক রিপোর্টে জানানো হয়নি - পরিদর্শনের আগ পর্যন্ত ন্যূনতম মান ধরা হয়েছে।"
    if key == "larvae":
        return "এই স্থানে লার্ভা শনাক্ত হয়েছে।" if s["larvae_detected"] else "সর্বশেষ পরীক্ষায় লার্ভা পাওয়া যায়নি।"
    if key == "species":
        return f"শনাক্ত প্রজাতি: {SPECIES_BN.get(s['species'], 'অজানা')}।" if s["species"] else "কোনো প্রজাতি শনাক্ত হয়নি।"
    if key == "stagnation":
        return f"প্রায় {bn_num(float(c['stagnation_days']))} দিন ধরে পানি জমে আছে।"
    if key == "container":
        return f"উৎসের ধরন: {CATEGORY_LABELS_BN[s['category']]}।"
    if key == "accumulation":
        return f"প্রায় {bn_num(float(c['water_depth_cm']))} সেমি পানি জমে আছে।"
    if key == "temperature":
        return f"তাপমাত্রা {bn_num(float(c['air_temp_c']))} °সে।"
    if key == "humidity":
        return f"আপেক্ষিক আর্দ্রতা {bn_num(float(c['humidity_pct']))}%।"
    if key == "rainfall":
        return f"গত ২৪ ঘণ্টায় {bn_num(float(c['rainfall_mm']))} মিমি বৃষ্টি।"
    if key == "shade":
        return "স্থানটি ছায়াযুক্ত।" if c["shaded"] else "স্থানটি সরাসরি রোদ পায়।"
    return "আশপাশের সাম্প্রতিক লার্ভা শনাক্তের সংখ্যা বিবেচনা করা হয়েছে।"


def _explain_site(site_id: str, lang: str = "en") -> tuple[str, list[str]]:
    s = get_site(site_id)
    r = s["risk"]
    top = [f for f in sorted(r["factors"], key=lambda f: f["points"], reverse=True)[:5] if f["points"] > 0]
    if lang == "bn":
        lines = [f"**{s['id']} - {s['name']}** ({s['location_name']}, {AREAS_BN.get(s['area'], s['area'])})-এর নমুনা ঝুঁকি স্কোর "
                 f"**{bn_num(r['score'])}/১০০ ({RISK_LEVEL_BN[r['level']]})**। প্রধান কারণগুলো:\n"]
        for f in top:
            lines.append(f"- **{RISK_FACTOR_BN[f['key']]}** (+{bn_num(f['points'])} / {bn_num(f['weight'])}): {_factor_bn(f, s)}")
        lines.append(f"\nবর্তমান অবস্থা: **{SITE_STATUS_BN[s['status']]}**।")
        if s["source"] == "citizen_report" and s["verification_status"] in ("pending", "under_review"):
            lines.append("এটি একটি নাগরিক রিপোর্ট, যা এখনো একজন স্বাস্থ্যকর্মীর যাচাইয়ের অপেক্ষায় আছে।")
        if r["level"] in ("high", "critical"):
            lines.append("\n**পরবর্তী করণীয়:** পাত্র খালি করে ঘষে পরিষ্কার করুন, প্রয়োজনীয় পানি ঢেকে রাখুন এবং ৩ দিনের মধ্যে আবার পরিদর্শন করুন।")
        lines.append("\n_দ্রষ্টব্য: এই স্কোর একটি স্বচ্ছ প্রদর্শনী সূত্র, যাচাইকৃত মহামারিবিদ্যাগত পূর্বাভাস নয়।_")
        return "\n".join(lines), [f"breeding_site:{s['id']}", "risk_assessment"]
    lines = [f"**{s['id']} - {s['name']}** ({s['location_name']}, {s['area']}) has a placeholder risk score of "
             f"**{r['score']}/100 ({r['level']})**. The main contributing factors are:\n"]
    for f in top:
        lines.append(f"- **{f['label']}** (+{f['points']} of {f['weight']}): {f['explanation']}")
    lines.append(f"\nCurrent status: **{s['status'].replace('_', ' ')}**. Last inspected {s['last_inspected']:%d %b %Y}.")
    if s["source"] == "citizen_report" and s["verification_status"] in ("pending", "under_review"):
        lines.append("This is a citizen report that has not yet been verified by a health officer.")
    if r["level"] in ("high", "critical"):
        lines.append("\n**Suggested next step:** empty and scrub the container, cover any water you need to keep, and re-inspect within 3 days.")
    lines.append("\n_Note: this score is a transparent demo formula, not a validated epidemiological prediction._")
    return "\n".join(lines), [f"breeding_site:{s['id']}", "risk_assessment"]


def _summarise_readings(device_id: str | None = None, lang: str = "en") -> tuple[str, list[str]]:
    data = live(device_id=device_id)
    bn = lang == "bn"
    if not data["devices"]:
        return ("ওই ডিভাইসের লাইভ রিডিং পাওয়া যায়নি।" if bn else "I couldn't find live readings for that device."), []
    if device_id:
        d = data["devices"][0]
        if bn:
            lines = [f"**{d['device_name']}** ({d['location_name']}) - অবস্থা **{DEVICE_STATUS_BN.get(d['status'], d['status'])}** (সিমুলেটেড তথ্য):\n"]
            for r in d["readings"]:
                flag = "" if r["status"] == "normal" else f" - **{READING_STATUS_BN[r['status']]}**"
                lines.append(f"- {SENSOR_LABELS_BN.get(r['key'], r['label'])}: {r['value']} {r['unit']}{flag}")
        else:
            lines = [f"**{d['device_name']}** ({d['location_name']}) - status **{d['status']}** (simulated data):\n"]
            for r in d["readings"]:
                flag = "" if r["status"] == "normal" else f" - **{r['status']}**"
                lines.append(f"- {r['label']}: {r['value']} {r['unit']}{flag}")
        return "\n".join(lines), [f"device:{d['device_id']}", "live_readings"]
    warn = sorted(data["devices"], key=lambda d: d["warnings"], reverse=True)
    online = [d for d in data["devices"] if d["status"] == "online"]
    lines = [f"**{bn_num(len(online))}টি অনলাইন ডিভাইস** জুড়ে (সিমুলেটেড তথ্য):\n" if bn else f"Across **{len(online)} online devices** (simulated data):\n"]
    for d in warn[:4]:
        bad = [r for r in d["readings"] if r["status"] != "normal"]
        if not bad:
            continue
        if bn:
            details = ", ".join(f"{SENSOR_LABELS_BN.get(r['key'], r['label'])} {r['value']} {r['unit']}" for r in bad[:3])
            lines.append(f"- **{d['device_name']}** ({AREAS_BN.get(d['area'], d['area'])}): {bn_num(len(bad))}টি রিডিংয়ে নজর দেওয়া দরকার - {details}")
        else:
            details = ", ".join(f"{r['label'].lower()} {r['value']} {r['unit']}" for r in bad[:3])
            lines.append(f"- **{d['device_name']}** ({d['area']}): {len(bad)} reading(s) need attention - {details}")
    lines.append("\nসীমার বাইরের রিডিং শুধু পরিবেশের অবস্থা বোঝায়; এগুলো নিজে থেকে লার্ভা নিশ্চিত করে না।" if bn
                 else "\nOut-of-range readings describe environmental conditions; they do not confirm larvae on their own.")
    return "\n".join(lines), ["live_readings"]


def _summarise_alerts(lang: str = "en") -> tuple[str, list[str]]:
    alerts = [a for a in ensure_alerts() if not a["read"]]
    bn = lang == "bn"
    by_area: dict[str, int] = {}
    for a in alerts:
        by_area[a["area"]] = by_area.get(a["area"], 0) + 1
    ranked = sorted(by_area.items(), key=lambda kv: kv[1], reverse=True)
    lines = [f"ডেমো নেটওয়ার্কে **{bn_num(len(alerts))}টি অপঠিত সতর্কবার্তা** আছে।\n" if bn else f"There are **{len(alerts)} unread alerts** in the demo network.\n"]
    for area, n in ranked:
        lines.append(f"- **{AREAS_BN.get(area, area)}**: {bn_num(n)}টি অপঠিত সতর্কবার্তা" if bn else f"- **{area}**: {n} unread alert(s)")
    crit = [a for a in alerts if a["severity"] in ("critical", "high")][:3]
    if crit:
        lines.append("\nসবচেয়ে জরুরি (মূল শিরোনাম):" if bn else "\nMost urgent:")
        for a in crit:
            lines.append(f"- {a['title']} ({a['location_name']})" if bn else f"- {a['title']} ({a['location_name']}) - {a['recommended_action']}")
    return "\n".join(lines), ["alerts"]


def _highest_risk_site() -> str | None:
    items = list_sites()["items"]
    return items[0]["id"] if items else None


def _wants_risk_explanation(text: str) -> bool:
    en = ("why" in text or "my" in text) and ("high risk" in text or "high-risk" in text or "classified" in text)
    bn = ("কেন" in text or "আমার" in text) and "ঝুঁকি" in text
    return en or bn


def _wants_readings(text: str) -> bool:
    return any(w in text for w in ("sensor reading", "current reading", "readings", "live data", "sensor data", "রিডিং", "সেন্সর"))


def _wants_alerts(text: str) -> bool:
    en = "alert" in text and any(w in text for w in ("which", "most", "summar", "how many", "area"))
    bn = "সতর্কবার্তা" in text and any(w in text for w in ("কোন", "সবচেয়ে", "কতগুলো", "কয়টি", "এলাকা", "সারাংশ"))
    return en or bn


class MockKnowledgeBaseAssistant:
    name = "mock-knowledge-base"

    def reply(self, message: str, history: list[dict], language: str = "en") -> dict:
        lang = "bn" if language == "bn" else "en"
        text = message.lower().strip()
        context: list[str] = []
        reply = None
        sources: list[str] = []
        medical = False

        site = SITE_RE.search(message)
        device = DEVICE_RE.search(message)
        try:
            if site:
                reply, context = _explain_site(site.group(0).upper(), lang)
            elif device:
                reply, context = _summarise_readings(device.group(0).upper(), lang)
            elif _wants_risk_explanation(text):
                sid = _highest_risk_site()
                if sid:
                    reply, context = _explain_site(sid, lang)
                    intro = ("উদাহরণ হিসেবে সবচেয়ে উচ্চ ঝুঁকিপূর্ণ পর্যবেক্ষিত স্থানটি দেখাচ্ছি (নির্দিষ্ট স্থানের জন্য BS-1005-এর মতো আইডি লিখুন)।\n\n"
                             if lang == "bn" else
                             "I'll use the highest-risk monitored site as an example (mention a site ID such as BS-1005 for a specific one).\n\n")
                    reply = intro + reply
            elif _wants_readings(text):
                reply, context = _summarise_readings(lang=lang)
            elif _wants_alerts(text):
                reply, context = _summarise_alerts(lang)
        except NotFoundError:
            reply = ("এই আইডি ডেমো তথ্যে পাওয়া যায়নি। স্থানের আইডি দেখতে **BS-1001** এবং ডিভাইসের আইডি **DSB-DHK-001**-এর মতো।"
                     if lang == "bn" else
                     "I couldn't find that ID in the demo data. Site IDs look like **BS-1001** and device IDs like **DSB-DHK-001**.")

        if reply is None:
            best, best_score = None, 0
            for entry in KNOWLEDGE_BASE:
                keywords = entry["keywords"] + KB_BN[entry["id"]]["keywords"]
                score = sum(len(k) for k in keywords if k in text)
                if score > best_score:
                    best, best_score = entry, score
            if best:
                reply = KB_BN[best["id"]]["answer"] if lang == "bn" else best["answer"]
                sources, medical = best["sources"], best["medical"]
                context = [f"knowledge_base:{best['id']}"]
            else:
                reply = FALLBACK_BN if lang == "bn" else FALLBACK_ANSWER

        pool = SUGGESTED_QUESTIONS_BN if lang == "bn" else SUGGESTED_QUESTIONS
        suggestions = [q for q in pool if q.lower() != text][:3]
        disclaimer = (MEDICAL_DISCLAIMER_BN if lang == "bn" else MEDICAL_DISCLAIMER) if medical else None
        return {
            "reply": reply,
            "sources": [SOURCES[s] for s in sources],
            "suggestions": suggestions,
            "context_used": context,
            "medical": medical,
            "disclaimer": disclaimer,
            "provider": self.name,
            "timestamp": utcnow(),
            "language": lang,
        }


def get_assistant() -> AssistantProvider:
    return MockKnowledgeBaseAssistant()


def suggestions(language: str = "en") -> list[str]:
    return SUGGESTED_QUESTIONS_BN if language == "bn" else SUGGESTED_QUESTIONS
