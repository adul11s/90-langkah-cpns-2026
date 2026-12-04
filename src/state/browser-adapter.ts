/** PersistenceAdapter berbasis localStorage untuk mode web/Vercel. */
import type { ProfileV1 } from "@/types/profile";
import type { ProgressV1 } from "@/types/progress";
import type { AttemptV1 } from "@/types/attempt";
import type { DraftV1 } from "@/types/exam";
import { parseProfile, parseProgress, parseAttempts, parseDrafts, type ParseDiagnostics } from "@/state/storage";
import { migrateStateSnapshot } from "@/state/migrations";
import { emptyState, type AppState, type LoadResult, type PersistenceAdapter } from "@/state/persistence";

export const SNAPSHOT_KEY = "cpns.state.v1";
export const LEGACY_KEYS = {
  profile: "cpns.profile.v1",
  progress: "cpns.progress.v1",
  attempts: "cpns.attempts.v1",
  drafts: "cpns.drafts.v1",
} as const;

export class BrowserStorageAdapter implements PersistenceAdapter {
  private storage: Storage | null;

  constructor(storage: Storage | null = null) {
    this.storage = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  }

  async load(): Promise<AppState> {
    return (await this.loadDetailed()).state;
  }

  async loadDetailed(): Promise<LoadResult> {
    const storage = this.requireStorage();
    const diag: ParseDiagnostics = { rejected: [] };
    const snapshot = readJson(storage, SNAPSHOT_KEY, diag);

    if (snapshot.present && snapshot.value !== null) {
      const migrated = migrateStateSnapshot(snapshot.value);
      if (migrated.ok) {
        return loadState(migrated.snapshot.state, diag);
      }
      diag.rejected.push(`snapshot:${migrated.error}`);
    }

    // Kompatibilitas satu kali baca untuk instalasi sebelum snapshot tunggal.
    return loadStateFromLegacy(storage, diag);
  }

  async save(state: AppState): Promise<void> {
    const storage = this.requireStorage();
    const snapshot = JSON.stringify({ schemaVersion: 1, state });
    // Satu setItem menjaga state browser tetap konsisten pada level operasi.
    storage.setItem(SNAPSHOT_KEY, snapshot);
  }

  async addAttempt(attempt: AttemptV1): Promise<void> {
    const state = await this.load();
    if (state.attempts.some((item) => item.attemptId === attempt.attemptId)) return;
    await this.save({ ...state, attempts: [...state.attempts, attempt] });
  }

  async saveDraft(draft: DraftV1): Promise<void> {
    const state = await this.load();
    const drafts = [...state.drafts.filter((item) => item.examId !== draft.examId), draft];
    await this.save({ ...state, drafts });
  }

  async deleteDraft(examId: string): Promise<void> {
    const state = await this.load();
    await this.save({ ...state, drafts: state.drafts.filter((item) => item.examId !== examId) });
  }

  async reset(): Promise<void> {
    const storage = this.requireStorage();
    storage.removeItem(SNAPSHOT_KEY);
    for (const key of Object.values(LEGACY_KEYS)) storage.removeItem(key);
  }

  private requireStorage(): Storage {
    if (this.storage === null) {
      throw new TypeError("Storage browser tidak tersedia (SSR atau dihapus).");
    }
    return this.storage;
  }
}

function loadState(raw: unknown, diag: ParseDiagnostics): LoadResult {
  const state = emptyState();
  if (!isRecord(raw)) {
    diag.rejected.push("state");
    return { state, rejected: diag.rejected, degraded: true };
  }
  if (raw.profile !== null && raw.profile !== undefined) state.profile = parseProfile(raw.profile, diag);
  if (raw.progress !== null && raw.progress !== undefined) state.progress = parseProgress(raw.progress, diag);
  if (raw.attempts !== undefined) state.attempts = parseAttempts(raw.attempts, diag);
  if (raw.drafts !== undefined) state.drafts = parseDrafts(raw.drafts, diag);
  return { state, rejected: diag.rejected, degraded: diag.rejected.length > 0 };
}

function loadStateFromLegacy(storage: Storage, diag: ParseDiagnostics): LoadResult {
  const legacy = {
    profile: readJson(storage, LEGACY_KEYS.profile, diag).value,
    progress: readJson(storage, LEGACY_KEYS.progress, diag).value,
    attempts: readJson(storage, LEGACY_KEYS.attempts, diag).value,
    drafts: readJson(storage, LEGACY_KEYS.drafts, diag).value,
  };
  return loadState(legacy, diag);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readJson(storage: Storage, key: string, diag: ParseDiagnostics): { present: boolean; value: unknown | null } {
  const raw = storage.getItem(key);
  if (raw === null) return { present: false, value: null };
  try {
    return { present: true, value: JSON.parse(raw) as unknown };
  } catch {
    diag.rejected.push(key);
    return { present: true, value: null };
  }
}

export { emptyState };
export type { AppState, LoadResult, PersistenceAdapter, ProfileV1, ProgressV1, AttemptV1, DraftV1 };
