"""Server clock calculations for resumable exams."""

from datetime import datetime, timedelta
from math import ceil


def deadline_at(started_at, duration_seconds):
    if isinstance(started_at, str):
        started_at = datetime.fromisoformat(started_at.replace("Z", "+00:00"))
    return started_at + timedelta(seconds=duration_seconds)


def remaining_seconds(started_at, duration_seconds, now):
    if isinstance(now, str):
        now = datetime.fromisoformat(now.replace("Z", "+00:00"))
    return min(duration_seconds, max(0, ceil((deadline_at(started_at, duration_seconds) - now).total_seconds())))
