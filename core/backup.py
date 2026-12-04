"""Versioned local backup with conflict preview and append-only recovery."""

from contextlib import ExitStack
from datetime import date, datetime, timezone
import errno
import fcntl
import hashlib
import json
import os
from pathlib import Path
import secrets
import stat

from core.storage import MAX_PAYLOAD_BYTES, PRIVATE_DIRECTORY, SAFE_ID, Storage
from core.storage import _safe_id, _validate_timestamp


MAX_ARCHIVE_BYTES = 32 * MAX_PAYLOAD_BYTES
SNAPSHOTS = ("progress", "draft", "reader", "notes", "attendance")
COLLECTIONS = {
    "attempt": ("attempts", "attemptId"),
    "review": ("reviews", "reviewId"),
    "exam-draft": ("exam-drafts", "examId"),
    "attendance-session": ("attendance-sessions", "sessionId"),
    "attendance-day": ("attendance-days", "date"),
    "review-notebook": ("review-notebook", None),
    "review-override": ("review-overrides", None),
}
DIR_FLAGS = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW


def _encode(value):
    try:
        return json.dumps(value, ensure_ascii=False, allow_nan=False,
                          sort_keys=True, separators=(",", ":")).encode("utf-8")
    except (TypeError, RecursionError, UnicodeError) as error:
        raise ValueError("Invalid JSON data") from error


def _unique_object(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("Duplicate JSON key")
    return result


def decode(body):
    if len(body) > MAX_ARCHIVE_BYTES:
        raise ValueError("Backup exceeds size limit")
    return json.loads(body.decode("utf-8"), object_pairs_hook=_unique_object)


def _read_record(directory, filename):
    flags = os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK
    with os.fdopen(os.open(filename, flags, dir_fd=directory), "rb") as source:
        info = os.fstat(source.fileno())
        if not stat.S_ISREG(info.st_mode) or info.st_nlink != 1:
            raise OSError(errno.EINVAL, "Invalid local record file")
        body = source.read(MAX_PAYLOAD_BYTES + 1)
    if len(body) > MAX_PAYLOAD_BYTES:
        raise OSError(errno.EFBIG, "Local record exceeds size limit")
    try:
        return decode(body)
    except (ValueError, RecursionError) as error:
        raise OSError(errno.EINVAL, "Invalid local record JSON") from error


def _valid_id(kind, record_id):
    if not isinstance(record_id, str):
        return False
    if SAFE_ID.fullmatch(record_id):
        return True
    parts = record_id.split(".")
    return (kind == "review-notebook" and len(record_id) <= 250 and len(parts) == 2
            and all(SAFE_ID.fullmatch(part) for part in parts))


def read_records(root, kinds):
    """Read selected kinds using allowlisted names and no-follow directory descriptors."""
    records = {}
    with ExitStack() as stack:
        directory = os.open(Path(root), DIR_FLAGS)
        stack.callback(os.close, directory)
        for part in PRIVATE_DIRECTORY:
            try:
                directory = os.open(part, DIR_FLAGS, dir_fd=directory)
            except FileNotFoundError:
                return records
            stack.callback(os.close, directory)

        for kind in kinds:
            if kind in SNAPSHOTS:
                try:
                    records[kind, kind] = _read_record(directory, f"{kind}.json")
                except FileNotFoundError:
                    continue
            else:
                folder, _ = COLLECTIONS[kind]
                try:
                    child = os.open(folder, DIR_FLAGS, dir_fd=directory)
                except FileNotFoundError:
                    continue
                try:
                    for name in sorted(os.listdir(child)):
                        if name.endswith(".json") and _valid_id(kind, name[:-5]):
                            records[kind, name[:-5]] = _read_record(child, name)
                finally:
                    os.close(child)
    return records


def _validate_record(kind, record_id, data):
    if not _valid_id(kind, record_id):
        raise ValueError("Invalid record ID")
    if not isinstance(data, dict) or len(_encode(data)) > MAX_PAYLOAD_BYTES:
        raise ValueError("Invalid backup record payload")
    if kind in SNAPSHOTS:
        if record_id != kind or data.get("schemaVersion", "1.0") != "1.0":
            raise ValueError("Invalid snapshot ID or schema version")
        return
    if not isinstance(kind, str) or kind not in COLLECTIONS:
        raise ValueError("Unknown backup record kind")
    if kind != "exam-draft":
        Storage._validate_version(data)
    _, id_key = COLLECTIONS[kind]
    if id_key and data.get(id_key) != record_id:
        raise ValueError("Mismatched record ID")
    if kind == "attempt":
        if (not isinstance(data.get("examId"), str) or not data["examId"].strip()
                or not isinstance(data.get("answers"), list)):
            raise ValueError("Invalid attempt")
        for field in ("startedAt", "completedAt"):
            _validate_timestamp(data.get(field))
    elif kind == "review":
        _validate_timestamp(data.get("createdAt"))
        _review_links(data)
    elif kind == "exam-draft":
        _validate_exam_draft(data)
    elif kind in ("attendance-day", "attendance-session"):
        _validate_attendance(kind, data)
    elif kind == "review-notebook":
        attempt = _safe_id(data.get("attemptId"))
        question = _safe_id(data.get("questionId"))
        key = f"{attempt}.{question}"
        if len(key) > 250:
            key = hashlib.sha256(f"{key}.json".encode()).hexdigest()
        if record_id != key or not isinstance(data.get("note"), str):
            raise ValueError("Invalid notebook record")
        _validate_events(data.get("repetitions"), allow_empty=True)
    else:
        exam_type = _safe_id(data.get("examType"))
        competency = _safe_id(data.get("competencyId"))
        expected = hashlib.sha256(f"{exam_type}.{competency}".encode()).hexdigest()
        if record_id != expected or "decision" not in data or not isinstance(data.get("reason"), str):
            raise ValueError("Invalid review override")
        _validate_timestamp(data.get("updatedAt"))


def _validate_exam_draft(data):
    from core.exam_pools import MODES, score_questions

    mode, day = data.get("mode"), data.get("day")
    if (not isinstance(mode, str) or mode not in MODES
            or type(day) is not int or not 1 <= day <= 90
            or data["examId"] != f"day-{day:03d}-{mode}"
            or data.get("examType") != MODES[mode][0]
            or type(data.get("examVersion")) is not int or data["examVersion"] < 1
            or type(data.get("revision")) is not int or data["revision"] < 0):
        raise ValueError("Invalid exam draft")
    _safe_id(data.get("attemptId"))
    _validate_timestamp(data.get("startedAt"))
    duration = data.get("durationSeconds")
    if duration is not None:
        if type(duration) is not int or duration < 1:
            raise ValueError("Invalid exam duration")
        _validate_timestamp(data.get("deadlineAt"))
    elif data.get("deadlineAt") is not None or "durationSeconds" not in data or "deadlineAt" not in data:
        raise ValueError("Invalid exam deadline")
    questions, answers = data.get("questions"), data.get("answers")
    if not isinstance(questions, list) or not questions or not isinstance(answers, dict):
        raise ValueError("Invalid exam draft questions or answers")
    ids, snapshots = set(), []
    try:
        for question in questions:
            question_id = _safe_id(question["id"])
            if question_id in ids or type(question["version"]) is not int:
                raise ValueError("Invalid draft question")
            ids.add(question_id)
            answer = answers.get(question_id, {})
            if not isinstance(answer, dict) or answer.keys() - {
                "selectedOptionId", "flagged", "confidence", "userReasoning", "timeSpentSeconds",
            }:
                raise ValueError("Invalid draft answer")
            snapshots.append({**question, **answer})
        if data.get("currentQuestionId") not in ids or answers.keys() - ids:
            raise ValueError("Unknown draft question")
        score_questions(snapshots, data["scoringConfigSnapshot"], data["examType"])
    except (KeyError, TypeError, AttributeError) as error:
        raise ValueError("Invalid exam draft questions or scoring configuration") from error


def _validate_events(events, *, allow_empty=False):
    if not isinstance(events, list) or (not allow_empty and not events):
        raise ValueError("Invalid event history")
    seen = set()
    for event in events:
        if not isinstance(event, dict):
            raise ValueError("Invalid event")
        event_id = _safe_id(event.get("eventId"))
        if event_id in seen:
            raise ValueError("Duplicate event ID")
        seen.add(event_id)
        _validate_timestamp(event.get("at"))


def _validate_attendance(kind, data):
    from core.attendance import STATUSES, TRANSITIONS

    if kind == "attendance-day":
        value = data["date"]
        if date.fromisoformat(value).isoformat() != value:
            raise ValueError("Invalid attendance date")
        events = data.get("changes")
        _validate_events(events)
        if any("status" not in item or item["status"] not in (*STATUSES, None)
               or not isinstance(item.get("note"), str) for item in events):
            raise ValueError("Invalid attendance day change")
        return

    events = data.get("events")
    _validate_events(events)
    state = None
    for event in events:
        action = event.get("action")
        day = event.get("day")
        if (not isinstance(action, str) or "day" not in event
                or (day is not None and (type(day) is not int or not 1 <= day <= 90))
                or not isinstance(event.get("topic"), str)
                or not isinstance(event.get("note"), str)):
            raise ValueError("Invalid attendance event")
        state = "active" if state is None and action == "check-in" else TRANSITIONS.get((state, action))
        if state is None:
            raise ValueError("Invalid attendance transition")
    if state != data.get("state"):
        raise ValueError("Invalid attendance state")


def _review_links(data):
    ids = data.get("attemptIds", [])
    if not isinstance(ids, list) or ("attemptIds" in data and not ids):
        raise ValueError("Invalid review links")
    multiple = {_safe_id(item) for item in ids}
    if len(multiple) != len(ids):
        raise ValueError("Duplicate review links")
    if "attemptId" in data:
        multiple.add(_safe_id(data["attemptId"]))
    if not multiple:
        raise ValueError("Missing review links")
    return multiple


def _archive(records):
    archive = {
        "schemaVersion": "1.0",
        "manifest": {
            "createdAt": datetime.now(timezone.utc).isoformat(),
            "recordCount": len(records),
        },
        "records": [
            {"kind": kind, "id": record_id, "data": data}
            for (kind, record_id), data in sorted(records.items())
        ],
    }
    if len(_encode(archive)) > MAX_ARCHIVE_BYTES:
        raise ValueError("Backup exceeds size limit")
    return archive


def _local_records(root):
    records = read_records(root, (*SNAPSHOTS, *COLLECTIONS))
    try:
        for (kind, record_id), data in records.items():
            _validate_record(kind, record_id, data)
    except ValueError as error:
        raise OSError(errno.EINVAL, "Invalid local record") from error
    return records


def create(root):
    return _archive(_local_records(root))


def _validate(archive):
    if (not isinstance(archive, dict) or archive.keys() != {"schemaVersion", "manifest", "records"}
            or archive["schemaVersion"] != "1.0" or len(_encode(archive)) > MAX_ARCHIVE_BYTES):
        raise ValueError("Invalid backup or unsupported backup schema")
    manifest, records = archive["manifest"], archive["records"]
    if (not isinstance(manifest, dict) or manifest.keys() != {"createdAt", "recordCount"}
            or not isinstance(records, list) or type(manifest["recordCount"]) is not int
            or manifest["recordCount"] != len(records)):
        raise ValueError("Invalid backup manifest")
    _validate_timestamp(manifest["createdAt"])
    incoming = {}
    for record in records:
        if not isinstance(record, dict) or record.keys() != {"kind", "id", "data"}:
            raise ValueError("Invalid backup record")
        kind, record_id, data = record["kind"], record["id"], record["data"]
        _validate_record(kind, record_id, data)
        key = kind, record_id
        if key in incoming:
            raise ValueError("Duplicate record ID in backup")
        incoming[key] = data
    return incoming


def _preview(incoming, current):
    entries = []
    counts = dict.fromkeys(("add", "duplicate", "conflict"), 0)
    digest = hashlib.sha256()
    active_sessions = {
        record_id for (kind, record_id), data in {**incoming, **current}.items()
        if kind == "attendance-session" and data["state"] != "closed"
    }
    for (kind, record_id), data in sorted(incoming.items()):
        key = kind, record_id
        existing = current.get(key)
        status = "add"
        if existing is not None:
            status = "duplicate" if _encode(existing) == _encode(data) else "conflict"
        if (kind == "attendance-session" and status == "add"
                and data["state"] != "closed" and len(active_sessions) > 1):
            status = "conflict"
        if kind in ("review", "review-notebook") and status == "add":
            links = _review_links(data) if kind == "review" else [data["attemptId"]]
            for linked in links:
                attempt_key = ("attempt", linked)
                if (attempt_key not in current and attempt_key not in incoming
                        or attempt_key in current and attempt_key in incoming
                        and _encode(current[attempt_key]) != _encode(incoming[attempt_key])):
                    status = "conflict"
                    break
        counts[status] += 1
        digest.update(_encode([kind, record_id, status, data, existing]))
        entries.append({"kind": kind, "id": record_id, "status": status})
    return {"previewId": digest.hexdigest(), "counts": counts, "entries": entries}


def preview(root, archive):
    return _preview(_validate(archive), _local_records(root))


def _save_recovery(storage, archive):
    body = _encode(archive)
    identifier = secrets.token_hex(16)
    name = f"recovery-{identifier}.json"
    temporary = f".recovery-{identifier}.tmp"
    with storage._directory(("backups",), create=True) as directory:
        flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW
        fd = os.open(temporary, flags, 0o600, dir_fd=directory)
        try:
            with os.fdopen(fd, "wb") as output:
                output.write(body)
                output.flush()
                os.fsync(output.fileno())
            os.link(temporary, name, src_dir_fd=directory, dst_dir_fd=directory,
                    follow_symlinks=False)
        finally:
            os.unlink(temporary, dir_fd=directory)
        os.fsync(directory)
    return name


def restore(root, archive, preview_id):
    """Restore missing records only. A retry can resume an interrupted import."""
    incoming = _validate(archive)
    storage = Storage(Path(root))
    # Serialize restores, including CLI invocations. Other writes still use exclusive publish.
    directory = os.open(storage.root, DIR_FLAGS)
    try:
        fcntl.flock(directory, fcntl.LOCK_EX)
        current = _local_records(root)
        plan = _preview(incoming, current)
        if plan["previewId"] != preview_id:
            raise FileExistsError("Backup preview changed")
        additions = [item for item in plan["entries"] if item["status"] == "add"]
        recovery = _save_recovery(storage, _archive(current)) if additions else None
        # Attempts must exist before publishing records that reference them.
        additions.sort(key=lambda item: item["kind"] != "attempt")
        for item in additions:
            kind, record_id = item["kind"], item["id"]
            data = incoming[kind, record_id]
            if kind in SNAPSHOTS:
                storage._write((), f"{kind}.json", data, append=True)
            elif kind == "attempt":
                storage.append_attempt(data)
            elif kind == "review":
                storage.write_json(kind, data)
            else:
                folder, _ = COLLECTIONS[kind]
                storage._write((folder,), f"{record_id}.json", data, append=True)
        return {"restored": len(additions), "counts": plan["counts"], "recoveryFile": recovery}
    finally:
        os.close(directory)
