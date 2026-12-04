from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import shutil
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from core import exam


ROOT = Path(__file__).resolve().parents[1]
ROUTE = "/api/exam/1/diagnostic"


class ExamTests(unittest.TestCase):
    def setUp(self):
        directory = TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.root = Path(directory.name)
        (self.root / "config").mkdir()
        shutil.copy(ROOT / "config/exam-config.json", self.root / "config")
        shutil.copytree(ROOT / "curriculum", self.root / "curriculum")
        self.now = datetime(2026, 12, 3, tzinfo=timezone.utc)
        clock = patch("core.exam._now", side_effect=lambda: self.now)
        clock.start()
        self.addCleanup(clock.stop)

    def test_resume_expire_and_export_saved_answers_once(self):
        started = exam.post(self.root, ROUTE + "/start", {})["draft"]
        question = started["questions"][0]
        self.assertNotIn("correctOptionId", question)
        self.assertNotIn("optionScores", question)
        self.assertNotIn("explanation", question)
        self.assertNotIn("hints", question)
        pick = question["options"][0]["id"]
        exam.post(self.root, ROUTE + "/save", {
            "attemptId": started["attemptId"], "revision": 0, "questionId": question["id"],
            "selectedOptionId": pick, "flagged": True, "timeSpentSeconds": 12,
        })
        self.now += timedelta(seconds=15)
        resumed = exam.get(self.root, ROUTE + "?resume=1")["draft"]
        self.assertEqual(resumed["deadlineAt"], started["deadlineAt"])
        self.assertEqual(resumed["questions"], started["questions"])
        self.assertTrue(resumed["answers"][question["id"]]["flagged"])
        self.now += timedelta(hours=2)
        final = exam.get(self.root, ROUTE)["result"]
        retry = exam.post(self.root, ROUTE + "/submit", {"attemptId": started["attemptId"]})
        self.assertEqual(retry["result"], final)
        self.assertEqual(final["submissionReason"], "timeout")
        self.assertEqual(final["answers"][0]["selectedOptionId"], pick)
        exports = list((self.root / "exports/daily-results").iterdir())
        self.assertEqual({path.suffix for path in exports}, {".json", ".md", ".csv"})
        self.assertEqual(json.loads(next(p for p in exports if p.suffix == ".json").read_text()), final)

    def test_day_and_full_cat_readiness(self):
        daily = exam.get(self.root, "/api/exam/90/daily")
        self.assertTrue(daily["available"])
        self.assertEqual(daily["contentStatus"], "VALIDATED")
        route = "/api/exam/90/tryout-skd"
        self.assertFalse(exam.get(self.root, route)["available"])
        with self.assertRaises(ValueError):
            exam.post(self.root, route + "/start", {})
        config_path = self.root / "config/exam-config.json"
        config = json.loads(config_path.read_text())
        config["skd"].update(counts={"TWK": 1, "TIU": 1, "TKP": 1}, totalQuestions=3)
        config_path.write_text(json.dumps(config))
        source = self.root / "curriculum/day-001/practice.json"
        questions = json.loads(source.read_text())["diagnostic"]
        pool = self.root / "tryouts/skd"
        pool.mkdir(parents=True)
        (pool / "pool.json").write_text(json.dumps({"questions": questions}))
        self.assertFalse(exam.get(self.root, route)["available"])
        for question in questions:
            question["id"] = "CAT-" + question["id"]
            question["question"] += " Versi khusus CAT."
        (pool / "pool.json").write_text(json.dumps({"questions": questions}))
        self.assertTrue(exam.get(self.root, route)["available"])
        self.assertEqual(len(exam.post(self.root, route + "/start", {})["draft"]["questions"]), 3)

    def test_day_two_evaluation_uses_its_own_questions(self):
        route = "/api/exam/2/diagnostic"
        started = exam.post(self.root, route + "/start", {})
        questions = started["draft"]["questions"]
        self.assertEqual(len(questions), 15)
        self.assertTrue(all(question["id"].startswith("D002-DIAGNOSTIC-") for question in questions))
        self.assertFalse(any("correctOptionId" in question for question in questions))
        finished = exam.post(self.root, route + "/submit", {
            "attemptId": started["draft"]["attemptId"]
        })["result"]
        self.assertEqual(finished["summary"]["objective"]["blank"], 15)

    def test_draft_day_with_mixed_skb_diagnostic_as_daily(self):
        manifest_path = self.root / "curriculum/manifest.json"
        manifest = json.loads(manifest_path.read_text())
        day_90 = next((lesson for lesson in manifest["lessons"] if lesson["day"] == 90), None)
        if day_90 is None:
            manifest["lessons"].append(dict(manifest["lessons"][0], day=90, status="DRAFT"))
        else:
            day_90["status"] = "DRAFT"
        manifest_path.write_text(json.dumps(manifest))
        folder = self.root / "curriculum/day-090"
        folder.mkdir(exist_ok=True)
        practice = json.loads((self.root / "curriculum/day-001/practice.json").read_text())
        original = practice["diagnostic"][0]
        question = dict(original, id="SKB-2", category="SKB", status="DRAFT", question="Soal SKB")
        (folder / "practice.json").write_text(json.dumps({"diagnostic": [original, question]}))
        route = "/api/exam/90/daily"
        started = exam.post(self.root, route + "/start", {})
        self.assertEqual(started["contentStatus"], "DRAFT")
        final = exam.post(self.root, route + "/submit", {"attemptId": started["draft"]["attemptId"]})
        self.assertIn("SKB", final["result"]["categoryScores"])
        self.assertEqual(final["result"]["summary"]["objective"]["blank"], 2)
