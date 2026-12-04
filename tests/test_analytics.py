from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from core import analytics
from core.storage import Storage


class AnalyticsTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)

    def test_empty_summary(self):
        report = analytics.get(self.root, "/api/analytics/summary")
        self.assertEqual(report["attemptCount"], 0)
        self.assertEqual(report["trends"], {})
        self.assertIsNone(report["averageScorePercent"])

    def test_trends_use_snapshot_and_filter_jakarta_date(self):
        for index, exam_type in enumerate(("practice", "tryout-skd", "practice")):
            Storage(self.root).append_attempt({
                "schemaVersion": "1.0", "attemptId": f"a{index}", "examId": "day-001",
                "examType": exam_type, "startedAt": "2026-12-03T16:00:00Z",
                "completedAt": f"2026-12-03T{16 + index}:01:00Z",
                "answers": [], "summary": {"totalPoints": 5 + index, "maximumPoints": 10},
            })
        report = analytics.get(self.root, "/api/analytics/summary?start=2026-12-04&end=2026-12-04")
        self.assertEqual(report["attemptCount"], 2)
        self.assertEqual(report["trends"]["practice"][0]["scorePercent"], 70)
        self.assertEqual(report["trends"]["tryout-skd"][0]["date"], "2026-12-04")

    def test_rejects_invalid_report_range_and_unknown_routes(self):
        with self.assertRaises(ValueError):
            analytics.get(self.root, "/api/analytics/summary?start=2026-12-05&end=2026-12-04")
        with self.assertRaises(FileNotFoundError):
            analytics.get(self.root, "/api/analytics/unknown")
