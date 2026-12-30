"""Optional Google account, read-only. Credentials stay in server memory."""

from __future__ import annotations

import asyncio
import hashlib
import os
import secrets
import time
from datetime import datetime, timezone
from urllib.parse import urlencode

import httpx
from fastapi import HTTPException

TOKEN_URL = "https://oauth2.googleapis.com/token"
GMAIL = "https://gmail.googleapis.com/gmail/v1/users/me/messages"
CALENDAR = "https://www.googleapis.com/calendar/v3/calendars/primary/events"
SCOPES = "https://www.googleapis.com/auth/gmail.metadata https://www.googleapis.com/auth/calendar.events.readonly"
_pending = {}
_credentials = {}
_lock = asyncio.Lock()

TOOL = {
    "name": "open_organizer",
    "type": "function",
    "description": (
        "Show Mail for email updates or Calendar for agenda. "
        "View only, no sending or edits. For practice "
        "attendance use golf_view."
    ),
    "parameters": {
        "type": "object",
        "properties": {"view": {"type": "string", "enum": ["mail", "agenda"]}},
        "required": ["view"],
        "additionalProperties": False,
    },
}


def decode(r):
    if r.status_code in (400, 401, 403):
        raise HTTPException(
            403, "Check Google API access and reconnect with read permissions."
        )
    if not r.is_success:
        raise HTTPException(502, "Google is unavailable. Try again shortly.")
    return r.json()


async def exchange(client, config, grant):
    token = decode(await client.post(TOKEN_URL, data={**config, **grant}))
    return {
        "access": token["access_token"],
        "until": time.monotonic() + int(token["expires_in"]) - 90,
        "refresh": token.get("refresh_token", grant.get("refresh_token")),
    }


async def mail(client, headers):
    result = decode(
        await client.get(
            GMAIL,
            headers=headers,
            params={
                "labelIds": ["INBOX", "UNREAD"],
                "maxResults": 10,
                "fields": "messages(id),nextPageToken",
            },
        )
    )

    async def metadata(message):
        ident = message["id"]
        data = decode(
            await client.get(
                GMAIL + "/" + ident,
                headers=headers,
                params={
                    "format": "metadata",
                    "metadataHeaders": ["From", "Subject"],
                    "fields": "threadId,internalDate,payload(headers)",
                },
            )
        )
        fields = {
            h["name"].lower(): h["value"] for h in data["payload"].get("headers", [])
        }
        return {
            "from": fields.get("from", "Unknown sender")[:180],
            "subject": fields.get("subject", "(No subject)")[:280],
            "when": int(data["internalDate"]) / 1000,
            "thread": data["threadId"],
        }

    return {
        "rows": await asyncio.gather(
            *(metadata(m) for m in result.get("messages", []))
        ),
        "more": bool(result.get("nextPageToken")),
    }


async def events(client, headers):
    result = decode(
        await client.get(
            CALENDAR,
            headers=headers,
            params={
                "timeMin": datetime.now(timezone.utc).isoformat(),
                "maxResults": 30,
                "singleEvents": "true",
                "orderBy": "startTime",
                "fields": "items(start,summary,htmlLink)",
            },
        )
    )
    return {
        "rows": [
            {
                "title": e.get("summary", "Busy")[:280],
                "start": e["start"].get("dateTime") or e["start"].get("date"),
                "url": e.get("htmlLink", ""),
            }
            for e in result.get("items", [])
        ]
    }


async def run(data, cookie):
    domain = os.environ.get("RAILWAY_PUBLIC_DOMAIN", "")
    redirect = "https://" + domain + "/dashboard/jarvis/google-return"
    config = {
        "client_id": os.getenv("GOOGLE_CLIENT_ID"),
        "client_secret": os.getenv("GOOGLE_CLIENT_SECRET"),
    }
    if not isinstance(data, dict) or data.get("action") not in (
        "begin",
        "finish",
        "disconnect",
        "mail",
        "agenda",
    ):
        raise HTTPException(400, "Choose Mail or Calendar.")
    action = data["action"]
    if not domain or not all(config.values()):
        return {"configured": False, "connected": False, "redirect": redirect}
    now = time.monotonic()
    session = hashlib.sha256(cookie.encode()).digest()
    if action == "begin":
        for key, (_, expires) in list(_pending.items()):
            if expires < now:
                del _pending[key]
        state = secrets.token_urlsafe(32)
        _pending[state] = (session, now + 600)
        return {
            "url": "https://accounts.google.com/o/oauth2/v2/auth?"
            + urlencode(
                {
                    "client_id": config["client_id"],
                    "redirect_uri": redirect,
                    "response_type": "code",
                    "access_type": "offline",
                    "prompt": "consent",
                    "scope": SCOPES,
                    "state": state,
                }
            )
        }
    try:
        async with httpx.AsyncClient(timeout=12, follow_redirects=False) as client:
            async with _lock:
                if action == "disconnect":
                    _credentials.clear()
                    _pending.clear()
                    return {"connected": False, "configured": True}
                if action == "finish":
                    prev, until = _pending.pop(str(data.get("state")), (None, 0))
                    if not data.get("code") or prev != session or until < now:
                        raise HTTPException(
                            400, "Sign-in expired. Connect again from JARVIS."
                        )
                    tokens = await exchange(
                        client,
                        config,
                        {
                            "code": data["code"],
                            "redirect_uri": redirect,
                            "grant_type": "authorization_code",
                        },
                    )
                    _credentials.update(tokens)
                    _pending.clear()
                    return {"connected": True}
                if _credentials and now >= _credentials["until"]:
                    refresh = _credentials.get("refresh")
                    _credentials.clear()
                    if refresh:
                        _credentials.update(
                            await exchange(
                                client,
                                config,
                                {
                                    "refresh_token": refresh,
                                    "grant_type": "refresh_token",
                                },
                            )
                        )
                if not _credentials:
                    return {"configured": True, "connected": False}
                bearer = {"Authorization": "Bearer " + _credentials["access"]}
            rows = await (mail if action == "mail" else events)(client, bearer)
            return {"configured": True, "connected": True, **rows}
    except (httpx.HTTPError, ValueError, KeyError, TypeError) as err:
        raise HTTPException(502, "Could not refresh Google data. Try again.") from err
