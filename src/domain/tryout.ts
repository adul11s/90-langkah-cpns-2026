/**
 * Domain tryout SKD (spec docs/superpowers/specs/2026-12-04-tryout-design.md).
 * Set canonical, selector berbasis blueprint, draft mini/real, dan finish attempt.
 * Murni — tidak menyentuh storage; runner UI memakai adapter persistence yang ada.
 */
import type { TryoutLevel, TryoutManifest, TryoutSet, TryoutQuestion } from "@/content/types";
import type { DraftV1 } from "@/types/exam";
import type { AttemptV1 } from "@/types/attempt";
import { makeRng, shuffled } from "@/domain/randomization";
import { deadlineAt } from "@/domain/deadline";
import { scoreQuestions, type AnswerSnapshot, type ExamConfig } from "@/domain/scoring";

export type TryoutMode = "mini" | "real";

export const TRYOUT_BLUEPRINT_REAL = { TWK: 30, TIU: 35, TKP: 45 } as const;
export const TRYOUT_BLUEPRINT_MINI = { TWK: 10, TIU: 10, TKP: 10 } as const;
export const TRYOUT_DURATION_SECONDS: Record<TryoutMode, number> = { mini: 30 * 60, real: 100 * 60 };

const CATEGORIES = ["TWK", "TIU", "TKP"] as const;
type Category = (typeof CATEGORIES)[number];

/** Ambil manifest tryout dari konten statis; null bila belum tersedia. */
export async function loadTryoutManifest(): Promise<TryoutManifest | null> {
  try {
    const res = await fetch("/content/tryouts/manifest.json", { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as TryoutManifest;
  } catch {
    return null;
  }
}

/** Katalog peserta: hanya set VALIDATED. */
export function catalogSets(manifest: TryoutManifest): TryoutManifest["sets"] {
  return manifest.sets.filter((entry) => entry.status === "VALIDATED");
}

/**
 * Gate 1–5 spec untuk satu set: blueprint, ID unik, teks unik, kunci/bobot,
 * pembahasan, dan hanya soal VALIDATED pada set VALIDATED.
 */
export function validateTryoutSet(set: TryoutSet): string[] {
  const errors: string[] = [];
  const blueprint = set.blueprint;
  const counts: Record<Category, number> = { TWK: 0, TIU: 0, TKP: 0 };
  const ids = new Set<string>();
  const texts = new Set<string>();

  for (const question of set.questions) {
    counts[question.category as Category] = (counts[question.category as Category] ?? 0) + 1;
    if (ids.has(question.id)) errors.push(`ID soal duplikat: ${question.id}`);
    ids.add(question.id);
    const fingerprint = question.question.trim().toLowerCase();
    if (texts.has(fingerprint)) errors.push(`Teks soal duplikat: ${question.id}`);
    texts.add(fingerprint);

    const options = question.options.map((o) => o.id);
    if (new Set(options).size !== options.length || options.length < 2) {
      errors.push(`Opsi tidak valid pada ${question.id}`);
    }
    if (question.category === "TKP") {
      const scores = question.optionScores;
      if (
        scores === undefined ||
        Object.keys(scores).length !== options.length ||
        !options.every((id) => id in scores) ||
        !Object.values(scores).every((w) => Number.isInteger(w) && w >= 1 && w <= 5)
      ) {
        errors.push(`Bobot TKP tidak valid pada ${question.id}`);
      }
    } else if (question.correctOptionId === undefined || !options.includes(question.correctOptionId)) {
      errors.push(`Kunci jawaban tidak valid pada ${question.id}`);
    }
    if (typeof question.explanation !== "string" || question.explanation.trim() === "") {
      errors.push(`Pembahasan kosong pada ${question.id}`);
    }
    if (!Number.isInteger(question.difficulty) || question.difficulty < 1 || question.difficulty > 5) {
      errors.push(`Difficulty tidak valid pada ${question.id}`);
    }
    if (set.status === "VALIDATED" && question.status !== "VALIDATED") {
      errors.push(`Soal ${question.id} bukan VALIDATED pada set VALIDATED`);
    }
  }

  for (const category of CATEGORIES) {
    if (counts[category] !== blueprint[category]) {
      errors.push(`Blueprint dilanggar: ${category} ${counts[category]} != ${blueprint[category]}`);
    }
  }
  if (set.questionCount !== set.questions.length) {
    errors.push(`questionCount tidak konsisten (${set.questionCount} != ${set.questions.length})`);
  }
  return errors;
}

/** Pilih setId dari katalog VALIDATED; deterministik terhadap seed. */
export function pickSetId(
  manifest: TryoutManifest,
  _mode: TryoutMode,
  level: TryoutLevel | "any",
  seed: string,
): string {
  const sets = catalogSets(manifest);
  if (sets.length === 0) {
    throw new Error("Tidak ada set tryout VALIDATED.");
  }
  const filtered = level === "any" ? sets : sets.filter((entry) => entry.level === level);
  const pool = filtered.length > 0 ? filtered : sets;
  const rng = makeRng(seed);
  const index = Math.floor(rng() * pool.length) % pool.length;
  return pool[index].setId;
}

/** Snapshot konfigurasi scoring yang dipakai draft/attempt tryout. */
function scoringConfig(set: TryoutSet): Record<string, unknown> {
  return {
    schemaVersion: "1.0",
    status: "UNVERIFIED",
    contentStatus: set.status,
    setId: set.setId,
    skd: {
      counts: { ...TRYOUT_BLUEPRINT_REAL },
      objectivePoints: { correct: 5, wrong: 0, blank: 0 },
      tkpPoints: { minimum: 1, maximum: 5, blank: 0 },
      thresholds: { TWK: 65, TIU: 80, TKP: 166 },
    },
  };
}

/**
 * Buat draft tryout. Real memakai seluruh 110 soal; mini mengambil tepat
 * 10/10/10 dari set yang sama dengan seed turunan. Urutan diacak dengan seed.
 */
export function startTryoutDraft(
  set: TryoutSet,
  mode: TryoutMode,
  seed: string,
  now: string,
  tryoutId: string,
): DraftV1 {
  if (set.status !== "VALIDATED") {
    throw new Error("Set tryout belum VALIDATED.");
  }
  const errors = validateTryoutSet(set);
  if (errors.length > 0) {
    throw new Error(`Set tidak memenuhi gate: ${errors[0]}`);
  }

  let questions: TryoutQuestion[];
  if (mode === "real") {
    questions = randomizeQuestionsPreservingSet(set.questions, seed);
  } else {
    const rng = makeRng(`${seed}:mini`);
    questions = [];
    for (const category of CATEGORIES) {
      const pool = shuffled(set.questions.filter((q) => q.category === category), rng);
      questions.push(...pool.slice(0, TRYOUT_BLUEPRINT_MINI[category]));
    }
    questions = shuffled(questions, rng);
  }

  const durationSeconds = TRYOUT_DURATION_SECONDS[mode];
  return {
    draftId: tryoutId,
    examId: tryoutId,
    day: null,
    mode,
    examType: "tryout-skd",
    examVersion: set.version,
    questionIds: questions.map((q) => q.id),
    questions,
    answers: {},
    currentQuestionId: questions[0].id,
    revision: 0,
    startedAt: now,
    updatedAt: now,
    deadlineAt: deadlineAt(now, durationSeconds).toISOString(),
    durationSeconds,
    scoringConfigSnapshot: scoringConfig(set),
    seed,
    tryoutId,
    tryoutLevel: set.level,
    setId: set.setId,
    questionOrder: questions.map((q) => q.id),
  };
}

function randomizeQuestionsPreservingSet(pool: TryoutQuestion[], seed: string): TryoutQuestion[] {
  const ids = new Set(pool.map((q) => q.id));
  if (ids.size !== pool.length) throw new Error("Duplicate question IDs");
  const rng = makeRng(seed);
  return shuffled(pool, rng);
}

/** Soal publik runner: tanpa kunci/bobot/pembahasan sebelum submit. */
export function tryoutPublicQuestions(draft: DraftV1): Array<Record<string, unknown>> {
  const keys = ["id", "version", "category", "subcategory", "topic", "competencyId", "question", "estimatedTimeSeconds"];
  return draft.questions.map((question) => {
    const source = question as unknown as Record<string, unknown>;
    const pub: Record<string, unknown> = {};
    for (const key of keys) {
      if (key in source) pub[key] = source[key];
    }
    pub.options = question.options.map((option) => ({ id: option.id, text: option.text }));
    return pub;
  });
}

/**
 * Finalisasi attempt tryout (port perilaku finishAttempt). Draft tidak dimutasi;
 * attempt immutable ditangani adapter (ID sama tidak pernah ditimpa).
 */
export function finishTryoutAttempt(draft: DraftV1, now: string, attempts: AttemptV1[]): AttemptV1 {
  const expired =
    draft.deadlineAt !== null && draft.deadlineAt !== undefined &&
    new Date(now).getTime() >= new Date(draft.deadlineAt).getTime();
  const completedAt = expired ? (draft.deadlineAt as string) : now;
  const answers: AnswerSnapshot[] = draft.questions.map((question) => {
    const answer = draft.answers[question.id] ?? {};
    return {
      ...question,
      questionId: question.id,
      questionVersion: question.version,
      optionOrder: question.options.map((option) => option.id),
      selectedOptionId: null,
      timeSpentSeconds: 0,
      ...answer,
    } as AnswerSnapshot;
  });
  const result = scoreQuestions(answers, draft.scoringConfigSnapshot as unknown as ExamConfig, "tryout-skd");
  const attemptNumber =
    attempts.filter((a) => a.setId === draft.setId && a.examMode === draft.mode).reduce(
      (max, a) => Math.max(max, a.attemptNumber),
      0,
    ) + 1;
  const contentStatus = String(
    (draft.scoringConfigSnapshot as { contentStatus?: string }).contentStatus ?? "VALIDATED",
  );
  return {
    attemptId: draft.draftId,
    examId: draft.setId ?? draft.examId,
    examVersion: draft.examVersion,
    day: null,
    examType: "tryout-skd",
    examMode: draft.mode,
    attemptNumber,
    startedAt: draft.startedAt,
    completedAt,
    durationSeconds: Math.max(0, Math.floor((new Date(completedAt).getTime() - new Date(draft.startedAt).getTime()) / 1000)),
    submissionReason: expired ? "timeout" : "manual",
    contentStatus,
    reviewStatus: "PENDING",
    answers: result.answers,
    scoringConfigSnapshot: result.scoringConfigSnapshot,
    categoryScores: result.categoryScores,
    summary: result.summary,
    tryoutId: draft.tryoutId,
    tryoutLevel: draft.tryoutLevel,
    setId: draft.setId,
    questionOrder: draft.questionIds,
  };
}
