import { describe, it, expect } from "vitest";
import { parseDraft, parseAttempt } from "@/state/storage";
import type { DraftV1 } from "@/types/exam";
import type { AttemptV1 } from "@/types/attempt";

const now = "2026-12-04T00:00:00.000Z";

function tryoutDraft(overrides: Partial<Record<string, unknown>> = {}): DraftV1 {
  return {
    draftId: "tr-abc", examId: "tr-abc", day: null, mode: "mini", examType: "tryout-skd",
    examVersion: 1, questionIds: ["q1", "q2"], questions: [{ id: "q1" }, { id: "q2" }],
    answers: {}, currentQuestionId: "q1", revision: 0, startedAt: now, updatedAt: now,
    deadlineAt: now, durationSeconds: 1800, scoringConfigSnapshot: {}, seed: "s",
    tryoutId: "tr-abc", tryoutLevel: 3, setId: "tryout-skd-l3-s01",
    questionOrder: ["q1", "q2"],
    ...overrides,
  } as unknown as DraftV1;
}

function tryoutAttempt(overrides: Partial<Record<string, unknown>> = {}): AttemptV1 {
  return {
    attemptId: "tr-abc", examId: "tryout-skd-l3-s01", examVersion: 1, day: null,
    examType: "tryout-skd", examMode: "mini", attemptNumber: 1,
    startedAt: now, completedAt: now, durationSeconds: 60, submissionReason: "manual",
    contentStatus: "VALIDATED", reviewStatus: "PENDING", answers: [], scoringConfigSnapshot: {},
    categoryScores: {},
    summary: { totalPoints: 0, maximumPoints: 0, objective: { correct: 0, wrong: 0, blank: 0 }, tkpPoints: 0, thresholdStatus: "UNVERIFIED" },
    tryoutId: "tr-abc", tryoutLevel: 3, setId: "tryout-skd-l3-s01", questionOrder: ["q1", "q2"],
    ...overrides,
  } as unknown as AttemptV1;
}

describe("kontrak data tryout (Task 1)", () => {
  it("parseDraft menerima tryout draft lengkap (day null + field tryout)", () => {
    const draft = tryoutDraft();
    expect(parseDraft(draft)).toEqual(draft);
  });

  it("parseDraft menolak tryout draft tanpa tryoutId/setId/questionOrder", () => {
    expect(parseDraft(tryoutDraft({ tryoutId: undefined }))).toBeNull();
    expect(parseDraft(tryoutDraft({ setId: undefined }))).toBeNull();
    expect(parseDraft(tryoutDraft({ questionOrder: [] }))).toBeNull();
  });

  it("parseDraft menolak tryoutLevel di luar 1–5 dan mode bukan mini/real saat day null", () => {
    expect(parseDraft(tryoutDraft({ tryoutLevel: 6 }))).toBeNull();
    expect(parseDraft(tryoutDraft({ tryoutLevel: 0 }))).toBeNull();
    expect(parseDraft(tryoutDraft({ mode: "guided" }))).toBeNull();
  });

  it("parser tetap menerima record harian lama (regression)", () => {
    const dailyDraft: DraftV1 = {
      draftId: "d1", examId: "day-001-guided", day: 1, mode: "guided", examType: "practice",
      examVersion: 1, questionIds: ["q1"], questions: [], answers: {}, currentQuestionId: "q1",
      revision: 1, startedAt: now, updatedAt: now, deadlineAt: null, durationSeconds: null,
      scoringConfigSnapshot: {}, seed: "s",
    };
    expect(parseDraft(dailyDraft)).toEqual(dailyDraft);

    const dailyAttempt: AttemptV1 = {
      attemptId: "a1", examId: "day-001-diagnostic", examVersion: 1, day: 1,
      examType: "practice", examMode: "diagnostic", attemptNumber: 1,
      startedAt: now, completedAt: now, durationSeconds: 60, submissionReason: "manual",
      contentStatus: "VALIDATED", reviewStatus: "PENDING", answers: [], scoringConfigSnapshot: {},
      categoryScores: {},
      summary: { totalPoints: 0, maximumPoints: 0, objective: { correct: 0, wrong: 0, blank: 0 }, tkpPoints: 0, thresholdStatus: "UNVERIFIED" },
    };
    expect(parseAttempt(dailyAttempt)).toEqual(dailyAttempt);
  });

  it("parseAttempt menerima tryout attempt", () => {
    const attempt = tryoutAttempt();
    expect(parseAttempt(attempt)).toEqual(attempt);
  });

  it("parseAttempt menolak tryout attempt tanpa setId atau tryoutLevel invalid", () => {
    expect(parseAttempt(tryoutAttempt({ setId: undefined }))).toBeNull();
    expect(parseAttempt(tryoutAttempt({ tryoutLevel: 7 }))).toBeNull();
    expect(parseAttempt(tryoutAttempt({ examMode: "guided" }))).toBeNull();
  });
});
