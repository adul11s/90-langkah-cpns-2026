"""Local exam API for study days 1–90.

GET /api/exam/{day}/{mode} returns availability, a resumable draft, or a result.
POST to /start, /save, /feedback (guided only), or /submit. Saves require the
current revision and a question ID. The HTTP caller enforces local authorization.
An expired attempt is finalized on the next access from its durable draft.
"""

from datetime import datetime, timezone
import json
import os
from pathlib import Path
import re
import stat
from threading import RLock
from urllib.parse import urlsplit
from uuid import uuid4

from core.deadline import deadline_at, remaining_seconds
from core.exam_pools import MODES, load_pool, score_questions
from core.exporter import _csv, _filename_stem, _markdown, export_attempt
from core.storage import PRIVATE_DIRECTORY, Storage, _safe_id

_ROUTE = re.compile(r"/api/exam/([0-9]{1,3})/([a-z-]+)(?:/([a-z]+))?")
_LOCK = RLock()
_PUBLIC_QUESTION = ("id", "version", "category", "topic", "question")


def _now():
    return datetime.now(timezone.utc)


def _route(route):
    parts = _ROUTE.fullmatch(urlsplit(route).path)
    if not parts:
        raise FileNotFoundError("Exam route not found")
    day, mode, action = parts.groups()
    mode = {"skd": "tryout-skd", "skb": "tryout-skb"}.get(mode, mode)
    if not 1 <= int(day) <= 90 or mode not in MODES:
        raise FileNotFoundError("Exam not found")
    return int(day), mode, action


def _storage(root):
    return Storage(Path(root).resolve())


def _read(storage, directory, name):
    flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
    opened = os.open(storage.root, flags)
    try:
        for part in (*PRIVATE_DIRECTORY, directory):
            child = os.open(part, flags, dir_fd=opened)
            os.close(opened)
            opened = child
        fd = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=opened)
        with os.fdopen(fd, encoding="utf-8") as source:
            if not stat.S_ISREG(os.fstat(source.fileno()).st_mode):
                raise OSError("Exam record must be a regular file")
            return json.load(source)
    except FileNotFoundError:
        return None
    finally:
        os.close(opened)


def _write_draft(storage, exam_id, draft):
    storage._write(("exam-drafts",), f"{exam_id}.json", draft, append=False)


def _info(day, mode, available):
    return {
        "day": day, "mode": mode, "available": available,
        "reason": None if available else (
            "Pool CAT khusus belum memenuhi jumlah atau komposisi soal."
            if mode in ("tryout-skd", "tryout-skb") else "Paket soal hari ini belum tersedia."
        ),
    }


def _public(draft, now):
    questions = []
    for question in draft["questions"]:
        public = {key: question[key] for key in _PUBLIC_QUESTION if key in question}
        public["options"] = [{key: option[key] for key in ("id", "text")}
                             for option in question["options"]]
        if draft["mode"] == "guided":
            public["hints"] = question.get("hints", [])
        questions.append(public)
    duration = draft["durationSeconds"]
    return {
        **_info(draft["day"], draft["mode"], True),
        "contentStatus": draft.get("contentStatus", "DRAFT"),
        "draft": {
            **{key: draft[key] for key in (
                "attemptId", "startedAt", "deadlineAt", "durationSeconds", "revision",
                "answers", "currentQuestionId",
            )},
            "questions": questions,
            "serverNow": now.isoformat(),
            "remainingSeconds": remaining_seconds(draft["startedAt"], duration, now)
            if duration is not None else None,
        },
    }


def _destination(root, exam_type):
    destination = root / "exports" / (
        "tryout-results" if exam_type.startswith("tryout-") else "daily-results"
    )
    if destination.resolve() != destination:
        raise OSError("Unsafe exam export directory")
    return destination


def _result(storage, attempt):
    destination = _destination(storage.root, attempt["examType"])
    stem = _filename_stem(attempt, attempt["attemptId"])
    # The attempt is durable before export. A retry can recover failed exports
    # using the identical snapshot, even after a subsequent exam has begun.
    paths = {kind: destination / f"{stem}.{extension}" for kind, extension in
             (("json", "json"), ("markdown", "md"), ("csv", "csv"))}
    try:
        export_attempt(attempt, destination)
    except FileExistsError:
        if not all(path.is_file() and not path.is_symlink() for path in paths.values()):
            raise OSError("Incomplete exam export")
    return {
        **_info(attempt["day"], attempt["examMode"], True),
        "saved": True, "result": attempt, "contentStatus": attempt["contentStatus"],
        "exports": {kind: str(path.relative_to(storage.root)) for kind, path in paths.items()},
        "downloads": {"markdown": _markdown(attempt), "csv": _csv(attempt)},
    }


def _finish(storage, draft, now):
    expired = _expired(draft, now)
    completed = datetime.fromisoformat(draft["deadlineAt"]) if expired else now
    started = datetime.fromisoformat(draft["startedAt"])
    answers = []
    for question in draft["questions"]:
        question_id = question["id"]
        answers.append({
            **question, "questionId": question_id, "questionVersion": question["version"],
            "optionOrder": [option["id"] for option in question["options"]],
            "selectedOptionId": None, "timeSpentSeconds": 0,
            **draft["answers"].get(question_id, {}),
        })
    exam_type = draft["examType"]
    prefix = _filename_stem({
        "examType": exam_type, "day": draft["day"], "attemptNumber": 1,
        "completedAt": completed.isoformat(),
    }, draft["attemptId"]).split("_ATTEMPT-")[0]
    destination = _destination(storage.root, exam_type)
    number_pattern = re.compile(rf"{prefix}_ATTEMPT-([0-9]{{3,9}})_.*\.json")
    numbers = [int(match[1]) for path in destination.glob(f"{prefix}_ATTEMPT-*.json")
               if (match := number_pattern.fullmatch(path.name))]
    # Count durable attempts whose export is still pending as well.
    private = storage.root / "data/local/attempts"
    if private.resolve() != private:
        raise OSError("Unsafe attempt directory")
    for path in private.glob("*.json"):
        existing = _read(storage, "attempts", path.name)
        if existing and existing.get("examMode") and (
            existing.get("examType") == exam_type if exam_type.startswith("tryout-")
            else existing.get("day") == draft["day"] and existing.get("examType") in
            ("daily", "diagnostic", "practice")
        ):
            numbers.append(existing["attemptNumber"])
    attempt = {
        **score_questions(answers, draft["scoringConfigSnapshot"], exam_type),
        **{key: draft[key] for key in (
            "attemptId", "examId", "examVersion", "day", "examType", "startedAt",
        )},
        "examMode": draft["mode"], "attemptNumber": max(numbers, default=0) + 1,
        "completedAt": completed.isoformat(),
        "durationSeconds": max(0, int((completed - started).total_seconds())),
        "submissionReason": "timeout" if expired else "manual",
        "contentStatus": draft.get("contentStatus", "DRAFT"),
        "reviewStatus": "PENDING",
    }
    storage.append_attempt(attempt)
    return _result(storage, attempt)


def _expired(draft, now):
    return draft["deadlineAt"] is not None and now >= datetime.fromisoformat(draft["deadlineAt"])


def _update(draft, payload, now):
    if type(payload.get("revision")) is not int or payload["revision"] != draft["revision"]:
        raise FileExistsError("Draft revision changed")
    question = next((q for q in draft["questions"] if q["id"] == payload.get("questionId")), None)
    if question is None:
        raise ValueError("Unknown question ID")
    question_id = question["id"]
    answers = draft["answers"]
    answer = answers.get(question_id, {}).copy()
    if "selectedOptionId" in payload:
        selected = payload["selectedOptionId"]
        if selected is not None and selected not in [option["id"] for option in question["options"]]:
            raise ValueError("Unknown option ID")
        answer["selectedOptionId"] = selected
    if "flagged" in payload:
        if type(payload["flagged"]) is not bool:
            raise ValueError("Invalid flag")
        answer["flagged"] = payload["flagged"]
    if "confidence" in payload:
        confidence = payload["confidence"]
        if confidence is not None and (type(confidence) is not int or not 1 <= confidence <= 5):
            raise ValueError("Invalid confidence")
        answer["confidence"] = confidence
    if "userReasoning" in payload:
        reasoning = payload["userReasoning"]
        if not isinstance(reasoning, str) or len(reasoning) > 1000:
            raise ValueError("Invalid reasoning")
        answer["userReasoning"] = reasoning
    if "timeSpentSeconds" in payload:
        seconds = payload["timeSpentSeconds"]
        elapsed = max(0, int((now - datetime.fromisoformat(draft["startedAt"])).total_seconds()))
        if type(seconds) is not int or seconds < 0:
            raise ValueError("Invalid time spent")
        other = sum(a.get("timeSpentSeconds", 0) for q, a in answers.items() if q != question_id)
        answer["timeSpentSeconds"] = max(answer.get("timeSpentSeconds", 0), min(seconds, elapsed - other))
    current = payload.get("currentQuestionId", question_id)
    if not any(q["id"] == current for q in draft["questions"]):
        raise ValueError("Unknown current question ID")
    answers[question_id] = answer
    draft["currentQuestionId"] = current
    draft["revision"] += 1
    return question, answer


def get(root, route):
    day, mode, action = _route(route)
    if action is not None:
        raise FileNotFoundError("Exam route not found")
    storage = _storage(root)
    exam_id = f"day-{day:03d}-{mode}"
    with _LOCK:
        draft = _read(storage, "exam-drafts", f"{exam_id}.json")
        if draft:
            attempt = _read(storage, "attempts", f"{draft['attemptId']}.json")
            if attempt:
                return _result(storage, attempt)
            now = _now()
            return _finish(storage, draft, now) if _expired(draft, now) else _public(draft, now)
        pool = load_pool(storage.root, day, mode, 0)
        return {**_info(day, mode, pool is not None),
                "contentStatus": pool["contentStatus"] if pool else None}


def post(root, route, payload):
    day, mode, action = _route(route)
    if action not in ("start", "save", "submit", "feedback"):
        raise FileNotFoundError("Exam route not found")
    if not isinstance(payload, dict):
        raise ValueError("Expected a JSON object")
    storage = _storage(root)
    exam_id = f"day-{day:03d}-{mode}"
    with _LOCK:
        now = _now()
        draft = _read(storage, "exam-drafts", f"{exam_id}.json")
        if action == "start":
            if draft and not _read(storage, "attempts", f"{draft['attemptId']}.json"):
                return _finish(storage, draft, now) if _expired(draft, now) else _public(draft, now)
            attempt_id = uuid4().hex
            pool = load_pool(storage.root, day, mode, attempt_id)
            if pool is None:
                raise ValueError("Exam pool is unavailable")
            duration = pool["durationSeconds"]
            draft = {
                **pool, "schemaVersion": "1.0", "examId": exam_id, "mode": mode, "day": day, "attemptId": attempt_id,
                "startedAt": now.isoformat(), "answers": {}, "revision": 0,
                "deadlineAt": deadline_at(now, duration).isoformat() if duration else None,
                "currentQuestionId": pool["questions"][0]["id"],
            }
            _write_draft(storage, exam_id, draft)
            return _public(draft, now)
        attempt_id = _safe_id(payload.get("attemptId"))
        attempt = _read(storage, "attempts", f"{attempt_id}.json")
        if attempt and attempt.get("examId") == exam_id and attempt.get("examMode") == mode:
            return _result(storage, attempt)
        if not draft or draft["attemptId"] != attempt_id:
            raise FileNotFoundError("Exam attempt not found")
        if _expired(draft, now) or action == "submit":
            return _finish(storage, draft, now)
        if action == "feedback" and mode != "guided":
            raise ValueError("Feedback is only available during guided practice")
        question, answer = _update(draft, payload, now)
        if action == "feedback" and answer.get("selectedOptionId") is None:
            raise ValueError("Select an answer before requesting feedback")
        _write_draft(storage, exam_id, draft)
        response = _public(draft, now)
        if action == "feedback":
            response["feedback"] = score_questions(
                [{**question, **answer}], draft["scoringConfigSnapshot"], draft["examType"],
            )["answers"][0]
        return response
