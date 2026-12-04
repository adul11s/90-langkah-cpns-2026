/**
 * Port murni dari core/scoring.py (server Python).
 * Kontrak paritas: input snapshot yang sama wajib menghasilkan output yang
 * sama dengan implementasi Python — dibuktikan oleh fixture
 * scripts/scoring-parity.json yang expected-nya dihasilkan Python.
 * Tidak bergantung pada browser atau server.
 */

export type ObjectiveCategory = "TWK" | "TIU";
export type SkdCategory = ObjectiveCategory | "TKP";
export type ScoringCategory = SkdCategory | "SKB";

export type ThresholdStatus =
  | "PASS"
  | "BELOW_THRESHOLD"
  | "NOT_APPLICABLE"
  | "VERIFIED"
  | "UNVERIFIED"
  | string;

export type ExamConfig = {
  schemaVersion?: string;
  status: string;
  skd: {
    counts?: Record<string, number>;
    objectivePoints: { correct: number; wrong: number; blank: number };
    tkpPoints: { minimum: number; maximum: number; blank: number };
    thresholds?: Record<string, number>;
  };
  skb?: {
    status?: string;
    objectivePoints: { correct: number; wrong: number; blank: number };
  };
  [key: string]: unknown;
};

export type QuestionOption = { id: string; text: string };

export type AnswerSnapshot = {
  id: string;
  category: string;
  question?: string;
  options: QuestionOption[];
  correctOptionId?: string;
  optionScores?: Record<string, number>;
  selectedOptionId?: string | null;
  competencyId?: string;
  topic?: string;
  version?: number;
  questionId?: string;
  questionVersion?: number;
  optionOrder?: string[];
  timeSpentSeconds?: number;
  [key: string]: unknown;
};

export type CategoryScore = {
  questionCount: number;
  earnedPoints: number;
  maximumPoints: number;
  thresholdStatus: ThresholdStatus;
};

export type ScoreResult = {
  schemaVersion: string;
  scoringConfigSnapshot: ExamConfig;
  summary: {
    totalPoints: number;
    maximumPoints: number;
    objective: { correct: number; wrong: number; blank: number };
    tkpPoints: number;
    thresholdStatus: ThresholdStatus;
  };
  categoryScores: Record<string, CategoryScore>;
  answers: AnswerSnapshot[];
};

const OBJECTIVE_CATEGORIES: readonly string[] = ["TWK", "TIU"];
export const SKD_CATEGORIES: readonly SkdCategory[] = ["TWK", "TIU", "TKP"];

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function scoreObjective(answers: AnswerSnapshot[], config: ExamConfig): ScoreResult {
  return scoreAnswers(answers, config, OBJECTIVE_CATEGORIES);
}

export function scoreTkp(answers: AnswerSnapshot[], config: ExamConfig): ScoreResult {
  return scoreAnswers(answers, config, ["TKP"]);
}

export function scoreAttempt(answers: AnswerSnapshot[], config: ExamConfig): ScoreResult {
  return scoreAnswers(answers, config, SKD_CATEGORIES);
}

function isInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value);
}

function scoreAnswers(
  answers: AnswerSnapshot[],
  config: ExamConfig,
  allowedCategories: readonly string[],
): ScoreResult {
  const rules = config.skd;
  const status = config.status;
  const categoryScores: Record<string, CategoryScore> = {};
  const scoredAnswers: AnswerSnapshot[] = [];
  const objective = { correct: 0, wrong: 0, blank: 0 };

  for (const submitted of answers) {
    const category = submitted.category;
    if (!allowedCategories.includes(category)) {
      throw new Error(`Unsupported scoring category: ${JSON.stringify(category)}`);
    }

    const answer = clone(submitted);
    const selected = answer.selectedOptionId ?? null;
    const optionIds = answer.options.map((option) => option.id);
    if (optionIds.length < 2 || new Set(optionIds).size !== optionIds.length) {
      throw new Error("Answer snapshot must have distinct options");
    }
    if (selected !== null && !optionIds.includes(selected)) {
      throw new Error("Selected option is missing from the answer snapshot");
    }

    let outcome: string;
    let earned: number;
    let maximum: number;
    if (category === "TKP") {
      [outcome, earned, maximum] = tkpPoints(answer, optionIds, selected, rules.tkpPoints);
    } else {
      [outcome, earned, maximum] = objectivePoints(answer, optionIds, selected, rules.objectivePoints);
      objective[outcome as keyof typeof objective] += 1;
    }

    answer.selectedOptionId = selected;
    answer.outcome = outcome;
    answer.earnedPoints = earned;
    answer.maximumPoints = maximum;
    scoredAnswers.push(answer);

    const total = (categoryScores[category] ??= {
      questionCount: 0,
      earnedPoints: 0,
      maximumPoints: 0,
      thresholdStatus: "",
    });
    total.questionCount += 1;
    total.earnedPoints += earned;
    total.maximumPoints += maximum;
  }

  for (const [category, total] of Object.entries(categoryScores)) {
    total.thresholdStatus = thresholdStatus(category, total, rules, status);
  }

  let overallThreshold: ThresholdStatus = status;
  if (status === "VERIFIED") {
    const presentCategories = Object.keys(categoryScores);
    const allPresent =
      SKD_CATEGORIES.every((category) => presentCategories.includes(category)) &&
      presentCategories.length === SKD_CATEGORIES.length;
    if (
      !allPresent ||
      Object.values(categoryScores).some((total) => total.thresholdStatus === "NOT_APPLICABLE")
    ) {
      overallThreshold = "NOT_APPLICABLE";
    } else if (Object.values(categoryScores).every((total) => total.thresholdStatus === "PASS")) {
      overallThreshold = "PASS";
    } else {
      overallThreshold = "BELOW_THRESHOLD";
    }
  }

  return {
    schemaVersion: "1.0",
    scoringConfigSnapshot: clone(config),
    summary: {
      totalPoints: Object.values(categoryScores).reduce((sum, total) => sum + total.earnedPoints, 0),
      maximumPoints: Object.values(categoryScores).reduce((sum, total) => sum + total.maximumPoints, 0),
      objective,
      tkpPoints: categoryScores.TKP?.earnedPoints ?? 0,
      thresholdStatus: overallThreshold,
    },
    categoryScores,
    answers: scoredAnswers,
  };
}

function objectivePoints(
  answer: AnswerSnapshot,
  optionIds: string[],
  selected: string | null,
  points: { correct: number; wrong: number; blank: number },
): [string, number, number] {
  const correct = answer.correctOptionId;
  if (correct === undefined || !optionIds.includes(correct)) {
    throw new Error("Answer key is missing from the answer snapshot");
  }
  const maximum = points.correct;
  if (
    !isInteger(maximum) ||
    maximum < 1 ||
    !isInteger(points.wrong) ||
    points.wrong < 0 ||
    points.wrong > maximum ||
    !isInteger(points.blank) ||
    points.blank < 0 ||
    points.blank > maximum
  ) {
    throw new Error("Invalid objective points");
  }
  let outcome: keyof typeof points;
  if (selected === null) {
    outcome = "blank";
  } else if (selected === correct) {
    outcome = "correct";
  } else {
    outcome = "wrong";
  }
  return [outcome, points[outcome], maximum];
}

function tkpPoints(
  answer: AnswerSnapshot,
  optionIds: string[],
  selected: string | null,
  points: { minimum: number; maximum: number; blank: number },
): [string, number, number] {
  const { minimum, maximum: cap, blank } = points;
  if (
    !isInteger(minimum) ||
    !isInteger(cap) ||
    !isInteger(blank) ||
    !(0 <= blank && blank < minimum && minimum <= cap)
  ) {
    throw new Error("Invalid TKP points");
  }
  const weights = answer.optionScores;
  if (
    weights === undefined ||
    weights === null ||
    typeof weights !== "object" ||
    new Set(Object.keys(weights)).size !== Object.keys(weights).length ||
    Object.keys(weights).length !== optionIds.length ||
    !optionIds.every((id) => id in weights) ||
    !Object.values(weights).every(
      (weight) => isInteger(weight) && minimum <= weight && weight <= cap,
    )
  ) {
    throw new Error("Each TKP option must have a weight within configured bounds");
  }

  let best = optionIds[0];
  for (const id of optionIds) {
    if ((weights as Record<string, number>)[id] > (weights as Record<string, number>)[best]) {
      best = id;
    }
  }
  // Python: best = max(option_ids, key=weights.__getitem__) — tie dipecah urutan opsi pertama.
  const maximum = (weights as Record<string, number>)[best];
  if ((answer.bestOptionId === undefined)) answer.bestOptionId = best;
  if ((weights as Record<string, number>)[answer.bestOptionId as string] !== maximum) {
    throw new Error("TKP best option must have the highest weight");
  }
  if (selected === null) {
    return ["blank", blank, maximum];
  }
  return ["weighted", (weights as Record<string, number>)[selected], maximum];
}

function thresholdStatus(
  category: string,
  total: CategoryScore,
  rules: ExamConfig["skd"],
  status: string,
): ThresholdStatus {
  if (status !== "VERIFIED") {
    return status;
  }
  if (total.questionCount !== rules.counts?.[category]) {
    return "NOT_APPLICABLE";
  }
  if (total.earnedPoints >= (rules.thresholds?.[category] ?? 0)) {
    return "PASS";
  }
  return "BELOW_THRESHOLD";
}

/**
 * Port dari core/exam_pools.py score_questions: gabungkan soal SKD dan SKB.
 * Soal SKB dinilai sebagai objektif dengan aturan skb (fallback ke aturan SKD).
 */
export function scoreQuestions(answers: AnswerSnapshot[], config: ExamConfig, examType: string): ScoreResult {
  const skdAnswers = answers.filter((answer) => answer.category !== "SKB");
  const skbAnswers = answers.filter((answer) => answer.category === "SKB");
  const result = scoreAttempt(skdAnswers, config);
  if (skbAnswers.length === 0) {
    return result;
  }

  const rules: ExamConfig["skb"] = clone(
    config.skb ?? {
      status: "UNVERIFIED",
      objectivePoints: config.skd.objectivePoints,
    },
  );
  const scored = scoreObjective(
    skbAnswers.map((answer) => ({ ...answer, category: "TWK" })),
    {
      status: "NOT_APPLICABLE",
      skd: { objectivePoints: rules.objectivePoints },
    } as ExamConfig,
  );
  for (const answer of scored.answers) {
    answer.category = "SKB";
  }
  const combined = [...result.answers];
  const skb = [...scored.answers];
  result.answers = answers.map((answer) =>
    answer.category === "SKB" ? (skb.shift() as AnswerSnapshot) : (combined.shift() as AnswerSnapshot),
  );
  result.categoryScores.SKB = scored.categoryScores.TWK;
  result.scoringConfigSnapshot.skb = rules;
  result.summary.totalPoints += scored.summary.totalPoints;
  result.summary.maximumPoints += scored.summary.maximumPoints;
  result.summary.objective.correct += scored.summary.objective.correct;
  result.summary.objective.wrong += scored.summary.objective.wrong;
  result.summary.objective.blank += scored.summary.objective.blank;
  if (examType === "tryout-skb") {
    result.summary.thresholdStatus = "NOT_APPLICABLE";
  }
  return result;
}
