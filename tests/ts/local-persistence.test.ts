import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, existsSync, mkdirSync, symlinkSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = resolve(__dirname, "../..");

let tmp: string;
let dataDir: string;
const OLD_ENV = { ...process.env };

beforeEach(() => {
  tmp = mkdtempSync(join(process.env.TEMP_DIR ?? "/tmp", "cpns-local-"));
  dataDir = join(tmp, "data-local");
  process.env.CPNS_DATA_DIR = dataDir;
  process.env.NEXT_PUBLIC_CPNS_PERSISTENCE_MODE = "filesystem";
});

afterEach(() => {
  process.env = { ...OLD_ENV };
  rmSync(tmp, { recursive: true, force: true });
});

const now = "2026-12-04T00:00:00.000Z";
const profile = {
  schemaVersion: 1, profileId: "p1", username: "Budi", targetScore: 500,
  targetMinistry: "Kemenkeu", createdAt: now, updatedAt: now,
};
const progress = { schemaVersion: 1, currentDay: 1, completedDays: [], lessonStates: {}, updatedAt: now };
const attempt = (id: string) => ({
  attemptId: id, examId: `day-001-diagnostic-${id}`, examVersion: 1, day: 1,
  examType: "practice", examMode: "diagnostic", attemptNumber: 1,
  startedAt: now, completedAt: now, durationSeconds: 60, submissionReason: "manual",
  contentStatus: "VALIDATED", reviewStatus: "PENDING", answers: [], scoringConfigSnapshot: {},
  categoryScores: {},
  summary: { totalPoints: 0, maximumPoints: 0, objective: { correct: 0, wrong: 0, blank: 0 }, tkpPoints: 0, thresholdStatus: "UNVERIFIED" },
});
const draft = (examId: string) => ({
  draftId: "d-" + examId, examId, day: 1, mode: "guided", examType: "practice", examVersion: 1,
  questionIds: ["q1"], questions: [{ id: "q1" }], answers: {}, currentQuestionId: "q1", revision: 1,
  startedAt: now, updatedAt: now, deadlineAt: null, durationSeconds: null,
  scoringConfigSnapshot: {}, seed: "s",
});

/** Panggil route handler langsung lewat fetch stub — tanpa server nyata. */
async function stubFetch() {
  const route = await import(pathToFileURL(join(ROOT, "src", "app", "api", "local", "state", "route.ts")).href);
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (input: string | Request | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    const req = input instanceof Request ? input : new Request(url.startsWith("http") ? url : `http://localhost${url}`, init);
    if (req.method === "POST") return route.POST(req);
    if (req.method === "DELETE") return route.DELETE(req);
    return route.GET(req);
  }) as typeof fetch;
  return () => {
    globalThis.fetch = realFetch;
  };
}

async function importAdapter() {
  return import(pathToFileURL(join(ROOT, "src", "state", "file-adapter-client.ts")).href);
}

async function importRoute() {
  return import(pathToFileURL(join(ROOT, "src", "app", "api", "local", "state", "route.ts")).href);
}

describe("P1: mode filesystem menyimpan seluruh state", () => {
  let restoreFetch: () => void;

  beforeEach(async () => {
    restoreFetch = await stubFetch();
  });
  afterEach(() => {
    restoreFetch();
  });

  it("save() menulis profile, progress, attempts, dan drafts", async () => {
    const { FileStorageAdapter } = await importAdapter();
    const adapter = new FileStorageAdapter();
    await adapter.save({
      profile, progress,
      attempts: [attempt("a1"), attempt("a2")],
      drafts: [draft("day-001-guided")],
    });
    expect(existsSync(join(dataDir, "profile.json"))).toBe(true);
    expect(existsSync(join(dataDir, "progress.json"))).toBe(true);
    expect(existsSync(join(dataDir, "attempts", "a1.json"))).toBe(true);
    expect(existsSync(join(dataDir, "attempts", "a2.json"))).toBe(true);
    expect(existsSync(join(dataDir, "exam-drafts", "day-001-guided.json"))).toBe(true);

    const loaded = await adapter.load();
    expect(loaded.profile).toEqual(profile);
    expect(loaded.attempts.map((a: { attemptId: string }) => a.attemptId).sort()).toEqual(["a1", "a2"]);
    expect(loaded.drafts.map((d: { examId: string }) => d.examId)).toEqual(["day-001-guided"]);
  });

  it("deleteDraft menghapus file draft dari filesystem (submit tidak meninggalkan sisa)", async () => {
    const { FileStorageAdapter } = await importAdapter();
    const adapter = new FileStorageAdapter();
    await adapter.saveDraft(draft("day-001-guided"));
    expect(existsSync(join(dataDir, "exam-drafts", "day-001-guided.json"))).toBe(true);
    await adapter.deleteDraft("day-001-guided");
    expect(existsSync(join(dataDir, "exam-drafts", "day-001-guided.json"))).toBe(false);
    const loaded = await adapter.load();
    expect(loaded.drafts).toEqual([]);
  });

  it("save() menghapus draft yang hilang secara lokal dari filesystem (sinkronisasi dua arah)", async () => {
    const { FileStorageAdapter } = await importAdapter();
    const adapter = new FileStorageAdapter();
    await adapter.saveDraft(draft("day-001-guided"));
    // save state tanpa draft tersebut → draft lokal lama harus hilang
    await adapter.save({ profile, progress, attempts: [], drafts: [] });
    expect(existsSync(join(dataDir, "exam-drafts", "day-001-guided.json"))).toBe(false);
  });

  it("save() TIDAK menghapus attempt yang hilang dari state lokal (attempt append-only)", async () => {
    const { FileStorageAdapter } = await importAdapter();
    const adapter = new FileStorageAdapter();
    await adapter.save({ profile, progress, attempts: [attempt("a1")], drafts: [] });
    // State baru tanpa attempt a1 (misal hasil load di tab lain) tidak boleh menghapus a1.
    await adapter.save({ profile, progress, attempts: [], drafts: [] });
    expect(existsSync(join(dataDir, "attempts", "a1.json"))).toBe(true);
    const loaded = await adapter.load();
    expect(loaded.attempts.map((a: { attemptId: string }) => a.attemptId)).toEqual(["a1"]);
  });

  it("reset() membersihkan attempts dan drafts di filesystem", async () => {
    const { FileStorageAdapter } = await importAdapter();
    const adapter = new FileStorageAdapter();
    await adapter.save({
      profile, progress, attempts: [attempt("a1")], drafts: [draft("day-001-guided")],
    });
    await adapter.reset();
    expect(existsSync(join(dataDir, "attempts", "a1.json"))).toBe(false);
    expect(existsSync(join(dataDir, "exam-drafts", "day-001-guided.json"))).toBe(false);
    const loaded = await adapter.load();
    expect(loaded.profile).toBeNull();
    expect(loaded.progress).toBeNull();
    expect(loaded.attempts).toEqual([]);
    expect(loaded.drafts).toEqual([]);
  });

  it("reload setelah 'restart': state dari load() identik dengan yang disimpan (import tetap bertahan)", async () => {
    const { FileStorageAdapter } = await importAdapter();
    const adapter = new FileStorageAdapter();
    await adapter.save({ profile, progress, attempts: [attempt("imp-1")], drafts: [] });
    // Simulasi proses baru: adapter kedua, load murni dari filesystem.
    const second = new FileStorageAdapter();
    const loaded = await second.load();
    expect(loaded.profile?.profileId).toBe("p1");
    expect(loaded.attempts.map((a: { attemptId: string }) => a.attemptId)).toEqual(["imp-1"]);
  });

  it("route DELETE menolak kind tidak dikenal dan butuh kind", async () => {
    const route = await importRoute();
    const del = (body: unknown) =>
      route.DELETE(new Request("http://localhost/api/local/state", {
        method: "DELETE",
        body: JSON.stringify(body),
        headers: { "content-type": "application/json" },
      }));
    expect((await del({ kind: "nope" })).status).toBe(400);
    expect((await del({})).status).toBe(400);
    expect((await del({ kind: "exam-draft", id: "day-001-guided" })).status).toBe(200);
  });

  it("route DELETE attempt terlindungi: per-id ditolak, koleksi butuh confirm eksplisit", async () => {
    const route = await importRoute();
    const { writeRecord } = await import(pathToFileURL(join(ROOT, "src", "server", "file-storage.ts")).href);
    await writeRecord("attempt", "a1", attempt("a1"));
    const del = (body: unknown) =>
      route.DELETE(new Request("http://localhost/api/local/state", {
        method: "DELETE",
        body: JSON.stringify(body),
        headers: { "content-type": "application/json" },
      }));
    // per-id attempt: ditolak (attempt immutable, tidak ada kebutuhan penghapusan per-id)
    expect((await del({ kind: "attempt", id: "a1" })).status).toBe(403);
    // koleksi attempt tanpa confirm: ditolak
    expect((await del({ kind: "attempt" })).status).toBe(403);
    // koleksi attempt dengan confirm: diizinkan (reset eksplisit)
    const res = await del({ kind: "attempt", confirm: true });
    expect(res.status).toBe(200);
    expect(existsSync(join(dataDir, "attempts", "a1.json"))).toBe(false);
    // draft tidak butuh confirm (bukan record immutable)
    expect((await del({ kind: "exam-draft", id: "day-001-guided" })).status).toBe(200);
  });
});

describe("P1: folder koleksi dilindungi dari symlink", () => {
  let restoreFetch: () => void;

  beforeEach(async () => {
    restoreFetch = await stubFetch();
  });
  afterEach(() => {
    restoreFetch();
  });

  function symlinkCollection(folder: string, targetDir: string): void {
    mkdirSync(targetDir, { recursive: true });
    mkdirSync(dataDir, { recursive: true });
    symlinkSync(targetDir, join(dataDir, folder));
  }

  it("readCollection menolak folder attempts yang berupa symlink", async () => {
    symlinkCollection("attempts", join(tmp, "evil-attempts"));
    const storage = await import(pathToFileURL(join(ROOT, "src", "server", "file-storage.ts")).href);
    expect(() => storage.readCollection("attempt")).toThrow(/symlink/i);
  });

  it("deleteCollection menolak folder koleksi yang berupa symlink", async () => {
    symlinkCollection("exam-drafts", join(tmp, "evil-drafts"));
    const storage = await import(pathToFileURL(join(ROOT, "src", "server", "file-storage.ts")).href);
    expect(() => storage.deleteCollection("exam-draft")).toThrow(/symlink/i);
  });

  it("writeRecord menolak menulis ke folder koleksi yang berupa symlink", async () => {
    symlinkCollection("attempts", join(tmp, "evil-attempts"));
    const storage = await import(pathToFileURL(join(ROOT, "src", "server", "file-storage.ts")).href);
    await expect(storage.writeRecord("attempt", "a1", attempt("a1"))).rejects.toThrow(/symlink/i);
  });

  it("deleteRecord menolak folder koleksi yang berupa symlink", async () => {
    symlinkCollection("attempts", join(tmp, "evil-attempts"));
    const storage = await import(pathToFileURL(join(ROOT, "src", "server", "file-storage.ts")).href);
    expect(() => storage.deleteRecord("attempt", "a1")).toThrow(/symlink/i);
  });

  it("deleteRecord menolak data dir yang berupa symlink", async () => {
    // Seluruh data/local disimbolinkan ke folder jahat.
    rmSync(dataDir, { recursive: true, force: true });
    mkdirSync(join(tmp, "evil-root"), { recursive: true });
    symlinkSync(join(tmp, "evil-root"), dataDir);
    const storage = await import(pathToFileURL(join(ROOT, "src", "server", "file-storage.ts")).href);
    expect(() => storage.deleteRecord("attempt", "a1")).toThrow(/symlink/i);
  });
});
