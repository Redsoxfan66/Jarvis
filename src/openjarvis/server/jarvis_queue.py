"""Single-owner studio. Save media on disk, claim jobs before any external call."""

from __future__ import annotations

import asyncio
import json
import logging
import os
import secrets
import shutil
import sqlite3
import time
from contextlib import asynccontextmanager, contextmanager
from pathlib import Path

from fastapi import HTTPException

from openjarvis.core.paths import get_data_dir
from openjarvis.server import jarvis_v4 as provider

log = logging.getLogger(__name__)
ACTIVE = ("ready", "scheduled")
CHANNELS = ("instagram", "youtube")
MIMES = ("video/mp4", "video/quicktime")
LIMIT = 800 * 1024**2


def root():
    mount = os.environ.get("RAILWAY_VOLUME_MOUNT_PATH")
    base = Path(mount) if mount == "/data/jarvis-studio" else get_data_dir()
    directory = base / "studio"
    directory.mkdir(mode=0o700, parents=True, exist_ok=True)
    return directory


@contextmanager
def transaction():
    db = sqlite3.connect(root() / "studio.db", timeout=5, isolation_level=None)
    db.row_factory = sqlite3.Row
    try:
        db.execute("BEGIN IMMEDIATE")
        db.execute("""CREATE TABLE IF NOT EXISTS posts(
          id TEXT PRIMARY KEY, created REAL NOT NULL, updated REAL NOT NULL,
          episode INTEGER, state TEXT NOT NULL, due REAL, meta TEXT NOT NULL,
          mime TEXT NOT NULL, bytes INTEGER NOT NULL, results TEXT NOT NULL DEFAULT '{}',
          revision INTEGER NOT NULL DEFAULT 1)""")
        yield db
        db.commit()
    finally:
        db.close()


def metadata(data):
    if not isinstance(data, dict):
        raise HTTPException(400, "Missing post details")
    title, caption = data.get("title"), data.get("caption")
    episode, channels = data.get("episode"), data.get("platforms")
    if (
        not isinstance(title, str)
        or not 1 <= len(title.strip()) <= 100
        or not isinstance(caption, str)
        or len(caption) > 2200
        or not isinstance(channels, list)
        or not 1 <= len(channels) <= 2
        or any(p not in CHANNELS for p in channels)
        or len(set(channels)) != len(channels)
        or (
            episode is not None
            and (type(episode) is not int or not 1 <= episode <= 9999)
        )
    ):
        raise HTTPException(
            400, "Check episode number, title, caption and destinations"
        )
    if "youtube" in channels and (
        data.get("privacy") not in ("private", "unlisted", "public")
        or type(data.get("made_for_kids")) is not bool
        or any(c in title + caption for c in "<>")
    ):
        raise HTTPException(
            400,
            "Check YouTube visibility, audience and text. Angle brackets aren't supported.",
        )
    if data.get("voice") and (not episode or data.get("confirm") is not True):
        raise HTTPException(
            400, "Choose an episode and review it before enabling voice posting"
        )
    return dict(
        title=title.strip(),
        caption=caption,
        episode=episode,
        platforms=channels,
        privacy=data.get("privacy") if "youtube" in channels else "private",
        made_for_kids=data.get("made_for_kids") is True,
        ai_generated=data.get("ai_generated") is True,
        voice=data.get("voice") is True,
    )


def deadline(value):
    if value is None:
        return None
    if (
        type(value) not in (float, int)
        or not time.time() < value <= time.time() + 366 * 86400
    ):
        raise HTTPException(400, "Pick a time in the next year")
    return value


def public(row):
    return {
        **json.loads(row["meta"]),
        **{k: row[k] for k in ("id", "state", "due", "created", "revision", "bytes")},
        "results": json.loads(row["results"]),
    }


def get(db, ident):
    row = db.execute("SELECT * FROM posts WHERE id=?", (ident,)).fetchone()
    if not row:
        raise HTTPException(404, "Post no longer available")
    return row


def listing():
    with transaction() as db:
        return [
            public(r)
            for r in db.execute(
                "SELECT * FROM posts ORDER BY CASE state WHEN 'sending' THEN 0 WHEN 'scheduled' THEN 1 WHEN 'ready' THEN 2 ELSE 3 END,due,-created"
            )
        ]


def media(ident):
    with transaction() as db:
        row = get(db, ident)
        path = root() / row["id"]
        if not path.is_file():
            raise HTTPException(404, "Video unavailable")
        return path, row["mime"]


def save(data, video, mime):
    meta = metadata(data)
    due = deadline(data.get("due"))
    if due and data.get("confirm") is not True:
        raise HTTPException(400, "Confirm the schedule first")
    if (
        mime not in MIMES
        or not 12 <= len(video) <= provider.MAX_VIDEO
        or video[4:8] != b"ftyp"
    ):
        raise HTTPException(400, "Choose a valid MP4 or MOV up to 45 MB")
    ident = secrets.token_hex(16)
    file = root() / ident
    now = time.time()
    try:
        with transaction() as db:
            total, count = db.execute(
                "SELECT coalesce(sum(bytes),0),count(*) FROM posts"
            ).fetchone()
            if (
                count >= 100
                or total + len(video) > LIMIT
                or shutil.disk_usage(root()).free < len(video) + 60 * 1024**2
            ):
                raise HTTPException(
                    409, "Studio full. Remove an old video and try again."
                )
            if (
                meta["episode"]
                and db.execute(
                    "SELECT 1 FROM posts WHERE episode=? AND state IN ('ready','scheduled','sending')",
                    (meta["episode"],),
                ).fetchone()
            ):
                raise HTTPException(
                    409,
                    "That episode is already queued. Use a different number or update the saved post.",
                )
            with file.open("xb") as out:
                out.write(video)
                out.flush()
                os.fsync(out.fileno())
            db.execute(
                """INSERT INTO posts(id,created,updated,episode,state,due,meta,mime,bytes)
                        VALUES(?,?,?,?,?,?,?,?,?)""",
                (
                    ident,
                    now,
                    now,
                    meta["episode"],
                    "scheduled" if due else "ready",
                    due,
                    json.dumps(meta),
                    mime,
                    len(video),
                ),
            )
            return public(get(db, ident))
    except Exception:
        file.unlink(missing_ok=True)
        raise


def change(ident, data):
    """Revision check binds review to the exact content, destinations and time."""
    action = data.get("action")
    with transaction() as db:
        row = get(db, ident)
        if data.get("revision") != row["revision"] or row["state"] == "sending":
            raise HTTPException(409, "This post changed. Refresh and review it.")
        if action == "remove":
            db.execute("DELETE FROM posts WHERE id=?", (ident,))
        else:
            if row["state"] not in ACTIVE:
                raise HTTPException(
                    409,
                    "Already submitted or needs a manual check. Review the accounts first.",
                )
            meta = json.loads(row["meta"])
            due = None
            if action == "edit":
                if not isinstance(data.get("caption"), str) or not isinstance(
                    data.get("title"), str
                ):
                    raise HTTPException(400, "Review your text")
                meta = metadata(
                    {
                        **meta,
                        "title": data["title"],
                        "caption": data["caption"],
                        "voice": False,
                    }
                )
            elif action == "voice":
                if not meta.get("episode") or type(data.get("enabled")) is not bool:
                    raise HTTPException(400, "An episode number is needed")
                if data["enabled"] and data.get("confirm") is not True:
                    raise HTTPException(400, "Review before enabling voice")
                meta["voice"] = data["enabled"]
                due = row["due"]
            elif action == "schedule":
                if data.get("confirm") is not True or data.get("due") is None:
                    raise HTTPException(400, "Confirm the date and time")
                due = deadline(data["due"])
            elif action != "cancel":
                raise HTTPException(400, "Unknown action")
            db.execute(
                "UPDATE posts SET meta=?,state=?,due=?,updated=?,results='{}',revision=revision+1 WHERE id=?",
                (
                    json.dumps(meta),
                    "scheduled" if due else "ready",
                    due,
                    time.time(),
                    ident,
                ),
            )
            return public(get(db, ident))
    (root() / row["id"]).unlink(missing_ok=True)
    return {"removed": True}


def claim(ident=None, data=None):
    now = time.time()
    with transaction() as db:
        if ident is None:
            # Never silently post a long-missed job after an outage or retry an uncertain write.
            db.execute(
                "UPDATE posts SET state='ready',due=NULL,revision=revision+1,meta=json_set(meta,'$.voice',json('false')),results=? WHERE state='scheduled' AND due<?",
                (
                    json.dumps(
                        {
                            "schedule": "Time missed during downtime. Review and reschedule."
                        }
                    ),
                    now - 900,
                ),
            )
            db.execute(
                "UPDATE posts SET state='check',revision=revision+1 WHERE state='sending' AND updated<?",
                (now - 600,),
            )
            row = db.execute(
                "SELECT * FROM posts WHERE state='scheduled' AND due<=? ORDER BY due LIMIT 1",
                (now,),
            ).fetchone()
            if not row:
                return None
        else:
            row = get(db, ident)
            post = public(row)
            if post["state"] not in ACTIVE or data.get("revision") != post["revision"]:
                raise HTTPException(
                    409, "Already handled or changed. Refresh this post."
                )
            if data.get("voice") is True:
                if (
                    not post["voice"]
                    or post["episode"] != data.get("episode")
                    or post["platforms"] != data.get("platforms")
                ):
                    raise HTTPException(
                        403, "Review the saved episode and channels in Scheduled first."
                    )
            elif data.get("confirm") is not True:
                raise HTTPException(400, "Confirm before posting")
        db.execute(
            "UPDATE posts SET state='sending',due=NULL,updated=?,revision=revision+1,results='{}' WHERE id=?",
            (now, row["id"]),
        )
        return public(get(db, row["id"]))


def record(ident, state, results):
    with transaction() as db:
        db.execute(
            "UPDATE posts SET state=?,updated=?,results=?,revision=revision+1 WHERE id=? AND state='sending'",
            (state, time.time(), json.dumps(results), ident),
        )
        return public(get(db, ident))


async def deliver(post):
    ident = post["id"]
    results = {}
    try:
        path, mime = media(ident)
        for platform in set(post["platforms"] + ["instagram"]):
            provider._config(platform)
        with path.open("rb") as stream:
            url = await provider.stage_video(stream, mime)
    except Exception:
        return record(
            ident,
            "ready",
            {
                "upload": "Upload failed before publishing. Check the video and Windsor write access. Schedule again or post manually."
            },
        )
    for platform in post["platforms"]:
        try:
            results[platform] = await provider.send_video(platform, url, post)
        except Exception:
            results[platform] = {
                "status": "failed_or_unknown",
                "note": "Check your account before retrying.",
            }
        record(ident, "sending", results)
    state = (
        "submitted"
        if all(x["status"] == "provider_confirmed" for x in results.values())
        else "check"
    )
    return record(ident, state, results)


def clean_previews():
    for file in (root() / "previews").glob("*.json"):
        try:
            if file.stat().st_mtime < time.time() - 86400:
                file.unlink(missing_ok=True)
        except OSError:
            log.warning("Unable to clean expired preview")


async def worker():
    jobs = set()
    sweep = 0
    log.info("JARVIS studio scheduler started")
    try:
        while True:
            try:
                if time.time() >= sweep:
                    await asyncio.to_thread(clean_previews)
                    sweep = time.time() + 1800
                for job in tuple(jobs):
                    if job.done():
                        jobs.remove(job)
                        if not job.cancelled() and job.exception():
                            log.error("Studio delivery needs a manual check")

                while len(jobs) < 2 and (post := await asyncio.to_thread(claim)):
                    jobs.add(asyncio.create_task(deliver(post)))
            except Exception as exc:
                log.error("Studio scheduler unavailable (%s)", type(exc).__name__)
            await asyncio.sleep(10)
    finally:
        for job in jobs:
            job.cancel()
        await asyncio.gather(*jobs, return_exceptions=True)


@asynccontextmanager
async def lifespan(app):
    await asyncio.to_thread(listing)
    logging.getLogger("uvicorn.error").info("JARVIS studio storage ready")
    task = asyncio.create_task(worker())
    try:
        yield
    finally:
        task.cancel()
        await asyncio.gather(task, return_exceptions=True)
