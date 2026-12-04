import { describe, it, expect } from "vitest";
import { initialState, reducer, type AppStatePlus } from "@/state/reducer";
import { dashboardSummary } from "@/state/selectors";
import { loadRoadmap, loadContentIndex } from "@/content/loader";
import type { ProfileV1 } from "@/types/profile";
import type { AttemptV1 } from "@/types/attempt";

const now = "2026-12-04T00:00:00.000Z";
const roadmap = loadRoadmap();
const index = loadContentIndex();

const profile: ProfileV1 = {
  schemaVersion: 1, profileId: "p1", username: "Budi", targetScore: 500,
  targetMinistry: "Kemenkeu", createdAt: now, updatedAt: now,
};

const attempt = (id: string, day: number, total: number, max: number): AttemptV1 => ({
  attemptId: id, examId: `day-00${day}-diagnostic`, examVersion: 1, day,
  examType: "practice", examMode: "diagnostic", attemptNumber: 1,
  startedAt: now, completedAt: now, durationSeconds: 60, submissionReason: "manual",
  contentStatus: "VALIDATED", reviewStatus: "PENDING", answers: [], scoringConfigSnapshot: {},
  categoryScores: {},
  summary: { totalPoints: total, maximumPoints: max, objective: { correct: 0, wrong: 0, blank: 0 }, tkpPoints: 0, thresholdStatus: "UNVERIFIED" },
});

describe("reducer: siklus state", () => {
  it("SET_PROFILE membuat progress kosong bila belum ada", () => {
    const next = reducer(initialState(), { type: "SET_PROFILE", profile, now });
    expect(next.profile).toEqual(profile);
    expect(next.progress?.currentDay).toBe(1);
    expect(next.progress?.schemaVersion).toBe(1);
  });

  it("MARK_DAY_COMPLETED idempotent di reducer (ADD dua kali tidak duplikat attempt)", () => {
    let state: AppStatePlus = initialState();
    state = reducer(state, { type: "SET_PROFILE", profile, now });
    state = reducer(state, { type: "MARK_DAY_COMPLETED", day: 2, now });
    state = reducer(state, { type: "MARK_DAY_COMPLETED", day: 2, now });
    expect(state.progress?.completedDays).toEqual([2]);
    state = reducer(state, { type: "ADD_ATTEMPT", attempt: attempt("a1", 2, 10, 20) });
    state = reducer(state, { type: "ADD_ATTEMPT", attempt: attempt("a1", 2, 10, 20) });
    expect(state.attempts.length).toBe(1);
  });

  it("UPSERT_DRAFT mengganti draft examId sama, DELETE_DRAFT menghapus", () => {
    const draft = (examId: string, rev: number) => ({
      draftId: "d1", examId, day: 1, mode: "guided", examType: "practice", examVersion: 1,
      questionIds: ["q1"], questions: [], answers: {}, currentQuestionId: "q1", revision: rev,
      startedAt: now, updatedAt: now, deadlineAt: null, durationSeconds: null,
      scoringConfigSnapshot: {}, seed: "s",
    });
    let state = initialState();
    state = reducer(state, { type: "UPSERT_DRAFT", draft: draft("day-001-guided", 1) });
    state = reducer(state, { type: "UPSERT_DRAFT", draft: draft("day-001-guided", 2) });
    expect(state.drafts.length).toBe(1);
    expect(state.drafts[0].revision).toBe(2);
    state = reducer(state, { type: "DELETE_DRAFT", examId: "day-001-guided" });
    expect(state.drafts.length).toBe(0);
  });

  it("RESET mengembalikan state bersih", () => {
    let state = initialState();
    state = reducer(state, { type: "SET_PROFILE", profile, now });
    state = reducer(state, { type: "RESET" });
    expect(state.profile).toBeNull();
    expect(state.hydrated).toBe(true);
  });
});

describe("selectors: dashboardSummary dari state nyata", () => {
  it("empty state sebelum profil", () => {
    const summary = dashboardSummary(initialState(), roadmap, index);
    expect(summary.hasProfile).toBe(false);
    expect(summary.percentComplete).toBe(0);
  });

  it("menghitung persen, fase aktif, attempt terakhir dan terbaik", () => {
    let state = initialState();
    state = reducer(state, { type: "SET_PROFILE", profile, now });
    for (const day of [1, 2, 3]) {
      state = reducer(state, { type: "MARK_DAY_COMPLETED", day, now });
    }
    state = reducer(state, { type: "ADD_ATTEMPT", attempt: attempt("a1", 1, 50, 100) });
    state = reducer(state, { type: "ADD_ATTEMPT", attempt: attempt("a2", 2, 80, 100) });
    const summary = dashboardSummary(state, roadmap, index);
    expect(summary.percentComplete).toBe(3);
    expect(summary.currentDay).toBe(4);
    expect(summary.activePhase?.name).toBe("Fundamental");
    expect(summary.lastAttempt.attemptId).toBe("a2");
    expect(summary.bestAttemptPercent).toBe(80);
    expect(summary.nextTitle).toBeTruthy();
  });
});
