/** Review offline: dari attempt lokal ke daftar kelemahan + rekomendasi. */
import type { QuestionOption } from "@/content/types";
import { hasFaultyTkp } from "@/domain/known-issues";
import type { AttemptV1 } from "@/types/attempt";

export type ReviewItem = {
  questionId: string;
  attemptId: string;
  /** Hari belajar 1–90; `null` untuk attempt tryout. */
  day: number | null;
  /** Field tryout untuk item lintas-hari. */
  tryoutId?: string;
  tryoutLevel?: 1 | 2 | 3 | 4 | 5;
  setId?: string;
  examMode?: string;
  category: string;
  competencyId: string;
  question: string;
  media?: unknown;
  options?: QuestionOption[];
  selectedOptionId?: string | null;
  correctOptionId?: string;
  bestOptionId?: string;
  outcome: string;
  explanation?: string;
  solutionSteps?: string[];
};

export type WeakCompetency = {
  competencyId: string;
  earned: number;
  maximum: number;
  percent: number;
};

function answerText(answer: Record<string, unknown>): string {
  const question = answer.question;
  return typeof question === "string" ? question : "";
}

export function analyzeAttempt(attempt: AttemptV1): ReviewItem[] {
  const items: ReviewItem[] = [];
  const faulty = hasFaultyTkp(attempt);
  for (const answer of attempt.answers) {
    const outcome = String(answer.outcome);
    const isTkp = answer.category === "TKP";
    if (isTkp && faulty) continue;
    const wrong =
      outcome === "wrong" ||
      outcome === "blank" ||
      (isTkp && typeof answer.earnedPoints === "number" && typeof answer.maximumPoints === "number"
        ? answer.earnedPoints < answer.maximumPoints
        : false);
    if (!wrong) continue;
    items.push({
      questionId: String(answer.questionId ?? answer.id ?? ""),
      attemptId: attempt.attemptId,
      day: attempt.day,
      tryoutId: attempt.tryoutId,
      tryoutLevel: attempt.tryoutLevel,
      setId: attempt.setId,
      examMode: attempt.examMode,
      category: String(answer.category ?? ""),
      competencyId: String(answer.competencyId ?? ""),
      question: answerText(answer),
      media: answer.media,
      options: answer.options as QuestionOption[] | undefined,
      selectedOptionId: (answer.selectedOptionId as string | null) ?? null,
      correctOptionId: answer.correctOptionId as string | undefined,
      bestOptionId: answer.bestOptionId as string | undefined,
      outcome,
      explanation: answer.explanation as string | undefined,
      solutionSteps: answer.solutionSteps as string[] | undefined,
    });
  }
  return items;
}

export function weakCompetencies(attempts: AttemptV1[]): WeakCompetency[] {
  const groups = new Map<string, { earned: number; maximum: number }>();
  for (const attempt of attempts) {
    for (const answer of attempt.answers) {
      if (answer.category === "TKP" && hasFaultyTkp(attempt)) continue;
      const competency = answer.competencyId;
      if (typeof competency !== "string" || competency === "") continue;
      const earned = typeof answer.earnedPoints === "number" ? answer.earnedPoints : null;
      const maximum = typeof answer.maximumPoints === "number" ? answer.maximumPoints : null;
      if (earned === null || maximum === null || maximum <= 0) continue;
      const group = groups.get(competency) ?? { earned: 0, maximum: 0 };
      group.earned += earned;
      group.maximum += maximum;
      groups.set(competency, group);
    }
  }
  return [...groups.entries()]
    .map(([competencyId, group]) => ({
      competencyId,
      earned: group.earned,
      maximum: group.maximum,
      percent: Math.round((group.earned / group.maximum) * 100),
    }))
    .sort((a, b) => a.percent - b.percent);
}

/** Rekomendasi hari belajar: kompetensi lemah → paket hari yang memuatnya. */
export function recommendations(
  weak: WeakCompetency[],
  competencyDays: Map<string, number[]>,
): Array<{ competencyId: string; days: number[] }> {
  return weak
    .map((item) => ({
      competencyId: item.competencyId,
      days: [...(competencyDays.get(item.competencyId) ?? [])].sort((a, b) => a - b).slice(0, 5),
    }))
    .filter((item) => item.days.length > 0);
}
