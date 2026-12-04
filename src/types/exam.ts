/** Draft latihan aktif — tidak berisi hasil final agar tidak dihitung ganda. */
export type DraftV1 = {
  draftId: string;
  examId: string;
  day: number;
  mode: string;
  examType: string;
  examVersion: number;
  questionIds: string[];
  questions: Array<Record<string, unknown>>;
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
};
