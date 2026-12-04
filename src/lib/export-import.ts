/**
 * Export/import backup JSON (port ringkas core/backup.py untuk state browser).
 * Kontrak: BackupV1 { schemaVersion, manifest, records[{kind,id,data}] }.
 * Merge idempotent berdasarkan kind+id; record rusak dilaporkan, tidak
 * membatalkan record valid; attempt immutable tidak ditimpa.
 */
import type { ProfileV1 } from "@/types/profile";
import type { ProgressV1 } from "@/types/progress";
import type { AttemptV1 } from "@/types/attempt";
import type { DraftV1 } from "@/types/exam";
import { parseProfile, parseProgress, parseAttempts, parseDrafts } from "@/state/storage";
import type { AppState } from "@/state/browser-adapter";

export const BACKUP_SCHEMA_VERSION = "1.0";
const MAX_ARCHIVE_BYTES = 8 * 1024 * 1024;

export type BackupRecord = { kind: string; id: string; data: unknown };

export type BackupV1 = {
  schemaVersion: string;
  manifest: { createdAt: string; recordCount: number };
  records: BackupRecord[];
};

export type AppStateMutable = {
  profile: ProfileV1 | null;
  progress: ProgressV1 | null;
  attempts: AttemptV1[];
  drafts: DraftV1[];
};

function encode(value: unknown): string {
  return JSON.stringify(value);
}

export function buildBackup(state: AppStateMutable): BackupV1 {
  const records: BackupRecord[] = [];
  if (state.profile !== null) records.push({ kind: "profile", id: "profile", data: state.profile });
  if (state.progress !== null) records.push({ kind: "progress", id: "progress", data: state.progress });
  for (const attempt of state.attempts) {
    records.push({ kind: "attempt", id: attempt.attemptId, data: attempt });
  }
  for (const draft of state.drafts) {
    records.push({ kind: "exam-draft", id: draft.examId, data: draft });
  }
  return {
    schemaVersion: BACKUP_SCHEMA_VERSION,
    manifest: { createdAt: new Date().toISOString(), recordCount: records.length },
    records,
  };
}

const RECORD_KINDS = new Set(["profile", "progress", "attempt", "exam-draft"]);

function validateRecord(record: BackupRecord): string | null {
  if (typeof record.kind !== "string" || !RECORD_KINDS.has(record.kind)) {
    return `kind tidak dikenal: ${String(record.kind)}`;
  }
  if (typeof record.id !== "string" || record.id.length === 0 || record.id.length > 128) {
    return "ID record tidak valid";
  }
  const data = record.data;
  if (record.kind === "profile" && parseProfile(data) === null) return "profil rusak";
  if (record.kind === "progress" && parseProgress(data) === null) return "progress rusak";
  if (record.kind === "attempt" && parseAttemptStrict(data) === null) return "attempt rusak";
  if (record.kind === "exam-draft" && parseDrafts([data]).length === 0) return "draft rusak";
  if (record.kind === "attempt") {
    // Keselarasan ID: attemptId harus sama dengan id record.
    const attempt = data as AttemptV1;
    if (attempt.attemptId !== record.id) return "attemptId tidak cocok dengan id record";
  }
  return null;
}

function parseAttemptStrict(data: unknown): AttemptV1 | null {
  return parseAttempt(data);
}

import { parseAttempt } from "@/state/storage";

function checkArchiveShape(backup: unknown): { ok: true; backup: BackupV1 } | { ok: false; error: string } {
  if (typeof backup !== "object" || backup === null) {
    return { ok: false, error: "Backup bukan objek." };
  }
  const candidate = backup as BackupV1;
  if (encode(candidate).length > MAX_ARCHIVE_BYTES) {
    return { ok: false, error: "Backup melebihi batas ukuran." };
  }
  if (candidate.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return { ok: false, error: `Schema backup tidak didukung: ${String(candidate.schemaVersion)}` };
  }
  if (
    typeof candidate.manifest !== "object" ||
    candidate.manifest === null ||
    !Array.isArray(candidate.records) ||
    typeof candidate.manifest.recordCount !== "number" ||
    candidate.manifest.recordCount !== candidate.records.length
  ) {
    return { ok: false, error: "Manifest backup tidak konsisten." };
  }
  const seen = new Set<string>();
  for (const record of candidate.records) {
    if (typeof record !== "object" || record === null || !("kind" in record) || !("id" in record) || !("data" in record)) {
      return { ok: false, error: "Struktur record backup tidak valid." };
    }
    const key = `${record.kind}:${record.id}`;
    if (seen.has(key)) {
      return { ok: false, error: `Record duplikat: ${key}` };
    }
    seen.add(key);
  }
  return { ok: true, backup: candidate };
}

export function validateBackup(backup: unknown): { ok: true; backup: BackupV1 } | { ok: false; error: string } {
  const shape = checkArchiveShape(backup);
  if (!shape.ok) return shape;
  for (const record of shape.backup.records) {
    const problem = validateRecord(record);
    if (problem !== null) {
      return { ok: false, error: `Record ${record.kind}:${record.id}: ${problem}` };
    }
  }
  return shape;
}

/** Validasi ketat (semua record valid) — untuk kategori "backup siap restore". */
export function isBackupFullyValid(backup: unknown): boolean {
  const result = validateBackup(backup);
  if (!result.ok) return false;
  return result.backup.records.every((record) => validateRecord(record) === null);
}

export type PreviewCounts = { add: number; duplicate: number; conflict: number; rejected: number };

export type ImportReport = {
  counts: PreviewCounts;
  rejected: string[];
  state: AppStateMutable;
  previewId: string;
};

function recordIdOf(kind: string, data: unknown): string | null {
  if (kind === "profile") return "profile";
  if (kind === "progress") return "progress";
  if (kind === "attempt" && typeof (data as AttemptV1).attemptId === "string") {
    return (data as AttemptV1).attemptId;
  }
  if (kind === "exam-draft" && typeof (data as DraftV1).examId === "string") {
    return (data as DraftV1).examId;
  }
  return null;
}

export function previewBackup(backup: BackupV1, current: AppStateMutable): PreviewCounts {
  const counts: PreviewCounts = { add: 0, duplicate: 0, conflict: 0, rejected: 0 };
  for (const record of backup.records) {
    const problem = validateRecord(record);
    if (problem !== null) {
      counts.rejected += 1;
      continue;
    }
    const id = recordIdOf(record.kind, record.data);
    const existing = findExisting(current, record.kind, id);
    if (existing === undefined) {
      counts.add += 1;
    } else if (encode(existing) === encode(record.data)) {
      counts.duplicate += 1;
    } else {
      counts.conflict += 1;
    }
  }
  return counts;
}

function findExisting(state: AppStateMutable, kind: string, id: string | null): unknown {
  if (id === null) return undefined;
  if (kind === "profile" && state.profile !== null) return state.profile;
  if (kind === "progress" && state.progress !== null) return state.progress;
  if (kind === "attempt") return state.attempts.find((a) => a.attemptId === id);
  if (kind === "exam-draft") return state.drafts.find((d) => d.examId === id);
  return undefined;
}

function simpleHash(text: string): string {
  // Hash stabil untuk previewId (bukan kriptografi).
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

/**
 * Terapkan backup ke state. Merge: hanya record baru; attempt immutable tidak
 * ditimpa. Replace: seluruh state diganti (record rusak tetap dilaporkan).
 */
export function applyBackup(
  backup: BackupV1,
  current: AppStateMutable,
  strategy: "merge" | "replace",
): ImportReport {
  const validation = checkArchiveShape(backup);
  if (!validation.ok) {
    throw new Error(validation.error);
  }
  const valid = validation.backup;
  const counts: PreviewCounts = { add: 0, duplicate: 0, conflict: 0, rejected: 0 };
  const rejected: string[] = [];

  let profile: ProfileV1 | null = strategy === "replace" ? null : current.profile;
  let progress: ProgressV1 | null = strategy === "replace" ? null : current.progress;
  let attempts = strategy === "replace" ? [] : [...current.attempts];
  let drafts = strategy === "replace" ? [] : [...current.drafts];

  for (const record of valid.records) {
    // Record rusak dilaporkan tanpa membatalkan record valid.
    const problem = validateRecord(record);
    if (problem !== null) {
      rejected.push(`${record.kind}:${record.id}`);
      counts.rejected += 1;
      continue;
    }
    const id = recordIdOf(record.kind, record.data) as string;
    const existing = findExisting({ profile, progress, attempts, drafts }, record.kind, id);
    if (strategy === "merge" && existing !== undefined) {
      if (encode(existing) === encode(record.data)) {
        counts.duplicate += 1;
      } else {
        // Immutable: existing dipertahankan, record lama tidak ditimpa.
        counts.conflict += 1;
      }
      continue;
    }
    counts.add += 1;
    if (record.kind === "profile") profile = record.data as ProfileV1;
    else if (record.kind === "progress") progress = record.data as ProgressV1;
    else if (record.kind === "attempt") attempts.push(record.data as AttemptV1);
    else drafts.push(record.data as DraftV1);
  }

  // Validasi hasil akhir dengan parser storage (hanya bagian non-null).
  const diag = { rejected: [] as string[] };
  if (profile !== null) profile = parseProfile(profile, diag);
  if (progress !== null) progress = parseProgress(progress, diag);
  attempts = parseAttempts(attempts, diag);
  drafts = parseDrafts(drafts, diag);
  rejected.push(...diag.rejected.map((item) => `state:${item}`));

  const previewId = simpleHash(
    `${strategy}|${valid.manifest.createdAt}|${counts.add}|${counts.duplicate}|${counts.conflict}`,
  );
  return { counts, rejected, state: { profile, progress, attempts, drafts }, previewId };
}

/** Export state app ke backup + unduh dari browser. */
export function downloadBackup(backup: BackupV1): void {
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `cpns-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}

export type { AppState };
