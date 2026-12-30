/** Selector murni: ringkasan dashboard dsb. dari state + konten manifest. */
import type { ContentIndex, Roadmap } from "@/content/types";
import type { AppState } from "@/state/persistence";

export type PhaseInfo = {
  name: string;
  startDay: number;
  endDay: number;
};

export const PHASES: PhaseInfo[] = [
  { name: "Fundamental", startDay: 1, endDay: 30 },
  { name: "Pengembangan", startDay: 31, endDay: 60 },
  { name: "SKB Kebijakan", startDay: 61, endDay: 90 },
];

export function phaseForDay(day: number): PhaseInfo | null {
  return PHASES.find((phase) => day >= phase.startDay && day <= phase.endDay) ?? null;
}

export function dashboardSummary(state: AppState, roadmap: Roadmap, index: ContentIndex) {
  const completedDays = state.progress?.completedDays ?? [];
  const percent = Math.round((completedDays.length / 90) * 100);
  const currentDay = state.progress?.currentDay ?? 1;
  const activePhase = phaseForDay(currentDay);
  const attempts = [...state.attempts].sort((a, b) => (a.completedAt < b.completedAt ? 1 : -1));
  const lastAttempt = attempts[0] ?? null;
  const best = attempts.reduce<{ attemptId: string; percent: number } | null>((bestItem, attempt) => {
    const max = attempt.summary.maximumPoints;
    if (!max) return bestItem;
    const percent = Math.round((attempt.summary.totalPoints / max) * 100);
    if (bestItem === null || percent > bestItem.percent) {
      return { attemptId: attempt.attemptId, percent };
    }
    return bestItem;
  }, null);
  const titleByDay = new Map(index.indexedDays.map((lesson) => [lesson.day, lesson.title]));
  const nextTitle = titleByDay.get(currentDay) ?? roadmap.days[currentDay - 1]?.title ?? null;
  return {
    hasProfile: state.profile !== null,
    username: state.profile?.username ?? null,
    targetMinistry: state.profile?.targetMinistry ?? null,
    targetScore: state.profile?.targetScore ?? null,
    completedCount: completedDays.length,
    percentComplete: percent,
    currentDay,
    activePhase,
    nextTitle,
    lastAttempt,
    bestAttemptPercent: best?.percent ?? null,
    degraded: state.attempts.length === 0 && completedDays.length === 0 && state.profile === null,
  };
}
