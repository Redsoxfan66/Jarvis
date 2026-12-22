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
    assert client.get("/dashboard/jarvis").status_code == 200
    assert client.get("/dashboard/jarvis/status").json() == {"unlocked": False}
    assert client.post("/dashboard/jarvis/session", headers=origin, content="v=0").status_code == 401
    assert client.post("/dashboard/jarvis/login", headers=origin, content="bad").status_code == 401
    response = client.post("/dashboard/jarvis/login", headers=origin, content="test-access-key")
    assert response.status_code == 200
    assert "HttpOnly" in response.headers["set-cookie"]
    assert "Secure" in response.headers["set-cookie"]
    assert "test-access-key" not in response.headers["set-cookie"]
    assert client.get("/dashboard/jarvis/status").json() == {"unlocked": True}
    assert client.post("/dashboard/jarvis/session", headers=origin, content="bad").status_code == 400
    assert client.post("/dashboard/jarvis/analytics", headers={"Origin": "https://other.test"}, json={}).status_code == 403
    assert client.post("/dashboard/jarvis/logout", headers=origin).status_code == 200
    assert client.get("/dashboard/jarvis/status").json() == {"unlocked": False}


def test_iphone_install_metadata(monkeypatch):
    client = make_client(monkeypatch)
    html = client.get("/dashboard/jarvis/").text
    assert 'rel="apple-touch-icon"' in html
    assert 'rel="manifest"' in html
    manifest = client.get("/dashboard/jarvis/manifest.webmanifest").json()
    assert manifest["display"] == "standalone"
    assert manifest["start_url"] == "/dashboard/jarvis/"
    icon = client.get("/dashboard/jarvis/icon/180.png")
    assert icon.status_code == 200
    assert icon.content.startswith(b"\x89PNG\r\n\x1a\n")
    assert client.get("/dashboard/jarvis/icon/9999.png").status_code == 404


def test_voice_entry_uses_cache_safe_path(monkeypatch):
    client = make_client(monkeypatch)
    page = client.get("/dashboard/jarvis/")
    assert page.status_code == 200
    assert "J.A.R.V.I.S." in page.text
    assert 'src="/dashboard/jarvis/app.js"' in page.text
    assert client.get("/dashboard/jarvis/app.js").status_code == 200
    assert client.get("/dashboard/jarvis/style.css").status_code == 200
    manifest = client.get("/dashboard/jarvis/manifest.webmanifest").json()
    assert manifest["scope"] == "/dashboard/jarvis/"


def test_trusted_device_cookie(monkeypatch):
    client = make_client(monkeypatch)
    response = client.post("/dashboard/jarvis/login",
        headers={"Origin": "https://example.test", "X-Jarvis-Trusted-Device": "yes"},
        content="test-access-key")
    assert response.status_code == 200
    assert "Max-Age=604800" in response.headers["set-cookie"]
    assert "HttpOnly" in response.headers["set-cookie"]


def test_draft_rejects_unauthorized_or_empty_topic(monkeypatch):
    client = make_client(monkeypatch)
    origin = {"Origin": "https://example.test"}
    assert client.post("/dashboard/jarvis/draft", headers=origin, json={"topic": "Golf"}).status_code == 401
    client.post("/dashboard/jarvis/login", headers=origin, content="test-access-key")
    assert client.post("/dashboard/jarvis/draft", headers=origin, json={"topic": ""}).status_code == 400
    assert client.post("/dashboard/jarvis/draft", headers=origin, json={"topic": "x"*501}).status_code == 400


def test_v41_controls(monkeypatch):
    client = make_client(monkeypatch)
    html = client.get("/dashboard/jarvis/").text
    for value in ('4.2', 'Call JARVIS', 'id="generateCaption"', 'id="saveDraft"', 'id="callReminder"', 'id="notesFile"', 'id="buildSite"', 'id="publishDirect"', 'id="reason"'):
        assert value in html


def test_v4_endpoints_protected(monkeypatch):
    client = make_client(monkeypatch)
    origin = {"Origin": "https://example.test"}
    for path in ("build", "reason", "video-upload", "publish"):
        assert client.post("/dashboard/jarvis/" + path, headers=origin, content="{}").status_code == 401
    assert client.get("/dashboard/jarvis/preview/invalid").status_code == 401
    client.post("/dashboard/jarvis/login", headers=origin, content="test-access-key")
    assert client.post("/dashboard/jarvis/publish", headers=origin, json={}).status_code == 400
    assert client.get("/dashboard/jarvis/preview/invalid").status_code == 404


def test_v4_site_escapes_user_input():
    from openjarvis.server.jarvis_v4 import render_site
    site = render_site({"name": "<script>alert(1)</script>", "accent": "red; background:url(https://example.org)", "sections": [{"title": "Hello", "text": "<img src=x onerror=alert(1)>"}]})
    assert "<script>" not in site
    assert "<img" not in site
    assert "example.org" not in site
    assert "&lt;script&gt;" in site


def test_v41_hologram_and_voice_visualizer(monkeypatch):
    client = make_client(monkeypatch)
    page = client.get("/dashboard/jarvis/").text
    script = client.get("/dashboard/jarvis/app.js").text
    style = client.get("/dashboard/jarvis/style.css").text
    assert 'id="voiceWave"' in page
    assert page.count('class="spectrum-bar"') == 48
    assert "getByteTimeDomainData" in script
    assert "attachMeter" in script
    assert "stopMeter()" in script
    assert "prefers-reduced-motion" in style
    assert "hudSpin" in style


def test_v42_imported_profile_is_private_and_separate(monkeypatch, tmp_path):
    from openjarvis.server import jarvis_personal

    marker = "Synthetic profile for testing only."
    monkeypatch.setenv("JARVIS_IMPORTED_PROFILE", marker)
    monkeypatch.setattr(jarvis_personal, "get_data_dir", lambda: tmp_path)
    client = make_client(monkeypatch)
    origin = {"Origin": "https://example.test"}
    assert marker not in client.get("/dashboard/jarvis/").text
    assert client.post("/dashboard/jarvis/memory", headers=origin, json={}).status_code == 401
    client.post("/dashboard/jarvis/login", headers=origin, content="test-access-key")
    assert client.post("/dashboard/jarvis/memory", headers=origin, json={}).json() == {"notes": "", "profile": marker}
    assert jarvis_personal.notes() == marker
    jarvis_personal.explicit_memory("Remember that I prefer concise responses")
    assert marker in jarvis_personal.notes()
    assert marker not in jarvis_personal.local_notes()
    cleared = client.post("/dashboard/jarvis/memory", headers=origin, json={"notes": ""})
    assert cleared.json() == {"notes": "", "profile": marker}
    assert jarvis_personal.notes() == marker


def test_v42_voice_stability_controls(monkeypatch):
    client = make_client(monkeypatch)
    script = client.get("/dashboard/jarvis/app.js").text
    assert "responseBusy" in script
    assert "playbackBusy" in script
    assert "output_audio_buffer.stopped" in script
    assert "pendingFollowUp" in script
    assert "handledCalls" in script
    assert "Promise.all(calls.map" in script
    assert "returned_video_count" in script
    assert "now-meterLastPaint<66" in script
    assert "resetVoiceTurn()" in script
