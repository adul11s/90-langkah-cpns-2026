import { describe, it, expect } from "vitest";
import {
  validateTryoutSet, pickSetId, startTryoutDraft, finishTryoutAttempt, catalogSets,
} from "@/domain/tryout";
import { saveDraftAnswer } from "@/domain/exam";
import type { TryoutManifest, TryoutSet, TryoutQuestion } from "@/content/types";
import type { AttemptV1 } from "@/types/attempt";

const NOW = "2026-12-04T10:00:00.000Z";

function makeSet(overrides: Partial<Record<string, unknown>> = {}): TryoutSet {
  const questions: TryoutQuestion[] = [];
  const add = (category: "TWK" | "TIU" | "TKP", count: number) => {
    for (let i = 0; i < count; i += 1) {
      const id = `${category}-${questions.length + 1}`;
      const base = {
        schemaVersion: "1.0", id, version: 1, category, subcategory: "sub", competencyId: "c1",
        difficulty: 3, question: `soal ${id} tentang topik unik ${id}`,
        estimatedTimeSeconds: 60, sourceType: "tryout-set", sourceReference: null,
        media: [], status: "VALIDATED", sourceQuestionId: `day-001-${id}`,
      };
      if (category === "TKP") {
        questions.push({
          ...base,
          options: [{ id: "A", text: "a" }, { id: "B", text: "b" }, { id: "C", text: "c" }, { id: "D", text: "d" }, { id: "E", text: "e" }],
          optionScores: { A: 5, B: 4, C: 3, D: 2, E: 1 },
          explanation: `penjelasan ${id}`,
          solutionSteps: ["langkah"],
        } as unknown as TryoutQuestion);
      } else {
        questions.push({
          ...base,
          options: [{ id: "A", text: "a" }, { id: "B", text: "b" }, { id: "C", text: "c" }, { id: "D", text: "d" }],
          correctOptionId: "A",
          explanation: `penjelasan ${id}`,
          solutionSteps: ["langkah"],
        } as unknown as TryoutQuestion);
      }
    }
  };
  add("TWK", 30); add("TIU", 35); add("TKP", 45);
  return {
    schemaVersion: "1.0", setId: "tryout-skd-l3-s01", title: "Set 3", examType: "tryout-skd",
    level: 3, status: "VALIDATED", version: 1, sourceIds: ["s1"],
    blueprint: { TWK: 30, TIU: 35, TKP: 45 }, questionCount: 110, questions,
    ...overrides,
  } as unknown as TryoutSet;
}

function manifestWith(...sets: TryoutSet[]): TryoutManifest {
  return {
    schemaVersion: "1.0", examType: "tryout-skd",
    sets: sets.map((s) => ({
      setId: s.setId, title: s.title, level: s.level, status: s.status,
      version: s.version, blueprint: s.blueprint, questionCount: s.questionCount,
      file: `sets/${s.setId}.json`,
    })),
  };
}

describe("domain/tryout: validateTryoutSet (gate 1–5 spec)", () => {
  it("set valid → tanpa error", () => {
    expect(validateTryoutSet(makeSet())).toEqual([]);
  });

  it("blueprint dilanggar → error", () => {
    const set = makeSet();
    (set.questions as TryoutQuestion[]).pop();
    set.questionCount = 109;
    const errors = validateTryoutSet(set);
    expect(errors.join("\n")).toMatch(/blueprint/i);
  });

  it("ID duplikat dan teks duplikat → error", () => {
    const set = makeSet();
    set.questions[1] = { ...set.questions[0], id: set.questions[0].id };
    expect(validateTryoutSet(set).join("\n")).toMatch(/ID.*duplikat/i);
    const set2 = makeSet();
    set2.questions[1] = { ...set2.questions[0], id: "TIU-999" };
    expect(validateTryoutSet(set2).join("\n")).toMatch(/teks.*duplikat/i);
  });

  it("kunci hilang (objektif) dan bobot invalid (TKP) → error", () => {
    const set = makeSet();
    delete (set.questions[0] as Partial<TryoutQuestion>).correctOptionId;
    expect(validateTryoutSet(set).join("\n")).toMatch(/kunci/i);
    const set2 = makeSet();
    const firstTkp = set2.questions.findIndex((q) => q.category === "TKP");
    (set2.questions[firstTkp].optionScores as Record<string, number>).A = 0;
    expect(validateTryoutSet(set2).join("\n")).toMatch(/bobot/i);
  });

  it("pembahasan kosong → error", () => {
    const set = makeSet();
    (set.questions[0].explanation as string | undefined) = "";
    expect(validateTryoutSet(set).join("\n")).toMatch(/pembahasan/i);
  });

  it("soal DRAFT di set VALIDATED → error", () => {
    const set = makeSet();
    (set.questions[0].status as string) = "DRAFT";
    expect(validateTryoutSet(set).join("\n")).toMatch(/VALIDATED/i);
  });
});

describe("domain/tryout: katalog dan selector", () => {
  const l2 = makeSet({ setId: "tryout-skd-l2-s01", level: 2 });
  const l3draft = makeSet({ setId: "tryout-skd-l3-s01-draft", level: 3, status: "DRAFT" });
  const l5 = makeSet({ setId: "tryout-skd-l5-s01", level: 5 });
  const manifest = manifestWith(l2, l3draft, l5);

  it("catalogSets hanya menampilkan set VALIDATED", () => {
    expect(catalogSets(manifest).map((s) => s.setId)).toEqual(["tryout-skd-l2-s01", "tryout-skd-l5-s01"]);
  });

  it("pickSetId deterministik dari seed dan hanya set VALIDATED", () => {
    expect(pickSetId(manifest, "real", 2, "seed-a")).toBe("tryout-skd-l2-s01");
    expect(pickSetId(manifest, "real", 2, "seed-a")).toBe(pickSetId(manifest, "real", 2, "seed-a"));
    // level tanpa set VALIDATED → fallback tetap dari set VALIDATED
    expect(pickSetId(manifest, "real", 4, "seed-a")).toMatch(/tryout-skd-l(2|5)/);
  });

  it("pickSetId 'any' memilih di antara set VALIDATED", () => {
    expect(pickSetId(manifest, "real", "any", "seed-b")).toMatch(/tryout-skd-l(2|5)/);
  });
});

describe("domain/tryout: draft mini/real", () => {
  it("mini subset tepat 10 TWK + 10 TIU + 10 TKP dari set yang sama; reproducible", () => {
    const set = makeSet();
    const a = startTryoutDraft(set, "mini", "seed-1", NOW, "tr-1");
    const b = startTryoutDraft(set, "mini", "seed-1", NOW, "tr-1");
    const counts = { TWK: 0, TIU: 0, TKP: 0 };
    for (const q of a.questions) counts[q.category as keyof typeof counts] += 1;
    expect(counts).toEqual({ TWK: 10, TIU: 10, TKP: 10 });
    expect(a.questions.map((q) => q.id)).toEqual(b.questions.map((q) => q.id));
    expect(a.questionIds).toEqual(a.questionOrder);
    expect(a.day).toBeNull();
    expect(a.tryoutId).toBe("tr-1");
    expect(a.setId).toBe(set.setId);
    expect(a.durationSeconds).toBe(1800);
    expect(a.deadlineAt).toBe("2026-12-04T10:30:00.000Z");
    expect(a.examType).toBe("tryout-skd");
  });

  it("real memakai seluruh 110 soal; durasi 100 menit", () => {
    const draft = startTryoutDraft(makeSet(), "real", "s", NOW, "tr-2");
    expect(draft.questions.length).toBe(110);
    expect(draft.durationSeconds).toBe(6000);
    expect(draft.deadlineAt).toBe("2026-12-04T11:40:00.000Z");
  });
});

describe("domain/tryout: finish attempt", () => {
  const attempts: AttemptV1[] = [];

  it("manual submit: skor dari scoring, setId, attemptNumber, draft tak berubah", () => {
    const draft = startTryoutDraft(makeSet(), "mini", "seed-2", NOW, "tr-3");
    const answered = saveDraftAnswer(draft, { questionId: draft.questionIds[0], selectedOptionId: "A", now: NOW });
    const snapshot = JSON.parse(JSON.stringify(answered));
    const attempt = finishTryoutAttempt(answered, NOW, attempts);
    expect(attempt.attemptId).toBe("tr-3");
    expect(attempt.examType).toBe("tryout-skd");
    expect(attempt.examMode).toBe("mini");
    expect(attempt.setId).toBe(draft.setId);
    expect(attempt.day).toBeNull();
    expect(attempt.submissionReason).toBe("manual");
    expect(attempt.summary.totalPoints).toBeGreaterThan(0);
    expect(answered).toEqual(snapshot);
    attempts.push(attempt);
  });

  it("expired → submissionReason timeout dan completedAt = deadlineAt", () => {
    const draft = startTryoutDraft(makeSet(), "mini", "seed-3", NOW, "tr-4");
    const attempt = finishTryoutAttempt(draft, "2026-12-04T10:31:00.000Z", []);
    expect(attempt.submissionReason).toBe("timeout");
    expect(attempt.completedAt).toBe(draft.deadlineAt);
  });

  it("answer dapat disimpan lewat saveDraftAnswer (revisi naik)", () => {
    const draft = startTryoutDraft(makeSet(), "mini", "seed-4", NOW, "tr-5");
    const next = saveDraftAnswer(draft, { questionId: draft.questionIds[0], selectedOptionId: "B", now: NOW });
    expect(next.revision).toBe(1);
    expect(next.answers[draft.questionIds[0]].selectedOptionId).toBe("B");
  });
});
