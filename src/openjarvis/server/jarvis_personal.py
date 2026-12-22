"""Explicit, bounded personal notes and deterministic social analytics routing."""
from __future__ import annotations

import json
import os
import re
import threading
from pathlib import Path

from openjarvis.core.paths import get_data_dir
from openjarvis.tools.social_analytics import SocialAnalyticsTool

_LOCK = threading.RLock()
_MAX = 4000


def imported_profile():
    """User-approved profile stored in private deployment configuration, not source."""
    return os.environ.get("JARVIS_IMPORTED_PROFILE", "")[:20000].strip()


def local_notes():
    with _LOCK:
        path = get_data_dir() / "jarvis_personal_notes.txt"
        try:
            with path.open(encoding="utf-8") as file:
                return file.read(_MAX)
        except OSError:
            return ""


def notes():
    """Combined read-only profile and editable session notes for model context."""
    return "\n\n".join(part for part in (imported_profile(), local_notes()) if part)


def save_notes(value):
    if not isinstance(value, str) or len(value) > _MAX:
        raise ValueError("Notes must be at most 4,000 characters")
    # Do not deliberately store obvious credentials.
    if re.search(r"sk-[A-Za-z0-9_-]{12,}|(?:password|api[_ ]?key|secret|bearer)\s*[:=]", value, re.I):
        raise ValueError("Do not store passwords or API credentials in memory")
    with _LOCK:
        path = get_data_dir() / "jarvis_personal_notes.txt"
        path.parent.mkdir(parents=True, exist_ok=True)
        tmp = path.with_suffix(".tmp")
        fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
        with os.fdopen(fd, "w", encoding="utf-8") as file:
            file.write(value)
        tmp.replace(path)
    return value


def explicit_memory(text):
    # Store only explicit requests, not ordinary conversations or social data.
    match = re.match(r"^\s*(?:jarvis[, ]+)?remember that\s+(.+)$", text, re.I | re.S)
    if match:
        with _LOCK:
            old = local_notes()
            value = match.group(1).strip()
            try:
                save_notes((old + "\n" + value).strip())
            except (ValueError, OSError) as exc:
                return "I couldn't save that note. Keep notes short and don't include credentials."
        return "I've saved that note in JARVIS memory. It may be lost if the server is redeployed."
    if re.fullmatch(r"\s*(?:jarvis[, ]+)?(?:show|list|read) (?:my |your )?(?:saved )?(?:memory|notes)\s*[?.]?\s*", text, re.I):
        return "Your saved notes: " + (notes() or "No notes yet.")
    return None


def analytics_requests(text):
    """Recognize explicit metrics queries even if the model skips tool calling."""
    lower = text.lower()
    if not re.search(r"\b(views?|analytics|statistics|stats|performance|reach|watch time|top videos?|best video|best reel|most viewed)\b", lower):
        return []
    if re.search(r"\b(post|publish|delete|upload)\s+(?:a|my|the|this|it)\b", lower):
        return []
    platforms = [p for p in ("instagram", "youtube") if p in lower]
    if not platforms:
        return []
    period = "last_30d" if re.search(r"30 days|month", lower) else "last_90d" if re.search(r"90 days|three months", lower) else "last_1dT" if "today" in lower else "last_7d"
    report = "content" if re.search(r"\b(latest|best|top|most viewed|which video|which reel)\b", lower) else "overview"
    return [{"platform": p, "report": report, "period": period} for p in platforms]


def fetch_analytics_context(text):
    out = []
    for args in analytics_requests(text):
        result = SocialAnalyticsTool().execute(**args)
        out.append(json.loads(result.content))
    return out
