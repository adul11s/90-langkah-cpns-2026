"""Write only the curated question pools for Days 35-40."""

import json
from pathlib import Path

from build_days_31_60 import SPECS, make_obj_q, make_tkp_q
from curated_day35_40 import CURATED_QUESTIONS


ROOT = Path(__file__).resolve().parents[1]


def rebuild_day(day_num):
    spec = next(spec for spec in SPECS if spec[0] == day_num)
    _, title, comps, category, subcategory, _, _ = spec
    samples = CURATED_QUESTIONS[day_num]
    if len(samples) != 40 or len({item[0].casefold() for item in samples}) != 40:
        raise ValueError(f"Day {day_num} harus memiliki 40 stem unik")
    is_tkp = category == "TKP"
    competency = comps[0]

    def build_pool(pool_name, offset, count):
        items = []
        for index in range(count):
            sample = samples[offset + index]
            prompt, choices = sample[0], sample[1]
            question_index = index + 1
            if is_tkp:
                steps = sample[2]
                items.append(make_tkp_q(day_num, pool_name, question_index, title,
                                        competency, prompt, choices, steps))
            else:
                correct_or_steps, steps = sample[2], sample[3]
                items.append(make_obj_q(day_num, pool_name, question_index, category,
                                        subcategory, title, competency, prompt, choices,
                                        correct_or_steps, steps))
        return items

    folder = ROOT / f"curriculum/day-{day_num:03}"
    guided = build_pool("gd", 5, 10)
    examples_questions = build_pool("ex", 0, 5)
    for example, guided_question in zip(examples_questions, guided):
        example["quickMethod"] = (
            "Fokus pada kata kunci dan alasan pembahasan."
            if not is_tkp else
            "Bandingkan dampak, prosedur, empati, dan akuntabilitas."
        )
        example["commonTrap"] = "Memilih jawaban yang terdengar baik tetapi tidak menjawab konteks soal."
        example["similarQuestionId"] = guided_question["id"]

    examples = {
        "schemaVersion": "1.0",
        "lessonId": f"day-{day_num:03}",
        "day": day_num,
        "questions": examples_questions,
    }
    practice = {
        "schemaVersion": "1.0",
        "lessonId": f"day-{day_num:03}",
        "day": day_num,
        "guided": guided,
        "independent": build_pool("in", 15, 10),
        "diagnostic": build_pool("dg", 25, 15),
    }
    (folder / "examples.json").write_text(
        json.dumps(examples, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )
    (folder / "practice.json").write_text(
        json.dumps(practice, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
    )


if __name__ == "__main__":
    for day in range(35, 41):
        rebuild_day(day)
    print("Berhasil menulis ulang soal Day 35-40.")
