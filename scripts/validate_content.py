"""Validate the local curriculum and configuration without external dependencies."""

from collections import Counter
import json
from pathlib import Path
import re
import sys


ROOT = Path(__file__).resolve().parents[1]
JSON_TYPES = {
    "object": (dict,),
    "array": (list,),
    "string": (str,),
    "integer": (int,),
    "number": (int, float),
    "null": (type(None),),
}
LESSON_FILES = {"metadata": ".json", "lesson": ".md", "examples": ".json", "practice": ".json"}
MANIFEST_FIELDS = ("id", "day", "version", "status", "title", "prerequisites",
                   "durationMinutes", "competencies", "questionCounts")
DETAILED_LESSON_DAYS = frozenset(range(35, 41))
QUALITY_QUESTION_DAYS = frozenset(range(15, 91))
LESSON_MIN_WORDS = 700
QUESTION_CONTEXT_PREFIXES = (
    "pada studi kasus pelayanan publik, ",
    "saat menghadapi situasi kerja nyata, ",
    "dalam rapat koordinasi unit kerja, ",
    "ketika menelaah dokumen resmi, ",
    "pada evaluasi berkala triwulanan, ",
    "dalam praktik tata kelola yang baik, ",
    "mengacu pada prinsip profesionalisme, ",
)
LESSON_HEADINGS = (
    "Tujuan Pembelajaran",
    "Konsep Inti",
    "Contoh Bertahap",
    "Langkah Kerja",
    "Jebakan Umum",
    "Latihan dan Checkpoint",
    "Evaluasi",
    "Referensi",
)
TEXT = {"type": "string", "minLength": 1}
QUESTION_DETAIL = {
    "type": "object",
    "required": ["subcategory", "topic", "competencyId", "difficulty", "explanation",
                 "solutionSteps", "estimatedTimeSeconds", "sourceType", "sourceReference", "media"],
    "properties": {
        "subcategory": TEXT,
        "topic": TEXT,
        "competencyId": TEXT,
        "difficulty": {"type": "integer", "minimum": 1, "maximum": 5},
        "explanation": TEXT,
        "solutionSteps": {"type": "array", "minItems": 1, "items": TEXT},
        "estimatedTimeSeconds": {"type": "integer", "minimum": 1},
        "sourceType": {"const": "original-practice"},
        "sourceReference": TEXT,
        "media": {"type": "array"},
        "question": TEXT,
        "id": TEXT,
        "options": {
            "type": "array",
            "items": {
                "type": "object",
                "required": ["id", "text"],
                "properties": {"id": TEXT, "text": TEXT},
            },
        },
    },
}


class ContentError(ValueError):
    pass


def require(condition, location, message):
    if not condition:
        raise ContentError(f"{location}: {message}")


def read_file(relative, extension):
    validate(relative, TEXT, "path")
    path = ROOT / relative
    require(not Path(relative).is_absolute() and path.resolve().is_relative_to(ROOT),
            relative, "path harus berada di dalam repo")
    require(path.suffix == extension, relative, f"ekstensi harus {extension}")
    try:
        return path.read_text(encoding="utf-8")
    except (OSError, UnicodeError) as error:
        raise ContentError(f"{relative}: file tidak bisa dibaca ({error})") from error


def read_json(relative):
    try:
        return json.loads(read_file(relative, ".json"))
    except json.JSONDecodeError as error:
        raise ContentError(f"{relative}:{error.lineno}: JSON tidak valid ({error.msg})") from error


def validate(value, schema, location):
    """Apply the structural keywords used by the local content contracts."""
    if "type" in schema:
        kinds = schema["type"]
        if isinstance(kinds, str):
            kinds = [kinds]
        require(any(type(value) in JSON_TYPES[kind] for kind in kinds),
                location, f"tipe harus {' atau '.join(kinds)}")
    if "const" in schema:
        require(value == schema["const"], location, f"nilai harus {schema['const']!r}")
    if "enum" in schema:
        require(value in schema["enum"], location, f"nilai harus salah satu dari {schema['enum']}")
    if isinstance(value, dict):
        for key in schema.get("required", []):
            require(key in value, f"{location}.{key}", "field wajib")
        for key, rule in schema.get("properties", {}).items():
            if key in value:
                validate(value[key], rule, f"{location}.{key}")
    elif isinstance(value, list):
        require(len(value) >= schema.get("minItems", 0), location, "jumlah item kurang")
        if "items" in schema:
            for index, item in enumerate(value):
                validate(item, schema["items"], f"{location}[{index}]")
    elif isinstance(value, str) and "minLength" in schema:
        require(len(value.strip()) >= schema["minLength"], location, "teks terlalu pendek")
    elif type(value) in (int, float):
        if "minimum" in schema:
            require(value >= schema["minimum"], location, "nilai di bawah minimum")
        if "maximum" in schema:
            require(value <= schema["maximum"], location, "nilai di atas maksimum")


def validate_question(question, location, schema, seen, seen_texts, lesson, pool):
    validate(question, schema, location)
    validate(question, QUESTION_DETAIL, location)
    question_id = question["id"]
    require(question_id not in seen, location, f"ID soal duplikat: {question_id}")
    seen.add(question_id)
    normalized = " ".join(question["question"].casefold().split())
    require(normalized not in seen_texts, location, f"Teks soal duplikat: {question_id}")
    seen_texts.add(normalized)

    options = {option["id"] for option in question["options"]}
    require(len(options) == len(question["options"]), location, "ID opsi duplikat")
    if question["category"] == "TKP":
        scores = question.get("optionScores")
        require(isinstance(scores, dict) and scores.keys() == options
                and all(type(score) is int and 1 <= score <= 5 for score in scores.values()),
                f"{location}.optionScores", "setiap opsi TKP wajib punya bobot 1–5")
        best = question.get("bestOptionId")
        require(isinstance(best, str) and best in scores and scores[best] == max(scores.values()),
                f"{location}.bestOptionId", "harus menunjuk ke opsi dengan bobot tertinggi")
        explanations = question.get("optionExplanations")
        require(isinstance(explanations, dict) and explanations.keys() == options,
                f"{location}.optionExplanations", "pembahasan wajib untuk setiap opsi TKP")
        for option_id, explanation in explanations.items():
            validate(explanation, TEXT, f"{location}.optionExplanations.{option_id}")
    else:
        answer = question.get("correctOptionId")
        require(isinstance(answer, str) and answer in options, f"{location}.correctOptionId",
                "kunci harus menunjuk ke salah satu opsi")
    require(question["competencyId"] in lesson["competencies"], f"{location}.competencyId",
            "kompetensi belum tercantum di metadata")
    if pool in ("examples", "guided"):
        validate(question.get("hints"), {"type": "array", "minItems": 1, "items": TEXT},
                 f"{location}.hints")
    if pool == "examples":
        for key in ("quickMethod", "commonTrap", "similarQuestionId"):
            validate(question.get(key), TEXT, f"{location}.{key}")


def lesson_section(text, heading):
    pattern = rf"(?ms)^## {re.escape(heading)}\s*$\n(.*?)(?=^## |\Z)"
    match = re.search(pattern, text)
    return match.group(1).strip() if match else None


def validate_detailed_lesson(text, location, day):
    """Check that the lesson teaches a topic and exposes observable checkpoints."""
    word_count = len(re.findall(r"\b\w+\b", text, flags=re.UNICODE))
    require(word_count >= LESSON_MIN_WORDS, location,
            f"materi Hari {day} minimal {LESSON_MIN_WORDS} kata (saat ini {word_count})")
    sections = {}
    for heading in LESSON_HEADINGS:
        body = lesson_section(text, heading)
        require(body is not None, location, f'wajib memiliki heading "## {heading}"')
        sections[heading] = body

    checks = {
        "Tujuan Pembelajaran": (r"(?m)^- \[ \] ", 3, "3 tujuan berbentuk checklist"),
        "Contoh Bertahap": (r"(?m)^### Contoh ", 3, "3 contoh bertahap"),
        "Langkah Kerja": (r"(?m)^\d+[.)] ", 4, "4 langkah bernomor"),
        "Jebakan Umum": (r"(?m)^- ", 3, "3 jebakan umum berbentuk poin"),
        "Latihan dan Checkpoint": (r"(?m)^- \[ \] ", 4, "4 checkpoint berbentuk checklist"),
        "Evaluasi": (r"(?m)^- \[ \] ", 3, "3 kriteria evaluasi berbentuk checklist"),
        "Referensi": (r"https?://\S+", 1, "1 URL referensi"),
    }
    for heading, (pattern, minimum, description) in checks.items():
        count = len(re.findall(pattern, sections[heading]))
        require(count >= minimum, location,
                f'bagian "## {heading}" wajib memiliki {description} (saat ini {count})')
    require(len(re.findall(r"\b\w+\b", sections["Konsep Inti"], flags=re.UNICODE)) >= 150,
            location, 'bagian "## Konsep Inti" minimal 150 kata')


def normalize_question_stem(text):
    normalized = " ".join(text.casefold().split())
    normalized = re.sub(r"^\[varian \d+\]\s*", "", normalized)
    for prefix in QUESTION_CONTEXT_PREFIXES:
        if normalized.startswith(prefix):
            normalized = normalized[len(prefix):]
            break
    return normalized.strip()


def validate_detailed_questions(questions, location, day):
    stems = [normalize_question_stem(question["question"]) for question in questions]
    require(len(stems) == len(set(stems)), location,
            f"stem soal harus unik untuk Day {day}; variasi prefix tidak dihitung sebagai soal baru")
    explanations = [" ".join(question["explanation"].casefold().split()) for question in questions]
    require(len(explanations) == len(set(explanations)), location,
            f"pembahasan soal harus spesifik untuk Day {day}; pembahasan generik/duplikat tidak diperbolehkan")
    keys = {question.get("correctOptionId", question.get("bestOptionId")) for question in questions}
    minimum_keys = 5 if questions[0]["category"] == "TKP" else 4
    require(len(keys) >= minimum_keys, location,
            f"pola kunci soal terlalu sempit; minimal {minimum_keys} posisi opsi berbeda")


def validate_lesson(entry, lesson_schema, question_schema, seen_questions, seen_texts, index):
    location = f"curriculum/manifest.json.lessons[{index}]"
    validate(entry, {"type": "object", "required": [*MANIFEST_FIELDS, "sourceIds", "files"]},
             location)
    files = entry["files"]
    validate(files, {"type": "object", "required": list(LESSON_FILES)}, f"{location}.files")
    for key in LESSON_FILES:
        validate(files[key], TEXT, f"{location}.files.{key}")

    metadata = read_json(files["metadata"])
    validate(metadata, lesson_schema, files["metadata"])
    for key in MANIFEST_FIELDS:
        require(entry[key] == metadata[key], f"{location}.{key}", "berbeda dari metadata")
    source_ids = [source["id"] for source in metadata["sources"]]
    require(len(source_ids) == len(set(source_ids)) and entry["sourceIds"] == source_ids,
            f"{location}.sourceIds", "ID sumber harus unik dan sesuai metadata")
    for source in metadata["sources"]:
        if source["status"] == "VERIFIED":
            require(source["url"] and source["verifiedOn"], files["metadata"],
                    f"sumber {source['id']} perlu URL dan tanggal verifikasi")
    lesson_text = read_file(files["lesson"], LESSON_FILES["lesson"])
    require(lesson_text.strip(), files["lesson"], "materi Markdown kosong")
    if metadata["day"] in DETAILED_LESSON_DAYS:
        validate_detailed_lesson(lesson_text, files["lesson"], metadata["day"])

    examples = read_json(files["examples"])
    practice = read_json(files["practice"])
    for document, relative in ((examples, files["examples"]), (practice, files["practice"])):
        validate(document, {"type": "object", "required": ["schemaVersion", "lessonId"]}, relative)
        require(document["schemaVersion"] == metadata["schemaVersion"]
                and document["lessonId"] == metadata["id"], relative,
                "versi schema atau ID lesson berbeda dari metadata")

    pools = {
        "examples": (examples.get("questions"), files["examples"], "questions"),
        **{key: (practice.get(key), files["practice"], key)
           for key in ("guided", "independent", "diagnostic")},
    }
    all_questions = []
    for pool, (questions, relative, key) in pools.items():
        pool_location = f"{relative}.{key}"
        validate(questions, {"type": "array"}, pool_location)
        require(len(questions) == metadata["questionCounts"][pool], pool_location,
                "jumlah soal berbeda dari metadata")
        for number, question in enumerate(questions):
            all_questions.append(question)
            validate_question(question, f"{pool_location}[{number}]", question_schema,
                              seen_questions, seen_texts, metadata, pool)
    guided = {question["id"] for question in practice["guided"]}
    for question in examples["questions"]:
        require(question["similarQuestionId"] in guided, files["examples"],
                f"soal sejenis tidak ditemukan: {question['similarQuestionId']}")
    if metadata["day"] in QUALITY_QUESTION_DAYS:
        validate_detailed_questions(all_questions, files["practice"], metadata["day"])
    if metadata["day"] == 1:
        counts = Counter(question["category"] for question in practice["diagnostic"])
        require(counts == {"TWK": 10, "TIU": 10, "TKP": 10}, files["practice"],
                "diagnostik Day 1 harus berisi 10 TWK, 10 TIU, dan 10 TKP")
    return metadata


def validate_content():
    for data, schema in (("profile", "profile"), ("exam-config", "config")):
        relative = f"config/{data}.json"
        validate(read_json(relative), read_json(f"schemas/{schema}.schema.json"), relative)

    lesson_schema = read_json("schemas/lesson.schema.json")
    question_schema = read_json("schemas/question.schema.json")
    manifest_file = "curriculum/manifest.json"
    manifest = read_json(manifest_file)
    validate(manifest, {
        "type": "object",
        "required": ["schemaVersion", "status", "roadmap", "totalDays", "lessons"],
        "properties": {
            "schemaVersion": {"const": "1.0"},
            "status": {"enum": ["DRAFT", "VALIDATED", "PUBLISHED"]},
            "roadmap": {"const": "curriculum/roadmap.json"},
            "totalDays": {"type": "integer", "const": 90},
            "lessons": {"type": "array", "minItems": 1},
        },
    }, manifest_file)
    roadmap_file = manifest["roadmap"]
    roadmap = read_json(roadmap_file)
    validate(roadmap, {
        "type": "object",
        "required": ["schemaVersion", "days"],
        "properties": {
            "schemaVersion": {"const": "1.0"},
            "days": {"type": "array", "items": lesson_schema["$defs"]["roadmapDay"]},
        },
    }, roadmap_file)
    day_numbers = [day["day"] for day in roadmap["days"]]
    require(day_numbers == list(range(1, manifest["totalDays"] + 1)), f"{roadmap_file}.days",
            "nomor hari harus berurutan, unik, dan lengkap dari 1 hingga 90")
    for day in roadmap["days"]:
        require(all(prerequisite < day["day"] for prerequisite in day["prerequisiteDays"]),
                f"{roadmap_file}.days[{day['day'] - 1}]", "prasyarat harus hari sebelumnya")

    seen_questions = set()
    seen_texts = set()
    lesson_ids = set()
    lesson_days = set()
    for index, entry in enumerate(manifest["lessons"]):
        lesson = validate_lesson(entry, lesson_schema, question_schema, seen_questions, seen_texts, index)
        require(lesson["id"] not in lesson_ids, manifest_file, f"ID lesson duplikat: {lesson['id']}")
        require(lesson["day"] not in lesson_days, manifest_file, f"hari duplikat: {lesson['day']}")
        planned = roadmap["days"][lesson["day"] - 1]
        require(lesson["status"] == planned["status"], roadmap_file,
                f"status hari {lesson['day']} berbeda dari metadata")
        lesson_ids.add(lesson["id"])
        lesson_days.add(lesson["day"])
    available_days = {day["day"] for day in roadmap["days"] if day["status"] != "PLANNED"}
    require(1 in lesson_days and lesson_days == available_days, manifest_file,
            "Day 1 dan semua hari yang sudah punya materi wajib tercantum")


def main():
    try:
        validate_content()
    except ContentError as error:
        print(error, file=sys.stderr)
        return 1
    print("Validasi konten lulus.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
