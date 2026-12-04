"""Discover the validated content for each exam mode."""

from collections import Counter
from copy import deepcopy
import json

from core.randomization import randomize_questions
from core.scoring import score_attempt, score_objective


MODES = {
    "guided": ("practice", 0),
    "independent": ("practice", 0),
    "diagnostic": ("diagnostic", 30),
    "daily": ("daily", 30),
    "mini": ("tryout-skd", 0),
    "weekly": ("tryout-skd", 0),
    "tryout-skd": ("tryout-skd", 0),
    "tryout-skb": ("tryout-skb", 0),
}
READY = {"VALIDATED", "PUBLISHED"}


def read_content(root, path):
    target = root / path
    if target.resolve() != target:
        raise OSError("Exam content path must stay inside the repository")
    with target.open(encoding="utf-8") as source:
        document = json.load(source)
    if not isinstance(document, dict):
        raise ValueError("Exam content must be an object")
    return document


def day_package(lesson):
    day = lesson["day"]
    if type(day) is not int or not 1 <= day <= 90:
        raise ValueError("Invalid manifest day")
    return f"curriculum/day-{day:03d}"


def _optional(root, path):
    try:
        return read_content(root, path)
    except FileNotFoundError:
        return {}


def _fingerprint(question):
    return " ".join(question["question"].casefold().split())


def load_pool(root, day, mode, seed):
    manifest = read_content(root, "curriculum/manifest.json")
    config = read_content(root, "config/exam-config.json")
    exam_type, minutes = MODES[mode]
    version = 1
    content_status = "VALIDATED"
    if mode in ("tryout-skd", "tryout-skb"):
        category = mode.removeprefix("tryout-")
        document = _optional(root, f"tryouts/{category}/pool.json")
        pool = document.get("questions", [])
        if not pool or category not in config:
            return None
        rules = config[category]
        counts = rules.get("counts", {"SKB": rules.get("totalQuestions")})
        minutes = rules["durationMinutes"]
        version = document.get("version", 1)
        if (not counts or set(counts) != ({"TWK", "TIU", "TKP"} if category == "skd" else {"SKB"})
                or any(type(count) is not int or count < 1 for count in counts.values())
                or sum(counts.values()) != rules["totalQuestions"] or type(minutes) is not int
                or minutes <= 0):
            return None
        seen_ids, seen_texts = set(), set()
        for lesson in manifest["lessons"]:
            package = day_package(lesson)
            for filename in ("practice", "examples", "exam"):
                content = _optional(root, f"{package}/{filename}.json")
                for questions in content.values():
                    if isinstance(questions, list):
                        for question in questions:
                            if isinstance(question, dict) and "id" in question and "question" in question:
                                seen_ids.add(question["id"])
                                seen_texts.add(_fingerprint(question))
        if not _valid_pool(pool) or any(
            q["id"] in seen_ids or _fingerprint(q) in seen_texts or q["category"] not in counts
            for q in pool
        ):
            return None
        available = Counter(q["category"] for q in pool)
        if any(available[code] < count for code, count in counts.items()):
            return None
        # Check the entire dedicated pool, including items a particular seed may skip.
        score_questions(pool, config, exam_type)
        questions = []
        remaining = counts.copy()
        for question in randomize_questions(pool, seed):
            code = question["category"]
            if remaining[code]:
                questions.append(question)
                remaining[code] -= 1
    else:
        lesson = next((entry for entry in manifest["lessons"] if entry["day"] == day), None)
        if not lesson or lesson["status"] not in READY | {"DRAFT"}:
            return None
        package = day_package(lesson)
        practice = _optional(root, f"{package}/practice.json")
        version = lesson["version"]
        content_status = lesson["status"]
        pool = practice.get(mode, [])
        if mode == "daily" and not pool:
            document = _optional(root, f"{package}/exam.json")
            pool = document.get("questions") or practice.get("diagnostic", [])
            version = document.get("version", version)
        if not pool or not _valid_pool(pool, READY | {"DRAFT"} if content_status == "DRAFT" else READY):
            return None
        questions = randomize_questions(pool, seed)
        score_questions(questions, config, exam_type)
    duration = minutes * 60
    if mode in ("mini", "weekly"):
        duration = len(questions) * 60
    return {
        "questions": questions, "examVersion": version, "examType": exam_type,
        "contentStatus": content_status,
        "durationSeconds": duration or None, "scoringConfigSnapshot": config,
    }


def _valid_pool(pool, statuses=READY):
    return (
        all(q.get("status") in statuses for q in pool)
        and len({q["id"] for q in pool}) == len(pool)
        and len({_fingerprint(q) for q in pool}) == len(pool)
    )


def score_questions(answers, config, exam_type):
    skd_answers = [answer for answer in answers if answer["category"] != "SKB"]
    skb_answers = [answer for answer in answers if answer["category"] == "SKB"]
    result = score_attempt(skd_answers, config)
    if not skb_answers:
        return result

    rules = deepcopy(config.get("skb", {
        "status": "UNVERIFIED",
        "objectivePoints": config["skd"]["objectivePoints"],
    }))
    scored = score_objective([dict(answer, category="TWK") for answer in skb_answers], {
        "status": "NOT_APPLICABLE", "skd": {"objectivePoints": rules["objectivePoints"]},
    })
    for answer in scored["answers"]:
        answer["category"] = "SKB"
    combined = iter(result["answers"])
    skb = iter(scored["answers"])
    result["answers"] = [
        next(skb if answer["category"] == "SKB" else combined) for answer in answers
    ]
    result["categoryScores"]["SKB"] = scored["categoryScores"]["TWK"]
    result["scoringConfigSnapshot"]["skb"] = rules
    for key in ("totalPoints", "maximumPoints"):
        result["summary"][key] += scored["summary"][key]
    for key, count in scored["summary"]["objective"].items():
        result["summary"]["objective"][key] += count
    if exam_type == "tryout-skb":
        result["summary"]["thresholdStatus"] = "NOT_APPLICABLE"
    return result
