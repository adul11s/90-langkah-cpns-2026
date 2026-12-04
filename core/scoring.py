"""Pure scoring for SKD answer snapshots."""

from copy import deepcopy
from typing import Iterable


OBJECTIVE_CATEGORIES = ("TWK", "TIU")
SKD_CATEGORIES = (*OBJECTIVE_CATEGORIES, "TKP")


def score_objective(answers: Iterable[dict], config: dict) -> dict:
    """Score TWK and TIU answers using the supplied exam configuration."""
    return _score(answers, config, OBJECTIVE_CATEGORIES)


def score_tkp(answers: Iterable[dict], config: dict) -> dict:
    """Score TKP answers using the per-option weights in each snapshot."""
    return _score(answers, config, ("TKP",))


def score_attempt(answers: Iterable[dict], config: dict) -> dict:
    """Return the scoring fields of a mixed SKD attempt in submission order."""
    return _score(answers, config, SKD_CATEGORIES)


def _score(answers, config, allowed_categories):
    rules = config["skd"]
    status = config["status"]
    category_scores = {}
    scored_answers = []
    objective = dict.fromkeys(("correct", "wrong", "blank"), 0)

    for submitted in answers:
        category = submitted["category"]
        if category not in allowed_categories:
            raise ValueError(f"Unsupported scoring category: {category!r}")

        answer = deepcopy(submitted)
        selected = answer.get("selectedOptionId")
        option_ids = [option["id"] for option in answer["options"]]
        if len(option_ids) < 2 or len(set(option_ids)) != len(option_ids):
            raise ValueError("Answer snapshot must have distinct options")
        if selected is not None and selected not in option_ids:
            raise ValueError("Selected option is missing from the answer snapshot")

        if category == "TKP":
            outcome, earned, maximum = _tkp_points(answer, option_ids, selected, rules["tkpPoints"])
        else:
            outcome, earned, maximum = _objective_points(
                answer, option_ids, selected, rules["objectivePoints"]
            )
            objective[outcome] += 1

        answer.update(selectedOptionId=selected, outcome=outcome,
                      earnedPoints=earned, maximumPoints=maximum)
        scored_answers.append(answer)
        total = category_scores.setdefault(
            category, {"questionCount": 0, "earnedPoints": 0, "maximumPoints": 0}
        )
        total["questionCount"] += 1
        total["earnedPoints"] += earned
        total["maximumPoints"] += maximum

    for category, total in category_scores.items():
        total["thresholdStatus"] = _threshold_status(category, total, rules, status)

    threshold_status = status
    if status == "VERIFIED":
        if set(category_scores) != set(SKD_CATEGORIES) or any(
            total["thresholdStatus"] == "NOT_APPLICABLE" for total in category_scores.values()
        ):
            threshold_status = "NOT_APPLICABLE"
        elif all(total["thresholdStatus"] == "PASS" for total in category_scores.values()):
            threshold_status = "PASS"
        else:
            threshold_status = "BELOW_THRESHOLD"

    return {
        "schemaVersion": "1.0",
        "scoringConfigSnapshot": deepcopy(config),
        "summary": {
            "totalPoints": sum(total["earnedPoints"] for total in category_scores.values()),
            "maximumPoints": sum(total["maximumPoints"] for total in category_scores.values()),
            "objective": objective,
            "tkpPoints": category_scores.get("TKP", {}).get("earnedPoints", 0),
            "thresholdStatus": threshold_status,
        },
        "categoryScores": category_scores,
        "answers": scored_answers,
    }


def _objective_points(answer, option_ids, selected, points):
    correct = answer["correctOptionId"]
    if correct not in option_ids:
        raise ValueError("Answer key is missing from the answer snapshot")
    maximum = points["correct"]
    if type(maximum) is not int or maximum < 1 or any(
        type(points[key]) is not int or not 0 <= points[key] <= maximum
        for key in ("wrong", "blank")
    ):
        raise ValueError("Invalid objective points")
    if selected is None:
        outcome = "blank"
    elif selected == correct:
        outcome = "correct"
    else:
        outcome = "wrong"
    return outcome, points[outcome], maximum


def _tkp_points(answer, option_ids, selected, points):
    minimum, maximum, blank = points["minimum"], points["maximum"], points["blank"]
    if any(type(value) is not int for value in (minimum, maximum, blank)) or not (
        0 <= blank < minimum <= maximum
    ):
        raise ValueError("Invalid TKP points")
    weights = answer["optionScores"]
    if not isinstance(weights, dict) or weights.keys() != set(option_ids) or any(
        type(weight) is not int or not minimum <= weight <= maximum
        for weight in weights.values()
    ):
        raise ValueError("Each TKP option must have a weight within configured bounds")

    best = max(option_ids, key=weights.__getitem__)
    maximum = weights[best]
    answer.setdefault("bestOptionId", best)
    if weights.get(answer["bestOptionId"]) != maximum:
        raise ValueError("TKP best option must have the highest weight")
    if selected is None:
        return "blank", blank, maximum
    return "weighted", weights[selected], maximum


def _threshold_status(category, total, rules, status):
    if status != "VERIFIED":
        return status
    if total["questionCount"] != rules["counts"].get(category):
        return "NOT_APPLICABLE"
    if total["earnedPoints"] >= rules["thresholds"][category]:
        return "PASS"
    return "BELOW_THRESHOLD"
