import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import {
  scoreAttempt, scoreObjective, scoreTkp, type AnswerSnapshot, type ExamConfig,
} from "@/domain/scoring";

const ROOT = resolve(__dirname, "../../..");
const fixture = JSON.parse(
  readFileSync(join(ROOT, "scripts", "scoring-parity.json"), "utf8")
) as {
  answers: AnswerSnapshot[];
  config: ExamConfig;
  expected: ReturnType<typeof scoreAttempt>;
};

describe("scoring: paritas dengan core/scoring.py (fixture hasil Python)", () => {
  it("attempt campuran menghasilkan skor identik dengan Python", () => {
    const result = scoreAttempt(fixture.answers, fixture.config);
    expect(result).toEqual(fixture.expected);
  });

  it("scoreObjective hanya menerima TWK/TIU; scoreTkp hanya TKP", () => {
    expect(() => scoreObjective([fixture.answers[4]], fixture.config)).toThrow(/Unsupported scoring category/);
    expect(() => scoreTkp([fixture.answers[0]], fixture.config)).toThrow(/Unsupported scoring category/);
  });

  it("config UNVERIFIED mewarisi status tanpa klaim lulus", () => {
    const config = { ...fixture.config, status: "UNVERIFIED" } as ExamConfig;
    const result = scoreAttempt(fixture.answers, config);
    expect(result.summary.thresholdStatus).toBe("UNVERIFIED");
    expect(result.categoryScores.TWK.thresholdStatus).toBe("UNVERIFIED");
  });

  it("tolak snapshot rusak: opsi <2, opsi duplikat, selected di luar opsi, kunci hilang", () => {
    const dup = { ...fixture.answers[0], options: [{ id: "A", text: "a" }, { id: "A", text: "b" }] };
    expect(() => scoreAttempt([dup], fixture.config)).toThrow(/distinct options/);

    const outside = { ...fixture.answers[0], selectedOptionId: "Z" };
    expect(() => scoreAttempt([outside], fixture.config)).toThrow(/missing from the answer snapshot/);

    const noKey = { ...fixture.answers[0], correctOptionId: undefined } as unknown as AnswerSnapshot;
    expect(() => scoreAttempt([noKey], fixture.config)).toThrow(/answer key is missing/i);
  });

  it("tolak bobot TKP di luar batas atau tidak lengkap", () => {
    const bad = { ...fixture.answers[4], optionScores: { A: 0, B: 5, C: 2, D: 3 } };
    expect(() => scoreAttempt([bad], fixture.config)).toThrow(/weight within configured bounds/);
    const missing = { ...fixture.answers[4], optionScores: { A: 1, B: 5, C: 2 } };
    expect(() => scoreAttempt([missing], fixture.config)).toThrow(/weight within configured bounds/);
  });

  it("ambang NOT_APPLICABLE saat jumlah soal kategori tidak sesuai counts (status VERIFIED)", () => {
    const partial = fixture.answers.slice(0, 3);
    const result = scoreAttempt(partial, fixture.config);
    expect(result.summary.thresholdStatus).toBe("NOT_APPLICABLE");
  });
});
