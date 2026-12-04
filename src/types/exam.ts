/** Draft latihan aktif — tidak berisi hasil final agar tidak dihitung ganda. */
import type { PracticeQuestion } from "@/content/types";

export type DraftV1 = {
  draftId: string;
  examId: string;
  /** Hari belajar 1–90; `null` untuk tryout lintas-hari (wajib dengan field tryout). */
  day: number | null;
  mode: string;
  examType: string;
  examVersion: number;
  questionIds: string[];
  questions: PracticeQuestion[];
  answers: Record<string, { selectedOptionId?: string | null; flagged?: boolean; confidence?: number; userReasoning?: string; timeSpentSeconds?: number }>;
  currentQuestionId: string;
  revision: number;
  startedAt: string;
  updatedAt: string;
  deadlineAt?: string | null;
  durationSeconds?: number | null;
  scoringConfigSnapshot: Record<string, unknown>;
  seed: string;
  expiresAt?: string;
  /** Field tryout (spec 2026-12-04-tryout-design.md). */
  tryoutId?: string;
  tryoutLevel?: 1 | 2 | 3 | 4 | 5;
  setId?: string;
  questionOrder?: string[];
};
