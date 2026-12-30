/**
 * Parser storage tahan rusak: memeriksa schemaVersion, tipe, dan rentang angka;
 * record rusak diabaikan (dengan penanda) — tidak pernah melempar error
 * hydration ke seluruh aplikasi.
 */
import { isFormation } from "@/domain/threshold";
import { isIsoDate } from "@/domain/short-plan";
import type { ProfileV1 } from "@/types/profile";
import type { ProgressV1 } from "@/types/progress";
import type { AttemptV1 } from "@/types/attempt";
import type { DraftV1 } from "@/types/exam";

export type ParseDiagnostics = {
  rejected: string[];
};

const ISO_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function validTimestamp(value: unknown): value is string {
  return typeof value === "string" && ISO_DATE.test(value);
}

function safeNumber(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max;
}

function plainRecord(value: unknown): boolean {
  return isPlainObject(value);
}

export function parseProfile(raw: unknown, diag: ParseDiagnostics = { rejected: [] }): ProfileV1 | null {
  if (!isPlainObject(raw)) return null;
  const ok =
    raw.schemaVersion === 1 &&
    typeof raw.profileId === "string" && raw.profileId.length > 0 &&
    typeof raw.username === "string" && raw.username.length >= 2 && raw.username.length <= 40 &&
    safeNumber(raw.targetScore, 0, 550) &&
    typeof raw.targetMinistry === "string" && raw.targetMinistry.length >= 2 && raw.targetMinistry.length <= 120 &&
    validTimestamp(raw.createdAt) &&
    validTimestamp(raw.updatedAt) &&
    (raw.targetPosition === undefined || (typeof raw.targetPosition === "string" && raw.targetPosition.length <= 120)) &&
    (raw.formation === undefined || isFormation(raw.formation)) &&
    (raw.skdDate === undefined || isIsoDate(raw.skdDate));
  if (!ok) {
    diag.rejected.push("profile");
    return null;
  }
  return raw as unknown as ProfileV1;
}

export function parseProgress(raw: unknown, diag: ParseDiagnostics = { rejected: [] }): ProgressV1 | null {
  // Belum ada progres bukan berarti data rusak.
  if (raw === null || raw === undefined) return null;
  if (!isPlainObject(raw) || raw.schemaVersion !== 1) {
    diag.rejected.push("progress");
    return null;
  }
  if (!safeNumber(raw.currentDay, 1, 90) || !validTimestamp(raw.updatedAt) || !Array.isArray(raw.completedDays)) {
    diag.rejected.push("progress");
    return null;
  }
  const completedDays = (raw.completedDays as unknown[]).filter(
    (day): day is number => safeNumber(day, 1, 90) && Number.isInteger(day),
  );
  if (completedDays.length !== (raw.completedDays as unknown[]).length) {
    diag.rejected.push("progress");
    return null;
  }
  if (!isPlainObject(raw.lessonStates)) {
    diag.rejected.push("progress");
    return null;
  }
  for (const [key, state] of Object.entries(raw.lessonStates)) {
    if (!plainRecord(state)) {
      diag.rejected.push("progress");
      return null;
    }
    const s = state as Record<string, unknown>;
    if (!["NOT_STARTED", "IN_PROGRESS", "COMPLETED"].includes(String(s.status))) {
      diag.rejected.push("progress");
      return null;
    }
    if (s.startedAt !== undefined && !validTimestamp(s.startedAt)) {
      diag.rejected.push("progress");
      return null;
    }
    if (s.completedAt !== undefined && !validTimestamp(s.completedAt)) {
      diag.rejected.push("progress");
      return null;
    }
    if (!/^\d+$/.test(key) || Number(key) < 1 || Number(key) > 90) {
      diag.rejected.push("progress");
      return null;
    }
  }
  return raw as unknown as ProgressV1;
}

/** Attempt immutable — hanya diterima bila seluruh kontrak terpenuhi. */
export function parseAttempt(raw: unknown, diag: ParseDiagnostics = { rejected: [] }): AttemptV1 | null {
  if (!isPlainObject(raw)) {
    diag.rejected.push("attempt");
    return null;
  }
  const ok =
    typeof raw.attemptId === "string" && /^[A-Za-z0-9._-]{1,64}$/.test(raw.attemptId) &&
    typeof raw.examId === "string" && raw.examId.length > 0 && raw.examId.length <= 64 &&
    safeNumber(raw.examVersion, 1, Number.MAX_SAFE_INTEGER) && Number.isInteger(raw.examVersion) &&
    (raw.day === null
      ? tryoutAttemptFieldsValid(raw)
      : safeNumber(raw.day, 1, 90) && Number.isInteger(raw.day)) &&
    typeof raw.examType === "string" && raw.examType.length <= 32 &&
    typeof raw.examMode === "string" && raw.examMode.length <= 32 &&
    validTimestamp(raw.startedAt) &&
    validTimestamp(raw.completedAt) &&
    safeNumber(raw.durationSeconds, 0, 24 * 3600 * 7) &&
    (raw.submissionReason === "timeout" || raw.submissionReason === "manual") &&
    Array.isArray(raw.answers) &&
    isPlainObject(raw.scoringConfigSnapshot) &&
    isPlainObject(raw.categoryScores) &&
    isPlainObject(raw.summary);
  if (!ok) {
    diag.rejected.push(`attempt:${String(raw.attemptId ?? "?")}`);
    return null;
  }
  return raw as unknown as AttemptV1;
}

export function parseAttempts(raw: unknown, diag: ParseDiagnostics = { rejected: [] }): AttemptV1[] {
  if (!Array.isArray(raw)) {
    if (raw !== null && raw !== undefined) diag.rejected.push("attempts");
    return [];
  }
  const seen = new Set<string>();
  const out: AttemptV1[] = [];
  for (const item of raw) {
    const attempt = parseAttempt(item, diag);
    if (attempt === null) continue;
    // Immutable: record dengan ID sama yang muncul lagi diabaikan.
    if (seen.has(attempt.attemptId)) {
      diag.rejected.push(`attempt-dup:${attempt.attemptId}`);
      continue;
    }
    seen.add(attempt.attemptId);
    out.push(attempt);
  }
  return out;
}

/** Tryout attempt: day null diizinkan hanya dengan field tryout lengkap. */
function tryoutAttemptFieldsValid(raw: Record<string, unknown>): boolean {
  if (typeof raw.tryoutId !== "string" || raw.tryoutId.length === 0 || raw.tryoutId.length > 64) return false;
  if (typeof raw.setId !== "string" || raw.setId.length === 0 || raw.setId.length > 64) return false;
  if (!Number.isInteger(raw.tryoutLevel) || (raw.tryoutLevel as number) < 1 || (raw.tryoutLevel as number) > 5) return false;
  if (!Array.isArray(raw.questionOrder) || (raw.questionOrder as unknown[]).length === 0) return false;
  if (!(raw.questionOrder as unknown[]).every((id) => typeof id === "string")) return false;
  return raw.examMode === "mini" || raw.examMode === "real";
}

/** Tryout draft: day null diizinkan hanya dengan field tryout lengkap. */
function tryoutFieldsValid(raw: Record<string, unknown>): boolean {
  if (typeof raw.tryoutId !== "string" || raw.tryoutId.length === 0 || raw.tryoutId.length > 64) return false;
  if (typeof raw.setId !== "string" || raw.setId.length === 0 || raw.setId.length > 64) return false;
  if (!Number.isInteger(raw.tryoutLevel) || (raw.tryoutLevel as number) < 1 || (raw.tryoutLevel as number) > 5) return false;
  if (!Array.isArray(raw.questionOrder) || (raw.questionOrder as unknown[]).length === 0) return false;
  if (!(raw.questionOrder as unknown[]).every((id) => typeof id === "string")) return false;
  return raw.mode === "mini" || raw.mode === "real";
}

export function parseDraft(raw: unknown, diag: ParseDiagnostics = { rejected: [] }): DraftV1 | null {
  if (!isPlainObject(raw)) {
    diag.rejected.push("draft");
    return null;
  }
  const ok =
    typeof raw.draftId === "string" && /^[A-Za-z0-9._-]{1,64}$/.test(raw.draftId) &&
    typeof raw.examId === "string" && raw.examId.length > 0 && raw.examId.length <= 64 &&
    (raw.day === null
      ? tryoutFieldsValid(raw)
      : safeNumber(raw.day, 1, 90) && Number.isInteger(raw.day)) &&
    typeof raw.mode === "string" && raw.mode.length <= 32 &&
    typeof raw.examType === "string" && raw.examType.length <= 32 &&
    safeNumber(raw.examVersion, 1, Number.MAX_SAFE_INTEGER) &&
    Array.isArray(raw.questionIds) &&
    raw.questionIds.length > 0 &&
    raw.questionIds.every((id) => typeof id === "string") &&
    Array.isArray(raw.questions) &&
    isPlainObject(raw.answers) &&
    typeof raw.currentQuestionId === "string" &&
    (raw.questionIds as string[]).includes(raw.currentQuestionId) &&
    safeNumber(raw.revision, 0, Number.MAX_SAFE_INTEGER) && Number.isInteger(raw.revision) &&
    validTimestamp(raw.startedAt) &&
    validTimestamp(raw.updatedAt) &&
    (raw.deadlineAt === null || raw.deadlineAt === undefined || validTimestamp(raw.deadlineAt)) &&
    isPlainObject(raw.scoringConfigSnapshot) &&
    typeof raw.seed === "string";
  if (!ok) {
    diag.rejected.push(`draft:${String(raw.draftId ?? "?")}`);
    return null;
  }
  return raw as unknown as DraftV1;
}

export function parseDrafts(raw: unknown, diag: ParseDiagnostics = { rejected: [] }): DraftV1[] {
  if (!Array.isArray(raw)) {
    if (raw !== null && raw !== undefined) diag.rejected.push("drafts");
    return [];
  }
  const seen = new Set<string>();
  const out: DraftV1[] = [];
  for (const item of raw) {
    const draft = parseDraft(item, diag);
    if (draft === null) continue;
    if (seen.has(draft.examId)) {
      diag.rejected.push(`draft-dup:${draft.examId}`);
      continue;
    }
    seen.add(draft.examId);
    out.push(draft);
  }
  return out;
}
