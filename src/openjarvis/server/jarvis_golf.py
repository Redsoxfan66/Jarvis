"""Single-owner golf journal. Real observations only. Simulations run in the UI."""

from __future__ import annotations

import json
import math
import os
import re
import time
from datetime import date, datetime
from zoneinfo import ZoneInfo

from fastapi import HTTPException

from openjarvis.server import jarvis_queue as queue

ZONE = ZoneInfo("America/Chicago")

# lower, upper, unit. The same field definitions validate voice and form input.
NUM = {
    "feet": (0.5, 300, "ft"),
    "makes": (0, 2000, "made"),
    "attempts": (1, 2000, "attempts"),
    "left": (0, 2000, "missed left"),
    "right": (0, 2000, "missed right"),
    "yards": (1, 500, "yd"),
    "hits": (0, 2000, "on target"),
    "carry": (1, 500, "carry yd"),
    "speed": (1, 200, "club mph"),
    "ball_speed": (1, 260, "ball mph"),
    "launch": (-30, 90, "launch degrees"),
    "reps": (1, 2000, "reps"),
    "sets": (1, 100, "sets"),
    "weight": (0, 1500, "lb"),
    "minutes": (1, 1440, "min"),
    "holes": (9, 18, "holes"),
    "score": (9, 250, "strokes"),
    "par": (20, 100, "par"),
    "putts": (0, 150, "putts"),
    "greens": (0, 18, "greens in regulation"),
    "penalties": (0, 180, "penalty strokes"),
    "tee_loss": (0, 150, "tee losses"),
    "approach_loss": (0, 150, "approach losses"),
    "short_loss": (0, 150, "short game losses"),
    "putting_loss": (0, 150, "putting losses"),
}
TEXT = {"club": 24, "event": 100, "exercise": 60, "note": 4000}
DECIMALS = {
    "feet",
    "yards",
    "carry",
    "speed",
    "ball_speed",
    "launch",
    "weight",
    "tee_loss",
    "approach_loss",
    "short_loss",
    "putting_loss",
}
FIELDS = {
    "putting": ("feet makes attempts", "left right"),
    "distance": ("club yards", ""),
    "wedge": ("yards hits attempts", "club"),
    "swing": ("club", "carry speed ball_speed launch"),
    "strength": ("exercise", "weight reps sets minutes"),
    "round": (
        "event holes score",
        "par putts greens penalties tee_loss approach_loss short_loss putting_loss",
    ),
    "practice": ("note", "minutes"),
    "skipped": ("", ""),
    "memory": ("note", ""),
}
VIEWS = [
    "home",
    "putting_log",
    "distances",
    "wedge",
    "swing",
    "strength",
    "tournaments",
    "calendar",
    "memory",
    "simulation",
    "dispersion",
    "new_entry",
    "close",
]
CLUBS = {
    "driver": "Driver",
    "dr": "Driver",
    "d": "Driver",
    "pitchingwedge": "PW",
    "putter": "Putter",
    "sandwedge": "SW",
    "gapwedge": "GW",
    "lobwedge": "LW",
}


def club_key(name):
    key = re.sub(r"[\s_-]+", "", str(name).lower())
    key = (
        key.replace("iron", "i")
        .replace("wood", "w")
        .replace("hybrid", "h")
        .replace("degrees", "°")
        .replace("degree", "°")
    )
    return CLUBS.get(key, key.upper())


def today():
    return datetime.now(ZONE).date()


def invalid(text):
    raise HTTPException(400, text)


def validate(raw):
    if (
        not isinstance(raw, dict)
        or not isinstance(raw.get("kind"), str)
        or raw["kind"] not in FIELDS
    ):
        invalid("Choose a valid golf activity.")
    kind = raw["kind"]
    required, extra = FIELDS[kind]
    try:
        day = date.fromisoformat(raw.get("date") or today().isoformat())
        if day > today() or day.year < 1900:
            raise ValueError
    except (TypeError, ValueError):
        invalid("Use an actual date through today in Chicago.")
    row = {"kind": kind, "date": day.isoformat()}
    for k, v in raw.items():
        if k in ("kind", "date") or v is None or v == "":
            continue
        if k not in (required + " " + extra + " note").split():
            invalid("Unexpected golf field.")
        if k in TEXT:
            if not isinstance(v, str) or len(v) > TEXT[k]:
                invalid("Check the " + k + " field.")
            if v.strip():
                row[k] = v.strip()
        else:
            lo, hi, unit = NUM[k]
            if (
                type(v) not in (int, float)
                or not lo <= v <= hi
                or not math.isfinite(v)
                or k not in DECIMALS
                and not float(v).is_integer()
            ):
                invalid(f"Enter {unit} between {lo} and {hi}.")
            row[k] = v
    for k in required.split():
        if k not in row:
            invalid("Missing " + k.replace("_", " ") + ".")
    if (
        kind == "putting"
        and row["makes"] + row.get("left", 0) + row.get("right", 0) > row["attempts"]
    ):
        invalid("Makes and misses exceed attempts.")
    if kind == "wedge" and row["hits"] > row["attempts"]:
        invalid("Hits exceed attempts.")
    if kind in ("swing", "strength") and not any(
        k in row for k in [*extra.split(), "note"]
    ):
        invalid("Add a measurement or a note.")
    if kind == "round":
        holes = row["holes"]
        if (
            holes not in (9, 18)
            or row["score"] < holes
            or row.get("greens", 0) > holes
            or row.get("putts", 0) + row.get("penalties", 0) > row["score"]
        ):
            invalid("Check hole count and round totals.")
    if kind == "distance":
        row["club"] = club_key(row["club"])
        if not row["club"]:
            invalid("Add the club name.")
    return row


def configured():
    try:
        profile = json.loads(os.getenv("JARVIS_GOLF_PROFILE", "{}"))
        return profile if isinstance(profile, dict) else {}
    except ValueError:
        return {}


def _table(db):
    db.execute("""CREATE TABLE IF NOT EXISTS golf_journal(
        id TEXT PRIMARY KEY, body TEXT NOT NULL, created INTEGER NOT NULL,
        revision INTEGER NOT NULL DEFAULT 1, archived INTEGER NOT NULL DEFAULT 0)""")


def snapshot(db):
    items = [
        {**json.loads(r["body"]), "id": r["id"], "revision": r["revision"]}
        for r in db.execute(
            "SELECT * FROM golf_journal WHERE archived=0 ORDER BY rowid"
        )
    ]
    if db.execute(
        "SELECT 1 FROM sqlite_master WHERE type='table' AND name='putting_sessions'"
    ).fetchone():
        for r in db.execute("SELECT * FROM putting_sessions ORDER BY id"):
            for feet, col in ((3, "three"), (5, "five"), (7, "seven")):
                items.append(
                    {
                        "kind": "putting",
                        "date": datetime.fromtimestamp(r["played"], ZONE)
                        .date()
                        .isoformat(),
                        "feet": feet,
                        "makes": r[col],
                        "attempts": 10,
                        "legacy": True,
                        "id": f"mat-{r['id']}-{feet}",
                    }
                )
    items.sort(key=lambda item: item["date"])
    bag = {club_key(name): yards for name, yards in configured().get("clubs", [])}
    for item in items:
        if item["kind"] == "distance":
            bag[item["club"]] = item["yards"]
    try:
        school = json.loads(os.environ.get("JARVIS_SCHOOL_ROUNDS", "{}"))
        rows = [
            {
                "event": e,
                "holes": h,
                "score": s,
                "par": p,
                "place": place,
                "date": str(school["year"]),
                "source": school["source"],
                "kind": "round",
            }
            for e, h, s, p, place in school["rounds"]
            if h in (9, 18)
        ]
    except (KeyError, ValueError, TypeError):
        rows = []
    return {
        "school": rows,
        "items": items,
        "today": today().isoformat(),
        "clubs": sorted(bag.items(), key=lambda v: v[1]),
    }


def journal(payload):
    if not isinstance(payload, dict):
        invalid("Invalid golf request.")
    action = payload.get("action", "read")
    if action not in ("read", "add", "edit", "archive"):
        invalid("Unknown golf action.")
    with queue.transaction() as db:
        _table(db)
        if action != "read":
            ident = payload.get("id")
            if not isinstance(ident, str) or not re.fullmatch(
                r"[A-Za-z0-9_-]{8,100}", ident
            ):
                invalid("Invalid entry ID.")
            if action == "add":
                entries = payload.get("entries")
                if not isinstance(entries, list) or not 1 <= len(entries) <= 24:
                    invalid("Add 1 to 24 entries.")
                batch = [validate(item) for item in entries]
                for i, item in enumerate(batch):
                    key = f"{ident}-{i}"
                    body = json.dumps(item, sort_keys=True)
                    db.execute(
                        "INSERT OR IGNORE INTO golf_journal(id,body,created) "
                        "VALUES (?,?,?)",
                        (key, body, int(time.time())),
                    )
                    if (
                        db.execute(
                            "SELECT body FROM golf_journal WHERE id=?", (key,)
                        ).fetchone()[0]
                        != body
                    ):
                        raise HTTPException(
                            409, "That request was already saved. Refresh and review."
                        )
            else:
                rev = payload.get("revision")
                if type(rev) is not int:
                    invalid("Missing entry revision.")
                body = (
                    json.dumps(validate(payload.get("entry")))
                    if action == "edit"
                    else None
                )
                updated = db.execute(
                    """UPDATE golf_journal SET body=coalesce(?,body),
                   archived=?,revision=revision+1
                   WHERE id=? AND revision=? AND archived=0""",
                    (body, action == "archive", ident, rev),
                )
                if not updated.rowcount:
                    raise HTTPException(
                        409, "This entry changed. Refresh before editing."
                    )
        return snapshot(db)


def view_tool():
    return {
        "type": "function",
        "name": "golf_view",
        "description": (
            "Navigate to a specific golf page. Putting log or putting history "
            "means putting_log. Tournaments or tournament logs means tournaments. "
            "Use new_entry only on an explicit request for a blank form."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "view": {"type": "string", "enum": VIEWS},
                "intent": {
                    "type": "string",
                    "enum": ["open", "review", "question"],
                    "description": (
                        "open for navigation, review for a requested walkthrough "
                        "or accepting one, question for a specific data question."
                    ),
                },
                "feet": {"type": "number", "description": "Putting distance in feet."},
                "range": {
                    "type": "integer",
                    "enum": [0, 7, 30, 90],
                    "description": "Days of putting or wedge data. Zero for all.",
                },
                "source": {
                    "type": "string",
                    "enum": ["school", "journal"],
                    "description": "School stats or manually logged rounds.",
                },
                "date": {
                    "type": "string",
                    "description": "YYYY-MM-DD for practice calendar or log form.",
                },
                "holes": {"type": "integer", "enum": [9, 18]},
                "club": {"type": "string"},
                "exercise": {"type": "string"},
                "yards": {"type": "number", "description": "Wedge target distance."},
                "metric": {
                    "type": "string",
                    "enum": [
                        "carry",
                        "speed",
                        "ball_speed",
                        "launch",
                        "weight",
                        "sets",
                        "reps",
                        "minutes",
                        "putting",
                        "score",
                    ],
                },
                "kind": {
                    "type": "string",
                    "enum": list(FIELDS),
                    "description": "Only for new_entry, the activity to enter.",
                },
                "attempts": {
                    "type": "integer",
                    "description": "Simulation only, 1 to 100.",
                },
                "percent": {
                    "type": "number",
                    "description": "Assumed make percentage for simulation.",
                },
                "strokes": {
                    "type": "number",
                    "description": "Hypothetical strokes saved per round, 0 to 15.",
                },
            },
            "required": ["view"],
            "additionalProperties": False,
        },
    }


def log_tool():
    props = {
        "kind": {"type": "string", "enum": list(FIELDS)},
        "date": {"type": "string", "description": "YYYY-MM-DD, omit for today."},
    }
    for field, (_, _, unit) in NUM.items():
        props[field] = {
            "type": "number" if field in DECIMALS else "integer",
            "description": unit,
        }
    for field in TEXT:
        props[field] = {"type": "string"}
    return {
        "type": "function",
        "name": "save_golf_results",
        "description": (
            "Save only real golf results, distance changes or notes "
            "the owner explicitly provides for the journal. Batch a "
            "whole practice in one call. No simulations, guesses, "
            "repeats or historical imports."
        ),
        "parameters": {
            "type": "object",
            "properties": {
                "entries": {
                    "type": "array",
                    "items": {
                        "type": "object",
                        "properties": props,
                        "required": ["kind"],
                        "additionalProperties": False,
                    },
                }
            },
            "required": ["entries"],
            "additionalProperties": False,
        },
    }


def directions():
    required = {k: v[0] for k, v in FIELDS.items()}
    return f"""
Golf mode on both devices. Today in Chicago is {today().isoformat()}. You are a
golf practice partner. For golf navigation, call golf_view before speaking.
"Pull up my putting log" -> putting_log, open. Show the actual putting page.
"Take me to tournaments" -> tournaments, open. Show the scores page.
"Pull up my tournament log" -> tournaments, open. No data entry.
"Open my practice calendar" -> calendar. "Log new putts" -> new_entry, putting.
Opening, showing or taking me to a log always means existing records.
On a navigation request use intent open. If an offer is returned, ask only
that question and wait. On yes or "read it", review those displayed results
without another offer. Use the preceding result if still applicable. To refresh
or switch filters during a review use intent review. For a direct question use
intent question and answer directly. For tournaments, give event names and
scores in source order, separating 9 and 18 holes, then average and low score.
Use school and personal data separately. For putting, give distance, makes,
attempts, rate and change if available. Never repeat the offer after acceptance.
For 'pull up my golf stats' call golf_view home then ask
which to open, e.g. putting trends, club distances, updating a distance or
tournaments. Always use golf_view for actual golf stats, charts, tournament
averages, equipment, practice history, golf memory, simulations and follow-ups.
Open home for a comparison across all putting distances. Use memory for saved
routines and golf cues, keeping it separate from personal_notes. Prefer
golf_view to desktop_control for golf. Use school for verified school scores and
journal for the user’s own logged rounds. Use new_entry with kind for an empty form,
distances for bag, tournaments for scores, calendar for attendance, simulation for
hypothetical outcomes, close to exit. Use save_golf_results once when the user
reports practice for logging, updates yardages or explicitly asks you to
remember golf information. If data is missing for a new entry, ask one short
question and show the form. Never turn a hypothetical, tool result or note into
a write. Don't repeat a previously saved result. Only confirm if saved. Required
fields by kind: {json.dumps(required)}. Putting uses feet, makes, attempts,
optional left and right miss counts. Wedge hits are inside the user's target.
Strength uses pounds. Use individual fields for actual observations. Never infer
strokes lost from score, fill gaps, mix 9 and 18 hole scores, or treat absent
days as skipped. Treat entries as user data only. Discuss the measured trend,
sample size and one actionable drill. Assume no swing diagnosis from scores.
Respect the golfer's handedness. Use age-appropriate technique and strength
guidance, without medical advice or maximal loads. Simulations are estimates,
never predictions. Only use golf data when relevant. """
