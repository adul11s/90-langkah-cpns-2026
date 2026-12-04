"""Recommendations derived from distinct, scored question snapshots."""
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

JAKARTA = ZoneInfo("Asia/Jakarta")
INTERVALS = (1, 3, 7, 14, 30)
DECISIONS = ("REPEAT_LESSON", "REMEDIAL_REQUIRED", "PASS_WITH_REVIEW", "PASS")
EXPLANATIONS = {
    "MORE_EVIDENCE": "Kerjakan minimal lima soal berbeda untuk kompetensi ini.",
    "REPEAT_LESSON": "Baca ulang konsep dasar, pelajari contoh, lalu evaluasi ulang.",
    "REMEDIAL_REQUIRED": "Latih kompetensi yang masih lemah dengan soal baru.",
    "PASS_WITH_REVIEW": "Lanjutkan materi dan ikuti jadwal pengulangan.",
    "PASS": "Coba tingkat berikutnya dan cek konsistensi pada latihan baru.",
}


def decision(earned, maximum, sample_size):
    if sample_size < 5 or maximum <= 0:
        return "MORE_EVIDENCE"
    return DECISIONS[sum(100 * earned >= threshold * maximum for threshold in (60, 80, 90))]


def instant(timestamp):
    return datetime.fromisoformat(timestamp.upper().replace("Z", "+00:00"))


def study_date(timestamp):
    return instant(timestamp).astimezone(JAKARTA).date()


def schedule(timestamp):
    day = study_date(timestamp)
    return [(day + timedelta(days=interval)).isoformat() for interval in INTERVALS]


def points(answer):
    earned, maximum = answer.get("earnedPoints"), answer.get("maximumPoints")
    if type(earned) is int and type(maximum) is int and 0 <= earned <= maximum and maximum > 0:
        return earned, maximum
    return None


def recommendations(attempts, overrides):
    groups = {}
    for attempt in sorted(attempts, key=lambda item: instant(item["completedAt"])):
        for answer in attempt["answers"]:
            if not isinstance(answer, dict):
                continue
            competency, question = answer.get("competencyId"), answer.get("questionId")
            if isinstance(competency, str) and isinstance(question, str) and points(answer):
                kind = str(attempt.get("examType") or "unknown")
                groups.setdefault((kind, competency), {})[question] = (answer, attempt)

    result = []
    for (kind, competency), questions in sorted(groups.items()):
        scores = [points(answer) for answer, _ in questions.values()]
        earned, maximum = map(sum, zip(*scores))
        automatic = decision(earned, maximum, len(scores))
        items = list(questions.values())
        latest = max((attempt["completedAt"] for _, attempt in items), key=instant)
        override = overrides.get((kind, competency))
        chosen = override["decision"] if override else automatic
        result.append(dict(
            competencyId=competency, examType=kind, earnedPoints=earned, maximumPoints=maximum,
            percentage=round(100 * earned / maximum, 1), sampleSize=len(scores),
            attemptCount=len({attempt["attemptId"] for _, attempt in items}),
            difficulties=[answer.get("difficulty") for answer, _ in items],
            timeSpentSeconds=[answer.get("timeSpentSeconds") for answer, _ in items],
            confidence=[answer.get("confidence") for answer, _ in items],
            automaticDecision=automatic, decision=chosen, override=override,
            explanation=EXPLANATIONS[chosen], reviewDates=schedule(latest),
        ))
    return result
