import http.client
from http.server import ThreadingHTTPServer
import json
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
from threading import Thread
import unittest
from unittest.mock import patch

import server


class UIContractTests(unittest.TestCase):
    def setUp(self):
        temporary = TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        source = server.ROOT
        for directory in ("config", "curriculum", "legacy-app", "assets"):
            if (source / directory).exists():
                shutil.copytree(source / directory, self.root / directory)
        shutil.copyfile(source / "index.html", self.root / "index.html")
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

    def get(self, path):
        connection = http.client.HTTPConnection("127.0.0.1", self.port, timeout=2)
        try:
            connection.request("GET", path)
            response = connection.getresponse()
            return response.status, response.headers, response.read().decode("utf-8")
        finally:
            connection.close()

    def get_json(self, path, expected_status=200):
        status, headers, body = self.get(path)
        self.assertEqual(status, expected_status)
        self.assertEqual(headers.get_content_type(), "application/json")
        self.assertEqual(headers["Cache-Control"], "no-store")
        return json.loads(body)

    def test_empty_dashboard_has_no_invented_progress(self):
        status = self.get_json("/api/status")
        self.assertTrue(status["features"]["dashboard"])
        self.assertTrue(status["features"]["lessons"])
        self.assertIsInstance(status["features"]["scoring"], bool)
        self.assertEqual(status["progressState"], "empty")
        self.assertIsNone(status["progress"])
        code, _, html = self.get("/")
        self.assertEqual(code, 200)
        self.assertIn('lang="id"', html)
        self.assertIn('href="#main"', html)
        code, _, dashboard = self.get("/app/dashboard/index.js")
        self.assertEqual(code, 200)
        self.assertIn("sesi latihan tersimpan", dashboard)

    def test_status_reads_only_the_saved_study_day(self):
        local = self.root / "data" / "local"
        local.mkdir(parents=True)
        progress = local / "progress.json"
        progress.write_text('{"day":2,"note":"private"}', encoding="utf-8")
        status = self.get_json("/api/status")
        self.assertEqual(status["progressState"], "available")
        self.assertEqual(status["progress"], {"day": 2})
        progress.write_text("{", encoding="utf-8")
        status = self.get_json("/api/status")
        self.assertEqual(status["progressState"], "unavailable")
        self.assertIsNone(status["progress"])

    def test_profile_comes_from_local_config_and_reports_file_errors(self):
        profile = self.get_json("/api/profile")
        self.assertEqual(profile["name"], "")
        self.assertEqual(profile["targetPosition"], "Penelaah Teknis Kebijakan")
        self.assertEqual(profile["timezone"], "Asia/Jakarta")
        (self.root / "config" / "profile.json").unlink()
        self.assertEqual(
            self.get_json("/api/profile", expected_status=503),
            {"error": "profile_unavailable"},
        )

    def test_private_material_is_not_public_static_content(self):
        for path in ("/config/profile.json", "/curriculum/day-001/practice.json",
                     "/curriculum/", "/tests/", "/server.py"):
            self.assertEqual(self.get(path)[0], 404, path)

    def test_day_one_returns_local_material_examples_and_separate_practice(self):
        lesson = self.get_json("/api/lesson/1")
        source = self.root / "curriculum" / "day-001"
        self.assertEqual(lesson["metadata"]["id"], "day-001")
        self.assertEqual(lesson["metadata"]["status"], "VALIDATED")
        self.assertEqual(lesson["lesson"], (source / "lesson.md").read_text(encoding="utf-8"))
        self.assertEqual(len(lesson["examples"]), 5)
        self.assertTrue(lesson["examples"][0]["solutionSteps"])
        self.assertEqual(
            {key: len(items) for key, items in lesson["practice"].items()},
            {"guided": 10, "independent": 10, "diagnostic": 30},
        )
        self.assertEqual(set(lesson["practice"]["diagnostic"][0]), {"id", "question", "options"})
        self.assertIn("hints", lesson["practice"]["guided"][0])

    def test_day_two_reader_and_evaluation_are_available_without_answer_leak(self):
        lesson = self.get_json("/api/lesson/2")
        self.assertEqual(lesson["metadata"]["title"], "Operasi hitung dasar")
        self.assertEqual(len(lesson["examples"]), 5)
        self.assertEqual(
            {key: len(items) for key, items in lesson["practice"].items()},
            {"guided": 10, "independent": 10, "diagnostic": 15},
        )
        self.assertEqual(set(lesson["practice"]["diagnostic"][0]), {"id", "question", "options"})

    def test_days_three_to_seven_are_available_with_separate_answer_keys(self):
        for day in range(3, 8):
            with self.subTest(day=day):
                lesson = self.get_json(f"/api/lesson/{day}")
                self.assertEqual(lesson["metadata"]["day"], day)
                self.assertEqual(lesson["metadata"]["status"], "VALIDATED")
                self.assertEqual(len(lesson["examples"]), 5)
                self.assertEqual(len(lesson["practice"]["guided"]), 10)
                self.assertEqual(len(lesson["practice"]["independent"]), 10)
                self.assertGreaterEqual(len(lesson["practice"]["diagnostic"]), 15)
                for question in lesson["practice"]["diagnostic"]:
                    self.assertEqual(set(question), {"id", "question", "options"})

    def test_days_sixty_one_to_sixty_five_have_complete_draft_lessons(self):
        for day in range(61, 66):
            with self.subTest(day=day):
                lesson = self.get_json(f"/api/lesson/{day}")
                self.assertEqual(lesson["metadata"]["day"], day)
                self.assertEqual(lesson["metadata"]["status"], "VALIDATED")
                self.assertEqual(len(lesson["examples"]), 5)
                self.assertEqual(len(lesson["practice"]["guided"]), 10)
                self.assertEqual(len(lesson["practice"]["independent"]), 10)
                self.assertGreaterEqual(len(lesson["practice"]["diagnostic"]), 15)
                for question in lesson["practice"]["diagnostic"]:
                    self.assertEqual(set(question), {"id", "question", "options"})

    def test_lesson_route_reports_missing_day_and_unavailable_content(self):
        for path in ("/api/lesson/0", "/api/lesson/99", "/api/lesson/day-001"):
            with self.subTest(path=path):
                self.assertEqual(
                    self.get_json(path, expected_status=404),
                    {"error": "lesson_not_found"},
                )
        (self.root / "curriculum" / "day-001" / "lesson.md").unlink()
        self.assertEqual(
            self.get_json("/api/lesson/1", expected_status=503),
            {"error": "lesson_unavailable"},
        )
        self.assertFalse(self.get_json("/api/status")["features"]["lessons"])
