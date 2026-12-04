"""Durable attendance event streams and Jakarta calendar reports."""
from datetime import date, datetime, time, timedelta, timezone
import json
from pathlib import Path
from threading import Lock

from core.adaptive import JAKARTA, study_date
from core.review_data import records
from core.storage import Storage, _safe_id

IDLE_SECONDS = 300
STATUSES = ("HADIR", "SEBAGIAN", "TARGET_TERCAPAI", "TIDAK_BELAJAR", "LIBUR", "REMEDIAL")
TRANSITIONS = {
    ("active", "pause"): "paused",
    ("active", "check-out"): "closed",
    ("paused", "resume"): "active",
    ("paused", "check-out"): "closed",
}
WRITE_LOCK = Lock()


def now():
    return datetime.now(timezone.utc)


def _text(value):
    if not isinstance(value, str) or len(value) > 2000:
        raise ValueError("Invalid attendance text")
    return value


def _day(value):
    if not isinstance(value, str) or len(value) != 10:
        raise ValueError("Expected YYYY-MM-DD")
    return date.fromisoformat(value)


def _session_event(root, payload):
    session_id = _safe_id(payload.get("sessionId"))
    event_id = _safe_id(payload.get("eventId"))
    action = payload.get("action")
    if not isinstance(action, str):
        raise ValueError("Invalid action")
    idle = payload.get("idleSeconds", 0)
    if (type(idle) is not int or not 0 <= idle <= 86400 * 90
            or (idle and (idle < IDLE_SECONDS or action != "pause"))):
        raise ValueError("Invalid idle period")
    day = payload.get("day")
    if day is not None and (type(day) is not int or not 1 <= day <= 90):
        raise ValueError("Invalid study day")
    event = dict(eventId=event_id, action=action, idleSeconds=idle, day=day,
                 topic=_text(payload.get("topic", "")), note=_text(payload.get("note", "")))
    name = f"{session_id}.json"
    sessions = records(root, "attendance-sessions")
    session = next((item for item in sessions if item["sessionId"] == session_id), None)
    clock = now()
    if session:
        for previous in session["events"]:
            if previous["eventId"] == event_id:
                if any(previous.get(key) != value for key, value in event.items()):
                    raise FileExistsError("Event ID already used")
                return session
        state = TRANSITIONS.get((session["state"], action))
        if not state:
            raise ValueError("Invalid attendance transition")
        last = datetime.fromisoformat(session["events"][-1]["at"])
        clock = max(last, clock - timedelta(seconds=idle))
    else:
        if action != "check-in":
            raise FileNotFoundError("Unknown session")
        if any(item["state"] != "closed" for item in sessions):
            raise FileExistsError("An attendance session is already open")
        state = "active"
        session = dict(schemaVersion="1.0", sessionId=session_id, events=[])
    session["state"] = state
    session["events"].append(dict(event, at=clock.isoformat()))
    Storage(root)._write(("attendance-sessions",), name, session, append=False)
    return session


def _manual_day(root, payload):
    day = _day(payload.get("date")).isoformat()
    status = payload.get("status")
    if status is not None and status not in STATUSES:
        raise ValueError("Invalid attendance status")
    event = dict(eventId=_safe_id(payload.get("eventId")), status=status,
                 note=_text(payload.get("note", "")))
    name = f"{day}.json"
    try:
        record = records(root, "attendance-days", name)
    except FileNotFoundError:
        record = dict(schemaVersion="1.0", date=day, changes=[])
    for previous in record["changes"]:
        if previous["eventId"] == event["eventId"]:
            if any(previous[key] != value for key, value in event.items()):
                raise FileExistsError("Event ID already used")
            return record
    record["changes"].append(dict(event, at=now().isoformat()))
    Storage(root)._write(("attendance-days",), name, record, append=False)
    return record


def post(root, path, payload):
    with WRITE_LOCK:
        if path == "/api/attendance":
            return _session_event(root, payload)
        if path == "/api/attendance/day":
            return _manual_day(root, payload)
    raise FileNotFoundError(path)


def get(root, path, query):
    if path == "/api/attendance":
        active = next((item for item in records(root, "attendance-sessions")
                       if item["state"] != "closed"), None)
        return {"session": active, "idleSeconds": IDLE_SECONDS,
                "today": now().astimezone(JAKARTA).date().isoformat()}
    if path == "/api/attendance/report":
        return report(root, query)
    raise FileNotFoundError(path)


def _period(query, today):
    period = query.get("period", "custom" if {"start", "end"} & query.keys() else "daily")
    anchor = _day(query["date"]) if "date" in query else today
    if period == "daily":
        return period, anchor, anchor
    if period == "weekly":
        start = anchor - timedelta(days=anchor.weekday())
        return period, start, start + timedelta(days=6)
    if period == "monthly":
        start = anchor.replace(day=1)
        following = (start + timedelta(days=31)).replace(day=1)
        return period, start, following - timedelta(days=1)
    if period == "90-days":
        return period, anchor - timedelta(days=89), anchor
    if period == "custom":
        start, end = _day(query.get("start")), _day(query.get("end"))
        if 0 <= (end - start).days < 366:
            return period, start, end
    raise ValueError("Invalid report period")


def report(root, query):
    clock = now()
    period, start, end = _period(query, clock.astimezone(JAKARTA).date())
    try:
        profile = json.loads((Path(root) / "config/profile.json").read_text(encoding="utf-8"))
    except FileNotFoundError:
        profile = {}
    rows = {}
    for offset in range((end - start).days + 1):
        day = start + timedelta(days=offset)
        target = profile.get("studyMinutesWeekend" if day.weekday() >= 5 else "studyMinutesWeekday")
        rows[day.isoformat()] = dict(date=day.isoformat(), dayNumbers=[], checkIns=[], checkOuts=[],
                                    activeSeconds=0, topics=[], questionCount=0, scores=[],
                                    status=None, notes=[], targetMinutes=target, attended=False)

    for session in records(root, "attendance-sessions"):
        events = session["events"]
        first = events[0]
        last = events[-1]
        for event, key in [(first, "checkIns"), (last, "checkOuts")]:
            row = rows.get(study_date(event["at"]).isoformat())
            if row is not None and (key == "checkIns" or session["state"] == "closed"):
                row[key].append(event["at"])
                _session_details(row, first)
        for index, event in enumerate(events):
            if event["action"] not in ("check-in", "resume"):
                continue
            left = datetime.fromisoformat(event["at"])
            right = datetime.fromisoformat(events[index + 1]["at"]) if index + 1 < len(events) else clock
            for row in rows.values():
                day = date.fromisoformat(row["date"])
                midnight = datetime.combine(day, time.min, JAKARTA)
                seconds = (min(right, midnight + timedelta(days=1)) - max(left, midnight)).total_seconds()
                if seconds > 0:
                    _session_details(row, first)
                    row["activeSeconds"] += seconds

    for attempt in records(root, "attempts"):
        row = rows.get(study_date(attempt["completedAt"]).isoformat())
        if row is None:
            continue
        row["questionCount"] += len(attempt["answers"])
        _add_unique(row["dayNumbers"], attempt.get("day"))
        summary = attempt.get("summary", {})
        earned, maximum = summary.get("totalPoints"), summary.get("maximumPoints")
        if type(earned) is int and type(maximum) is int and 0 <= earned <= maximum and maximum > 0:
            row["scores"].append(dict(attemptId=attempt["attemptId"], examType=attempt.get("examType"),
                                      earnedPoints=earned, maximumPoints=maximum))

    for row in rows.values():
        row["activeSeconds"] = round(row["activeSeconds"])
        row["checkIns"].sort()
        row["checkOuts"].sort()
        if row["attended"]:
            target = row["targetMinutes"]
            row["status"] = ("TARGET_TERCAPAI" if target and row["activeSeconds"] >= target * 60
                             else "SEBAGIAN" if target else "HADIR")

    for record in records(root, "attendance-days"):
        row = rows.get(record["date"])
        if row is not None:
            change = record["changes"][-1]
            if change["status"]:
                row["status"] = change["status"]
            _add_unique(row["notes"], change["note"])
            row["manualChanges"] = record["changes"]

    days = list(rows.values())
    scores = [score["earnedPoints"] / score["maximumPoints"] * 100
              for row in days for score in row["scores"]]
    return dict(schemaVersion="1.0", period=period, start=start.isoformat(), end=end.isoformat(),
                timezone="Asia/Jakarta", participant={key: profile.get(key, "") for key in
                    ("name", "targetInstitution", "targetPosition")},
                days=days, totals=dict(attendanceDays=sum(row["attended"] for row in days),
                    activeSeconds=sum(row["activeSeconds"] for row in days),
                    questionCount=sum(row["questionCount"] for row in days),
                    achievedDays=sum(row["status"] == "TARGET_TERCAPAI" for row in days),
                    averagePercentage=round(sum(scores) / len(scores), 1) if scores else None))


def _add_unique(items, value):
    if value and value not in items:
        items.append(value)


def _session_details(row, event):
    row["attended"] = True
    for key, field in [("dayNumbers", "day"), ("topics", "topic"), ("notes", "note")]:
        _add_unique(row[key], event[field])
