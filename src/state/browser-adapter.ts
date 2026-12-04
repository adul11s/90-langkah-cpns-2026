/**
 * PersistenceAdapter berbasis localStorage (mode web/Vercel).
 * Satu operasi setItem per key; record immutable (attempt) tidak ditimpa.
 */
import type { ProfileV1 } from "@/types/profile";
import type { ProgressV1 } from "@/types/progress";
import type { AttemptV1 } from "@/types/attempt";
import type { DraftV1 } from "@/types/exam";
import {
  parseProfile, parseProgress, parseAttempts, parseDrafts, type ParseDiagnostics,
} from "@/state/storage";

export const KEYS = {
  profile: "cpns.profile.v1",
  progress: "cpns.progress.v1",
  attempts: "cpns.attempts.v1",
  drafts: "cpns.drafts.v1",
} as const;

export type AppState = {
  profile: ProfileV1 | null;
  progress: ProgressV1 | null;
  attempts: AttemptV1[];
  drafts: DraftV1[];
};

export function emptyState(): AppState {
  return { profile: null, progress: null, attempts: [], drafts: [] };
}

export type LoadResult = { state: AppState; rejected: string[]; degraded: boolean };

export class BrowserStorageAdapter {
  private storage: Storage | null;

  constructor(storage: Storage | null = null) {
    this.storage = storage ?? (typeof window !== "undefined" ? window.localStorage : null);
  }

  async load(): Promise<AppState> {
    return (await this.loadDetailed()).state;
  }

  /** Load dengan diagnostik record rusak (untuk UI peringatan). */
  async loadDetailed(): Promise<LoadResult> {
    const storage = this.requireStorage();
    const diag: ParseDiagnostics = { rejected: [] };
    const state = emptyState();
    state.profile = parseProfile(safeGet(storage, KEYS.profile), diag);
    state.progress = parseProgress(safeGet(storage, KEYS.progress), diag);
    state.attempts = parseAttempts(safeGet(storage, KEYS.attempts), diag);
    state.drafts = parseDrafts(safeGet(storage, KEYS.drafts), diag);
    return { state, rejected: diag.rejected, degraded: diag.rejected.length > 0 };
  }

  async save(state: AppState): Promise<void> {
    const storage = this.requireStorage();
    storage.setItem(KEYS.profile, JSON.stringify(state.profile));
    storage.setItem(KEYS.progress, JSON.stringify(state.progress));
    storage.setItem(KEYS.attempts, JSON.stringify(state.attempts));
    storage.setItem(KEYS.drafts, JSON.stringify(state.drafts));
  }

  /** Attempt immutable: ID sama tidak pernah menimpa record lama. */
  async addAttempt(attempt: AttemptV1): Promise<void> {
    const storage = this.requireStorage();
    const existing = parseAttempts(safeGet(storage, KEYS.attempts));
    if (existing.some((item) => item.attemptId === attempt.attemptId)) {
      return;
    }
    storage.setItem(KEYS.attempts, JSON.stringify([...existing, attempt]));
  }

  /** Draft: satu draft per examId; menulis ulang menggantikan draft lama. */
  async saveDraft(draft: DraftV1): Promise<void> {
    const storage = this.requireStorage();
    const existing = parseDrafts(safeGet(storage, KEYS.drafts));
    const next = existing.filter((item) => item.examId !== draft.examId);
    next.push(draft);
    storage.setItem(KEYS.drafts, JSON.stringify(next));
  }

  async deleteDraft(examId: string): Promise<void> {
    const storage = this.requireStorage();
    const existing = parseDrafts(safeGet(storage, KEYS.drafts));
    storage.setItem(KEYS.drafts, JSON.stringify(existing.filter((item) => item.examId !== examId)));
  }

  async reset(): Promise<void> {
    const storage = this.requireStorage();
    for (const key of Object.values(KEYS)) {
      storage.removeItem(key);
    }
  }

  private requireStorage(): Storage {
    if (this.storage === null) {
      throw new TypeError("Storage browser tidak tersedia (SSR atau dihapus).");
    }
    return this.storage;
  }
}

function safeGet(storage: Storage, key: string): unknown {
  try {
    const raw = storage.getItem(key);
    if (raw === null) return null;
    return JSON.parse(raw);
  } catch {
    // Record rusak → diabaikan dengan penanda, bukan error aplikasi.
    return { __broken: true };
  }
}
