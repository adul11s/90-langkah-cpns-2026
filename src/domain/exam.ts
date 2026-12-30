/**
 * Port inti core/exam.py + core/exam_pools.py untuk arsitektur client-side.
 * Draft dan attempt disimpan lokal (localStorage atau route filesystem).
 * Kunci jawaban tidak pernah diberikan ke UI latihan sebelum submit
 * (draftToPublic), meski bundle statis memuatnya (lihat ADR DECISIONS).
 */
import type { DayContentBundle, FigureCell, PracticeQuestion, QuestionOption } from "@/content/types";
import type { DraftV1 } from "@/types/exam";
import type { AttemptV1 } from "@/types/attempt";
import { randomizeQuestions } from "@/domain/randomization";
import { deadlineAt } from "@/domain/deadline";
import { scoreQuestions, type ExamConfig, type AnswerSnapshot } from "@/domain/scoring";

export type PracticeMode = "guided" | "independent" | "diagnostic";
export const PRACTICE_MODES: PracticeMode[] = ["guided", "independent", "diagnostic"];
export const MODE_DURATION_SECONDS: Record<PracticeMode, number | null> = {
  guided: null,
  independent: null,
  diagnostic: 30 * 60,
};

export type DayBundleLike = Pick<DayContentBundle, "id" | "day" | "practice" | "scoringConfig" | "metadata">;

export function examIdFor(day: number, mode: string): string {
  return `day-${String(day).padStart(3, "0")}-${mode}`;
}

function poolFor(bundle: DayBundleLike, mode: PracticeMode): PracticeQuestion[] {
  const pool = bundle.practice[mode] ?? [];
  const ids = new Set(pool.map((q) => q.id));
  if (pool.length === 0) {
    throw new Error(`Paket soal ${mode} hari ${bundle.day} kosong.`);
  }
  if (ids.size !== pool.length) {
    throw new Error("Duplicate question IDs");
  }
  return pool;
}

export function startDraft(
  bundle: DayBundleLike,
  mode: PracticeMode,
  now: string,
  seed: string,
  attemptId?: string,
): DraftV1 {
  const pool = poolFor(bundle, mode);
  const questions = randomizeQuestions(pool, seed);
  const durationSeconds = MODE_DURATION_SECONDS[mode];
  const draftId = attemptId ?? seed;
  return {
    draftId,
    examId: examIdFor(bundle.day, mode),
    day: bundle.day,
    mode,
    examType: "practice",
    examVersion: bundle.metadata?.version ?? 1,
    questionIds: questions.map((q) => q.id),
    questions,
    answers: {},
    currentQuestionId: questions[0].id,
    revision: 0,
    startedAt: now,
    updatedAt: now,
    deadlineAt: durationSeconds === null ? null : deadlineAt(now, durationSeconds).toISOString(),
    durationSeconds,
    scoringConfigSnapshot: bundle.scoringConfig as unknown as Record<string, unknown>,
    seed,
  };
}

export type SavePayload = {
  questionId: string;
  selectedOptionId?: string | null;
  flagged?: boolean;
  confidence?: number;
  userReasoning?: string;
  timeSpentSeconds?: number;
  currentQuestionId?: string;
  revision?: number;
  now: string;
};

function questionById(draft: DraftV1, id: string): PracticeQuestion {
  const question = draft.questions.find((q) => q.id === id);
  if (question === undefined) {
    throw new Error("Unknown question ID");
  }
  return question;
}

/** Port exam.py _update: validasi payload, mutasi jawaban, revision++. */
export function saveDraftAnswer(draft: DraftV1, payload: SavePayload): DraftV1 {
  if (payload.revision !== undefined && payload.revision !== draft.revision) {
    throw new Error("Draft revision changed");
  }
  const question = questionById(draft, payload.questionId);
  if (
    payload.selectedOptionId !== undefined &&
    payload.selectedOptionId !== null &&
    !question.options.some((option) => option.id === payload.selectedOptionId)
  ) {
    throw new Error("Unknown option ID");
  }
  if (payload.confidence !== undefined && payload.confidence !== null) {
    if (!Number.isInteger(payload.confidence) || payload.confidence < 1 || payload.confidence > 5) {
      throw new Error("Invalid confidence");
    }
  }
  if (payload.userReasoning !== undefined && (typeof payload.userReasoning !== "string" || payload.userReasoning.length > 1000)) {
    throw new Error("Invalid reasoning");
  }
  if (payload.timeSpentSeconds !== undefined) {
    if (!Number.isInteger(payload.timeSpentSeconds) || payload.timeSpentSeconds < 0) {
      throw new Error("Invalid time spent");
    }
  }
  const previous = draft.answers[payload.questionId] ?? {};
  const answers: DraftV1["answers"] = {
    ...draft.answers,
    [payload.questionId]: { ...previous },
  };
  const entry = answers[payload.questionId];
  if ("selectedOptionId" in payload) entry.selectedOptionId = payload.selectedOptionId ?? null;
  if ("flagged" in payload) entry.flagged = payload.flagged;
  if ("confidence" in payload) entry.confidence = payload.confidence;
  if ("userReasoning" in payload) entry.userReasoning = payload.userReasoning;
  if ("timeSpentSeconds" in payload) {
    const other = Object.entries(draft.answers)
      .filter(([qid]) => qid !== payload.questionId)
      .reduce((sum, [, a]) => sum + (a.timeSpentSeconds ?? 0), 0);
    const elapsed = Math.max(
      0,
      Math.floor((new Date(payload.now).getTime() - new Date(draft.startedAt).getTime()) / 1000),
    );
    entry.timeSpentSeconds = Math.max(
      previous.timeSpentSeconds ?? 0,
      Math.min(payload.timeSpentSeconds as number, elapsed - other),
    );
  }
  const current = payload.currentQuestionId ?? payload.questionId;
  if (!draft.questionIds.includes(current)) {
    throw new Error("Unknown current question ID");
  }
  return {
    ...draft,
    answers,
    currentQuestionId: current,
    revision: draft.revision + 1,
    updatedAt: payload.now,
  };
}

export function isExpired(draft: DraftV1, now: string): boolean {
  if (draft.deadlineAt === null || draft.deadlineAt === undefined) return false;
  return new Date(now).getTime() >= new Date(draft.deadlineAt).getTime();
}

/** Port exam.py _finish: snapshot jawaban → scoring → attempt final. */
export function finishAttempt(draft: DraftV1, now: string, attemptNumber: number): AttemptV1 {
  const expired = isExpired(draft, now);
  const completedAt = expired ? (draft.deadlineAt as string) : now;
  const started = new Date(draft.startedAt);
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
  const result = scoreQuestions(
    answers,
    draft.scoringConfigSnapshot as unknown as ExamConfig,
    draft.examType,
  );
  return {
    attemptId: draft.draftId,
    examId: draft.examId,
    examVersion: draft.examVersion,
    day: draft.day,
    examType: draft.examType,
    examMode: draft.mode,
    attemptNumber,
    startedAt: draft.startedAt,
    completedAt,
    durationSeconds: Math.max(0, Math.floor((new Date(completedAt).getTime() - started.getTime()) / 1000)),
    submissionReason: expired ? "timeout" : "manual",
    contentStatus: draft.examVersion >= 1 ? "VALIDATED" : "DRAFT",
    reviewStatus: "PENDING",
    answers: result.answers,
    scoringConfigSnapshot: result.scoringConfigSnapshot,
    categoryScores: result.categoryScores,
    summary: result.summary,
  };
}

/** Soal publik untuk UI sebelum submit — tanpa kunci jawaban/pembahasan. */
type PublicQuestion = {
  id: string;
  version?: number;
  category?: string;
  subcategory?: string;
  topic?: string;
  competencyId?: string;
  question?: string;
  estimatedTimeSeconds?: number;
  status?: string;
  options: Array<{ id: string; text: string; figure?: FigureCell }>;
  media?: unknown[];
  hints?: string[];
  correctOptionId?: never;
  optionScores?: never;
  explanation?: never;
  solutionSteps?: never;
};

/** Opsi tanpa bobot atau kunci; gambar figural tetap disertakan. */
export function publicOption(option: QuestionOption): QuestionOption {
  return { id: option.id, text: option.text, ...(option.figure ? { figure: option.figure } : {}) };
}

export function draftToPublic(draft: DraftV1): {
  draft: DraftV1;
  questions: PublicQuestion[];
} {
  const publicKeys = ["id", "version", "category", "subcategory", "topic", "competencyId", "question", "estimatedTimeSeconds", "status", "media"];
  const questions = draft.questions.map((question) => {
    const pub: PublicQuestion = { options: [], id: "" };
    const source = question as unknown as Record<string, unknown>;
    const output = pub as unknown as Record<string, unknown>;
    for (const key of publicKeys) {
      if (key in source) output[key] = source[key];
    }
    pub.options = question.options.map(publicOption);
    if (draft.mode === "guided") {
      pub.hints = (question as { hints?: string[] }).hints ?? [];
    }
    return pub;
  });
  return { draft, questions };
}

/** Next attempt number: jumlah attempt (day, mode) yang tersimpan + 1. */
export function nextAttemptNumber(attempts: AttemptV1[], day: number, mode: string): number {
  const relevant = attempts.filter((a) => a.day === day && a.examMode === mode);
  const maxNumber = relevant.reduce((max, a) => Math.max(max, a.attemptNumber), 0);
  return maxNumber + 1;
}
