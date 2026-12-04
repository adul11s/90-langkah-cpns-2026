import { describe, it, expect } from "vitest";
import { renderMarkdownBlocks, type MarkdownBlock } from "@/components/lessons/Markdown";
import { analyzeAttempt, weakCompetencies, type ReviewItem } from "@/domain/review";
import type { AttemptV1 } from "@/types/attempt";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { MarkdownView } from "@/components/lessons/Markdown";

describe("components/lessons/Markdown: blok dasar", () => {
  it("mengurai heading, list, dan paragraf", () => {
    const md = "# Judul\n\nparagraf satu.\n\n- item a\n- item b\n\n## Sub\n\n1. langkah\n2. langkah dua\n";
    const blocks: MarkdownBlock[] = renderMarkdownBlocks(md);
    expect(blocks).toEqual([
      { type: "heading", level: 1, text: "Judul" },
      { type: "paragraph", text: "paragraf satu." },
      { type: "list", ordered: false, items: ["item a", "item b"] },
      { type: "heading", level: 2, text: "Sub" },
      { type: "list", ordered: true, items: ["langkah", "langkah dua"] },
    ]);
  });

  it("escape aman: teks tidak dieksekusi sebagai HTML", () => {
    const blocks = renderMarkdownBlocks("teks <script>alert(1)</script>");
    expect(blocks[0]).toEqual({ type: "paragraph", text: "teks <script>alert(1)</script>" });
  });

  it("mengurai tabel Markdown menjadi header dan baris", () => {
    const blocks = renderMarkdownBlocks("| Menit | Kegiatan |\n| --- | --- |\n| 0–5 | Siapkan timer. |\n");
    expect(blocks).toEqual([
      {
        type: "table",
        headers: ["Menit", "Kegiatan"],
        rows: [["0–5", "Siapkan timer."]],
      },
    ]);
  });

  it("mengurai fenced code block tanpa menggabungkan barisnya", () => {
    const blocks = renderMarkdownBlocks("```text\nLaci\n└── Map\n```\n");
    expect(blocks).toEqual([{ type: "code", language: "text", text: "Laci\n└── Map" }]);
  });

  it("menampilkan status referensi sebagai bold tanpa backtick", () => {
    const html = renderToStaticMarkup(createElement(MarkdownView, { markdown: "- `VERIFIED` — sumber resmi" }));
    expect(html).toContain("<strong>VERIFIED</strong>");
    expect(html).not.toContain("<code>VERIFIED</code>");
  });
});

describe("domain/review: analisis offline", () => {
  const attempt: AttemptV1 = {
    attemptId: "a1", examId: "day-001-diagnostic", examVersion: 1, day: 1,
    examType: "practice", examMode: "diagnostic", attemptNumber: 1,
    startedAt: "2026-12-04T10:00:00Z", completedAt: "2026-12-04T10:20:00Z",
    durationSeconds: 1200, submissionReason: "manual", contentStatus: "VALIDATED",
    reviewStatus: "PENDING",
    answers: [
      { id: "q1", questionId: "q1", question: "soal 1", category: "TWK", competencyId: "twk-pancasila", outcome: "wrong", earnedPoints: 0, maximumPoints: 5, selectedOptionId: "B", correctOptionId: "A", explanation: "penjelasan q1" },
      { id: "q2", questionId: "q2", question: "soal 2", category: "TIU", competencyId: "tiu-hitung", outcome: "blank", earnedPoints: 0, maximumPoints: 5, selectedOptionId: null },
      { id: "q3", questionId: "q3", question: "soal 3", category: "TWK", competencyId: "twk-pancasila", outcome: "correct", earnedPoints: 5, maximumPoints: 5 },
      { id: "q4", questionId: "q4", question: "soal 4", category: "TKP", competencyId: "tkp-layanan", outcome: "weighted", earnedPoints: 2, maximumPoints: 5 },
    ],
    scoringConfigSnapshot: {},
    categoryScores: {},
    summary: { totalPoints: 7, maximumPoints: 20, objective: { correct: 1, wrong: 1, blank: 1 }, tkpPoints: 2, thresholdStatus: "UNVERIFIED" },
  };

  it("mengumpulkan soal salah dan kosong dengan penjelasan (TKP parsial ikut)", () => {
    const items: ReviewItem[] = analyzeAttempt(attempt);
    expect(items.map((item) => item.questionId).sort()).toEqual(["q1", "q2", "q4"]);
    expect(items.every((item) => item.day === 1)).toBe(true);
    const q1 = items.find((item) => item.questionId === "q1");
    expect(q1?.explanation).toBe("penjelasan q1");
    expect(q1?.selectedOptionId).toBe("B");
    expect(q1?.correctOptionId).toBe("A");
  });

  it("review tryout (day null) tidak memakai Hari 0", () => {
    const tryoutAttempt: AttemptV1 = {
      ...attempt,
      attemptId: "tr-x", day: null, examType: "tryout-skd", examMode: "mini",
      tryoutId: "tr-x", tryoutLevel: 2, setId: "tryout-skd-l2-s01",
    };
    const items: ReviewItem[] = analyzeAttempt(tryoutAttempt);
    expect(items.length).toBeGreaterThan(0);
    expect(items.every((item) => item.day === null)).toBe(true);
    expect(items.every((item) => item.setId === "tryout-skd-l2-s01")).toBe(true);
    expect(items.every((item) => item.examMode === "mini")).toBe(true);
  });

  it("menghitung kompetensi lemah dari attempt (terlemah dulu)", () => {
    const weak = weakCompetencies([attempt]);
    expect(weak[0]).toEqual({ competencyId: "tiu-hitung", earned: 0, maximum: 5, percent: 0 });
    expect(weak[1]).toEqual({ competencyId: "tkp-layanan", earned: 2, maximum: 5, percent: 40 });
    expect(weak[2]).toEqual({ competencyId: "twk-pancasila", earned: 5, maximum: 10, percent: 50 });
    expect(weak.some((item) => item.competencyId === "tiu-hitung")).toBe(true);
  });
});
