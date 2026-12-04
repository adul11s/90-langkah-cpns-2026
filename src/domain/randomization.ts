/**
 * Port core/randomization.py — pemilihan dan pengacakan soal dengan seed.
 *
 * Ruling: JS tidak punya Mersenne Twister stdlib seperti Python `random.Random`,
 * sehingga URUTAN hasil seed yang sama bisa berbeda dari Python. Kontrak yang
 * dijaga: seed yang sama → urutan sama (reproducible dalam aplikasi Next.js),
 * seed tersimpan pada draft/attempt. Paritas urutan Python tidak diwajibkan.
 */

export type PoolQuestion = {
  id: string;
  category: string;
  options: Array<{ id: string; text: string }>;
  shuffleOptions?: boolean;
  [key: string]: unknown;
};

/** mulberry32 — PRNG deterministik berbasis seed string (hash FNV-1a). */
export function makeRng(seed: string | number): () => number {
  let h = 0x811c9dc5;
  const text = String(seed);
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  let a = h >>> 0;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Fisher–Yates shuffle dengan rng eksternal; tidak memutasi input. */
export function shuffled<T>(items: T[], rng: () => number): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function randomizeQuestions<T extends PoolQuestion>(pool: T[], seed: string | number): T[] {
  const ids = new Set(pool.map((q) => q.id));
  if (ids.size !== pool.length) {
    throw new Error("Duplicate question IDs");
  }
  const rng = makeRng(seed);
  const questions: T[] = JSON.parse(JSON.stringify(pool));
  const ordered = shuffled(questions, rng);
  for (const question of ordered) {
    if (question.shuffleOptions === true) {
      question.options = shuffled(question.options, rng);
    }
  }
  return ordered;
}
