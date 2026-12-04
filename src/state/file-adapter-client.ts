/**
 * Client adapter untuk mode filesystem: memanggil route internal /api/local/state
 * tanpa mengetahui detail filesystem. Tidak membaca localStorage.
 * Seluruh state (profile, progress, attempts, drafts) disimpan dan disinkronkan.
 */
import type { ProfileV1 } from "@/types/profile";
import type { ProgressV1 } from "@/types/progress";
import type { AttemptV1 } from "@/types/attempt";
import type { DraftV1 } from "@/types/exam";
import {
  parseProfile, parseProgress, parseAttempts, parseDrafts, type ParseDiagnostics,
} from "@/state/storage";
import { emptyState, type AppState, type LoadResult } from "@/state/browser-adapter";

const ROUTE = "/api/local/state";

export class FileStorageAdapter {
  async load(): Promise<AppState> {
    return (await this.loadDetailed()).state;
  }

  async loadDetailed(): Promise<LoadResult> {
    const res = await fetch(ROUTE, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`Route /api/local/state tidak tersedia (HTTP ${res.status}).`);
    }
    const body = (await res.json()) as {
      sections: Record<string, unknown>;
      attempts: Record<string, unknown>;
      drafts: Record<string, unknown>;
    };
    const diag: ParseDiagnostics = { rejected: [] };
    const state = emptyState();
    state.profile = parseProfile(body.sections?.profile ?? null, diag);
    state.progress = parseProgress(body.sections?.progress ?? null, diag);
    state.attempts = parseAttempts(Object.values(body.attempts ?? {}), diag);
    state.drafts = parseDrafts(Object.values(body.drafts ?? {}), diag);
    return { state, rejected: diag.rejected, degraded: diag.rejected.length > 0 };
  }

  /**
   * Sinkronisasi seluruh state: sections ditulis ulang; attempt baru ditulis
   * (immutable), attempt lokal yang hilang dihapus dari filesystem; draft
   * disinkronkan dua arah.
   */
  async save(state: AppState): Promise<void> {
    await Promise.all([
      this.writeKind("profile", state.profile),
      this.writeKind("progress", state.progress),
    ]);

    const res = await fetch(ROUTE, { cache: "no-store" });
    if (!res.ok) {
      throw new Error(`Route /api/local/state tidak tersedia (HTTP ${res.status}).`);
    }
    const remote = (await res.json()) as { attempts: Record<string, unknown>; drafts: Record<string, unknown> };
    const remoteAttemptIds = Object.keys(remote.attempts ?? {});
    const localAttemptIds = new Set(state.attempts.map((a) => a.attemptId));
    const removedAttempts = await Promise.all(
      remoteAttemptIds
        .filter((id) => !localAttemptIds.has(id))
        .map((id) => this.deleteRecord("attempt", id)),
    );

    const remoteDraftIds = Object.keys(remote.drafts ?? {});
    const localDraftIds = new Set(state.drafts.map((d) => d.examId));
    const removedDrafts = await Promise.all(
      remoteDraftIds
        .filter((id) => !localDraftIds.has(id))
        .map((id) => this.deleteRecord("exam-draft", id)),
    );

    const written = await Promise.all([
      ...state.attempts.map((attempt) => this.writeKind("attempt", attempt, attempt.attemptId)),
      ...state.drafts.map((draft) => this.writeKind("exam-draft", draft, draft.examId)),
    ]);
    void [removedAttempts, removedDrafts, written];
  }

  async addAttempt(attempt: AttemptV1): Promise<boolean> {
    return this.writeKind("attempt", attempt, attempt.attemptId);
  }

  async saveDraft(draft: DraftV1): Promise<void> {
    await this.writeKind("exam-draft", draft, draft.examId);
  }

  async deleteDraft(examId: string): Promise<void> {
    await this.deleteRecord("exam-draft", examId);
  }

  async reset(): Promise<void> {
    await Promise.all([
      this.deleteCollection("attempt"),
      this.deleteCollection("exam-draft"),
      this.writeKind("profile", null),
      this.writeKind("progress", null),
    ]);
  }

  private async writeKind(kind: string, data: unknown, id?: string): Promise<boolean> {
    const res = await fetch(ROUTE, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, id, data }),
    });
    if (!res.ok) {
      throw new Error(`Gagal menulis ${kind} ke storage lokal (HTTP ${res.status}).`);
    }
    const body = (await res.json()) as { stored?: boolean };
    return body.stored ?? true;
  }

  private async deleteRecord(kind: string, id: string): Promise<boolean> {
    const res = await fetch(ROUTE, {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind, id }),
    });
    if (!res.ok) {
      throw new Error(`Gagal menghapus ${kind} ${id} dari storage lokal (HTTP ${res.status}).`);
    }
    const body = (await res.json()) as { removed?: boolean };
    return body.removed ?? false;
  }

  private async deleteCollection(kind: string): Promise<void> {
    const res = await fetch(ROUTE, {
      method: "DELETE",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ kind }),
    });
    if (!res.ok) {
      throw new Error(`Gagal mengosongkan koleksi ${kind} (HTTP ${res.status}).`);
    }
  }
}

export type { ProfileV1, ProgressV1 };
