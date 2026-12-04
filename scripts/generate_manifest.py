"""Index local lesson packages and synchronize their author-assigned statuses."""

import json
from pathlib import Path

from validate_content import (MANIFEST_FIELDS, LESSON_FILES, ROOT, ContentError,
                              read_json, validate_lesson)


def save(path, data):
    text = json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    if text != path.read_text(encoding="utf-8"):
        temporary = path.with_suffix(".json.new")
        temporary.write_text(text, encoding="utf-8")
        temporary.replace(path)


def main():
    directory = ROOT / "curriculum"
    manifest_path = directory / "manifest.json"
    roadmap_path = directory / "roadmap.json"
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    roadmap = json.loads(roadmap_path.read_text(encoding="utf-8"))
    entries = []
    lesson_schema = read_json("schemas/lesson.schema.json")
    question_schema = read_json("schemas/question.schema.json")
    seen_ids, seen_texts = set(), set()
    for day in roadmap["days"]:
        folder = directory / f"day-{day['day']:03}"
        if not folder.exists():
            day["status"] = "PLANNED"
            continue
        files = {key: folder / (key + ext) for key, ext in LESSON_FILES.items()}
        if not all(path.is_file() for path in files.values()):
            print(f"Belum diindeks: {folder.name} (paket belum lengkap)")
            day["status"] = "PLANNED"
            continue
        metadata = json.loads(files["metadata"].read_text(encoding="utf-8"))
        if metadata["day"] != day["day"]:
            raise ValueError(f"Hari tidak sesuai: {folder.name}")
        entry = {key: metadata[key] for key in MANIFEST_FIELDS}
        entry["sourceIds"] = [s["id"] for s in metadata["sources"]]
        entry["files"] = {key: str(path.relative_to(ROOT)) for key, path in files.items()}
        try:
            validate_lesson(entry, lesson_schema, question_schema,
                            seen_ids.copy(), seen_texts.copy(), len(entries))
        except (ContentError, KeyError, TypeError, ValueError) as error:
            print(f"Belum diindeks: {folder.name} ({error})")
            day["status"] = "PLANNED"
            continue
        for item in json.loads(files["examples"].read_text(encoding="utf-8"))["questions"]:
            seen_ids.add(item["id"])
            seen_texts.add(" ".join(item["question"].casefold().split()))
        for group in json.loads(files["practice"].read_text(encoding="utf-8")).values():
            if isinstance(group, list):
                for item in group:
                    seen_ids.add(item["id"])
                    seen_texts.add(" ".join(item["question"].casefold().split()))
        entries.append(entry)
        day["status"] = metadata["status"]
    manifest["lessons"] = entries
    manifest["notes"] = ["Status tiap modul berasal dari metadata paket lokal.",
                         "Jadwal seleksi dan kisi-kisi SKB masih perlu konfirmasi."]
    save(roadmap_path, roadmap)
    save(manifest_path, manifest)


if __name__ == "__main__":
    main()
