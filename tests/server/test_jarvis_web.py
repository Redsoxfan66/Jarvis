"""Private JARVIS web route authentication and session tests."""
from fastapi import FastAPI
from fastapi.testclient import TestClient

from openjarvis.server import jarvis_web


def make_client(monkeypatch):
    monkeypatch.setenv("RAILWAY_PUBLIC_DOMAIN", "example.test")
    app = FastAPI()
    app.state.api_key = "test-access-key"
    app.include_router(jarvis_web.router)
    jarvis_web._attempts.clear()
    jarvis_web._starts.clear()
    return TestClient(app, base_url="https://example.test")


def test_authentication_and_logout(monkeypatch):
    client = make_client(monkeypatch)
    origin = {"Origin": "https://example.test"}
    assert client.get("/jarvis").status_code == 200
    assert client.get("/jarvis/status").json() == {"unlocked": False}
    assert client.post("/jarvis/session", headers=origin, content="v=0").status_code == 401
    assert client.post("/jarvis/login", headers=origin, content="bad").status_code == 401
    response = client.post("/jarvis/login", headers=origin, content="test-access-key")
    assert response.status_code == 200
    assert "HttpOnly" in response.headers["set-cookie"]
    assert "Secure" in response.headers["set-cookie"]
    assert "test-access-key" not in response.headers["set-cookie"]
    assert client.get("/jarvis/status").json() == {"unlocked": True}
    assert client.post("/jarvis/session", headers=origin, content="bad").status_code == 400
    assert client.post("/jarvis/analytics", headers={"Origin": "https://other.test"}, json={}).status_code == 403
    assert client.post("/jarvis/logout", headers=origin).status_code == 200
    assert client.get("/jarvis/status").json() == {"unlocked": False}


def test_iphone_install_metadata(monkeypatch):
    client = make_client(monkeypatch)
    html = client.get("/jarvis/").text
    assert 'rel="apple-touch-icon"' in html
    assert 'rel="manifest"' in html
    manifest = client.get("/jarvis/manifest.webmanifest").json()
    assert manifest["display"] == "standalone"
    assert manifest["start_url"] == "/jarvis/"
    icon = client.get("/jarvis/icon/180.png")
    assert icon.status_code == 200
    assert icon.content.startswith(b"\x89PNG\r\n\x1a\n")
    assert client.get("/jarvis/icon/9999.png").status_code == 404
