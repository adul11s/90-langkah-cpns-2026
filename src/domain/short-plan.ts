/** Jalur Cepat SKD: menyebar materi terpenting ke hari yang tersisa sebelum ujian. */
export type PlanItem = { type: "lesson"; day: number } | { type: "tryout"; mode: "mini" | "real" } | { type: "rest" };
export type PlanDay = { date: string; items: PlanItem[] };

/** Hari materi SKD, dari yang paling mendesak. SKB dan hari latihan umum tidak disertakan. */
export const SKD_PRIORITY = [
  3, 5, 18, 12, 6, 17, 19, 25, 22, 27, 20, 23, 21, 29, 24, 32, 37, 28, 10, 38,
  2, 34, 13, 31, 11, 36, 15, 4, 9, 16, 33, 35, 8, 48, 47, 49, 50, 42, 57, 58, 56, 43,
];
const MAX_PER_DAY = 2;
const DAY_MS = 86_400_000;
const parse = (iso: string) => Date.parse(`${iso}T00:00:00Z`);
const format = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Tanggal lokal perangkat dalam bentuk YYYY-MM-DD. */
export function localDate(now: Date = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}
export const isIsoDate = (value: unknown): value is string =>
  typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(parse(value)) && format(parse(value)) === value;
export const daysUntil = (today: string, exam: string) => Math.round((parse(exam) - parse(today)) / DAY_MS);

export function buildShortPlan(today: string, exam: string, completed: number[] = []): { daysLeft: number; days: PlanDay[]; dropped: number[] } {
  const daysLeft = daysUntil(today, exam);
  if (daysLeft <= 0) return { daysLeft, days: [], dropped: [] };
  const done = new Set(completed);
  const queue = SKD_PRIORITY.filter((day) => !done.has(day));
  // H-1 istirahat; tryout penuh tiap hari ke-5 dan pada H-3.
  const kinds = Array.from({ length: daysLeft }, (_, i) => {
    const before = daysLeft - i;
    if (before === 1) return "rest";
    if (before === 3 || (before > 5 && (i + 1) % 5 === 0)) return "tryout";
    return "study";
  });
  const studyDays = kinds.filter((k) => k === "study").length;
  const kept = queue.slice(0, studyDays * MAX_PER_DAY);
  let left = studyDays, cursor = 0;
  const days = kinds.map((kind, i): PlanDay => {
    const date = format(parse(today) + i * DAY_MS);
    if (kind === "rest") return { date, items: [{ type: "rest" }] };
    if (kind === "tryout") return { date, items: [{ type: "tryout", mode: "real" }] };
    const take = Math.ceil((kept.length - cursor) / left);
    left -= 1;
    const items: PlanItem[] = kept.slice(cursor, cursor + take).map((day) => ({ type: "lesson", day }));
    cursor += take;
    return { date, items: items.length > 0 ? items : [{ type: "tryout", mode: "mini" }] };
  });
  return { daysLeft, days, dropped: queue.slice(kept.length) };
}
