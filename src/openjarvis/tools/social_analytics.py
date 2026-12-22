"""Read-only social analytics for the opt-in personal assistant."""
from __future__ import annotations

import http.client
import json
import os
from typing import Any
from urllib.parse import urlencode

from openjarvis.core.registry import ToolRegistry
from openjarvis.core.types import ToolResult
from openjarvis.tools._stubs import BaseTool, ToolSpec

_FIELDS = {
    ("instagram", "overview"): "date,views",
    ("instagram", "content"): "media_id,timestamp,media_type,media_views,media_reach,media_like_count,media_comments_count",
    ("youtube", "overview"): "date,views",
    ("youtube", "content"): "video,video_title,views,estimated_minutes_watched,subscribers_gained",
}
_RANGES = {"last_7d", "last_30d", "last_90d", "last_1dT"}
_MAX_BYTES = 512 * 1024


def _youtube_error(status: int, raw: bytes, report: str, period: str) -> dict:
    """Classify provider failures without exposing raw messages or account details."""
    message = raw.decode("utf-8", errors="replace").lower()
    compact = "".join(ch for ch in message if ch.isalnum())
    if ("quota" in message or "dailylimitexceeded" in compact
            or "ratelimitexceeded" in compact or status == 429):
        code = "quota_exhausted"
        detail = ("YouTube analytics is temporarily unavailable because the provider reports a quota or rate limit. "
                  "Do not retry repeatedly. Windsor's daily YouTube quota resets at midnight Pacific Time; "
                  "try again after the limit resets. No current view total was retrieved.")
    elif status in (401, 403) or any(word in compact for word in ("invalidcredentials", "invalidgrant", "insufficientpermissions", "unauthorized")):
        code = "authorization"
        detail = "YouTube analytics authorization was rejected. Check the connected YouTube account and permissions in Windsor; reconnect if Windsor requests it. No current total was retrieved."
    elif status == 400:
        code = "invalid_request"
        detail = "YouTube analytics rejected the request (HTTP 400). Check the selected time period and account. A narrower views-only report may help, but do not repeat the same request. No current total was retrieved."
    elif status >= 500:
        code = "provider_unavailable"
        detail = "The YouTube analytics provider is temporarily unavailable. Try again later; no current total was retrieved."
    else:
        code = "provider_error"
        detail = "YouTube analytics did not return a usable report. Check the Windsor connection and try again later."
    return {"platform": "youtube", "report": report, "period": period, "status": "unavailable",
            "error_code": code, "http_status": status, "error": detail, "retry_automatically": False}


def _query(platform: str, report: str, period: str, key: str) -> dict:
    # No redirects or URL logging: provider requires the key in the query.
    params = {
        "api_key": key,
        "fields": _FIELDS[(platform, report)],
        "date_preset": period,
        "_renderer": "json",
    }
    # Optional account selection is deployment configuration, not public source.
    account = os.environ.get("WINDSOR_" + platform.upper() + "_ACCOUNT", "").strip()
    if account:
        params["select_accounts"] = account
    conn = http.client.HTTPSConnection("connectors.windsor.ai", timeout=12)
    try:
        conn.request("GET", "/" + platform + "?" + urlencode(params),
                     headers={"User-Agent": "Windsor/1.0", "Accept": "application/json"})
        response = conn.getresponse()
        if response.status != 200:
            if platform == "youtube":
                return _youtube_error(response.status, response.read(16384), report, period)
            return {"error": f"Analytics provider returned HTTP {response.status}"}
        raw = response.read(_MAX_BYTES + 1)
        if len(raw) > _MAX_BYTES:
            return {"error": "Analytics response exceeded size limit"}
        payload = json.loads(raw)
        if platform == "youtube" and isinstance(payload, dict) and payload.get("error"):
            return _youtube_error(200, raw[:16384], report, period)
        if not isinstance(payload, dict) or payload.get("error") or payload.get("job_status") in {"queued", "running", "retrying"}:
            return {"error": "Provider did not return analytics; check account, key, and plan"}
        rows = payload.get("data")
        if not isinstance(rows, list):
            return {"error": "Unexpected analytics response format"}
        return normalize_rows(platform, report, period, rows, key)
    finally:
        conn.close()


def normalize_rows(platform, report, period, rows, key=""):
    """Preserve missing values and accept numeric strings from provider."""
    import math

    allowed = _FIELDS[(platform, report)].split(",")
    data = []
    for row in rows[:100]:
        if not isinstance(row, dict):
            continue
        item = {}
        for field in allowed:
            if field not in row:
                continue
            value = row[field]
            if not isinstance(value, (str, int, float, bool, type(None))):
                continue
            if field in {"views", "media_views", "media_reach", "media_like_count",
                         "media_comments_count", "estimated_minutes_watched", "subscribers_gained"}:
                try:
                    if isinstance(value, bool) or value is None:
                        raise ValueError()
                    n = float(str(value).replace(",", ""))
                    value = int(n) if n.is_integer() and math.isfinite(n) and n >= 0 else n if math.isfinite(n) and n >= 0 else None
                except (ValueError, OverflowError):
                    value = None
            elif isinstance(value, str):
                value = (value.replace(key, "[redacted]") if key else value)[:300]
            item[field] = value
        if item:
            data.append(item)
    metric = "media_views" if platform == "instagram" and report == "content" else "views"
    values = [row[metric] for row in data if isinstance(row.get(metric), (int, float))]
    dates = sorted({row["date"] for row in data if isinstance(row.get("date"), str)})
    if not data or not values:
        return {"platform": platform, "report": report, "period": period,
                "status": "no_data", "error": "No usable view records returned by Windsor for this request. Try a wider date range or a different report.", "rows": data}
    result = {"platform": platform, "report": report, "period": period, "status": "ok",
              "returned_rows": len(data), "returned_days": len(dates),
              "first_date": dates[0] if dates else None, "last_date": dates[-1] if dates else None,
              "total_reported_views": sum(values) if report == "overview" and len(values) == len(data) else None,
              "rows": data, "truncated": len(rows) > 100,
              "note": "Source: Windsor.ai. Missing days are not zero. Content metrics may be lifetime counts for items published in the selected range. Never equate those with account views during the period."}
    if report == "content":
        result["top_content"] = sorted([row for row in data if isinstance(row.get(metric), (int, float))],
                                       key=lambda row: row[metric], reverse=True)[:5]
    return result


@ToolRegistry.register("social_analytics")
class SocialAnalyticsTool(BaseTool):
    tool_id = "social_analytics"

    @property
    def spec(self) -> ToolSpec:
        return ToolSpec(
            name=self.tool_id,
            description=(
                "Read connected Instagram or YouTube analytics from Windsor. "
                "Use for actual views, reach, watch time, subscriber changes, "
                "and content performance. Use content for post/video comparisons. "
                "Does not publish, modify, send messages, or access private messages."
            ),
            parameters={
                "type": "object",
                "properties": {
                    "platform": {"type": "string", "enum": ["instagram", "youtube"]},
                    "report": {"type": "string", "enum": ["overview", "content"]},
                    "period": {"type": "string", "enum": sorted(_RANGES)},
                },
                "required": ["platform", "report", "period"],
                "additionalProperties": False,
            },
            category="analytics",
            timeout_seconds=18.0,
        )

    def execute(self, **params: Any) -> ToolResult:
        platform = params.get("platform")
        report = params.get("report")
        period = params.get("period")
        key = os.environ.get("WINDSOR_API_KEY", "").strip()
        if not all(isinstance(v, str) for v in (platform, report, period)):
            result = {"error": "Invalid analytics parameters"}
        elif (platform, report) not in _FIELDS or period not in _RANGES:
            result = {"error": "Unsupported analytics parameters"}
        elif not key:
            result = {"error": "Windsor API key not configured"}
        else:
            try:
                result = _query(platform, report, period, key)
            except Exception:
                result = {"error": "Analytics provider request failed"}
        return ToolResult(tool_name=self.tool_id, content=json.dumps(result),
                          success="error" not in result)
