import unittest

from core import adaptive


class AdaptiveTests(unittest.TestCase):
    def test_thresholds_and_small_sample(self):
        for points, expected in [(59, "REPEAT_LESSON"), (60, "REMEDIAL_REQUIRED"),
                                 (80, "PASS_WITH_REVIEW"), (90, "PASS")]:
            self.assertEqual(adaptive.decision(points, 100, 5), expected)
        self.assertEqual(adaptive.decision(10, 10, 2), "MORE_EVIDENCE")
