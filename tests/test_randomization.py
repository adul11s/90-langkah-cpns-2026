import unittest

from core.randomization import randomize_questions


class RandomizationTests(unittest.TestCase):
    def test_stable_ids_reproducibility_and_order_dependency(self):
        pool = [{"id": str(i), "options": [{"id": "A"}, {"id": "B"}],
                 "correctOptionId": "A", "shuffleOptions": i != 0} for i in range(12)]
        ordered = randomize_questions(pool, 123)
        self.assertEqual(ordered, randomize_questions(pool, 123))
        self.assertEqual({q["id"] for q in ordered}, {q["id"] for q in pool})
        self.assertEqual(next(q for q in ordered if q["id"] == "0"), pool[0])
        self.assertTrue(all(q["correctOptionId"] == "A" for q in ordered))
        with self.assertRaises(ValueError):
            randomize_questions([pool[0], pool[0]], 123)
