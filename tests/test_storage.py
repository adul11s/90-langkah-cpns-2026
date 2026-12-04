import http.client
import json
from concurrent.futures import ThreadPoolExecutor
from http.server import ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from threading import Thread
import unittest
from unittest.mock import patch

import server


def attempt(attempt_id="attempt-001", **changes):
    return {
        "schemaVersion": "1.0",
        "attemptId": attempt_id,
        "examId": "diagnostic",
        "startedAt": "2026-12-03T19:00:00+07:00",
        "completedAt": "2026-12-03T19:20:00+07:00",
        "answers": [],
        **changes,
    }


class StorageTest(unittest.TestCase):
    def setUp(self):
        temporary = TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name) / "root"
        self.root.mkdir()
        from core.storage import Storage
        self.storage = Storage(self.root)
        self.local = self.root / "data" / "local"

    def test_progress_is_replaced_with_complete_json(self):
        for progress in ({"day": 1}, {"day": 2, "note": "latihan selesai ✓"}):
            path = self.storage.write_json("progress", progress)
            self.assertEqual(path, self.local / "progress.json")
            self.assertEqual(json.loads(path.read_bytes()), progress)
            self.assertEqual(list(path.parent.iterdir()), [path])

    def test_failed_atomic_replace_preserves_previous_data(self):
        path = self.storage.write_json("draft", {"day": 1})
        original = path.read_bytes()
        with patch("core.storage.os.replace", side_effect=OSError):
            with self.assertRaises(OSError):
                self.storage.write_json("draft", {"day": 2})
        self.assertEqual(path.read_bytes(), original)
        self.assertEqual(list(path.parent.iterdir()), [path])

    def test_rejects_keys_and_ids_that_cannot_name_a_storage_target(self):
        for key in ("../progress", "/progress", "data/local/progress.json", "unknown"):
            with self.subTest(key=key), self.assertRaises(ValueError):
                self.storage.write_json(key, {})
        for attempt_id in ("../x", "/x", "nested/x", "nested\\x", "..", "x.json"):
            with self.subTest(attempt_id=attempt_id), self.assertRaises(ValueError):
                self.storage.append_attempt(attempt(attempt_id))
        self.assertEqual(list(self.root.iterdir()), [])

    def test_rejects_symlinked_destination_and_parent(self):
        outside = self.root.parent / "outside"
        outside.mkdir()
        self.local.mkdir(parents=True)
        original = outside / "existing.json"
        original.write_text("original", encoding="utf-8")
        link = self.local / "progress.json"
        link.symlink_to(original)
        with self.assertRaises(OSError):
            self.storage.write_json("progress", {"day": 2})
        (self.local / "attempts").symlink_to(outside, target_is_directory=True)
        with self.assertRaises(OSError):
            self.storage.append_attempt(attempt())
        self.assertEqual(list(outside.iterdir()), [original])
        self.assertEqual(original.read_text(encoding="utf-8"), "original")

    def test_attempt_id_can_be_published_only_once_across_concurrent_writes(self):
        candidates = [attempt(answers=[index]) for index in range(8)]

        def save(payload):
            try:
                return self.storage.append_attempt(payload)
            except FileExistsError:
                return None

        with ThreadPoolExecutor(max_workers=len(candidates)) as pool:
            paths = [path for path in pool.map(save, candidates) if path is not None]
        path = self.local / "attempts" / "attempt-001.json"
        self.assertEqual(paths, [path])
        self.assertIn(json.loads(path.read_bytes()), candidates)
        original = path.read_bytes()
        with self.assertRaises(FileExistsError):
            self.storage.append_attempt(attempt(answers=["replacement"]))
        self.assertEqual(path.read_bytes(), original)
        self.assertEqual(list(path.parent.iterdir()), [path])

    def test_review_uses_a_separate_append_only_file(self):
        result = self.storage.append_attempt(attempt())
        original = result.read_bytes()
        review = {
            "schemaVersion": "1.0",
            "reviewId": "review-001",
            "attemptId": "attempt-001",
            "createdAt": "2026-12-03T20:00:00+07:00",
        }
        path = self.storage.write_json("review", review)
        self.assertEqual(path, self.local / "reviews" / "review-001.json")
        self.assertEqual(json.loads(path.read_bytes()), review)
        with self.assertRaises(FileExistsError):
            self.storage.write_json("review", {**review, "findings": []})
        self.assertEqual(result.read_bytes(), original)

    def test_direct_storage_rejects_oversized_or_invalid_payload(self):
        for payload in ([], {"x": float("nan")}, {"x": "\ud800"}):
            with self.subTest(payload=payload), self.assertRaises(ValueError):
                self.storage.write_json("progress", payload)
        with self.assertRaises(ValueError):
            self.storage.write_json("progress", {"x": "a" * (1024 * 1024)})
        with self.assertRaises(ValueError):
            self.storage.append_attempt(attempt(startedAt="2026-02-30T00:00:00Z"))
        self.assertEqual(list(self.root.iterdir()), [])


class StorageHTTPTest(unittest.TestCase):
    def setUp(self):
        temporary = TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name) / "root"
        self.root.mkdir()
        patcher = patch.object(server, "ROOT", self.root)
        patcher.start()
        self.addCleanup(patcher.stop)
        httpd = ThreadingHTTPServer(("127.0.0.1", 0), server.LocalHandler)
        self.addCleanup(httpd.server_close)
        self.port = httpd.server_port
        thread = Thread(target=httpd.serve_forever, kwargs={"poll_interval": 0.01})
        thread.start()
        self.addCleanup(thread.join)
        self.addCleanup(httpd.shutdown)

    def request(self, method, path, body=None, headers=None):
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=3)
        try:
            conn.request(method, path, body, headers or {})
            response = conn.getresponse()
            return response.status, response.read()
        finally:
            conn.close()

    def write_headers(self):
        status, body = self.request("GET", "/api/storage/session")
        self.assertEqual(status, 200)
        return {
            "Content-Type": "application/json",
            "X-CPNS-Session": json.loads(body)["token"],
        }

    def test_status_reports_writable_storage_and_rejects_symlinked_storage(self):
        status, body = self.request("GET", "/api/status")
        self.assertEqual(status, 200)
        self.assertTrue(json.loads(body)["features"]["durableWrites"])
        outside = self.root.parent / "outside"
        outside.mkdir()
        (self.root / "data").symlink_to(outside, target_is_directory=True)
        status, body = self.request("GET", "/api/status")
        self.assertEqual(status, 200)
        self.assertFalse(json.loads(body)["features"]["durableWrites"])
        self.assertEqual(list(outside.iterdir()), [])

    def test_write_creates_attempt_and_returns_conflict_on_duplicate(self):
        headers = self.write_headers()
        body = json.dumps({"pathKey": "attempt", "payload": attempt()})
        self.assertEqual(self.request("POST", "/api/storage", body, headers)[0], 201)
        self.assertEqual(self.request("POST", "/api/storage", body, headers)[0], 409)
        path = self.root / "data" / "local" / "attempts" / "attempt-001.json"
        self.assertEqual(json.loads(path.read_bytes()), attempt())
        self.assertEqual(self.request("GET", "/data/local/attempts/attempt-001.json")[0], 404)
        (self.root / "alias").symlink_to(path)
        self.assertEqual(self.request("HEAD", "/alias")[0], 404)

    def test_write_rejects_invalid_requests_without_creating_data(self):
        headers = self.write_headers()
        invalid = [
            b'{"pathKey":',
            b'{"pathKey":"draft","payload":{"note":"\xff"}}',
            b'{"pathKey":"draft","payload":{"note":NaN}}',
            b'{"pathKey":"draft","payload":{"note":1,"note":2}}',
            b'{"pathKey":"draft","payload":{"note":1e999}}',
            b'{"pathKey":"draft","payload":null}',
            b'{"pathKey":"attempt","payload":{"attemptId":"attempt-001"}}',
            b'{"pathKey":"../draft","payload":{}}',
            b'{"pathKey":"unsupported","payload":{}}',
            b'{"pathKey":"draft","payload":{},"extra":1}',
        ]
        for body in invalid:
            with self.subTest(body=body):
                status, response = self.request("POST", "/api/storage", body, headers)
                self.assertEqual(status, 400)
                self.assertIn("error", json.loads(response))
        # The server must decide from the declared size before reading the body.
        self.assertEqual(self.request("POST", "/api/storage", headers={
            **headers, "Content-Length": str(1024 * 1024 + 1),
        })[0], 413)
        self.assertEqual(self.request("POST", "/api/storage", "{}", {
            **headers, "Content-Length": "invalid"
        })[0], 400)
        self.assertEqual(self.request("POST", "/api/storage", "{}", {
            **headers, "Content-Type": "text/plain"
        })[0], 415)
        self.assertEqual(list(self.root.iterdir()), [])

    def test_write_rejects_nonlocal_host_origin_and_missing_token(self):
        headers = self.write_headers()
        body = b'{"pathKey":"draft","payload":{"day":1}}'
        for invalid_headers in (
            {"Content-Type": "application/json"},
            {**headers, "X-CPNS-Session": "wrong"},
            {**headers, "Host": "example.test"},
            {**headers, "Origin": "null"},
            {**headers, "Origin": "http://example.test"},
        ):
            with self.subTest(headers=invalid_headers):
                self.assertEqual(self.request("POST", "/api/storage", body, invalid_headers)[0], 403)
        self.assertEqual(self.request("GET", "/api/storage/session", headers={
            "Host": "example.test",
        })[0], 403)
        self.assertEqual(list(self.root.iterdir()), [])
        headers["Origin"] = f"http://127.0.0.1:{self.port}"
        self.assertEqual(self.request("POST", "/api/storage", body, headers)[0], 200)

    def test_write_returns_generic_error_for_blocked_storage(self):
        headers = self.write_headers()
        outside = self.root.parent / "outside"
        outside.mkdir()
        (self.root / "data").symlink_to(outside, target_is_directory=True)
        body = b'{"pathKey":"progress","payload":{"day":1}}'
        status, response = self.request("POST", "/api/storage", body, headers)
        self.assertEqual(status, 503)
        self.assertEqual(json.loads(response), {"error": "storage_unavailable"})
        self.assertEqual(list(outside.iterdir()), [])
