"""Local server for the CPNS Learning Center."""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from ipaddress import ip_address
from pathlib import Path
import json
import os
import secrets
import re
from importlib import import_module
import stat
from urllib.parse import urlsplit

from core.storage import MAX_PAYLOAD_BYTES, PRIVATE_DIRECTORY, PayloadTooLarge, Storage


ROOT = Path(__file__).resolve().parent
HOST = os.environ.get("CPNS_HOST", "127.0.0.1")
PORT = int(os.environ.get("CPNS_PORT", "8765"))
SESSION_TOKEN = secrets.token_urlsafe(32)
STORAGE_ENDPOINT = "/api/storage"
LESSON_ENDPOINT = "/api/lesson"
READ_ERRORS = (OSError, ValueError, TypeError, KeyError, RuntimeError)


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def read_lesson(day):
    folder = ROOT.resolve() / "curriculum" / f"day-{day:03}"
    if folder.resolve() != folder or any((folder / name).is_symlink() for name in
            ("lesson.md", "metadata.json", "practice.json", "examples.json")):
        raise ValueError("Invalid lesson folder")
    lesson = (folder / "lesson.md").read_text(encoding="utf-8")
    if not lesson.strip():
        raise ValueError("Empty lesson")
    metadata = read_json(folder / "metadata.json")
    examples = read_json(folder / "examples.json")["questions"]
    practice = read_json(folder / "practice.json")
    exercises = {}
    for mode in ("guided", "independent", "diagnostic"):
        exercises[mode] = []
        for item in practice[mode]:
            question = {field: item[field] for field in ("id", "question", "options")}
            if mode == "guided":
                question["hints"] = item.get("hints", [])
            exercises[mode].append(question)
    return {"metadata": metadata, "lesson": lesson, "examples": examples, "practice": exercises}


def read_study_day():
    path = ROOT.joinpath(*PRIVATE_DIRECTORY, "progress.json")
    try:
        if path.resolve() != ROOT.resolve().joinpath(*PRIVATE_DIRECTORY, "progress.json"):
            return "unavailable", None
        if not stat.S_ISREG(path.stat().st_mode):
            return "unavailable", None
        with path.open("rb") as source:
            raw = source.read(MAX_PAYLOAD_BYTES + 1)
        if len(raw) > MAX_PAYLOAD_BYTES:
            return "unavailable", None
        progress = json.loads(raw)
    except FileNotFoundError:
        return "empty", None
    except READ_ERRORS:
        return "unavailable", None
    day = progress.get("day") if isinstance(progress, dict) else None
    if type(day) is int and 1 <= day <= 90:
        return "available", {"day": day}
    return "unavailable", None


def unique_json_object(pairs):
    result = dict(pairs)
    if len(result) != len(pairs):
        raise ValueError("Duplicate JSON property")
    return result


class LocalHandler(SimpleHTTPRequestHandler):
    services = {"exam": "exam", "review": "review", "attendance": "review",
                "analytics": "analytics", "backup": "analytics", "reader": "reader"}

    def service(self):
        parts = urlsplit(self.path).path.split("/")
        if len(parts) >= 3 and parts[1] == "api":
            return self.services.get(parts[2])

    def dispatch_service(self, service, method, *args):
        try:
            module = import_module("core." + service)
            result = getattr(module, method)(ROOT.resolve(), self.path, *args)
        except (KeyError, FileNotFoundError):
            self.send_json({"error": "not_found"}, 404)
        except FileExistsError:
            self.send_json({"error": "conflict"}, 409)
        except PayloadTooLarge:
            self.send_json({"error": "payload_too_large"}, 413)
        except (ValueError, TypeError, RecursionError):
            self.send_json({"error": "invalid_request"}, 400)
        except (OSError, ModuleNotFoundError):
            self.send_json({"error": "unavailable"}, 503)
        else:
            self.send_json(result)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def translate_path(self, path):
        # Migrasi Next.js: direktori aplikasi lama dipindah ke legacy-app/.
        # URL /app/... tetap disajikan dari legacy-app/ agar fallback HTML
        # tidak perlu diubah.
        translated = super().translate_path(path)
        legacy_prefix = str(ROOT / "app")
        if translated == legacy_prefix or translated.startswith(legacy_prefix + os.sep):
            translated = str(ROOT / "legacy-app") + translated[len(legacy_prefix):]
        return translated

    def log_message(self, format, *args):  # noqa: A002 - matches stdlib hook
        print(f"{self.address_string()} - {format % args}")

    def do_GET(self):  # noqa: N802 - stdlib hook name
        path = urlsplit(self.path).path
        if not self.is_local_request():
            self.send_json({"error": "forbidden"}, 403)
            return
        if self.service():
            self.dispatch_service(self.service(), "get")
            return
        if path == "/api/status":
            local = self.is_local_request()
            progress_state, progress = read_study_day() if local else ("unavailable", None)
            try:
                read_lesson(1)
            except READ_ERRORS:
                lessons = False
            else:
                lessons = True
            self.send_json(
                {
                    "project": "CPNS Learning Center",
                    "phase": "P1 berjalan",
                    "progressState": progress_state,
                    "progress": progress,
                    "features": {
                        "dashboard": True,
                        "profile": True,
                        "lessons": lessons,
                        "questionBank": lessons,
                        "scoring": (ROOT / "core/exam.py").is_file(),
                        "durableWrites": local and Storage(ROOT).available(),
                    },
                }
            )
            return
        if path == "/api/profile":
            try:
                profile = read_json(ROOT / "config" / "profile.json")
                if not isinstance(profile, dict):
                    raise ValueError("Invalid profile")
            except READ_ERRORS:
                self.send_json({"error": "profile_unavailable"}, 503)
            else:
                self.send_json(profile)
            return
        if path == LESSON_ENDPOINT or path.startswith(f"{LESSON_ENDPOINT}/"):
            match = re.fullmatch(r"/api/lesson/([1-9][0-9]?)", path)
            day = int(match[1]) if match else 0
            if not 1 <= day <= 90 or not (ROOT / "curriculum" / f"day-{day:03}" / "metadata.json").is_file():
                self.send_json({"error": "lesson_not_found"}, 404)
                return
            try:
                lesson = read_lesson(day)
            except READ_ERRORS:
                self.send_json({"error": "lesson_unavailable"}, 503)
            else:
                self.send_json(lesson)
            return
        if self.path == f"{STORAGE_ENDPOINT}/session":
            if self.is_local_request():
                self.send_json({"token": SESSION_TOKEN})
            else:
                self.send_json({"error": "forbidden"}, 403)
            return
        super().do_GET()

    def do_POST(self):  # noqa: N802 - stdlib hook name
        service = self.service()
        if self.path not in (STORAGE_ENDPOINT, "/api/planner") and not service:
            self.send_json({"error": "not_found"}, 404)
            return

        tokens = self.headers.get_all("X-CPNS-Session", [])
        if (
            not self.is_local_request()
            or len(tokens) != 1
            or not tokens[0].isascii()
            or not secrets.compare_digest(tokens[0], SESSION_TOKEN)
        ):
            self.send_json({"error": "forbidden"}, 403)
            return

        if self.headers.get_content_type() != "application/json":
            self.send_json({"error": "unsupported_media_type"}, 415)
            return
        lengths = self.headers.get_all("Content-Length", [])
        if (
            self.headers.get_all("Transfer-Encoding")
            or len(lengths) != 1
            or not lengths[0].isascii()
            or not lengths[0].isdecimal()
        ):
            self.send_json({"error": "invalid_content_length"}, 400)
            return
        length = lengths[0].lstrip("0") or "0"
        limit = str(33 * MAX_PAYLOAD_BYTES if self.path in ("/api/backup/preview", "/api/backup/restore") else MAX_PAYLOAD_BYTES)
        if (len(length), length) > (len(limit), limit):
            self.send_json({"error": "payload_too_large"}, 413)
            return

        self.connection.settimeout(5)
        try:
            size = int(length)
            raw = self.rfile.read(size)
            if len(raw) != size:
                raise ValueError("Incomplete request body")
            request = json.loads(raw.decode("utf-8"), object_pairs_hook=unique_json_object)
            if self.path == "/api/planner":
                if not isinstance(request, dict) or request.keys() != {"day"} or type(request["day"]) is not int or not 1 <= request["day"] <= 90:
                    raise ValueError("Invalid study day")
                from core.reader import save_day
                save_day(ROOT, request["day"])
                self.send_json({"saved": True})
                return
            if service and isinstance(request, dict):
                self.dispatch_service(service, "post", request)
                return
            if not isinstance(request, dict) or request.keys() != {"pathKey", "payload"}:
                raise ValueError("Invalid storage request")
            key = request["pathKey"]
            if key not in ("attempt", "progress", "draft", "review"):
                raise ValueError("Unsupported storage key")
            payload = request["payload"]
            storage = Storage(ROOT)
            if key == "attempt":
                storage.append_attempt(payload)
            else:
                storage.write_json(key, payload)
        except PayloadTooLarge:
            self.send_json({"error": "payload_too_large"}, 413)
        except (ValueError, RecursionError):
            self.send_json({"error": "invalid_storage_request"}, 400)
        except FileExistsError:
            self.send_json({"error": "record_exists"}, 409)
        except TimeoutError:
            self.send_json({"error": "request_timeout"}, 408)
        except OSError:
            self.send_json({"error": "storage_unavailable"}, 503)
        else:
            self.send_json({"saved": True}, 201 if key in ("attempt", "review") else 200)

    def is_local_request(self):
        host, port = self.server.server_address
        if not ip_address(host).is_loopback or not ip_address(self.client_address[0]).is_loopback:
            return False
        suffix = f":{port}" if port != 80 else ""
        allowed = {f"{host}{suffix}", f"localhost{suffix}"}
        if port == 80:
            allowed.update({f"{host}:80", "localhost:80"})
        hosts = self.headers.get_all("Host", [])
        if len(hosts) != 1 or hosts[0].lower() not in allowed:
            return False
        origins = self.headers.get_all("Origin", [])
        return not origins or origins == [f"http://{hosts[0].lower()}"]

    def send_head(self):
        # Publish only the reader and its assets, never private files or raw exam pools.
        target = Path(self.translate_path(self.path))
        if target == ROOT:
            target = ROOT / "index.html"
        relative = target.relative_to(ROOT)
        public = str(relative) in {"index.html", "curriculum/roadmap.json", "curriculum/manifest.json",
                                  "curriculum/extension.md", "references/source-index.json"} or (
            relative.parts[:1] in {("assets",), ("app",), ("legacy-app",)} and target.suffix in {".js", ".css", ".svg"}
        )
        if not self.is_local_request() or not public or target.resolve() != ROOT.resolve() / relative or not target.is_file():
            self.send_error(404)
            return None
        return super().send_head()

    def send_json(self, payload, status=200):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def main():
    server = ThreadingHTTPServer((HOST, PORT), LocalHandler)
    print(f"CPNS Learning Center tersedia di http://{HOST}:{server.server_port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nServer dihentikan.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
