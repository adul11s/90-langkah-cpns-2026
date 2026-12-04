/** Progres belajar — port kontrak dari core/attendance.py dan plan storage. */
import type { ProgressV1 } from "@/types/progress";

export type { ProgressV1 } from "@/types/progress";

export function buildInitialProgress(updatedAt: string = new Date().toISOString()): ProgressV1 {
  return {
    schemaVersion: 1,
    currentDay: 1,
    completedDays: [],
    lessonStates: {},
    updatedAt,
  };
}

export function lessonStatus(
  progress: ProgressV1,
  day: number,
): ProgressV1["lessonStates"][string]["status"] {
  return progress.lessonStates[String(day)]?.status ?? "NOT_STARTED";
}

/** Menandai hari selesai — idempotent: memanggil ulang tidak mengubah data. */
export function markLessonCompleted(progress: ProgressV1, day: number, now: string): ProgressV1 {
  const key = String(day);
  const existing = progress.lessonStates[key];
  if (existing?.status === "COMPLETED") {
    return progress;
  }
  const completedDays = progress.completedDays.includes(day)
    ? [...progress.completedDays].sort((a, b) => a - b)
    : [...progress.completedDays, day].sort((a, b) => a - b);
  return {
    ...progress,
    currentDay: Math.max(progress.currentDay, Math.min(90, day + 1)),
    completedDays,
    lessonStates: {
      ...progress.lessonStates,
      [key]: {
        status: "COMPLETED",
        startedAt: existing?.startedAt ?? progress.updatedAt,
        completedAt: existing?.completedAt ?? now,
      },
    },
    updatedAt: now,
  };
}
