/** Port core/deadline.py — perhitungan waktu tanpa jam server. */
export function deadlineAt(startedAt: string, durationSeconds: number): Date {
  const start = new Date(startedAt);
  if (Number.isNaN(start.getTime())) {
    throw new Error(`Invalid startedAt: ${startedAt}`);
  }
  return new Date(start.getTime() + durationSeconds * 1000);
}

export function remainingSeconds(startedAt: string, durationSeconds: number, now: string | Date): number {
  const nowDate = typeof now === "string" ? new Date(now) : now;
  const diff = (deadlineAt(startedAt, durationSeconds).getTime() - nowDate.getTime()) / 1000;
  return Math.min(durationSeconds, Math.max(0, Math.ceil(diff)));
}
