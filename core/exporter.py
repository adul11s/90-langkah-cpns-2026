"""Publish immutable local attempt exports."""

import csv
from datetime import datetime, timezone
import fcntl
import io
import json
import os
from pathlib import Path
import re
import secrets
from typing import Union

from core.storage import SAFE_ID, _safe_id, _validate_timestamp


DAILY_TYPES = ("daily", "diagnostic", "practice")
TRYOUT_PREFIXES = {"tryout-skd": "TRYOUT-SKD", "tryout-skb": "TRYOUT-SKB"}
EXPORT_JSON_NAME = re.compile(
    r"(?:DAY-[0-9]{3}|TRYOUT-SKD|TRYOUT-SKB)_ATTEMPT-[0-9]{3,9}_"
    rf"[0-9]{{8}}T[0-9]{{6}}Z_({SAFE_ID.pattern})\.json"
)
CSV_FIELDS = (
    "questionId", "questionVersion", "category", "topic", "competencyId",
    "selectedOptionId", "correctOptionId", "bestOptionId", "outcome",
    "earnedPoints", "maximumPoints", "timeSpentSeconds", "confidence", "userReasoning",
)


def export_attempt(attempt: dict, destination: Union[Path, str]) -> dict[str, Path]:
    """Export a completed attempt into the trusted directory supplied by the caller."""
    attempt_id = _safe_id(attempt.get("attemptId"))
    stem = _filename_stem(attempt, attempt_id)
    names = {"markdown": f"{stem}.md", "csv": f"{stem}.csv", "json": f"{stem}.json"}
    bodies = {
        "markdown": _markdown(attempt).encode("utf-8"),
        "csv": _csv(attempt).encode("utf-8"),
        "json": (json.dumps(attempt, ensure_ascii=False, allow_nan=False, indent=2) + "\n")
        .encode("utf-8"),
    }

    destination = Path(destination).absolute()
    destination.mkdir(parents=True, exist_ok=True, mode=0o700)
    directory = os.open(destination, os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW)
    try:
        # Serialize duplicate-ID checks across processes sharing this directory.
        fcntl.flock(directory, fcntl.LOCK_EX)
        for existing in os.listdir(directory):
            match = EXPORT_JSON_NAME.fullmatch(existing)
            if existing in names.values() or (match and match[1] == attempt_id):
                raise FileExistsError("Attempt export already exists")
        _publish(directory, names, bodies)
    finally:
        os.close(directory)
    return {format_name: destination / name for format_name, name in names.items()}


def _filename_stem(attempt, attempt_id):
    exam_type = attempt.get("examType")
    number = attempt.get("attemptNumber")
    if type(number) is not int or not 1 <= number <= 999_999_999:
        raise ValueError("Invalid attempt number")

    if exam_type in DAILY_TYPES:
        day = attempt.get("day")
        if type(day) is not int or not 1 <= day <= 999:
            raise ValueError("Invalid study day")
        prefix = f"DAY-{day:03d}"
    elif isinstance(exam_type, str) and exam_type in TRYOUT_PREFIXES:
        prefix = TRYOUT_PREFIXES[exam_type]
    else:
        raise ValueError("Unsupported exam type")

    completed = attempt.get("completedAt")
    _validate_timestamp(completed)
    offset_timestamp = completed.upper().replace("Z", "+00:00")
    utc = datetime.fromisoformat(offset_timestamp).astimezone(timezone.utc)
    stamp = utc.isoformat(timespec="seconds")[:19].replace("-", "").replace(":", "") + "Z"
    return f"{prefix}_ATTEMPT-{number:03d}_{stamp}_{attempt_id}"


def _markdown(attempt):
    summary = attempt["summary"]
    objective = summary["objective"]
    lines = [
        f"# Hasil latihan {attempt['attemptId']}",
        "",
        f"- Skor **{summary['totalPoints']} / {summary['maximumPoints']}**",
        f"- Objektif benar {objective['correct']}, salah {objective['wrong']}, "
        f"kosong {objective['blank']}",
        f"- Poin TKP {summary['tkpPoints']}",
        f"- Status konfigurasi {attempt['scoringConfigSnapshot']['status']}",
        f"- Status ambang {summary['thresholdStatus']}",
        "",
        "| Kategori | Soal | Poin | Maksimum | Ambang |",
        "| --- | ---: | ---: | ---: | --- |",
    ]
    for category, score in attempt["categoryScores"].items():
        lines.append(
            f"| {category} | {score['questionCount']} | {score['earnedPoints']} | "
            f"{score['maximumPoints']} | {score['thresholdStatus']} |"
        )
    return "\n".join(lines) + "\n"


def _csv(attempt):
    output = io.StringIO(newline="")
    writer = csv.DictWriter(output, fieldnames=CSV_FIELDS)
    writer.writeheader()
    for answer in attempt["answers"]:
        writer.writerow({field: _csv_value(answer.get(field)) for field in CSV_FIELDS})
    return output.getvalue()


def _csv_value(value):
    if isinstance(value, str) and (
        value.startswith(("\t", "\r", "\n")) or value.lstrip().startswith(("=", "+", "-", "@"))
    ):
        return "'" + value
    return value


def _publish(directory, names, bodies):
    staged = {}
    published = []
    try:
        for format_name, body in bodies.items():
            temporary = f".export-{secrets.token_hex(16)}.tmp"
            flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW
            fd = os.open(temporary, flags, 0o600, dir_fd=directory)
            staged[format_name] = temporary
            with os.fdopen(fd, "wb") as output:
                output.write(body)
                output.flush()
                os.fsync(output.fileno())

        for format_name, name in names.items():
            if format_name == "json":
                os.fsync(directory)
            os.link(staged[format_name], name, src_dir_fd=directory, dst_dir_fd=directory,
                    follow_symlinks=False)
            published.append(name)
        os.fsync(directory)
    except BaseException:
        for name in reversed(published):
            os.unlink(name, dir_fd=directory)
        os.fsync(directory)
        raise
    finally:
        for temporary in staged.values():
            os.unlink(temporary, dir_fd=directory)
