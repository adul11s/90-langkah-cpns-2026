import type { ScoreResult } from "@/domain/scoring";

/** Attempt final — mempertahankan kontrak data lama (immutable). */
export type AttemptV1 = {
  attemptId: string;
  examId: string;
  examVersion: number;
  day: number;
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
};
