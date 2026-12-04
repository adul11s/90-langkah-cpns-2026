import type { ScoreResult } from "@/domain/scoring";

/** Attempt final — mempertahankan kontrak data lama (immutable). */
export type AttemptV1 = {
  attemptId: string;
  examId: string;
  examVersion: number;
  /** Hari belajar 1–90; `null` untuk tryout lintas-hari. */
  day: number | null;
  examType: string;
  examMode: string;
  attemptNumber: number;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  submissionReason: "timeout" | "manual";
  contentStatus: string;
  reviewStatus: "PENDING" | "DONE";
  /** Snapshot soal + jawaban pada waktu submit (immutable). */
  answers: Array<Record<string, unknown>>;
  scoringConfigSnapshot: Record<string, unknown>;
  categoryScores: ScoreResult["categoryScores"];
  summary: ScoreResult["summary"];
  /** Field tryout (spec 2026-12-04-tryout-design.md). */
  tryoutId?: string;
  tryoutLevel?: 1 | 2 | 3 | 4 | 5;
  setId?: string;
  questionOrder?: string[];
};
