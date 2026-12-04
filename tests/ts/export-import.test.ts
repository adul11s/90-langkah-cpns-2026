import { describe, it, expect } from "vitest";
import {
  validateBackup, previewBackup, buildBackup, applyBackup, type BackupV1,
} from "@/lib/export-import";
import type { AttemptV1 } from "@/types/attempt";
import type { ProfileV1 } from "@/types/profile";

const now = "2026-12-04T00:00:00.000Z";
const profile: ProfileV1 = {
  schemaVersion: 1, profileId: "p1", username: "Budi", targetScore: 550,
  targetMinistry: "Kemenkeu", createdAt: now, updatedAt: now,
};
const attempt: AttemptV1 = {
  attemptId: "a1", examId: "day-001-diagnostic", examVersion: 1, day: 1,
  examType: "practice", examMode: "diagnostic", attemptNumber: 1,
  startedAt: now, completedAt: now, durationSeconds: 60, submissionReason: "manual",
  contentStatus: "VALIDATED", reviewStatus: "PENDING", answers: [],
  scoringConfigSnapshot: {}, categoryScores: {},
  summary: { totalPoints: 1, maximumPoints: 2, objective: { correct: 0, wrong: 0, blank: 0 }, tkpPoints: 0, thresholdStatus: "UNVERIFIED" },
};

function attemptWithId(id: string, total = 1): AttemptV1 {
  return { ...attempt, attemptId: id, summary: { ...attempt.summary, totalPoints: total } };
}

describe("lib/export-import: build backup", () => {
  it("membuat BackupV1 dari state dengan manifest konsisten", () => {
    const backup = buildBackup({
      profile, progress: null, attempts: [attempt], drafts: [],
    });
    expect(backup.schemaVersion).toBe("1.0");
    expect(backup.manifest.recordCount).toBe(backup.records.length);
    expect(backup.records.some((r) => r.kind === "profile" && r.id === "profile")).toBe(true);
    expect(backup.records.some((r) => r.kind === "attempt" && r.id === "a1")).toBe(true);
  });
});

describe("lib/export-import: validate", () => {
  it("menolak schemaVersion salah, manifest tidak konsisten, record duplikat, record rusak", () => {
    const good = buildBackup({ profile, progress: null, attempts: [attempt], drafts: [] });
    expect(validateBackup(good).ok).toBe(true);

    expect(validateBackup({ ...good, schemaVersion: "9.9" } as BackupV1).ok).toBe(false);
    expect(validateBackup({ ...good, manifest: { ...good.manifest, recordCount: 99 } }).ok).toBe(false);
    const dup: BackupV1 = { ...good, records: [...good.records, ...good.records] };
    dup.manifest.recordCount = dup.records.length;
    expect(validateBackup(dup).ok).toBe(false);
    const broken: BackupV1 = {
      schemaVersion: "1.0",
      manifest: { createdAt: now, recordCount: 1 },
      records: [{ kind: "attempt", id: "a1", data: { attemptId: "a1" } }],
    };
    expect(validateBackup(broken).ok).toBe(false);
  });
});

describe("lib/export-import: preview + merge idempotent", () => {
  it("preview menghitung add/duplicate/conflict", () => {
    const first = buildBackup({ profile, progress: null, attempts: [attempt], drafts: [] });
    const current = { profile: null, progress: null, attempts: [], drafts: [] };
    const preview = previewBackup(first, current);
    expect(preview.add).toBe(2);

    // Impor ulang backup yang sama → semua duplicate (idempotent).
    const after = { profile, progress: null, attempts: [attempt], drafts: [] };
    const preview2 = previewBackup(first, after);
    expect(preview2.duplicate).toBe(2);
    expect(preview2.conflict).toBe(0);
  });

  it("merge menambah record baru, tidak menimpa, dan round-trip mempertahankan data", () => {
    const first = buildBackup({ profile, progress: null, attempts: [attemptWithId("a1")], drafts: [] });
    const second = buildBackup({ profile: null, progress: null, attempts: [attemptWithId("a2", 5)], drafts: [] });

    let state = { profile: null, progress: null, attempts: [] as AttemptV1[], drafts: [] };
    const report1 = applyBackup(first, state, "merge");
    state = report1.state as typeof state;
    expect(state.attempts.map((a) => a.attemptId)).toEqual(["a1"]);
    expect(state.profile).toEqual(profile);

    const report2 = applyBackup(second, state, "merge");
    state = report2.state as typeof state;
    expect(state.attempts.map((a) => a.attemptId).sort()).toEqual(["a1", "a2"]);

    // Impor ulang backup pertama: tidak ada duplikasi.
    const report3 = applyBackup(first, state, "merge");
    expect(report3.state.attempts.length).toBe(2);
    expect(report3.rejected).toEqual([]);
  });

  it("replace mengganti seluruh state dengan isi backup", () => {
    const backup = buildBackup({ profile, progress: null, attempts: [attemptWithId("a1")], drafts: [] });
    const other = attemptWithId("a9", 9);
    const report = applyBackup(backup, { profile: null, progress: null, attempts: [other], drafts: [] }, "replace");
    expect(report.state.attempts.map((a) => a.attemptId)).toEqual(["a1"]);
  });

  it("record rusak dilaporkan tanpa membatalkan record valid", () => {
    const good = buildBackup({ profile, progress: null, attempts: [attemptWithId("a1")], drafts: [] });
    const mixed: BackupV1 = {
      ...good,
      records: [
        ...good.records,
        { kind: "attempt", id: "a2", data: { attemptId: "a2", answers: "bukan-list" } as unknown as AttemptV1 },
      ],
    };
    mixed.manifest.recordCount = mixed.records.length;
    const report = applyBackup(mixed, { profile: null, progress: null, attempts: [], drafts: [] }, "merge");
    expect(report.state.attempts.map((a) => a.attemptId)).toEqual(["a1"]);
    expect(report.rejected).toContain("attempt:a2");
  });
});
