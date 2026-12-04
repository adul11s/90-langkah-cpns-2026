import json
import tempfile
import unittest
from pathlib import Path

from core import reader


class ReaderIntegrationTests(unittest.TestCase):
    def test_preserves_note_on_read_and_bookmark(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            reader.post(root, "/api/reader", {"day": 2, "note": "Ulangi konversi satuan"})
            state = reader.post(root, "/api/reader", {"day": 2, "read": True, "bookmark": True})
            self.assertEqual(state["days"]["2"]["note"], "Ulangi konversi satuan")
            with self.assertRaises(ValueError):
                reader.post(root, "/api/reader", {"day": 2, "bookmark": "yes"})
            self.assertEqual(reader.get(root, "/api/reader"), state)

    def test_day_override_keeps_existing_participant_fields(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            folder = root / "data/local"
            folder.mkdir(parents=True)
            path = folder / "progress.json"
            path.write_text('{"hours": 3}')
            reader.save_day(root, 7)
            self.assertEqual(json.loads(path.read_text()), {"hours": 3, "day": 7})
