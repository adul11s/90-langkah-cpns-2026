import { describe, expect, it } from "vitest";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { checkThresholds } from "@/domain/threshold";
import { buildShortPlan, SKD_PRIORITY } from "@/domain/short-plan";
import { isSkbDay } from "@/domain/skb";
import { hasFaultyTkp } from "@/domain/known-issues";
import { analyzeAttempt } from "@/domain/review";
import { startTryoutDraft, finishTryoutAttempt, tryoutPublicQuestions } from "@/domain/tryout";
import { parseProfile, parseProgress } from "@/state/storage";
import { assess } from "@/domain/placement";
import type { TryoutSet } from "@/content/types";

const read = (path: string) => JSON.parse(readFileSync(path, "utf8"));
const dir = "curriculum/tryouts/sets";
const live = readdirSync(dir).map((name) => read(`${dir}/${name}`) as TryoutSet).filter((set) => set.status === "VALIDATED");
const now = "2027-01-01T00:00:00.000Z";
const scores = (twk: number, tiu: number, tkp: number) => ({
  TWK: { questionCount: 30, earnedPoints: twk }, TIU: { questionCount: 35, earnedPoints: tiu }, TKP: { questionCount: 45, earnedPoints: tkp },
});

describe("kunci TKP tryout tayang", () => {
  it("opsi yang disebut terbaik di pembahasan berbobot 5", () => {
    for (const set of live) for (const q of set.questions) {
      const named = /^Opsi ([A-E]) paling kuat/.exec(q.explanation);
      if (q.category === "TKP" && named) expect(q.optionScores![named[1]], q.id).toBe(5);
    }
  });
  it("menjawab A terus-menerus tidak memenuhi ambang TKP", () => {
    for (const set of live) {
      const total = set.questions.filter((q) => q.category === "TKP").reduce((sum, q) => sum + q.optionScores!.A, 0);
      expect(total, set.setId).toBeLessThan(166);
    }
  });
  it("meminta imbalan tidak pernah bernilai lebih dari 1", () => {
    for (const set of live) for (const q of set.questions) for (const o of q.options) {
      if (q.category === "TKP" && /^meminta imbalan/i.test(o.text)) expect(q.optionScores![o.id], q.id).toBe(1);
    }
  });
});

describe("kisi-kisi 2026", () => {
  it("setiap set memuat induktif dan figural bergambar, tanpa analogi kata atau kalimat tempelan", () => {
    for (const set of live) {
      const tiu = set.questions.filter((q) => q.category === "TIU");
      expect(tiu.filter((q) => q.competencyId === "tiu-induktif").length, set.setId).toBeGreaterThanOrEqual(4);
      expect(tiu.filter((q) => q.media.length > 0 && q.options.every((o) => o.figure)).length, set.setId).toBe(4);
      expect(tiu.some((q) => q.competencyId === "tiu-verbal")).toBe(false);
      expect(/undefined|\(konteks |Dalam latihan (fondasi|analisis)/.test(JSON.stringify(set.questions)), set.setId).toBe(false);
    }
  });
  it("gambar sampai ke layar ujian tanpa membawa kunci", () => {
    const publicQuestions = tryoutPublicQuestions(startTryoutDraft(live[0], "real", "s", now, "tr-1"));
    expect(publicQuestions.filter((q) => (q.media as unknown[]).length > 0).length).toBe(4);
    expect(JSON.stringify(publicQuestions)).not.toMatch(/correctOptionId|optionScores|explanation/);
  });
  it("hari 42–59 tidak lagi mengulang lima soal yang sama", () => {
    for (const day of [42, 43, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59]) {
      const p = read(`curriculum/day-0${day}/practice.json`);
      const all = [...p.guided, ...p.independent, ...p.diagnostic];
      expect(new Set(all.map((q) => q.question + JSON.stringify(q.media))).size, `hari ${day}`).toBe(30);
    }
  });
});

describe("ambang batas", () => {
  it("kebutuhan umum harus memenuhi ketiganya", () => {
    expect(checkThresholds(scores(65, 80, 166))?.pass).toBe(true);
    expect(checkThresholds(scores(60, 175, 225))?.pass).toBe(false);
  });
  it("kebutuhan khusus memakai kumulatif dan TIU", () => {
    expect(checkThresholds(scores(60, 85, 166), "cumlaude")?.pass).toBe(true);
    expect(checkThresholds(scores(150, 80, 225), "diaspora")?.pass).toBe(false);
    expect(checkThresholds(scores(50, 60, 176), "papua")?.pass).toBe(true);
    expect(checkThresholds(scores(50, 60, 175), "disabilitas")?.pass).toBe(false);
    expect(checkThresholds(scores(150, 175, 225), "olahragawan")).toBeNull();
  });
  it("tryout mini tidak dinilai", () => {
    expect(checkThresholds({ TWK: { questionCount: 10, earnedPoints: 50 } })).toBeNull();
  });
});

describe("jalur cepat", () => {
  it("35 hari: berakhir H-1, hanya materi SKD, maksimal dua materi per hari", () => {
    const plan = buildShortPlan("2026-12-29", "2027-02-02");
    expect(plan.daysLeft).toBe(35);
    expect(plan.days).toHaveLength(35);
    expect(plan.days.at(-1)).toEqual({ date: "2027-02-01", items: [{ type: "rest" }] });
    const lessons = plan.days.flatMap((d) => d.items).flatMap((i) => (i.type === "lesson" ? [i.day] : []));
    expect(lessons.some(isSkbDay)).toBe(false);
    expect(new Set([...lessons, ...plan.dropped])).toEqual(new Set(SKD_PRIORITY));
    expect(Math.max(...plan.days.map((d) => d.items.length))).toBeLessThanOrEqual(2);
  });
  it("sisa hari sedikit memilih yang terpenting dan melewati yang selesai", () => {
    const plan = buildShortPlan("2027-01-28", "2027-02-02", [3]);
    const lessons = plan.days.flatMap((d) => d.items).flatMap((i) => (i.type === "lesson" ? [i.day] : []));
    expect(lessons).toEqual(SKD_PRIORITY.filter((d) => d !== 3).slice(0, lessons.length));
    expect(buildShortPlan("2027-02-02", "2027-02-02").days).toEqual([]);
    expect(buildShortPlan("2027-01-10", "2027-02-02", SKD_PRIORITY).days.every((d) => d.items.length > 0)).toBe(true);
  });
  it("semua hari yang direkomendasikan memang ada", () => {
    for (const day of SKD_PRIORITY) expect(existsSync(`curriculum/day-${String(day).padStart(3, "0")}/lesson.md`)).toBe(true);
  });
});

describe("data lama", () => {
  it("attempt dari set yang keliru ditandai dan TKP-nya tidak dipakai di review", () => {
    const set = live.find((s) => s.setId === "tryout-skd-l4-s01")!;
    const attempt = finishTryoutAttempt(startTryoutDraft(set, "real", "s", now, "tr-1"), now, []);
    expect(hasFaultyTkp(attempt)).toBe(false);
    const old = { ...attempt, examVersion: 1 };
    expect(hasFaultyTkp(old)).toBe(true);
    expect(analyzeAttempt(old).some((item) => item.category === "TKP")).toBe(false);
    expect(analyzeAttempt(attempt).some((item) => item.category === "TKP")).toBe(true);
  });
  it("profil lama tetap terbaca dan progres kosong bukan data rusak", () => {
    const base = { schemaVersion: 1, profileId: "p", username: "Ani", targetScore: 400, targetMinistry: "X Y", createdAt: now, updatedAt: now };
    expect(parseProfile(base)).not.toBeNull();
    expect(parseProfile({ ...base, formation: "papua", skdDate: "2027-02-05" })).not.toBeNull();
    expect(parseProfile({ ...base, formation: "lain" })).toBeNull();
    const diag = { rejected: [] as string[] };
    expect(parseProgress(null, diag)).toBeNull();
    expect(diag.rejected).toEqual([]);
  });
  it("hasil diagnostik lama dengan hubungan verbal tetap dapat dinilai", () => {
    const ids = ["tiu-hitung", "twk-pancasila", "tiu-persen", "twk-uud", "tiu-verbal", "twk-sejarah", "tkp-layanan", "tkp-integritas", "tiu-logika", "tkp-jejaring"];
    const answers = ids.flatMap((id) => Array.from({ length: 5 }, () => ({ competencyId: id, selectedOptionId: "A", earnedPoints: 5, maximumPoints: 5 })));
    expect(assess(answers)).not.toBeNull();
  });
});
