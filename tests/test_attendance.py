import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch

from core import review


class AttendanceTests(unittest.TestCase):
    def test_idle_pause_retries_and_midnight_aggregation(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            def event(clock, action, **fields):
                with patch("core.attendance.now", return_value=datetime.fromisoformat(clock)):
                    return review.post(root, "/api/attendance", dict(
                        sessionId="s1", eventId=action, action=action, **fields))

            event("2026-12-03T16:58:00+00:00", "check-in")
            paused = event("2026-12-03T17:07:00+00:00", "pause", idleSeconds=300)
            self.assertEqual(paused["state"], "paused")
            event("2026-12-03T17:08:00+00:00", "pause", idleSeconds=300)
            event("2026-12-03T17:09:00+00:00", "resume")
            event("2026-12-03T17:10:00+00:00", "check-out")
            with patch("core.attendance.now", return_value=datetime(2026, 12, 4, tzinfo=timezone.utc)):
                result = review.get(root, "/api/attendance/report?start=2026-12-03&end=2026-12-04")
            self.assertEqual([row["activeSeconds"] for row in result["days"]], [120, 180])
