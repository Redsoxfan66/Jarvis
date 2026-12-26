"""Jarvis studio regression tests. Neither publishing nor AI calls leave this process."""

import asyncio
import io
import json
import time
import zipfile
from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient

from openjarvis.server import jarvis_queue as q
from openjarvis.server import jarvis_sites as sites
from openjarvis.server import jarvis_v4 as provider
from openjarvis.server import jarvis_web as web
from openjarvis.server.middleware import create_security_middleware

PATH = "/dashboard/jarvis/"
VIDEO = b"0000ftypisom000000000"
DATA = dict(
    title="Ep 3",
    caption="Test only",
    platforms=["instagram", "youtube"],
    privacy="unlisted",
    made_for_kids=False,
    episode=3,
)
SPEC = dict(
    name="<script>Test</script>",
    headline="Find your tempo",
    tagline="Practice outdoors.",
    story="On the range.",
    layout="cover",
    subject="golf",
    secondary="golf",
    background="url(javascript:alert(1))",
    offerings=[
        dict(name="Lesson", price="$45", sample=False, description="1 hour"),
        dict(name="Clinic", price="$80", sample=False, description="group"),
    ],
    faq=[dict(q="When?", a="Today"), dict(q="Where?", a="<svg onload=alert(1)>")],
)


@pytest.fixture
def client(monkeypatch, tmp_path):
    monkeypatch.delenv("RAILWAY_VOLUME_MOUNT_PATH", raising=False)
    monkeypatch.setattr(q, "get_data_dir", lambda: tmp_path)
    monkeypatch.setenv("RAILWAY_PUBLIC_DOMAIN", "example.test")
    web._studio_writes.clear()
    web._publish_attempts.clear()
    web._attempts.clear()
    web._builds.clear()
    app = FastAPI()
    app.state.api_key = "studio-test"
    app.include_router(web.router)
    app.add_middleware(create_security_middleware())
    c = TestClient(
        app, base_url="https://example.test", headers={"Origin": "https://example.test"}
    )
    assert c.post(PATH + "studio").status_code == 401
    assert c.post(PATH + "studio/save").status_code == 401
    assert c.get(PATH + "studio/invalid/video").status_code == 401
    assert c.post(PATH + "login", content="studio-test").status_code == 200
    return c


def save(c, **kwargs):
    meta = json.dumps(DATA | kwargs).encode()
    return c.post(
        PATH + "studio/save",
        content=len(meta).to_bytes(4, "big") + meta + VIDEO,
        headers={"content-type": "video/mp4"},
    )


def test_drafts_and_cancellation(client):
    assert save(client, due=time.time() + 60).status_code == 400
    assert save(client, voice=True).status_code == 400
    assert save(client, episode=0).status_code == 400
    assert save(client, made_for_kids=None).status_code == 400
    p = save(client, voice=True, confirm=True, due=time.time() + 60).json()
    assert save(client).status_code == 409
    assert q.claim() is None
    path = PATH + "studio/" + p["id"]
    assert client.get(path + "/video").content == VIDEO
    assert (
        client.post(path, json={"revision": 1, "action": "cancel"}).json()["state"]
        == "ready"
    )
    assert (
        client.post(
            path, json={"revision": 1, "action": "post", "confirm": True}
        ).status_code
        == 409
    )
    assert (
        client.post(
            path,
            json={
                "revision": 2,
                "action": "edit",
                "title": "Ep 3",
                "caption": "Changed",
            },
        ).json()["voice"]
        is False
    )
    assert client.post(path, json={"revision": 3, "action": "remove"}).json()["removed"]
    assert client.get(path + "/video").status_code == 404


@pytest.fixture
def provider_calls(monkeypatch):
    calls = []
    monkeypatch.setattr(provider, "_config", lambda p: ("test", "demo"))

    async def action(platform, action, params=None, video=None, mime=None):
        calls.append((platform, action, params))
        if video is not None:
            assert video.read() == VIDEO
            return {
                "status": "provider_confirmed",
                "data": {"video_urls": ["https://example.test/clip"]},
            }
        return {"status": "provider_confirmed", "data": {}}

    monkeypatch.setattr(provider, "_action", action)
    return calls


def test_episode_and_visibility(client, provider_calls):
    p = save(client, voice=True, confirm=True).json()
    path = PATH + "studio/" + p["id"]
    req = dict(
        action="post", revision=1, voice=True, episode=3, platforms=DATA["platforms"]
    )
    assert client.post(path, json=req | {"episode": 4}).status_code == 403
    assert client.post(path, json=req | {"platforms": ["instagram"]}).status_code == 403
    assert client.post(path, json=req).json()["state"] == "submitted"
    assert client.post(path, json=req).status_code == 409
    assert [c[1] for c in provider_calls] == [
        "upload_video",
        "create_video_post",
        "upload_video",
    ]
    assert provider_calls[-1][2]["privacy_status"] == "unlisted"
    assert provider_calls[-1][2]["made_for_kids"] is False
    assert provider_calls[-1][2]["description"] == DATA["caption"]
    assert provider_calls[1][2]["caption"] == DATA["caption"]


def test_scheduler_claim_once(client, provider_calls):
    p = save(client, due=time.time() + 90, confirm=True).json()
    assert not provider_calls
    with q.transaction() as db:
        db.execute("UPDATE posts SET due=?", (time.time() - 1,))
    with ThreadPoolExecutor(max_workers=3) as pool:
        jobs = [j for j in pool.map(lambda n: q.claim(), range(3)) if j]
    assert len(jobs) == 1
    assert jobs[0]["id"] == p["id"]
    assert asyncio.run(q.deliver(jobs[0]))["state"] == "submitted"
    assert q.claim() is None
    assert len(provider_calls) == 3


def test_missed_and_uncertain(client, provider_calls, monkeypatch):
    p = save(client, confirm=True, due=time.time() + 20).json()
    with q.transaction() as db:
        db.execute("UPDATE posts SET due=?", (time.time() - 1200,))
    assert q.claim() is None
    assert q.listing()[0]["state"] == "ready"

    async def partial(platform, *args):
        if platform == "youtube":
            raise TimeoutError()
        return {"status": "provider_confirmed"}

    monkeypatch.setattr(provider, "send_video", partial)
    r = client.post(
        PATH + "studio/" + p["id"],
        json={"action": "post", "confirm": True, "revision": 2},
    ).json()
    assert (
        r["state"] == "check"
        and r["results"]["instagram"]["status"] == "provider_confirmed"
    )
    assert q.claim() is None
    assert (
        client.post(
            PATH + "studio/" + p["id"],
            json={"action": "post", "confirm": True, "revision": r["revision"]},
        ).status_code
        == 409
    )


def test_sites(client, monkeypatch):
    async def reason(*args, **kwargs):
        return json.dumps(SPEC)

    monkeypatch.setattr(provider, "reason", reason)
    d = client.post(PATH + "build", json={"brief": "$45 golf lessons"}).json()
    assert d["preview"].startswith(sites.VIEWER)
    assert client.post(PATH + "designs").json()[0]["preview"] == d["preview"]
    token = d["preview"].split("/")[-2]
    z = zipfile.ZipFile(io.BytesIO(client.get(d["download"]).content))
    assert len(z.namelist()) == 5
    client.cookies.clear()
    assert client.get(d["local"]).status_code == 401
    assert client.post(PATH + "render/index").status_code == 404
    for page in sites.PAGES:
        r = client.post(PATH + "render/" + page, headers={"X-Jarvis-Preview": token})
        assert r.status_code == 200
        assert "sandbox" in r.headers["content-security-policy"]
        assert z.read(page + ".html") == r.content
        assert (
            "<script>" not in r.text
            and "<svg onload" not in r.text
            and "javascript:" not in r.text
        )
        assert 'href="pricing.html"' in r.text and "&lt;script&gt;" in r.text
    assert "images.pexels.com" in z.read("index.html").decode()
    pricing = z.read("pricing.html").decode()
    assert "$45</span>" in pricing and '$80 <span class="sample">' in pricing
    (q.root() / "previews" / (token + ".json")).unlink()
    assert (
        client.post(
            PATH + "render/index", headers={"X-Jarvis-Preview": token}
        ).status_code
        == 404
    )


def test_layouts_and_bad_images(client):
    with pytest.raises(HTTPException):
        sites.user_photos(["data:text/html,unsafe"])
    pages = []
    for theme in sites.THEMES:
        spec = sites.validate(dict(SPEC, layout=theme), "", theme, [])
        pages.append(sites.render(spec, "index"))
    assert len(set(pages)) == len(sites.THEMES)


def test_retired_caption_model_fallback():
    calls = []

    class MockAI:
        async def post(self, url, headers, json):
            import httpx

            calls.append(json)
            return httpx.Response(404 if len(calls) == 1 else 200)

    r = asyncio.run(provider.studio_completion(MockAI(), "test", [], 700, caption=True))
    assert r.status_code == 200
    assert [c["model"] for c in calls] == ["gpt-4o-mini", "gpt-6-luna"]
    assert calls[1]["response_format"] == {"type": "json_object"}
    assert calls[1]["reasoning_effort"] == "none"


def test_reopen_queue_after_restart(client, provider_calls):
    save(client, confirm=True, due=time.time() + 10)
    with q.transaction() as db:
        db.execute("UPDATE posts SET due=?", (time.time() - 2,))
    with TestClient(client.app):
        for _ in range(80):
            if q.listing()[0]["state"] == "submitted":
                break
            time.sleep(0.025)
        assert q.listing()[0]["state"] == "submitted"
    with TestClient(client.app):
        assert not q.claim()
    assert len(provider_calls) == 3
