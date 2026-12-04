"""Seeded question selection and option ordering with stable IDs."""

from copy import deepcopy
from random import Random


def randomize_questions(pool, seed):
    if len({question["id"] for question in pool}) != len(pool):
        raise ValueError("Duplicate question IDs")
    questions = deepcopy(pool)
    random = Random(seed)
    random.shuffle(questions)
    for question in questions:
        # Opt in after confirming the text has no order-dependent choices.
        if question.get("shuffleOptions") is True:
            random.shuffle(question["options"])
    return questions
