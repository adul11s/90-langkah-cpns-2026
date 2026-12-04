from datetime import datetime, timedelta, timezone
import unittest

from core.deadline import remaining_seconds


class DeadlineTests(unittest.TestCase):
    def test_refresh_and_expiry_use_original_start(self):
        start = datetime(2026, 12, 3, tzinfo=timezone.utc)
        self.assertEqual(remaining_seconds(start.isoformat(), 30, start + timedelta(seconds=12.5)), 18)
        self.assertEqual(remaining_seconds(start.isoformat(), 30, start + timedelta(seconds=30)), 0)
