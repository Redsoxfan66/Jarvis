"""Verify a short post-clap phrase. Return a decision only, never the transcript."""

from __future__ import annotations

import io
import os
import re
import wave

import httpx
from fastapi import HTTPException

RATE = 16000
MAX_BYTES = 4 * RATE * 2


async def verify(pcm: bytes) -> bool:
    if len(pcm) % 2 or not RATE <= len(pcm) <= MAX_BYTES:
        raise HTTPException(400, "Invalid wake audio")
    key = os.environ.get("OPENAI_API_KEY", "").strip()
    if not key:
        raise HTTPException(503, "Voice is unavailable")
    output = io.BytesIO()
    with wave.open(output, "wb") as wav:
        wav.setparams((1, 2, RATE, 0, "NONE", ""))
        wav.writeframes(pcm)
    try:
        async with httpx.AsyncClient(timeout=9, follow_redirects=False) as client:
            res = await client.post(
                "https://api.openai.com/v1/audio/transcriptions",
                headers={"Authorization": "Bearer " + key},
                files={"file": ("wake.wav", output.getvalue(), "audio/wav")},
                data={
                    "model": "gpt-4o-mini-transcribe",
                    "language": "en",
                    "response_format": "json",
                },
            )
        if res.is_success:
            # Do not prompt the transcriber with the answer. Accept only the
            # whole wake phrase, never a substring or a command after it.
            text = res.json().get("text")
            if isinstance(text, str):
                words = re.sub(r"[^a-z0-9]+", " ", text.lower()).strip()
                return bool(
                    re.fullmatch(r"(?:hey )?(?:jarvis|j a r v i s) wake up", words)
                )
    except (httpx.HTTPError, ValueError, AttributeError):
        pass
    raise HTTPException(502, "Could not check the wake phrase")
