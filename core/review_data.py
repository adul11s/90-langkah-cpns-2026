"""Read private JSON with the same directory safety as Storage writes."""
import json
import os
import stat

from core.storage import MAX_PAYLOAD_BYTES, PRIVATE_DIRECTORY


def _read(directory, name):
    fd = os.open(name, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK, dir_fd=directory)
    with os.fdopen(fd, "rb") as source:
        if not stat.S_ISREG(os.fstat(source.fileno()).st_mode):
            raise OSError("Expected a regular data file")
        raw = source.read(MAX_PAYLOAD_BYTES + 1)
    try:
        if len(raw) <= MAX_PAYLOAD_BYTES:
            data = json.loads(raw)
            if isinstance(data, dict):
                return data
    except ValueError as error:
        raise OSError("Invalid stored JSON") from error
    raise OSError("Invalid stored object")


def records(root, folder, name=None):
    flags = os.O_RDONLY | os.O_DIRECTORY | os.O_NOFOLLOW
    fd = os.open(root, flags)
    try:
        for part in (*PRIVATE_DIRECTORY, folder):
            child = os.open(part, flags, dir_fd=fd)
            os.close(fd)
            fd = child
        if name is not None:
            return _read(fd, name)
        return [_read(fd, item) for item in sorted(os.listdir(fd))
                if item.endswith(".json") and not item.startswith(".")]
    except FileNotFoundError:
        if name is not None:
            raise
        return []
    finally:
        os.close(fd)
