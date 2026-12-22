"""Bounded advanced reasoning, private static previews and reviewed publishing."""
from __future__ import annotations
import hashlib
import html
import json
import logging
import os
import re
import secrets
import time
from urllib.parse import urlparse

import httpx
from fastapi import HTTPException

MODEL = "gpt-6.1-terra"
PREVIEWS = {}
UPLOADS = {}
MAX_VIDEO = 45 * 1024 * 1024


async def reason(prompt, system, tokens=3500):
    key = os.environ.get("OPENAI_API_KEY", "").strip()
    if not key:
        raise HTTPException(503, "OpenAI is not configured")
    try:
        async with httpx.AsyncClient(timeout=90, follow_redirects=False) as client:
            response = await client.post(
                "https://api.openai.com/v1/chat/completions",
                headers={"Authorization": "Bearer " + key, "OpenAI-Safety-Identifier": hashlib.sha256(key.encode()).hexdigest()},
                json={"model": MODEL, "max_completion_tokens": tokens, "reasoning_effort": "low",
                      "messages": [{"role": "system", "content": system},
                                   {"role": "user", "content": prompt}]},
            )
        if not response.is_success:
            raise HTTPException(502, f"Advanced model returned HTTP {response.status_code}")
        choice = response.json()["choices"][0]
        value = choice["message"]["content"]
        if not isinstance(value, str) or not value.strip() or choice.get("finish_reason") == "length":
            raise ValueError("Incomplete response")
        return value.strip()
    except (httpx.HTTPError, ValueError, KeyError, TypeError, IndexError):
        raise HTTPException(502, "Advanced model did not return a complete result") from None


def _text(value, limit=400):
    return html.escape(value[:limit], quote=True) if isinstance(value, str) else ""


def _color(value, fallback):
    return value if isinstance(value, str) and re.fullmatch(r"#[0-9a-fA-F]{6}", value) else fallback


def render_site(spec):
    """Render escaped data only, with no generated executable code or external assets."""
    if not isinstance(spec, dict) or not isinstance(spec.get("sections"), list):
        raise ValueError("Invalid site specification")
    name = _text(spec.get("name"), 80) or "New website"
    heading = _text(spec.get("headline"), 130) or name
    tagline = _text(spec.get("tagline"), 400)
    accent = _color(spec.get("accent"), "#68e0ef")
    bg = _color(spec.get("background"), "#08151e")
    fg = _color(spec.get("foreground"), "#f4f8fc")
    sections, nav = [], []
    for i, section in enumerate(spec["sections"][:8]):
        if not isinstance(section, dict):
            continue
        title = _text(section.get("title"), 100)
        nav.append(f'<a href="#s{i}">{title}</a>')
        cards = []
        items = section.get("cards", [])
        if isinstance(items, list):
            for card in items[:6]:
                if isinstance(card, dict):
                    cards.append(f'<article><h3>{_text(card.get("title"),100)}</h3><p>{_text(card.get("text"),600)}</p></article>')
        sections.append(f'<section id="s{i}"><h2>{title}</h2><p>{_text(section.get("text"),800)}</p><div class="grid">{"".join(cards)}</div></section>')
    if not sections:
        raise ValueError("Empty site")
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{name}</title><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><style>
*{{box-sizing:border-box}}html{{scroll-behavior:smooth}}body{{margin:0;background:{bg};color:{fg};font:16px/1.65 system-ui,sans-serif}}header,main,footer{{max-width:1180px;margin:auto;padding:24px}}header{{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:18px}}nav{{display:flex;flex-wrap:wrap;gap:20px}}a{{color:{fg};text-decoration:none}}a:hover{{text-decoration:underline}}.brand{{font-weight:800;letter-spacing:.12em}}.hero{{padding:clamp(60px,12vw,150px) 0;background:radial-gradient(ellipse at 75% 20%,{accent}33,transparent 65%)}}h1{{font-size:clamp(40px,8vw,88px);line-height:1.02;letter-spacing:-.05em;max-width:950px;margin:0 0 24px}}h2{{font-size:clamp(25px,4vw,44px);line-height:1.15}}p{{max-width:760px;opacity:.85}}.cta{{display:inline-block;margin-top:20px;background:{accent};color:#071019;padding:13px 22px;border-radius:8px;font-weight:750}}section{{padding:42px 0;border-top:1px solid {fg}22}}.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr));gap:18px}}article{{border:1px solid {fg}24;background:{fg}09;border-radius:16px;padding:22px}}article h3{{color:{accent};margin-top:0}}footer{{border-top:1px solid {fg}22;font-size:13px}}@media(max-width:600px){{header,main,footer{{padding:18px}}nav{{gap:12px;font-size:13px}}}}</style></head><body><header><div class="brand">{name}</div><nav>{"".join(nav)}</nav></header><main><div class="hero"><h1>{heading}</h1><p>{tagline}</p><a class="cta" href="#s0">{_text(spec.get("cta"),60) or "Explore"}</a></div>{"".join(sections)}</main><footer>{name} · Website preview</footer></body></html>"""


def _prune(store, maximum):
    now = time.monotonic()
    for key, (expires, _) in list(store.items()):
        if expires <= now:
            store.pop(key, None)
    while len(store) >= maximum:
        store.pop(next(iter(store)))


async def build_site(brief):
    if not isinstance(brief, str) or not 1 <= len(brief.strip()) <= 3000:
        raise HTTPException(400, "Describe the website in 1–3000 characters")
    raw = await reason(brief, "Create an age-appropriate, polished responsive static website design. Return only valid JSON with name, headline, tagline, cta, accent, background, foreground (six-digit hex colors), and sections: an array of 3–8 objects with title, text, cards (array of objects with title and text). Follow the user's style and content requirements. Use meaningful original copy, no false testimonials or claims, no sensitive personal information, no links to restricted content, no code, no secret requests. Do not pretend forms, payments or backend functionality work.", tokens=5000)
    try:
        fence = chr(96) * 3
        if raw.startswith(fence):
            raw = raw.split("\n", 1)[1].rsplit(fence, 1)[0]
        site = render_site(json.loads(raw))
    except (ValueError, IndexError, TypeError):
        raise HTTPException(502, "Could not render the website specification") from None
    _prune(PREVIEWS, 12)
    token = secrets.token_urlsafe(24)
    PREVIEWS[token] = (time.monotonic() + 3600, site)
    return {"status": "preview_ready", "preview": "/dashboard/jarvis/preview/" + token,
            "download": "/dashboard/jarvis/preview/" + token + "?download=1",
            "note": "Private static preview, expires in one hour or on redeployment. Not a public deployment or working backend."}


def preview(token):
    item = PREVIEWS.get(token)
    if not item or item[0] <= time.monotonic():
        raise HTTPException(404, "Preview expired; generate a new one")
    return item[1]


def _config(platform):
    key = os.environ.get("WINDSOR_API_KEY", "").strip()
    account = os.environ.get("WINDSOR_" + platform.upper() + "_ACCOUNT", "").strip()
    if not key or not account:
        raise HTTPException(503, platform + " account or API key not configured")
    return key, account


async def _action(platform, action, params=None, video=None, mime=None):
    key, account = _config(platform)
    url = "https://connectors.windsor.ai/" + platform + "/actions"
    # The provider requires its secret in the URL; suppress HTTP request URL logging.
    logging.getLogger("httpx").setLevel(logging.WARNING)
    logging.getLogger("httpcore").setLevel(logging.WARNING)
    try:
        async with httpx.AsyncClient(timeout=100, follow_redirects=False) as client:
            if video is not None:
                ext = "mov" if mime == "video/quicktime" else "mp4"
                r = await client.post(url, params={"api_key": key},
                    data={"account": account, "action": action, "params": "{}"},
                    files={"file": ("video." + ext, video, mime)})
            else:
                r = await client.post(url, params={"api_key": key},
                    json={"account": account, "action": action, "params": params})
        if not r.is_success:
            return {"status": "failed_or_unknown", "note": f"Provider HTTP {r.status_code}; check the destination before retrying."}
        result = r.json()
        if not isinstance(result, dict) or result.get("error") or not result.get("result"):
            return {"status": "failed_or_unknown", "note": "Provider did not confirm the operation; check the account."}
        return {"status": "provider_confirmed", "data": result.get("data")}
    except (httpx.HTTPError, ValueError, TypeError):
        return {"status": "failed_or_unknown", "note": "Provider response unavailable; check the destination before retrying."}


def _video_url(data):
    """Use only a HTTPS URL returned by the actual upload action."""
    if isinstance(data, str):
        p = urlparse(data)
        return data if p.scheme == "https" and p.hostname and not p.username and len(data) <= 2083 else None
    if isinstance(data, list):
        for value in data[:10]:
            url = _video_url(value)
            if url:
                return url
    if isinstance(data, dict):
        for key in ("video_url", "video_urls", "url", "urls", "links", "files", "videos"):
            if key in data:
                url = _video_url(data[key])
                if url:
                    return url
    return None


async def upload_video(video, mime):
    if mime not in {"video/mp4", "video/quicktime"} or len(video) < 12 or len(video) > MAX_VIDEO or video[4:8] != b"ftyp":
        raise HTTPException(400, "Select a valid MP4 or MOV under 45 MB")
    result = await _action("instagram", "upload_video", video=video, mime=mime)
    url = _video_url(result.get("data"))
    if not url:
        raise HTTPException(502, "Video upload not confirmed or provider returned no usable link")
    _prune(UPLOADS, 8)
    token = secrets.token_urlsafe(24)
    UPLOADS[token] = (time.monotonic() + 300, url)
    return {"token": token, "note": "Video temporarily uploaded to Windsor; not published. Review and approve within five minutes."}


async def publish(payload):
    if not isinstance(payload, dict) or payload.get("confirm") is not True:
        raise HTTPException(400, "Review and explicitly approve publishing")
    token = payload.get("token")
    platforms = payload.get("platforms")
    title, caption = payload.get("title"), payload.get("caption")
    audience, privacy = payload.get("made_for_kids"), payload.get("privacy")
    if (not isinstance(token, str) or not isinstance(platforms, list) or not platforms
            or len(platforms) > 2 or any(not isinstance(p, str) or p not in ("instagram", "youtube") for p in platforms)
            or len(set(platforms)) != len(platforms)
            or not isinstance(title, str) or not 1 <= len(title.strip()) <= 100
            or not isinstance(caption, str) or len(caption) > 2200
            or not isinstance(audience, bool) or privacy not in ("private", "unlisted", "public")):
        raise HTTPException(400, "Review title, caption, platforms, audience and visibility")
    for platform in platforms:
        _config(platform)
    item = UPLOADS.pop(token, None)
    if not item or item[0] <= time.monotonic():
        raise HTTPException(409, "Upload expired or already submitted; check destinations before retrying")
    url = item[1]
    results = {}
    for platform in platforms:
        if platform == "instagram":
            result = await _action(platform, "create_video_post", {"video_url": url, "caption": caption, "is_ai_generated": bool(payload.get("ai_generated"))})
        else:
            result = await _action(platform, "upload_video", {"video_url": url, "title": title, "description": caption, "made_for_kids": audience, "privacy_status": privacy})
        results[platform] = {"status": result["status"], "note": result.get("note", "Provider confirmed request; check processing and visibility in destination app.")}
    return {"results": results, "note": "Do not retry an uncertain result without checking the destination to avoid duplicate posts."}
