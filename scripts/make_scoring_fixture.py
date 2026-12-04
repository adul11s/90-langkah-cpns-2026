"""Generate scoring parity fixture: input answers + config -> expected output from core/scoring.py."""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT))

from core.scoring import score_attempt  # noqa: E402


def objective(qid, category, correct, selected):
    return {
        "id": qid, "category": category, "question": f"soal {qid}",
        "options": [{"id": "A", "text": "a"}, {"id": "B", "text": "b"}, {"id": "C", "text": "c"}, {"id": "D", "text": "d"}],
        "correctOptionId": correct, "selectedOptionId": selected,
    }


def tkp(qid, scores, selected):
    return {
        "id": qid, "category": "TKP", "question": f"soal {qid}",
        "options": [{"id": k, "text": k} for k in scores],
        "optionScores": scores, "selectedOptionId": selected,
    }


config = {
    "schemaVersion": "1.0",
    "status": "VERIFIED",
    "skd": {
        "counts": {"TWK": 2, "TIU": 2, "TKP": 2},
        "objectivePoints": {"correct": 5, "wrong": 0, "blank": 0},
        "tkpPoints": {"minimum": 1, "maximum": 5, "blank": 0},
        "thresholds": {"TWK": 5, "TIU": 3, "TKP": 0},
    },
    "status_note": "fixture",
}

answers = [
    objective("TWK-1", "TWK", "A", "A"),
    objective("TWK-2", "TWK", "B", "C"),
    objective("TIU-1", "TIU", "C", None),
    objective("TIU-2", "TIU", "D", "D"),
    tkp("TKP-1", {"A": 1, "B": 5, "C": 2, "D": 3}, "B"),
    tkp("TKP-2", {"A": 5, "B": 2, "C": 3, "D": 4}, None),
]

result = score_attempt(answers, config)
fixture = {"answers": answers, "config": config, "expected": result}
out = Path(__file__).parent / "scoring-parity.json"
out.write_text(json.dumps(fixture, indent=2), encoding="utf-8")
print(f"wrote {out}")
