from concurrent.futures import ThreadPoolExecutor
import csv
import json
import os
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

from core.exporter import export_attempt
from core.scoring import score_attempt


CONFIG_PATH = Path(__file__).resolve().parents[1] / "config" / "exam-config.json"


def attempt(**changes):
    config = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    scored = score_attempt([{
        "questionId": "TKP-01",
        "questionVersion": 1,
        "category": "TKP",
        "question": "Pilih prioritas pelayanan.",
        "options": [{"id": "B", "text": "Opsi B"}, {"id": "A", "text": "Opsi A"}],
        "bestOptionId": "B",
        "optionScores": {"A": 1, "B": 5},
        "selectedOptionId": "A",
        "userReasoning": "Catatan, dengan koma\ndan baris baru.",
    }], config)
    return {
        **scored,
        "attemptId": "practice_001",
        "examId": "diagnostic",
        "examVersion": 1,
        "examType": "diagnostic",
        "day": 1,
        "attemptNumber": 1,
        "startedAt": "2026-12-03T19:00:00+07:00",
        "completedAt": "2026-12-03T19:20:00+07:00",
        "durationSeconds": 1200,
        "reviewStatus": "PENDING",
        **changes,
    }


class ExporterTest(unittest.TestCase):
    def setUp(self):
        temporary = TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.destination = Path(temporary.name) / "exports" / "daily-results"

    def test_exports_three_formats_with_snapshot_and_safe_names(self):
        submitted = attempt()
        paths = export_attempt(submitted, self.destination)
        expected_stem = "DAY-001_ATTEMPT-001_20261203T122000Z_practice_001"
        self.assertEqual(set(paths), {"json", "markdown", "csv"})
        self.assertEqual(
            {path.name for path in paths.values()},
            {f"{expected_stem}.{suffix}" for suffix in ("json", "md", "csv")},
        )
        self.assertEqual(set(paths.values()), set(self.destination.iterdir()))
        self.assertEqual(json.loads(paths["json"].read_text(encoding="utf-8")), submitted)
        report = paths["markdown"].read_text(encoding="utf-8")
        self.assertIn("1 / 5", report)
        self.assertIn("UNVERIFIED", report)
        with paths["csv"].open(encoding="utf-8", newline="") as stream:
            rows = list(csv.DictReader(stream))
        self.assertEqual(len(rows), 1)
        self.assertEqual(rows[0]["questionId"], "TKP-01")
        self.assertEqual(rows[0]["earnedPoints"], "1")
        self.assertEqual(rows[0]["userReasoning"], submitted["answers"][0]["userReasoning"])

    def test_duplicate_attempt_id_preserves_all_files(self):
        paths = export_attempt(attempt(), self.destination)
        original = {path: path.read_bytes() for path in paths.values()}
        for completed in ("2026-12-03T19:20:00+07:00", "2026-12-04T19:20:00+07:00"):
            with self.subTest(completed=completed), self.assertRaises(FileExistsError):
                export_attempt(attempt(completedAt=completed), self.destination)
        self.assertEqual({path: path.read_bytes() for path in self.destination.iterdir()}, original)

    def test_tryout_names_and_distinct_attempt_ids(self):
        destination = self.destination.parent / "tryout-results"
        for kind in ("skd", "skb"):
            paths = export_attempt(
                attempt(examType=f"tryout-{kind}", day=None, attemptId=f"tryout_{kind}",
                        attemptNumber=12),
                destination,
            )
            self.assertEqual(paths["json"].name,
                             f"TRYOUT-{kind.upper()}_ATTEMPT-012_20261203T122000Z_tryout_{kind}.json")

    def test_preexisting_report_is_preserved_on_conflict(self):
        self.destination.mkdir(parents=True)
        existing = self.destination / "DAY-001_ATTEMPT-001_20261203T122000Z_practice_001.csv"
        existing.write_bytes(b"historical report")
        with self.assertRaises(FileExistsError):
            export_attempt(attempt(), self.destination)
        self.assertEqual(list(self.destination.iterdir()), [existing])
        self.assertEqual(existing.read_bytes(), b"historical report")

    def test_concurrent_exports_cannot_publish_the_same_id_twice(self):
        with ThreadPoolExecutor(max_workers=2) as pool:
            exports = [
                pool.submit(export_attempt, attempt(attemptNumber=number), self.destination)
                for number in (1, 2)
            ]
        self.assertEqual(sum(job.exception() is None for job in exports), 1)
        errors = [job.exception() for job in exports if job.exception() is not None]
        self.assertIsInstance(errors[0], FileExistsError)
        self.assertEqual(len(list(self.destination.iterdir())), 3)

    def test_failed_publish_rolls_back_reports_and_allows_retry(self):
        link = os.link

        def fail_json(source, target, **kwargs):
            if target.endswith(".json"):
                raise OSError("injected publish failure")
            return link(source, target, **kwargs)

        submitted = attempt()
        with patch("core.exporter.os.link", side_effect=fail_json):
            with self.assertRaisesRegex(OSError, "injected publish failure"):
                export_attempt(submitted, self.destination)
        self.assertEqual(list(self.destination.iterdir()), [])
        self.assertEqual(len(export_attempt(submitted, self.destination)), 3)

    def test_csv_neutralizes_spreadsheet_formulas_and_json_preserves_text(self):
        submitted = attempt()
        submitted["answers"][0]["userReasoning"] = "  =1+1"
        paths = export_attempt(submitted, self.destination)
        with paths["csv"].open(encoding="utf-8", newline="") as stream:
            self.assertEqual(next(csv.DictReader(stream))["userReasoning"], "'  =1+1")
        self.assertEqual(json.loads(paths["json"].read_text(encoding="utf-8")), submitted)

    def test_rejects_unsafe_ids_and_timestamp(self):
        for changes in ({"attemptId": "../attempt"}, {"completedAt": "yesterday"}):
            with self.subTest(changes=changes), self.assertRaises(ValueError):
                export_attempt(attempt(**changes), self.destination)
        self.assertFalse(self.destination.exists())
