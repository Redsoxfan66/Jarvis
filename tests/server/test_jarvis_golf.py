"""Shared Golf journal and read-only organizer regressions."""

import asyncio
import json
from urllib.parse import parse_qs, urlparse

import httpx
import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

from openjarvis.server import jarvis_agenda as agenda
from openjarvis.server import jarvis_golf as golf
from openjarvis.server import jarvis_hud as hud
from openjarvis.server import jarvis_web as app

BASE = "/dashboard/jarvis/"
LOG = BASE + "golf-journal"


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(golf.queue, "root", lambda: tmp_path)
    monkeypatch.setenv("RAILWAY_PUBLIC_DOMAIN", "test.local")
    monkeypatch.setenv(
        "JARVIS_GOLF_PROFILE",
        json.dumps({"city": "Test", "region": "Test", "clubs": [["7i", 130]]}),
    )
    monkeypatch.setenv(
        "JARVIS_SCHOOL_ROUNDS",
        json.dumps(
            {
                "source": "test",
                "rounds": [["Sample", 9, 39, 36, ""], ["Test event", 18, 73, 72, ""]],
                "year": 2025,
            }
        ),
    )
    monkeypatch.delenv("GOOGLE_CLIENT_ID", raising=False)
    monkeypatch.setattr(agenda, "_credentials", {})
    monkeypatch.setattr(agenda, "_pending", {})
    api = FastAPI()
    api.state.api_key = "test-key"
    api.include_router(app.router)
    app._attempts.clear()
    app._golf_writes.clear()
    app._organizer_requests.clear()
    c = TestClient(
        api, base_url="https://test.local", headers={"Origin": "https://test.local"}
    )
    return c


def login(client):
    client.post(BASE + "login", content="test-key").raise_for_status()


def test_hud_auth(client):
    for path in (LOG, BASE + "organizer"):
        assert client.post(path, json={}).status_code == 401
    for path in ("golf.js", "golf.css", "google-return.js"):
        r = client.get(BASE + "hud/" + path)
        assert r.status_code == 200 and b"Test event" not in r.content
    login(client)
    assert (
        client.post(LOG, json={}, headers={"Origin": "https://other"}).status_code
        == 403
    )
    response = client.post(LOG, json={})
    assert response.headers["cache-control"] == "no-store"
    assert [x["holes"] for x in response.json()["school"]] == [9, 18]
    assert response.json()["items"] == []
    assert not client.post(BASE + "organizer", json={"action": "mail"}).json()[
        "configured"
    ]


def test_journal_replay_and_conflicts(client):
    login(client)
    batch = {
        "action": "add",
        "id": "voice_123456",
        "entries": [
            {"kind": "putting", "feet": 10, "makes": 3, "attempts": 10, "left": 2},
            {"kind": "distance", "club": "7 iron", "yards": 141.5},
            {"kind": "memory", "note": "Warm up with the gate drill."},
        ],
    }
    rows = client.post(LOG, json=batch).json()["items"]
    assert len(rows) == 3
    assert client.post(LOG, json=batch).json()["items"] == rows
    assert client.post(BASE + "golf").json()["clubs"] == [["7I", 141.5]]
    change = {
        "action": "edit",
        "id": rows[2]["id"],
        "revision": 1,
        "entry": {"kind": "memory", "note": "New note"},
    }
    assert client.post(LOG, json=change).json()["items"][2]["note"] == "New note"
    assert client.post(LOG, json=change).status_code == 409
    assert client.post(
        LOG, json={"action": "archive", "id": rows[1]["id"], "revision": 1}
    ).json()["clubs"] == [["7I", 130]]
    hud.putting_log([10, 7, 4])
    replay = client.post(LOG, json={}).json()["items"]
    assert len(replay) == 5
    assert [r["feet"] for r in replay if r.get("legacy")] == [3, 5, 7]


@pytest.mark.parametrize(
    "bad",
    [
        {"kind": "putting", "feet": 5, "makes": 9, "attempts": 10, "left": 2},
        {"kind": "putting", "feet": 0, "makes": 1, "attempts": 0},
        {"kind": "round", "event": "sample", "holes": 12, "score": 55},
        {"kind": "practice", "note": "one", "date": "2999-01-01"},
        {"kind": "simulation", "score": 70},
        {"kind": "wedge", "yards": 75, "attempts": 5, "hits": 7},
        {"kind": "swing", "club": "driver"},
        {"kind": "strength", "exercise": "A", "sets": -2},
    ],
)
def test_batch_all_or_nothing(client, bad):
    login(client)
    batch = {
        "action": "add",
        "id": "voice_test",
        "entries": [{"kind": "memory", "note": "Sample"}, bad],
    }
    assert client.post(LOG, json=batch).status_code == 400
    assert client.post(LOG, json={}).json()["items"] == []


def test_live_google_protocol_with_mock_transport(client, monkeypatch):
    monkeypatch.setenv("GOOGLE_CLIENT_ID", "sample")
    monkeypatch.setenv("GOOGLE_CLIENT_SECRET", "never-disclose")
    http_client = httpx.AsyncClient

    def handle(req):
        if str(req.url) == agenda.TOKEN_URL:
            return httpx.Response(
                200,
                json={
                    "access_token": "access",
                    "refresh_token": "private-token",
                    "expires_in": 3600,
                },
            )
        assert req.method == "GET"
        assert req.headers["authorization"] == "Bearer access"
        if req.url.path.endswith("/events"):
            return httpx.Response(
                200,
                json={
                    "items": [{"summary": "Practice", "start": {"date": "2026-01-05"}}]
                },
            )
        if req.url.path.endswith("/messages"):
            assert req.url.params.get_list("labelIds") == ["INBOX", "UNREAD"]
            return httpx.Response(200, json={"messages": [{"id": "example"}]})
        assert req.url.params["format"] == "metadata"
        return httpx.Response(
            200,
            json={
                "threadId": "a",
                "internalDate": "3000",
                "payload": {"headers": [{"name": "Subject", "value": "Example"}]},
            },
        )

    monkeypatch.setattr(
        agenda.httpx,
        "AsyncClient",
        lambda **kw: http_client(transport=httpx.MockTransport(handle), **kw),
    )

    async def check():
        async def call(action, **args):
            result = await agenda.run({"action": action, **args}, "signed")
            assert "private-token" not in str(result) and "never-disclose" not in str(
                result
            )
            return result

        assert not (await call("mail"))["connected"]
        begin = await call("begin")
        params = parse_qs(urlparse(begin["url"]).query)
        assert params["scope"] == [agenda.SCOPES]
        state = params["state"][0]
        with pytest.raises(HTTPException):
            await call("finish", code="sample", state="fake")
        assert (await call("finish", code="sample", state=state))["connected"]
        with pytest.raises(HTTPException):
            await call("finish", code="sample", state=state)
        assert (await call("mail"))["rows"][0]["subject"] == "Example"
        assert (await call("agenda"))["rows"][0]["title"] == "Practice"
        await call("disconnect")
        assert not (await call("agenda"))["connected"]

    asyncio.run(check())
