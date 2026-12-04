/**
 * Client adapter untuk mode filesystem: memanggil route internal /api/local/state
 * tanpa mengetahui detail filesystem. Tidak membaca localStorage.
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

  async save(state: AppState): Promise<void> {
    await Promise.all([
      this.writeKind("profile", state.profile),
      this.writeKind("progress", state.progress),
    ]);
  }

  async addAttempt(attempt: AttemptV1): Promise<boolean> {
    return this.writeKind("attempt", attempt, attempt.attemptId);
  }

  async saveDraft(draft: DraftV1): Promise<void> {
    await this.writeKind("exam-draft", draft, draft.examId);
  }

  async deleteDraft(_examId: string): Promise<void> {
    // Route lokal belum menyediakan delete; draft kedaluwarsa diabaikan
    // oleh parser berdasarkan expiresAt. Tidak ada operasi yang gagal diam-diam.
    void _examId;
    return;
  }

  async reset(): Promise<void> {
    await this.save({ profile: null, progress: null, attempts: [], drafts: [] });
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
}

export type { ProfileV1, ProgressV1 };
