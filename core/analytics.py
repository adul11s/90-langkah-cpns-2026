"""Read-only learning analytics and dispatch for private backup operations."""

from collections import defaultdict
from datetime import date, datetime, timedelta, timezone
from urllib.parse import parse_qs, urlsplit

from core import backup


JAKARTA = timezone(timedelta(hours=7), "Asia/Jakarta")
CATEGORIES = ("TWK", "TIU", "TKP", "SKB")


def _date_range(query):
    params = parse_qs(query, keep_blank_values=True)
    if params.keys() - {"start", "end"} or any(len(values) != 1 for values in params.values()):
        raise ValueError("Invalid report filters")
    dates = []
    for key in ("start", "end"):
        if key not in params:
            dates.append(None)
            continue
        value = params[key][0]
        parsed = date.fromisoformat(value)
        if parsed.isoformat() != value:
            raise ValueError("Invalid report date")
        dates.append(parsed)
    start, end = dates
    if start and end and start > end:
        raise ValueError("Invalid report range")
    return start, end


def _within(day, start, end):
    return (start is None or start <= day) and (end is None or day <= end)


def _points(earned, maximum):
    if type(earned) is int and type(maximum) is int and 0 <= earned <= maximum and maximum > 0:
        return earned, maximum
    return None, None


def _percent(earned, maximum):
    return round(100 * (earned / maximum), 2) if maximum else None


def _attempts(root, start, end):
    records = backup.read_records(root, ("attempt",))
    attempts = []
    for (_, record_id), data in records.items():
        if not isinstance(data, dict) or data.get("attemptId") != record_id:
            raise OSError("Invalid stored attempt")
        try:
            completed = data["completedAt"]
            backup._validate_timestamp(completed)
            completed = datetime.fromisoformat(completed[:-1] + "+00:00"
                                               if completed[-1] in "Zz" else completed)
            completed = completed.astimezone(JAKARTA)
        except (KeyError, ValueError, OverflowError) as error:
            raise OSError("Invalid stored attempt timestamp") from error
        if _within(completed.date(), start, end):
            attempts.append((completed, record_id, data))
    return sorted(attempts)


def _record_points(groups, key, earned, maximum):
    earned, maximum = _points(earned, maximum)
    if earned is not None:
        item = groups[key]
        item["earnedPoints"] += earned
        item["maximumPoints"] += maximum
        item["sampleSize"] += 1


def _new_group():
    return {"earnedPoints": 0, "maximumPoints": 0, "sampleSize": 0}


def _rates(groups):
    return {
        key: {**item, "scorePercent": _percent(item["earnedPoints"], item["maximumPoints"])}
        for key, item in sorted(groups.items())
    }


def summary(root, start=None, end=None):
    trends = defaultdict(list)
    categories = defaultdict(lambda: defaultdict(_new_group))
    competencies = defaultdict(lambda: defaultdict(_new_group))
    question_count = 0
    for completed, record_id, data in _attempts(root, start, end):
        exam_type = data.get("examType")
        if exam_type not in ("practice", "daily", "diagnostic", "tryout-skd", "tryout-skb"):
            exam_type = "unknown"
        scores = data.get("summary")
        if not isinstance(scores, dict):
            scores = {}
        earned, maximum = _points(scores.get("totalPoints"), scores.get("maximumPoints"))
        answers = data.get("answers")
        if not isinstance(answers, list):
            raise OSError("Invalid stored attempt answers")
        question_count += len(answers)
        duration = data.get("durationSeconds")
        trends[exam_type].append({
            "attemptId": record_id, "date": completed.date().isoformat(),
            "completedAt": completed.isoformat(), "questionCount": len(answers),
            "durationSeconds": duration if type(duration) is int and duration >= 0 else None,
            "totalPoints": earned, "maximumPoints": maximum,
            "scorePercent": _percent(earned, maximum),
            "thresholdStatus": scores.get("thresholdStatus"),
        })
        saved_categories = data.get("categoryScores")
        if isinstance(saved_categories, dict):
            for category in CATEGORIES:
                score = saved_categories.get(category)
                if isinstance(score, dict):
                    _record_points(categories[exam_type], category,
                                   score.get("earnedPoints"), score.get("maximumPoints"))
        for answer in answers:
            if not isinstance(answer, dict):
                continue
            competency = answer.get("competencyId")
            if isinstance(competency, str) and competency:
                _record_points(competencies[exam_type], competency,
                               answer.get("earnedPoints"), answer.get("maximumPoints"))

    averages = {}
    for exam_type, attempts in trends.items():
        percentages = [item["scorePercent"] for item in attempts if item["scorePercent"] is not None]
        averages[exam_type] = round(sum(percentages) / len(percentages), 2) if percentages else None
    return {
        "schemaVersion": "1.0", "timezone": "Asia/Jakarta",
        "start": start.isoformat() if start else None, "end": end.isoformat() if end else None,
        "attemptCount": sum(map(len, trends.values())), "questionCount": question_count,
        "averageScorePercent": next(iter(averages.values())) if len(averages) == 1 else None,
        "averageByExamType": averages, "trends": dict(trends),
        "categories": {key: _rates(value) for key, value in categories.items()},
        "competencies": {key: _rates(value) for key, value in competencies.items()},
    }


def get(root, route):
    url = urlsplit(route)
    if url.path == "/api/analytics/summary":
        return summary(root, *_date_range(url.query))
    if url.path == "/api/backup/export" and not url.query:
        return backup.create(root)
    raise FileNotFoundError("Unknown analytics or backup route")


def post(root, route, payload):
    if route not in ("/api/backup/preview", "/api/backup/restore"):
        raise FileNotFoundError("Unknown backup route")
    if not isinstance(payload, dict):
        raise ValueError("Backup request must be an object")
    if route == "/api/backup/preview" and payload.keys() == {"archive"}:
        return backup.preview(root, payload["archive"])
    if (route == "/api/backup/restore" and payload.keys() == {"archive", "previewId", "confirm"}
            and payload["confirm"] is True and isinstance(payload["previewId"], str)):
        return backup.restore(root, payload["archive"], payload["previewId"])
    raise ValueError("Invalid backup request or missing restore confirmation")
