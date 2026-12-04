import copy
import json
from pathlib import Path
import unittest

from core.scoring import score_attempt, score_objective, score_tkp


CONFIG_PATH = Path(__file__).resolve().parents[1] / "config" / "exam-config.json"


def answer(category, selected):
    result = {
        "questionId": f"{category}-001",
        "questionVersion": 1,
        "category": category,
        "question": "Pilih opsi.",
        "options": [{"id": option, "text": f"Opsi {option}"} for option in "EDCBA"],
        "selectedOptionId": selected,
    }
    if category == "TKP":
        result["optionScores"] = dict(zip("ABCDE", range(1, 6)))
        result["bestOptionId"] = "E"
    else:
        result["correctOptionId"] = "B"
    return result


class ScoringTest(unittest.TestCase):
    def setUp(self):
        self.config = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))

    def test_objective_counts_by_category(self):
        answers = [
            answer(category, selected)
            for category in ("TWK", "TIU")
            for selected in ("B", "A", None)
        ]
        result = score_objective(answers, self.config)
        self.assertEqual([a["earnedPoints"] for a in result["answers"]], [5, 0, 0, 5, 0, 0])
        self.assertEqual(
            [a["outcome"] for a in result["answers"]],
            ["correct", "wrong", "blank", "correct", "wrong", "blank"],
        )
        self.assertEqual(result["summary"]["objective"], {"correct": 2, "wrong": 2, "blank": 2})
        self.assertEqual(result["summary"]["totalPoints"], 10)
        for category in ("TWK", "TIU"):
            self.assertEqual(result["categoryScores"][category]["earnedPoints"], 5)
            self.assertEqual(result["categoryScores"][category]["maximumPoints"], 15)

    def test_tkp_uses_all_five_weights_and_blank(self):
        answers = [answer("TKP", selected) for selected in ("A", "B", "C", "D", "E", None)]
        result = score_tkp(answers, self.config)
        self.assertEqual([a["earnedPoints"] for a in result["answers"]], [1, 2, 3, 4, 5, 0])
        self.assertEqual([a["outcome"] for a in result["answers"]], ["weighted"] * 5 + ["blank"])
        self.assertEqual(result["summary"]["objective"], {"correct": 0, "wrong": 0, "blank": 0})
        self.assertEqual(result["summary"]["tkpPoints"], 15)
        self.assertEqual(result["categoryScores"]["TKP"]["maximumPoints"], 30)

    def test_mixed_score_keeps_independent_config_and_answer_snapshots(self):
        answers = [answer("TKP", "C"), answer("TIU", "B"), answer("TWK", None)]
        original = copy.deepcopy(answers)
        self.config["skd"]["objectivePoints"] = {"correct": 7, "wrong": 1, "blank": 2}
        config_snapshot = copy.deepcopy(self.config)
        result = score_attempt(answers, self.config)
        self.assertEqual(answers, original)
        self.assertEqual(self.config, config_snapshot)
        self.config["skd"]["objectivePoints"]["correct"] = 10
        answers[0]["options"][0]["text"] = "Diubah"
        answers[0]["optionScores"]["C"] = 1
        self.assertEqual(result["scoringConfigSnapshot"], config_snapshot)
        for scored, submitted in zip(result["answers"], original):
            self.assertEqual({key: scored[key] for key in submitted}, submitted)
        self.assertEqual(result["summary"]["totalPoints"], 12)
        self.assertEqual(result["summary"]["maximumPoints"], 19)
        self.assertEqual(result["summary"]["thresholdStatus"], "UNVERIFIED")

    def test_thresholds_require_verified_config_and_full_counts(self):
        answers = [answer("TWK", "B"), answer("TIU", "A"), answer("TKP", "E")]
        rules = self.config["skd"]
        rules["counts"] = dict.fromkeys(("TWK", "TIU", "TKP"), 1)
        rules["thresholds"] = dict.fromkeys(("TWK", "TIU", "TKP"), 4)
        self.config["status"] = "VERIFIED"
        result = score_attempt(answers, self.config)
        self.assertEqual(result["categoryScores"]["TWK"]["thresholdStatus"], "PASS")
        self.assertEqual(result["categoryScores"]["TIU"]["thresholdStatus"], "BELOW_THRESHOLD")
        self.assertEqual(result["summary"]["thresholdStatus"], "BELOW_THRESHOLD")
        self.assertEqual(score_attempt(answers[::2], self.config)["summary"]["thresholdStatus"],
                         "NOT_APPLICABLE")

    def test_rejects_unknown_selections_and_invalid_weights(self):
        with self.assertRaises(ValueError):
            score_objective([answer("TWK", "unknown")], self.config)
        invalid = answer("TKP", None)
        invalid["optionScores"]["E"] = 6
        with self.assertRaises(ValueError):
            score_tkp([invalid], self.config)

    def test_tkp_maximum_is_attainable_from_snapshot(self):
        snapshot = answer("TKP", "E")
        snapshot["optionScores"]["E"] = 4
        scored = score_tkp([snapshot], self.config)["answers"][0]
        self.assertEqual((scored["earnedPoints"], scored["maximumPoints"]), (4, 4))
