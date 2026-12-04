"""Personal reader settings, bookmarks and notes."""

import json
from threading import RLock

from core.storage import Storage

LOCK = RLock()


def save_day(root, day):
    root = root.resolve()
    with LOCK:
        path = root / "data/local/progress.json"
        if path.resolve() != path:
            raise OSError("Invalid progress path")
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except FileNotFoundError:
            data = {"schemaVersion": "1.0"}
        data["day"] = day
        Storage(root).write_json("progress", data)


def get(root, route):
    root = root.resolve()
    if route != "/api/reader":
        raise KeyError(route)
    path = root / "data/local/reader.json"
    if path.resolve() != path:
        raise OSError("Invalid reader path")
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return {"schemaVersion": "1.0", "days": {}, "textSize": 100}


def post(root, route, payload):
    with LOCK:
        state = get(root, route)
        day = payload.get("day")
        if type(day) is not int or not 1 <= day <= 90:
            raise ValueError("Invalid day")
        entry = state["days"].setdefault(str(day), {})
        for key, value in payload.items():
            if key == "day":
                continue
            if key == "textSize" and type(value) is int and value in (90, 100, 115, 130, 150):
                state[key] = value
            elif key == "note" and isinstance(value, str) and len(value) <= 2000:
                entry[key] = value
            elif key in ("bookmark", "read") and type(value) is bool:
                entry[key] = value
            else:
                raise ValueError("Invalid reader preference")
        Storage(root).write_json("reader", state)
        return state
