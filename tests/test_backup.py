import json
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest

from core import backup
from core.storage import Storage


class BackupTests(unittest.TestCase):
    def setUp(self):
        tmp = TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.source = Path(tmp.name) / "source"
        self.target = Path(tmp.name) / "target"
        self.source.mkdir()
        self.target.mkdir()
        self.attempt = {
            "schemaVersion": "1.0", "attemptId": "a1", "examId": "day-001",
            "startedAt": "2026-12-03T08:00:00+07:00",
            "completedAt": "2026-12-03T08:01:00+07:00", "answers": [],
        }
        Storage(self.source).append_attempt(self.attempt)
        Storage(self.source).write_json("progress", {"day": 2})

    def test_preview_conflict_and_restore_preserve_history(self):
        local = Storage(self.target).write_json("progress", {"day": 1})
        archive = backup.create(self.source)
        plan = backup.preview(self.target, archive)
        self.assertEqual(plan["counts"], {"add": 1, "duplicate": 0, "conflict": 1})
        self.assertFalse((local.parent / "attempts").exists())

        result = backup.restore(self.target, archive, plan["previewId"])
        self.assertEqual(result["restored"], 1)
        self.assertEqual(json.loads(local.read_bytes()), {"day": 1})
        self.assertEqual(json.loads((local.parent / "attempts/a1.json").read_bytes()), self.attempt)
        recovery = local.parent / "backups" / result["recoveryFile"]
        self.assertEqual(json.loads(recovery.read_bytes())["manifest"]["recordCount"], 1)
        plan = backup.preview(self.target, archive)
        self.assertEqual(plan["counts"]["duplicate"], 1)
        self.assertEqual(backup.restore(self.target, archive, plan["previewId"])["restored"], 0)

    def test_stale_preview_cannot_restore(self):
        archive = backup.create(self.source)
        plan = backup.preview(self.target, archive)
        Storage(self.target).write_json("progress", {"day": 3})
        with self.assertRaises(FileExistsError):
            backup.restore(self.target, archive, plan["previewId"])

    def test_rejects_invalid_record_id_even_with_valid_manifest_count(self):
        archive = backup.create(self.source)
        archive["records"][0]["id"] = "../a1"
        with self.assertRaises(ValueError):
            backup.preview(self.target, archive)

    def test_refuses_symlinked_record(self):
        path = Storage(self.target).write_json("progress", {"day": 1})
        path.unlink()
        path.symlink_to(self.source / "data/local/progress.json")
        with self.assertRaises(OSError):
            backup.create(self.target)

    def test_round_trip_module_paths(self):
        import shutil
        from core import attendance, exam, reader
        from core.analytics import post

        repo = Path(__file__).resolve().parents[1]
        shutil.copytree(repo / "curriculum", self.source / "curriculum")
        (self.source / "config").mkdir()
        shutil.copy(repo / "config/exam-config.json", self.source / "config/exam-config.json")
        for mode in ("guided", "diagnostic"):
            exam.post(self.source, f"/api/exam/1/{mode}/start", {})
        reader.post(self.source, "/api/reader", {"day": 1, "note": "Catatan lokal"})
        attendance.post(self.source, "/api/attendance", {
            "sessionId": "session-1", "eventId": "event-1", "action": "check-in",
        })
        attendance.post(self.source, "/api/attendance/day", {
            "date": "2026-12-03", "eventId": "event-2", "status": "HADIR",
        })
        Storage(self.source).write_json("review", {
            "schemaVersion": "1.0", "reviewId": "review-1", "attemptId": "a1",
            "createdAt": "2026-12-03T08:02:00+07:00",
        })
        archive = backup.create(self.source)
        expected = {
            "exam-drafts/day-001-guided.json", "exam-drafts/day-001-diagnostic.json", "reader.json",
            "attendance-sessions/session-1.json", "attendance-days/2026-12-03.json",
            "reviews/review-1.json", "attempts/a1.json", "progress.json",
        }
        request = {"archive": archive}
        plan = post(self.target, "/api/backup/preview", request)
        self.assertEqual(plan["counts"]["add"], len(expected))
        with self.assertRaises(ValueError):
            post(self.target, "/api/backup/restore", {**request, "previewId": plan["previewId"]})
        post(self.target, "/api/backup/restore", {
            **request, "previewId": plan["previewId"], "confirm": True,
        })
        for name in expected:
            path = Path("data/local") / name
            self.assertEqual(json.loads((self.source / path).read_bytes()),
                             json.loads((self.target / path).read_bytes()))
