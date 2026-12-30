"""Voice access, navigation and short wake phrase verification."""

import io
import json
import wave

import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from openjarvis.server import jarvis_web as app

BASE = "/dashboard/jarvis/"


@pytest.fixture
def client(monkeypatch):
    api = FastAPI()
    api.include_router(app.router)
    api.state.api_key = "test-key"
    monkeypatch.setenv("OPENAI_API_KEY", "placeholder")
    monkeypatch.setenv("RAILWAY_PUBLIC_DOMAIN", "example.test")
    app._attempts.clear()
    app._wake_checks.clear()
    app._starts.clear()
    return TestClient(
        api, base_url="https://example.test", headers={"Origin": "https://example.test"}
    )


def test_realtime_navigation_and_barge_in(client, monkeypatch):
    sessions = []

    async def capture(self, url, **kwargs):
        sessions.append(json.loads(kwargs["files"]["session"][1]))
        return httpx.Response(200, content=b"v=0")

    monkeypatch.setattr(httpx.AsyncClient, "post", capture)
    client.post(BASE + "login", content="test-key").raise_for_status()
    for headers in [{}, {"X-Jarvis-Desktop": "1"}]:
        client.post(BASE + "session", headers=headers, content="v=0").raise_for_status()
    assert len(sessions) == 2
    for config in sessions:
        assert config["audio"]["input"]["turn_detection"]["interrupt_response"]
        tools = {tool["name"]: tool for tool in config["tools"]}
        options = tools["golf_view"]["parameters"]["properties"]["view"]["enum"]
        assert set(["new_entry", "putting_log", "tournaments"]) <= set(options)
        assert "log" not in options
        assert "save_golf_results" in tools
        assert "golf_log" not in tools
        if "desktop_control" in tools:
            props = tools["desktop_control"]["parameters"]["properties"]
            assert "practice" not in props["view"]["enum"]
        assert "as sir" in config["instructions"]


def test_wake_gate(client, monkeypatch):
    replies = iter(
        [
            "Hey, Jarvis. Wake up!",
            "Jarvis, wake up and do something",
            "Wake up",
            "Don't say Jarvis wake up",
            "J.A.R.V.I.S., wake up.",
            "",
        ]
    )

    async def capture(self, url, **kwargs):
        assert url.endswith("/audio/transcriptions")
        assert "prompt" not in kwargs["data"]
        with wave.open(io.BytesIO(kwargs["files"]["file"][1]), "rb") as source:
            assert source.getnchannels() == 1
            assert source.getframerate() == 16000
            assert source.getnframes() == 16000
        return httpx.Response(200, json={"text": next(replies)})

    monkeypatch.setattr(httpx.AsyncClient, "post", capture)
    body = bytes(32000)

    def post(data=body, origin="https://example.test"):
        return client.post(
            BASE + "wake",
            content=data,
            headers={"Content-Type": "application/octet-stream", "Origin": origin},
        )

    assert post().status_code == 401
    client.post(BASE + "login", content="test-key").raise_for_status()
    assert post(origin="https://other.test").status_code == 403
    assert post(bytes(129000)).status_code == 413
    assert post(bytes(1000)).status_code == 400
    for result in (True, False, False, False, True, False):
        assert post().json() == {"wake": result}
    assert post().status_code == 429
