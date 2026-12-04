import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "scripts/validate_content.py"


class ContentValidationTests(unittest.TestCase):
    def setUp(self):
        self.assertTrue(SCRIPT.is_file(), "CLI validate_content.py belum tersedia")
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        for directory in ("config", "curriculum", "schemas", "scripts"):
            source = ROOT / directory
            if source.is_dir():
                shutil.copytree(source, self.root / directory)

    def run_validator(self):
        result = subprocess.run(
            [sys.executable, str(self.root / "scripts/validate_content.py")],
            cwd=self.root,
            capture_output=True,
            text=True,
            check=False,
        )
        return result

    def update_json(self, relative_path, edit):
        path = self.root / relative_path
        data = json.loads(path.read_text(encoding="utf-8"))
        edit(data)
        path.write_text(json.dumps(data), encoding="utf-8")

    def assert_invalid(self, expected_error):
        result = self.run_validator()
        self.assertEqual(result.returncode, 1, result.stdout + result.stderr)
        self.assertIn(expected_error, result.stderr)

    def test_accepts_complete_day_one(self):
        result = self.run_validator()
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_rejects_duplicate_question_id_across_pools(self):
        examples = json.loads(
            (self.root / "curriculum/day-001/examples.json").read_text(encoding="utf-8")
        )
        duplicate_id = examples["questions"][0]["id"]
        self.update_json(
            "curriculum/day-001/practice.json",
            lambda data: data["guided"][0].update(id=duplicate_id),
        )
        self.assert_invalid(f"ID soal duplikat: {duplicate_id}")

    def test_rejects_duplicate_question_text_across_pools(self):
        example = json.loads(
            (self.root / "curriculum/day-001/examples.json").read_text(encoding="utf-8")
        )["questions"][0]
        self.update_json(
            "curriculum/day-001/practice.json",
            lambda data: data["guided"][0].update(question=example["question"]),
        )
        self.assert_invalid("Teks soal duplikat")

    def test_rejects_missing_lesson_reference(self):
        (self.root / "curriculum/day-001/lesson.md").unlink()
        self.assert_invalid("curriculum/day-001/lesson.md")

    def test_rejects_missing_required_config_field(self):
        self.update_json("config/exam-config.json", lambda data: data["skd"].pop("counts"))
        self.assert_invalid("config/exam-config.json.skd.counts")

    def test_rejects_invalid_lesson_status(self):
        self.update_json(
            "curriculum/day-001/metadata.json", lambda data: data.update(status="READY")
        )
        self.assert_invalid("curriculum/day-001/metadata.json.status")

    def test_rejects_unweighted_tkp_option(self):
        def remove_weight(data):
            question = next(item for item in data["diagnostic"] if item["category"] == "TKP")
            question["optionScores"].pop("A")

        self.update_json("curriculum/day-001/practice.json", remove_weight)
        self.assert_invalid("optionScores")

    def test_rejects_empty_markdown(self):
        (self.root / "curriculum/day-001/lesson.md").write_text(" \n", encoding="utf-8")
        self.assert_invalid("curriculum/day-001/lesson.md")

    def test_accepts_detailed_lesson(self):
        """Day 35-40 must be teachable, not only contain a one-line summary."""
        result = self.run_validator()
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)

    def test_rejects_detailed_lesson_without_checkpoints(self):
        lesson = self.root / "curriculum/day-035/lesson.md"
        lesson.write_text(lesson.read_text(encoding="utf-8").replace("- [ ]", "-"),
                          encoding="utf-8")
        self.assert_invalid('bagian "## Tujuan Pembelajaran"')

    def test_rejects_semantically_duplicate_detailed_question(self):
        examples = json.loads(
            (self.root / "curriculum/day-035/examples.json").read_text(encoding="utf-8")
        )
        duplicate = examples["questions"][0]["question"]
        self.update_json(
            "curriculum/day-035/practice.json",
            lambda data: data["guided"][0].update(
                question=f"Pada studi kasus pelayanan publik, {duplicate}"
            ),
        )
        self.assert_invalid("stem soal harus unik")

    def test_rejects_generic_duplicate_detailed_explanation(self):
        examples = json.loads(
            (self.root / "curriculum/day-035/examples.json").read_text(encoding="utf-8")
        )
        explanation = examples["questions"][0]["explanation"]
        self.update_json(
            "curriculum/day-035/practice.json",
            lambda data: data["guided"][0].update(explanation=explanation),
        )
        self.assert_invalid("pembahasan soal harus spesifik")

    def test_rejects_duplicate_explanation_on_day_twenty_nine(self):
        examples = json.loads(
            (self.root / "curriculum/day-029/examples.json").read_text(encoding="utf-8")
        )
        explanation = examples["questions"][0]["explanation"]
        self.update_json(
            "curriculum/day-029/practice.json",
            lambda data: data["guided"][0].update(explanation=explanation),
        )
        self.assert_invalid("pembahasan soal harus spesifik")

    def test_rejects_duplicate_explanation_on_day_seventy_one(self):
        examples = json.loads(
            (self.root / "curriculum/day-071/examples.json").read_text(encoding="utf-8")
        )
        explanation = examples["questions"][0]["explanation"]
        self.update_json(
            "curriculum/day-071/practice.json",
            lambda data: data["guided"][0].update(explanation=explanation),
        )
        self.assert_invalid("pembahasan soal harus spesifik")

    def test_rejects_missing_roadmap_day(self):
        self.update_json("curriculum/roadmap.json", lambda data: data["days"].pop())
        self.assert_invalid("curriculum/roadmap.json.days")
