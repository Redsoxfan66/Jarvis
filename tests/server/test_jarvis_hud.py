"""Regression tests for desktop-only Jarvis feeds, assets and voice configuration."""

import asyncio
import json
from datetime import date

import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from openjarvis.server import jarvis_hud as hud
from openjarvis.server import jarvis_web as app

BASE = "/dashboard/jarvis/"


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setenv("RAILWAY_PUBLIC_DOMAIN", "unit.test")
    monkeypatch.setenv("OPENAI_API_KEY", "placeholder")
    monkeypatch.setenv(
        "JARVIS_GOLF_PROFILE",
        json.dumps({"city": "TestCity", "region": "TestState", "clubs": [["PW", 120]]}),
    )
    monkeypatch.setattr(hud, "_cache", {})
    server = FastAPI()
    server.include_router(app.router)
    server.state.api_key = "test-key"
    app._attempts.clear()
    app._starts.clear()
    return TestClient(
        server, base_url="https://unit.test", headers={"Origin": "https://unit.test"}
    )


def test_desktop_assets_and_private_data(client):
    for asset in ("globe.js", "desktop.js", "desktop.css", "workshop.webp"):
        r = client.get(BASE + "hud/" + asset)
        assert r.is_success and len(r.content) > 1000
        assert b"TestCity" not in r.content
    assert client.get(BASE + "hud/jarvis_web.py").status_code == 404
    for url in ("golf", "feed/SP500", "feed/world"):
        assert client.post(BASE + url).status_code == 401
    client.post(BASE + "login", content="test-key").raise_for_status()
    assert client.post(BASE + "feed/unknown").status_code == 404
    assert client.post(BASE + "golf").json()["city"] == "TestCity"
    assert (
        client.post(BASE + "golf", headers={"Origin": "https://other.test"}).status_code
        == 403
    )
    client.post(BASE + "logout").raise_for_status()
    assert client.post(BASE + "golf").status_code == 401


def test_rss_only_accepts_recent_trusted_articles():
    item = """<item><title>Sample</title><link>https://www.bbc.com/example</link>
    <pubDate>Wed, 01 Jan 2025 00:00:00 GMT</pubDate></item>"""
    data = (
        "<rss><channel>"
        + item
        + item.replace("www.bbc.com", "www.bbc.com.example.org")
        + item.replace("https://www.bbc.com/", "javascript:")
        + item.replace("2025", "2024").replace("example", "old")
        + item
        + "</channel></rss>"
    )
    stories = hud.headlines("world", data.encode(), 1735689650)["stories"]
    assert [s["url"] for s in stories] == ["https://www.bbc.com/example"]
    with pytest.raises(ValueError):
        hud.headlines("tech", b"<!DOCTYPE rss><rss/>", 1740000000)


def test_delayed_closes_and_missing_data():
    rows = [("2026-01-06", "123"), ("2026-01-05", "."), ("2026-01-02", "100")]
    rows.extend([("bad", "45"), ("2026-01-01", "NaN"), ("2026-01-07", "200")])
    r = hud.series("SP500", rows, "FRED", date(2026, 1, 6))
    assert r["prices"] == [("2026-01-02", 100), ("2026-01-06", 123)]
    with pytest.raises(ValueError):
        hud.series("SP500", rows, "FRED", date(2026, 2, 8))


def test_feed_cache_and_failure(monkeypatch, client):
    seen = []

    async def fake(topic):
        seen.append(topic)
        if topic == "world":
            raise httpx.ConnectError("private exception")
        return {"source": "Example"}

    monkeypatch.setattr(hud, "_fetch", fake)
    client.post(BASE + "login", content="test-key").raise_for_status()
    for _ in range(2):
        assert client.post(BASE + "feed/tech").json() == {"source": "Example"}
        r = client.post(BASE + "feed/world")
        assert "error" in r.json() and "private" not in r.text
    assert seen == ["tech", "world"]


def test_market_provider_fallback(monkeypatch):
    from datetime import datetime, timedelta, timezone

    now = datetime.now(timezone.utc)
    stamps = [int((now - timedelta(days=n)).timestamp()) for n in (2, 1, 0)]

    async def fake(client, url):
        if "fred.stlouisfed.org" in url:
            return b"<html>unavailable</html>"
        return json.dumps(
            {
                "chart": {
                    "result": [
                        {
                            "timestamp": stamps,
                            "indicators": {"quote": [{"close": [111, 112, 118]}]},
                        }
                    ]
                }
            }
        ).encode()

    monkeypatch.setattr(hud, "download", fake)
    r = asyncio.run(hud._fetch("DJIA"))
    assert r["source"] == "Yahoo Finance"
    assert [p[1] for p in r["prices"]] == [111, 112]


def test_desktop_voice_is_opt_in(monkeypatch, client):
    sessions = []

    async def capture(self, url, **kwargs):
        sessions.append(json.loads(kwargs["files"]["session"][1]))
        return httpx.Response(200, content=b"v=0")

    monkeypatch.setattr(httpx.AsyncClient, "post", capture)
    client.post(BASE + "login", content="test-key").raise_for_status()
    for headers in ({}, {"X-Jarvis-Desktop": "1"}):
        client.post(BASE + "session", content="v=0", headers=headers).raise_for_status()
    phone, desktop = sessions
    assert hud.DIRECTION not in phone["instructions"]
    assert hud.TOOL not in phone["tools"]
    assert hud.DIRECTION in desktop["instructions"]
    assert hud.TOOL in desktop["tools"]
    assert phone["audio"] == desktop["audio"]


def test_desktop_analytics_guide_and_phone_schema(monkeypatch, client):
    sessions = []

    async def capture(self, url, **kwargs):
        sessions.append(json.loads(kwargs["files"]["session"][1]))
        return httpx.Response(200, content=b"v=0")

    monkeypatch.setenv("WINDSOR_API_KEY", "placeholder")
    monkeypatch.setattr(httpx.AsyncClient, "post", capture)
    client.post(BASE + "login", content="test-key").raise_for_status()
    for headers in ({"X-Jarvis-Desktop": "1"}, {}):
        client.post(BASE + "session", content="v=0", headers=headers).raise_for_status()
    desktop, phone = sessions
    assert hud.CONTROL in desktop["tools"] and hud.CONTROL not in phone["tools"]
    assert "pull up Instagram analytics" in desktop["instructions"]
    assert "pull up Instagram analytics" not in phone["instructions"]

    def analytics(session):
        return next(t for t in session["tools"] if t["name"] == "social_analytics")

    assert "highlight" not in analytics(phone)["parameters"]["properties"]
    assert "peak" in analytics(desktop)["parameters"]["properties"]["highlight"]["enum"]
    assert "highlight" not in analytics(desktop)["parameters"]["required"]
    assert client.get(BASE + "hud/insights.js").is_success


def test_private_putting_history(monkeypatch, client, tmp_path):
    from openjarvis.server import jarvis_queue as queue

    monkeypatch.setattr(queue, "root", lambda: tmp_path)
    app._putting_writes.clear()
    url = BASE + "putting"
    assert client.post(url, json={}).status_code == 401
    client.post(BASE + "login", content="test-key").raise_for_status()
    assert client.post(url, json={}).json() == []
    assert (
        client.post(url, headers={"Origin": "https://other.test"}, json={}).status_code
        == 403
    )
    for scores in (
        None,
        [],
        [1, 2],
        [True, 3, 2],
        [11, 2, 3],
        [-1, 0, 0],
        [1.5, 0, 10],
        ["5", 2, 1],
    ):
        assert client.post(url, json={"scores": scores}).status_code == 400
    for i in range(8):
        r = client.post(url, json={"scores": [i, 0, 10]})
        assert r.json()[0]["scores"] == [i, 0, 10]
    history = client.post(url, json={})
    assert history.headers["cache-control"] == "no-store"
    assert [r["scores"][0] for r in history.json()] == [7, 6, 5, 4, 3, 2, 1]
    assert queue.listing() == []
    client.post(BASE + "logout").raise_for_status()
    assert client.post(url, json={}).status_code == 401
