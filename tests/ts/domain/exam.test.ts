import { describe, it, expect } from "vitest";
import {
  startDraft, saveDraftAnswer, isExpired, finishAttempt, draftToPublic, examIdFor,
  MODE_DURATION_SECONDS, type DayBundleLike,
} from "@/domain/exam";
import type { PracticeQuestion } from "@/content/types";
import type { DraftV1 } from "@/types/exam";

const NOW = "2026-12-04T10:00:00.000Z";

function question(id: string, category: "TWK" | "TKP"): PracticeQuestion {
  const base = {
    schemaVersion: "1.0", id, version: 1, category, subcategory: "sub", competencyId: "c1",
    difficulty: 1, question: `soal ${id}`,
    explanation: "penjelasan", solutionSteps: [], estimatedTimeSeconds: 30,
    sourceType: "original-practice", sourceReference: null, media: [], status: "VALIDATED" as const,
    hints: [],
  };
  if (category === "TKP") {
    return {
      ...base,
      options: [
        { id: "A", text: "a" }, { id: "B", text: "b" }, { id: "C", text: "c" }, { id: "D", text: "d" },
      ],
      optionScores: { A: 5, B: 4, C: 2, D: 1 },
    } as PracticeQuestion;
  }
  return {
    ...base,
    options: [
      { id: "A", text: "a" }, { id: "B", text: "b" }, { id: "C", text: "c" }, { id: "D", text: "d" },
    ],
    correctOptionId: "A",
  } as PracticeQuestion;
}

const bundle: DayBundleLike = {
  id: "day-001",
  day: 1,
  practice: {
    guided: [question("G1", "TWK"), question("G2", "TKP")],
    independent: [question("I1", "TWK")],
    diagnostic: [question("D1", "TWK"), question("D2", "TKP"), question("D3", "TWK")],
  },
  scoringConfig: {
    schemaVersion: "1.0",
    status: "UNVERIFIED",
    skd: {
      counts: { TWK: 2, TIU: 2, TKP: 2 },
      objectivePoints: { correct: 5, wrong: 0, blank: 0 },
      tkpPoints: { minimum: 1, maximum: 5, blank: 0 },
      thresholds: { TWK: 65, TIU: 80, TKP: 166 },
    },
  },
} as unknown as DayBundleLike;

describe("domain/exam: startDraft", () => {
  it("membuat draft dengan seed, pertanyaan acak, dan durasi sesuai mode", () => {
    const draft = startDraft(bundle, "diagnostic", NOW, "seed-abc");
    expect(draft.examId).toBe("day-001-diagnostic");
    expect(draft.mode).toBe("diagnostic");
    expect(draft.seed).toBe("seed-abc");
    // Soal diacak dari pool: kumpulan ID sama, urutan bebas.
    expect([...draft.questions.map((q) => q.id)].sort()).toEqual(["D1", "D2", "D3"]);
    expect(draft.durationSeconds).toBe(MODE_DURATION_SECONDS.diagnostic);
    expect(draft.deadlineAt).toBe("2026-12-04T10:30:00.000Z");
    expect(draft.revision).toBe(0);
    expect(draft.currentQuestionId).toBeTruthy();
  });

  it("guided/independent tanpa deadline", () => {
    const draft = startDraft(bundle, "guided", NOW, "seed");
    expect(draft.durationSeconds).toBeNull();
    expect(draft.deadlineAt).toBeNull();
  });

  it("gagal bila pool kosong atau ID duplikat", () => {
    const empty = { ...bundle, practice: { ...bundle.practice, guided: [] } } as DayBundleLike;
    expect(() => startDraft(empty, "guided", NOW, "s")).toThrow(/kosong|pool/i);
    const dup = { ...bundle, practice: { ...bundle.practice, guided: [question("G1", "TWK"), question("G1", "TKP")] } } as DayBundleLike;
    expect(() => startDraft(dup, "guided", NOW, "s")).toThrow(/Duplicate/);
  });
});

describe("domain/exam: saveDraftAnswer", () => {
  it("menyimpan jawaban dan menaikkan revisi; opsi tak dikenal ditolak", () => {
    let draft = startDraft(bundle, "guided", NOW, "s");
    const qid = draft.questionIds[0];
    draft = saveDraftAnswer(draft, { questionId: qid, selectedOptionId: "B", now: NOW });
    expect(draft.revision).toBe(1);
    expect(draft.answers[qid].selectedOptionId).toBe("B");
    expect(() => saveDraftAnswer(draft, { questionId: qid, selectedOptionId: "Z", now: NOW })).toThrow(/Unknown option/);
    expect(() => saveDraftAnswer(draft, { questionId: "NOPE", selectedOptionId: "A", now: NOW })).toThrow(/Unknown question/);
  });

  it("revisi lama ditolak (konflik versi draft)", () => {
    const draft = startDraft(bundle, "guided", NOW, "s");
    expect(() => saveDraftAnswer(draft, { questionId: draft.questionIds[0], selectedOptionId: "A", now: NOW, revision: 99 })).toThrow(/revision/i);
  });
});

describe("domain/exam: deadline dan finalize", () => {
  it("isExpired hanya bila deadline lewat", () => {
    const draft = startDraft(bundle, "diagnostic", NOW, "s");
    expect(isExpired(draft, "2026-12-04T10:29:59Z")).toBe(false);
    expect(isExpired(draft, "2026-12-04T10:30:00Z")).toBe(true);
    const untimed = startDraft(bundle, "guided", NOW, "s");
    expect(isExpired(untimed, "2026-12-05T10:00:00Z")).toBe(false);
  });

  it("finishAttempt menghasilkan attempt dengan scoring snapshot dan tidak mengubah draft", () => {
    let draft = startDraft(bundle, "diagnostic", NOW, "s");
    const [q1, q2] = draft.questionIds;
    draft = saveDraftAnswer(draft, { questionId: q1, selectedOptionId: "A", now: NOW });
    draft = saveDraftAnswer(draft, { questionId: q2, selectedOptionId: "B", now: NOW });
    const snapshot = JSON.parse(JSON.stringify(draft));
    const attempt = finishAttempt(draft, NOW, 1);
    expect(attempt.attemptId).toBe(draft.draftId);
    expect(attempt.submissionReason).toBe("manual");
    expect(attempt.summary.totalPoints).toBeGreaterThan(0);
    expect(attempt.examType).toBe("practice");
    expect(attempt.contentStatus).toBe("VALIDATED");
    // Draft tidak diubah oleh finalize (finalisasi bukan mutasi draft).
    expect(draft).toEqual(snapshot);
  });

  it("finalize saat deadline lewat menandai submissionReason timeout", () => {
    const draft = startDraft(bundle, "diagnostic", NOW, "s");
    const attempt = finishAttempt(draft, "2026-12-04T11:00:00Z", 1);
    expect(attempt.submissionReason).toBe("timeout");
    expect(attempt.completedAt).toBe("2026-12-04T10:30:00.000Z");
  });
});

describe("domain/exam: draftToPublic menyembunyikan kunci jawaban", () => {
  it("soal publik tanpa correctOptionId/optionScores/explanation sebelum submit", () => {
    const draft = startDraft(bundle, "diagnostic", NOW, "s");
    const pub = draftToPublic(draft);
    for (const q of pub.questions) {
      expect(q.correctOptionId).toBeUndefined();
      expect(q.optionScores).toBeUndefined();
      expect(q.explanation).toBeUndefined();
      expect(q.solutionSteps).toBeUndefined();
      expect(q.options.every((o) => "id" in o && "text" in o)).toBe(true);
    }
  });
});

describe("domain/exam: examIdFor", () => {
  it("menghasilkan examId kanonik", () => {
    expect(examIdFor(1, "diagnostic")).toBe("day-001-diagnostic");
    expect(examIdFor(90, "tryout-skd")).toBe("day-090-tryout-skd");
  });
});

describe("domain/exam: seed tersimpan pada draft (kontrak randomization)", () => {
  it("draft final memuat seed yang dipakai randomizeQuestions", () => {
    const draft: DraftV1 = startDraft(bundle, "diagnostic", NOW, "seed-xyz");
    expect(draft.seed).toBe("seed-xyz");
    // urutan soal reproducible dari seed
    const expected = JSON.parse(JSON.stringify(draft.questions));
    const again = startDraft(bundle, "diagnostic", NOW, "seed-xyz");
    expect(again.questions).toEqual(expected);
  });
});
