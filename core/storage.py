"""Atomic writes for private CPNS participant data."""

from contextlib import contextmanager
from datetime import datetime
import errno
import json
import os
from pathlib import Path
import re
import secrets
import stat


MAX_PAYLOAD_BYTES = 1024 * 1024
PRIVATE_DIRECTORY = ("data", "local")
MUTABLE_FILES = {"progress": "progress.json", "draft": "draft.json", "reader": "reader.json"}
SAFE_ID = re.compile(r"[A-Za-z0-9][A-Za-z0-9_-]{0,127}")
TIMESTAMP = re.compile(
    r"([0-9]{4}-[0-9]{2}-[0-9]{2})[Tt]([0-9]{2}:[0-9]{2}:[0-9]{2})"
    r"(?:\.[0-9]+)?([Zz]|[+-](?:[01][0-9]|2[0-3]):[0-5][0-9])"
)


class PayloadTooLarge(ValueError):
    pass


def _safe_id(value):
    if not isinstance(value, str) or not SAFE_ID.fullmatch(value):
        raise ValueError("Invalid record ID")
    return value


def _validate_timestamp(value):
    match = TIMESTAMP.fullmatch(value) if isinstance(value, str) else None
    if not match:
        raise ValueError("Invalid timestamp")
    date, time, offset = match.groups()
    datetime.fromisoformat(f"{date}T{time}{'+00:00' if offset.upper() == 'Z' else offset}")


class Storage:
    def __init__(self, root: Path):
        self.root = root.absolute()

    def available(self) -> bool:
        """Check that each storage directory exists or can be created."""
        try:
            for relative in ((), ("attempts",), ("reviews",)):
                with self._directory(relative, create=False) as directory:
                    if not os.access(".", os.W_OK | os.X_OK, dir_fd=directory):
                        return False
        except OSError:
            return False
        return True

    def append_attempt(self, payload: dict) -> Path:
        self._validate_version(payload)
        attempt_id = _safe_id(payload.get("attemptId"))
        exam_id = payload.get("examId")
        if not isinstance(exam_id, str) or not exam_id.strip():
            raise ValueError("Invalid exam ID")
        if not isinstance(payload.get("answers"), list):
            raise ValueError("Invalid answers")
        _validate_timestamp(payload.get("startedAt"))
        _validate_timestamp(payload.get("completedAt"))
        return self._write(("attempts",), f"{attempt_id}.json", payload, append=True)

    def write_json(self, path_key: str, payload: dict) -> Path:
        if path_key == "review":
            self._validate_version(payload)
            review_id = _safe_id(payload.get("reviewId"))
            _validate_timestamp(payload.get("createdAt"))
            if "attemptId" in payload:
                _safe_id(payload["attemptId"])
            if "attemptIds" in payload or "attemptId" not in payload:
                attempt_ids = payload.get("attemptIds")
                if not isinstance(attempt_ids, list) or not attempt_ids:
                    raise ValueError("Invalid review attempt IDs")
                for attempt_id in attempt_ids:
                    _safe_id(attempt_id)
                if len(attempt_ids) != len(set(attempt_ids)):
                    raise ValueError("Duplicate review attempt IDs")
            return self._write(("reviews",), f"{review_id}.json", payload, append=True)
        if not isinstance(path_key, str) or path_key not in MUTABLE_FILES:
            raise ValueError("Unsupported storage key")
        return self._write((), MUTABLE_FILES[path_key], payload, append=False)

    @staticmethod
    def _validate_version(payload):
        if not isinstance(payload, dict) or payload.get("schemaVersion") != "1.0":
            raise ValueError("Invalid schema version")

    @contextmanager
    def _directory(self, relative, *, create):
        # Use directory descriptors so a symlink swap cannot redirect later operations.
        if not hasattr(os, "O_NOFOLLOW") or os.link not in os.supports_dir_fd:
            raise OSError(errno.ENOTSUP, "Safe local storage unavailable")
        flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
        directory = os.open(self.root, flags)
        try:
            for part in (*PRIVATE_DIRECTORY, *relative):
                try:
                    child = os.open(part, flags, dir_fd=directory)
                except FileNotFoundError:
                    if not create:
                        break
                    try:
                        os.mkdir(part, mode=0o700, dir_fd=directory)
                    except FileExistsError:
                        pass
                    os.fsync(directory)
                    child = os.open(part, flags, dir_fd=directory)
                os.close(directory)
                directory = child
            yield directory
        finally:
            os.close(directory)

    def _write(self, relative, name, payload, *, append):
        if not isinstance(payload, dict):
            raise ValueError("Payload must be an object")
        try:
            body = json.dumps(
                payload, ensure_ascii=False, allow_nan=False, separators=(",", ":")
            ).encode("utf-8")
        except (TypeError, RecursionError) as error:
            raise ValueError("Payload must be JSON") from error
        if len(body) > MAX_PAYLOAD_BYTES:
            raise PayloadTooLarge("Payload too large")

        with self._directory(relative, create=True) as directory:
            try:
                current = os.stat(name, dir_fd=directory, follow_symlinks=False)
            except FileNotFoundError:
                pass
            else:
                if not stat.S_ISREG(current.st_mode):
                    raise OSError(errno.EINVAL, "Storage target is not a regular file")
                if append:
                    raise FileExistsError(errno.EEXIST, "Record already exists")

            temporary = f".storage-{secrets.token_hex(16)}.tmp"
            flags = os.O_WRONLY | os.O_CREAT | os.O_EXCL | os.O_NOFOLLOW
            fd = os.open(temporary, flags, 0o600, dir_fd=directory)
            replaced = False
            try:
                with os.fdopen(fd, "wb") as output:
                    output.write(body)
                    output.flush()
                    os.fsync(output.fileno())

                if append:
                    # Publishing via a hard link is atomic and fails on a duplicate ID.
                    os.link(
                        temporary, name, src_dir_fd=directory, dst_dir_fd=directory,
                        follow_symlinks=False,
                    )
                else:
                    os.replace(temporary, name, src_dir_fd=directory, dst_dir_fd=directory)
                    replaced = True
            finally:
                if not replaced:
                    os.unlink(temporary, dir_fd=directory)
            os.fsync(directory)
        return self.root.joinpath(*PRIVATE_DIRECTORY, *relative, name)
