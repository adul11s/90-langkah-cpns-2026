"""Review and attendance route handlers for the local, authenticated dispatcher.

GET /api/review returns linked agent reviews, pending attempts, mastery evidence
and notebook entries. POST accepts review JSON at the same path. Notebook
updates and overrides use /api/review/notebook and /api/review/override.
GET /api/attendance returns the open session. POST advances its event stream.
GET /api/attendance/report builds a report. POST /api/attendance/day annotates it.
"""
from hashlib import sha256
import json
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

from core import adaptive, attendance
from core.review_data import records
from core.exam_pools import score_questions
from core.storage import Storage, _safe_id, _validate_timestamp

ERROR_TYPES = ("konsep", "hitung", "salah baca", "waktu", "pengetahuan",
               "logika", "ceroboh", "confidence")
REMEDIAL_STATES = ("PENDING", "IN_PROGRESS", "DONE")


def _route(route):
    url = urlsplit(route)
    query = parse_qs(url.query, keep_blank_values=True)
    if any(len(values) != 1 for values in query.values()):
        raise ValueError("Repeated query parameter")
    return url.path, {key: values[0] for key, values in query.items()}


def _links(record):
    if "attemptId" in record and "attemptIds" in record:
        raise ValueError("Use one attempt link format")
    ids = [record["attemptId"]] if "attemptId" in record else record.get("attemptIds")
    if not isinstance(ids, list) or not ids:
        raise ValueError("Missing review attempt links")
    values = [_safe_id(value) for value in ids]
    if len(values) != len(set(values)):
        raise ValueError("Duplicate attempt link")
    return values


def _validate_review(record):
    Storage._validate_version(record)
    _safe_id(record.get("reviewId"))
    _validate_timestamp(record.get("createdAt"))
    if record.get("decision") not in adaptive.DECISIONS:
        raise ValueError("Invalid review decision")
    for field in ("findings", "competencyAnalysis", "corrections", "remediationPlan",
                  "nextLessonRecommendations", "sourceReferences"):
        if field in record and not isinstance(record[field], list):
            raise ValueError(f"Expected an array for {field}")
    if "scoreVerification" in record and not isinstance(record["scoreVerification"], dict):
        raise ValueError("Invalid score verification")
    for correction in record.get("corrections", []):
        if not isinstance(correction, dict):
            raise ValueError("Invalid correction")
        _safe_id(correction.get("questionId"))
        if not isinstance(correction.get("reason"), str) or not correction["reason"].strip():
            raise ValueError("Missing correction reason")
        if "attemptId" in correction:
            _safe_id(correction["attemptId"])
    return _links(record)


def _attempt(root, attempt_id):
    attempt_id = _safe_id(attempt_id)
    attempt = records(root, "attempts", f"{attempt_id}.json")
    if attempt.get("attemptId") != attempt_id:
        raise OSError("Stored attempt ID does not match filename")
    return attempt


def _verify(attempt):
    try:
        recalculated = score_questions(attempt["answers"], attempt["scoringConfigSnapshot"], attempt.get("examType"))
        earned = recalculated["summary"]["totalPoints"]
        historical = attempt["summary"]["totalPoints"]
        matches = all(
            attempt[field] == recalculated[field] for field in ("summary", "categoryScores")
        ) and all(
            all(old.get(field) == new[field] for field in ("earnedPoints", "maximumPoints", "outcome"))
            for old, new in zip(attempt["answers"], recalculated["answers"])
        )
    except (KeyError, TypeError, ValueError, AttributeError):
        return {"status": "UNAVAILABLE"}
    return dict(status="MATCH" if matches else "MISMATCH",
                historicalPoints=historical, recalculatedPoints=earned,
                configurationStatus=recalculated["scoringConfigSnapshot"]["status"])


def _is_error(answer):
    score = adaptive.points(answer)
    return bool(score and (answer.get("outcome") in ("wrong", "blank") or score[0] < score[1]))


def _notebook(root, attempts):
    edits = {(item["attemptId"], item["questionId"]): item
             for item in records(root, "review-notebook")}
    entries = []
    for attempt in attempts:
        for answer in attempt["answers"]:
            if not isinstance(answer, dict) or not _is_error(answer):
                continue
            key = (attempt["attemptId"], answer.get("questionId"))
            if not isinstance(key[1], str):
                continue
            edit = edits.get(key, {})
            entries.append(dict(attemptId=key[0], questionId=key[1], answer=answer,
                                errorType=edit.get("errorType"), note=edit.get("note", ""),
                                status=edit.get("status", "PENDING"),
                                repetitions=edit.get("repetitions", []),
                                reviewDates=adaptive.schedule(attempt["completedAt"])))
    return entries


def _remediation(root, attempts, recommendations):
    seen = {answer.get("questionId") for attempt in attempts for answer in attempt["answers"]
            if isinstance(answer, dict) and isinstance(answer.get("questionId"), str)}
    try:
        manifest = json.loads((root / "curriculum/manifest.json").read_text(encoding="utf-8"))
    except FileNotFoundError:
        return []
    plans = []
    for item in recommendations:
        if item["decision"] not in ("REPEAT_LESSON", "REMEDIAL_REQUIRED"):
            continue
        competency = item["competencyId"]
        lessons, exercises = [], []
        for lesson in manifest["lessons"]:
            if lesson["status"] not in ("VALIDATED", "PUBLISHED") or competency not in lesson["competencies"]:
                continue
            path = (root / lesson["files"]["practice"]).resolve()
            if not path.is_relative_to(root.resolve() / "curriculum"):
                continue
            lessons.append(dict(day=lesson["day"], title=lesson["title"]))
            practice = json.loads(path.read_text(encoding="utf-8"))
            for mode in ("guided", "independent"):
                for question in practice.get(mode, []):
                    if (question.get("competencyId") == competency and question["id"] not in seen
                            and len(exercises) < 3):
                        exercises.append(question)
        plans.append(dict(competencyId=competency, examType=item["examType"],
                          lessons=lessons, exercises=exercises))
    return plans


def get(root, route):
    root = Path(root)
    path, query = _route(route)
    if path.startswith("/api/attendance"):
        return attendance.get(root, path, query)
    if path != "/api/review":
        raise FileNotFoundError(path)
    attempts = records(root, "attempts")
    attempt_ids = {item["attemptId"] for item in attempts}
    reviews, covered = [], set()
    for record in records(root, "reviews"):
        try:
            links = _validate_review(record)
        except ValueError:
            continue
        if set(links) <= attempt_ids:
            reviews.append(record)
            covered.update(links)
    overrides = {(item["examType"], item["competencyId"]): item
                 for item in records(root, "review-overrides") if item["decision"] is not None}
    recommendations = adaptive.recommendations(attempts, overrides)
    return dict(reviews=reviews, pendingAttempts=[
                    dict(attemptId=attempt["attemptId"], completedAt=attempt["completedAt"],
                         scoreVerification=_verify(attempt))
                    for attempt in attempts if attempt["attemptId"] not in covered],
                recommendations=recommendations, notebook=_notebook(root, attempts),
                remediation=_remediation(root, attempts, recommendations))


def post(root, route, payload):
    root = Path(root)
    path, _ = _route(route)
    if not isinstance(payload, dict):
        raise ValueError("Expected a JSON object")
    if path.startswith("/api/attendance"):
        return attendance.post(root, path, payload)
    if path == "/api/review":
        attempts = {item: _attempt(root, item) for item in _validate_review(payload)}
        for correction in payload.get("corrections", []):
            if len(attempts) > 1 and "attemptId" not in correction:
                raise ValueError("Corrections for group reviews require attemptId")
            target = correction.get("attemptId", next(iter(attempts)))
            if target not in attempts or not any(
                isinstance(answer, dict) and answer.get("questionId") == correction["questionId"]
                for answer in attempts[target]["answers"]
            ):
                raise ValueError("Correction does not link to a reviewed question")
        Storage(root).write_json("review", payload)
        return {"saved": True, "reviewId": payload["reviewId"]}
    if path == "/api/review/notebook":
        with attendance.WRITE_LOCK:
            return _save_notebook(root, payload)
    if path == "/api/review/override":
        return _save_override(root, payload)
    raise FileNotFoundError(path)


def _save_notebook(root, payload):
    attempt_id = _safe_id(payload.get("attemptId"))
    question_id = _safe_id(payload.get("questionId"))
    attempt = _attempt(root, attempt_id)
    if not any(isinstance(answer, dict) and answer.get("questionId") == question_id and _is_error(answer)
               for answer in attempt["answers"]):
        raise FileNotFoundError(question_id)
    event_id = _safe_id(payload.get("eventId"))
    label, status, note = payload.get("errorType"), payload.get("status"), payload.get("note", "")
    repeated = payload.get("repeated", False)
    if (label not in (*ERROR_TYPES, None) or status not in REMEDIAL_STATES
            or type(repeated) is not bool or not isinstance(note, str) or len(note) > 2000):
        raise ValueError("Invalid notebook update")
    # A dot is outside the permitted ID alphabet, so the compound key is unambiguous.
    name = f"{attempt_id}.{question_id}.json"
    if len(name) > 255:
        name = sha256(name.encode()).hexdigest() + ".json"
    try:
        record = records(root, "review-notebook", name)
    except FileNotFoundError:
        record = dict(schemaVersion="1.0", attemptId=attempt_id, questionId=question_id, repetitions=[])
    record.update(errorType=label, status=status, note=note)
    if repeated and not any(entry["eventId"] == event_id for entry in record["repetitions"]):
        record["repetitions"].append(dict(eventId=event_id, at=attendance.now().isoformat()))
    Storage(root)._write(("review-notebook",), name, record, append=False)
    return record


def _save_override(root, payload):
    kind = _safe_id(payload.get("examType"))
    competency = _safe_id(payload.get("competencyId"))
    decision = payload.get("decision")
    reason = payload.get("reason", "")
    if (decision not in (*adaptive.DECISIONS, None) or not isinstance(reason, str)
            or len(reason) > 2000 or (decision and not reason.strip())):
        raise ValueError("Invalid recommendation override")
    attempts = records(root, "attempts")
    if not any(item["competencyId"] == competency and item["examType"] == kind
               for item in adaptive.recommendations(attempts, {})):
        raise FileNotFoundError(competency)
    name = sha256(f"{kind}.{competency}".encode()).hexdigest() + ".json"
    record = dict(schemaVersion="1.0", examType=kind, competencyId=competency,
                  decision=decision, reason=reason, updatedAt=attendance.now().isoformat())
    Storage(root)._write(("review-overrides",), name, record, append=False)
    return record
