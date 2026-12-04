import { describe, it, expect, beforeEach } from "vitest";
import { validateOnboarding } from "@/lib/validation";
import { parseProfile, parseProgress, parseAttempts, parseDrafts } from "@/state/storage";
import { BrowserStorageAdapter, SNAPSHOT_KEY } from "@/state/browser-adapter";
import type { ProfileV1 } from "@/types/profile";
import type { ProgressV1 } from "@/types/progress";
import type { AttemptV1 } from "@/types/attempt";
import type { DraftV1 } from "@/types/exam";

describe("lib/validation: onboarding", () => {
  it("menerima profil valid dan memangkas whitespace", () => {
    const result = validateOnboarding({ username: "  Budi  ", targetScore: " 550 ", targetMinistry: " Kemenkeu ", targetPosition: "" });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.username).toBe("Budi");
      expect(result.value.targetScore).toBe(550);
      expect(result.value.targetMinistry).toBe("Kemenkeu");
      expect(result.value.targetPosition).toBeUndefined();
    }
  });

  it("menolak username terpendek/terpanjang, target di luar 0–550, kementerian invalid", () => {
    expect(validateOnboarding({ username: "a", targetScore: 100, targetMinistry: "x" }).ok).toBe(false);
    expect(validateOnboarding({ username: "x".repeat(41), targetScore: 100, targetMinistry: "x" }).ok).toBe(false);
    expect(validateOnboarding({ username: "budi", targetScore: 551, targetMinistry: "x" }).ok).toBe(false);
    expect(validateOnboarding({ username: "budi", targetScore: -1, targetMinistry: "x" }).ok).toBe(false);
    expect(validateOnboarding({ username: "budi", targetScore: 100, targetMinistry: "ab".repeat(61) }).ok).toBe(false);
    expect(validateOnboarding({ username: "budi", targetScore: "abc", targetMinistry: "x" }).ok).toBe(false);
  });
});

const now = "2026-12-04T00:00:00.000Z";
const profile: ProfileV1 = {
  schemaVersion: 1, profileId: "p1", username: "Budi", targetScore: 550,
  targetMinistry: "Kemenkeu", createdAt: now, updatedAt: now,
};
const progress: ProgressV1 = {
  schemaVersion: 1, currentDay: 1, completedDays: [1], lessonStates: { "1": { status: "COMPLETED", completedAt: now } },
  updatedAt: now,
};
const attempt: AttemptV1 = {
  attemptId: "a1", examId: "day-001-diagnostic", examVersion: 1, day: 1, examType: "practice",
  examMode: "diagnostic", attemptNumber: 1, startedAt: now, completedAt: now, durationSeconds: 100,
  submissionReason: "manual", contentStatus: "VALIDATED", reviewStatus: "PENDING",
  answers: [], scoringConfigSnapshot: {}, categoryScores: {},
  summary: { totalPoints: 0, maximumPoints: 0, objective: { correct: 0, wrong: 0, blank: 0 }, tkpPoints: 0, thresholdStatus: "UNVERIFIED" },
};
const draft: DraftV1 = {
  draftId: "d1", examId: "day-001-guided", day: 1, mode: "guided", examType: "practice", examVersion: 1,
  questionIds: ["q1"], questions: [], answers: {}, currentQuestionId: "q1", revision: 1,
  startedAt: now, updatedAt: now, deadlineAt: null, durationSeconds: null,
  scoringConfigSnapshot: {}, seed: "s",
};

describe("state/storage: parser tahan record rusak", () => {
  it("profile valid lolos; schemaVersion salah ditolak", () => {
    expect(parseProfile(profile)).toEqual(profile);
    expect(parseProfile({ ...profile, schemaVersion: 2 })).toBeNull();
    expect(parseProfile({ ...profile, targetScore: 900 })).toBeNull();
  });

  it("progress/attempts/drafts valid lolos", () => {
    expect(parseProgress(progress)).toEqual(progress);
    expect(parseAttempts([attempt])).toEqual([attempt]);
    expect(parseDrafts([draft])).toEqual([draft]);
  });

  it("record rusak diabaikan dari daftar (bukan merusak aplikasi)", () => {
    expect(parseAttempts([attempt, { nope: true }, null])).toEqual([attempt]);
    expect(parseDrafts([draft, "garbage"])).toEqual([draft]);
    expect(parseProgress({ schemaVersion: 9 })).toBeNull();
  });
});

class FakeStorage implements Storage {
  private map = new Map<string, string>();
  get length() { return this.map.size; }
  clear() { this.map.clear(); }
  getItem(k: string) { return this.map.get(k) ?? null; }
  key(i: number) { return [...this.map.keys()][i] ?? null; }
  removeItem(k: string) { this.map.delete(k); }
  setItem(k: string, v: string) { this.map.set(k, String(v)); }
}

describe("state/browser-adapter: localStorage adapter", () => {
  let storage: FakeStorage;
  let adapter: BrowserStorageAdapter;

  beforeEach(() => {
    storage = new FakeStorage();
    adapter = new BrowserStorageAdapter(storage as Storage);
  });

  it("load state kosong saat storage kosong", async () => {
    const state = await adapter.load();
    expect(state.profile).toBeNull();
    expect(state.progress).toBeNull();
    expect(state.attempts).toEqual([]);
    expect(state.drafts).toEqual([]);
  });

  it("save lalu load mempertahankan state; satu setItem per key", async () => {
    await adapter.save({ profile, progress, attempts: [attempt], drafts: [draft] });
    const state = await adapter.load();
    expect(state.profile).toEqual(profile);
    expect(state.progress).toEqual(progress);
    expect(state.attempts).toEqual([attempt]);
    expect(state.drafts).toEqual([draft]);
    expect(storage.getItem(SNAPSHOT_KEY)).toContain("p1");
  });

  it("attempt immutable: addAttempt tidak menimpa attemptId yang sama", async () => {
    await adapter.save({ profile, progress, attempts: [attempt], drafts: [] });
    const dup = { ...attempt, summary: { ...attempt.summary, totalPoints: 999 } };
    await adapter.addAttempt(dup);
    const state = await adapter.load();
    expect(state.attempts.length).toBe(1);
    expect(state.attempts[0].summary.totalPoints).toBe(0);
  });

  it("snapshot rusak ditolak tanpa melempar error ke aplikasi", async () => {
    await adapter.save({ profile, progress, attempts: [], drafts: [] });
    storage.setItem(SNAPSHOT_KEY, "{{{rusak");
    const result = await adapter.loadDetailed();
    expect(result.state.profile).toBeNull();
    expect(result.state.progress).toBeNull();
    expect(result.degraded).toBe(true);
    expect(result.rejected).toContain(SNAPSHOT_KEY);
  });

  it("reset menghapus semua key", async () => {
    await adapter.save({ profile, progress, attempts: [attempt], drafts: [draft] });
    await adapter.reset();
    const state = await adapter.load();
    expect(state.profile).toBeNull();
    expect(storage.length).toBe(0);
  });

  it("throw TypeError saat storage tidak tersedia (SSR) — pemicu recovery UI", async () => {
    const nullAdapter = new BrowserStorageAdapter(null as unknown as Storage);
    await expect(nullAdapter.load()).rejects.toThrow(/Storage browser tidak tersedia/);
  });
});
