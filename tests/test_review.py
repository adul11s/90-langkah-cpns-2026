import tempfile
import unittest
from pathlib import Path

from core import review
from core.storage import Storage


class ReviewTests(unittest.TestCase):
    def test_linked_correction_leaves_attempt_immutable(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            at = "2026-12-03T10:00:00+07:00"
            record = dict(schemaVersion="1.0", reviewId="review-1", attemptId="attempt-1",
                          createdAt=at, decision="PASS_WITH_REVIEW",
                          corrections=[{"questionId": "q1", "reason": "Perlu cek kunci"}])
            with self.assertRaises(FileNotFoundError):
                review.post(root, "/api/review", record)
            path = Storage(root).append_attempt(dict(
                schemaVersion="1.0", attemptId="attempt-1", examId="day-001",
                startedAt=at, completedAt=at, answers=[{"questionId": "q1"}]))
            original = path.read_bytes()
            review.post(root, "/api/review", record)
            with self.assertRaises(FileExistsError):
                review.post(root, "/api/review", record)
            self.assertEqual(review.get(root, "/api/review")["reviews"], [record])
            self.assertEqual(path.read_bytes(), original)
