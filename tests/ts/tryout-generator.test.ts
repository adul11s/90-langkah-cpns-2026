import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { mkdtempSync, rmSync, mkdirSync, writeFileSync, existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = resolve(__dirname, "../..");

let tmp: string;
let curriculum: string;
let out: string;

beforeAll(() => {
  tmp = mkdtempSync(join(process.env.TEMP_DIR ?? "/tmp", "cpns-tryout-"));
  curriculum = join(tmp, "curriculum");
  out = join(tmp, "tryouts");
});

afterAll(() => {
  rmSync(tmp, { recursive: true, force: true });
});

const meta = { schemaVersion: "1.0", day: 1, version: 1, status: "VALIDATED" };
function dayPackage(dir: string, day: number, counts: { twk: number; tiu: number; tkp: number }, prefix: string, difficulty: number): void {
  const dirName = `day-${String(day).padStart(3, "0")}`;
  mkdirSync(join(dir, dirName), { recursive: true });
  const questions: unknown[] = [];
  const push = (category: "TWK" | "TIU" | "TKP", n: number) => {
    for (let i = 0; i < n; i += 1) {
      const id = `${prefix}-${category}-${i}`;
      const base = {
        schemaVersion: "1.0", id, version: 1, category, subcategory: "s", competencyId: "c",
        difficulty, question: `soal unik ${id} tentang ${prefix} topik ${category} ${i}`,
        options: [
          { id: "A", text: "a" }, { id: "B", text: "b" }, { id: "C", text: "c" }, { id: "D", text: "d" },
        ],
        explanation: `penjelasan ${id}`, solutionSteps: ["langkah"], estimatedTimeSeconds: 30,
        sourceType: "original-practice", sourceReference: null, media: [], status: "VALIDATED",
      };
      if (category === "TKP") {
        questions.push({ ...base, options: [...base.options, { id: "E", text: "e" }], optionScores: { A: 5, B: 4, C: 3, D: 2, E: 1 } });
      } else {
        questions.push({ ...base, correctOptionId: "A" });
      }
    }
  };
  push("TWK", counts.twk); push("TIU", counts.tiu); push("TKP", counts.tkp);
  writeFileSync(
    join(dir, dirName, "practice.json"),
    JSON.stringify({ schemaVersion: "1.0", lessonId: dirName, guided: [], independent: [], diagnostic: questions })
  );
  writeFileSync(
    join(dir, dirName, "metadata.json"),
    JSON.stringify({ ...meta, id: dirName, title: `hari ${day}`, prerequisites: [], durationMinutes: 60, competencies: [], questionCounts: { examples: 0, guided: 0, independent: 0, diagnostic: questions.length }, objectives: [], sources: [], flashcards: [], reviewOffsetsDays: [] })
  );
}

function setupBlueprintEnough(): void {
  // Cukup untuk 2 set: TWK ≥ 60, TIU ≥ 70, TKP ≥ 90
  dayPackage(curriculum, 1, { twk: 40, tiu: 45, tkp: 55 }, "P1", 2);
  dayPackage(curriculum, 2, { twk: 30, tiu: 35, tkp: 45 }, "P2", 3);
}

async function importGen() {
  return import(pathToFileURL(join(ROOT, "scripts", "generate-tryout-sets.mjs")).href);
}
async function importVal() {
  return import(pathToFileURL(join(ROOT, "scripts", "validate-tryout-sets.mjs")).href);
}

describe("generate-tryout-sets", () => {
  it("membangun set sesuai blueprint dari soal VALIDATED, tanpa ID lintas set", async () => {
    setupBlueprintEnough();
    const { buildTryoutSets } = await importGen();
    const result = buildTryoutSets({ curriculumDir: curriculum, outDir: out });
    expect(result.sets.length).toBe(2);
    expect(existsSync(join(out, "manifest.json"))).toBe(true);

    const ids = new Set<string>();
    for (const file of readdirSync(join(out, "sets"))) {
      const set = JSON.parse(readFileSync(join(out, "sets", file), "utf8"));
      expect(set.blueprint).toEqual({ TWK: 30, TIU: 35, TKP: 45 });
      const byCat: Record<string, number> = { TWK: 0, TIU: 0, TKP: 0 };
      for (const q of set.questions) {
        byCat[q.category] += 1;
        ids.add(q.id);
        expect(q.sourceQuestionId).toBeTruthy();
      }
      expect(byCat).toEqual({ TWK: 30, TIU: 35, TKP: 45 });
    }
    expect(ids.size).toBe(220);
  });

  it("tidak pernah menghasilkan set blueprint kurang; jumlah set = min per kategori", async () => {
    const dir2 = join(tmp, "curriculum-scarce");
    mkdirSync(dir2, { recursive: true });
    dayPackage(dir2, 1, { twk: 100, tiu: 100, tkp: 45 }, "S1", 1);
    const { buildTryoutSets } = await importGen();
    const result = buildTryoutSets({ curriculumDir: dir2, outDir: join(tmp, "tryouts-scarce") });
    expect(result.sets.length).toBe(1);
    const set = result.sets[0];
    expect(set.questions.length).toBe(110);
    expect(result.sets.every((s: { blueprint: unknown }) => s.blueprint !== undefined)).toBe(true);
  });

  it("set level murni dibangun per bucket difficulty (level 1 muncul bila konten cukup)", async () => {
    const dir4 = join(tmp, "curriculum-buckets");
    mkdirSync(dir4, { recursive: true });
    // diff1: TWK 60, TIU 70, TKP 45 → 1 set level 1 murni
    dayPackage(dir4, 1, { twk: 60, tiu: 70, tkp: 45 }, "L1", 1);
    // diff3: TWK 30, TIU 35, TKP 45 → 1 set level 3 murni
    dayPackage(dir4, 2, { twk: 30, tiu: 35, tkp: 45 }, "L3", 3);
    const { buildTryoutSets } = await importGen();
    const result = buildTryoutSets({ curriculumDir: dir4, outDir: join(tmp, "tryouts-buckets") });
    const levels = result.sets.map((s: { level: number }) => s.level).sort();
    expect(levels).toEqual([1, 3]);
    for (const set of result.sets as Array<{ level: number; questions: Array<{ difficulty: number; category: string }> }>) {
      for (const q of set.questions) {
        expect(q.difficulty).toBe(set.level);
      }
    }
    // validator lulus pada hasilnya
    const { validateTryoutSets } = await importVal();
    expect(validateTryoutSets({ tryoutsDir: join(tmp, "tryouts-buckets") }).ok).toBe(true);
  });

  it("generator mempertahankan set editorial (DRAFT) yang sudah ada di folder", async () => {
    const { buildTryoutSets } = await importGen();
    const out2 = join(tmp, "tryouts-merge");
    buildTryoutSets({ curriculumDir: curriculum, outDir: out2 });
    // set editorial DRAFT buatan manusia
    mkdirSync(join(out2, "sets"), { recursive: true });
    const editorial = {
      schemaVersion: "1.0", setId: "tryout-skd-l4-s01", title: "Tryout SKD Level 4 Set 01",
      examType: "tryout-skd", level: 4, status: "DRAFT", version: 1, sourceIds: [],
      blueprint: { TWK: 30, TIU: 35, TKP: 45 }, questionCount: 0, questions: [],
    };
    writeFileSync(join(out2, "sets", "tryout-skd-l4-s01.json"), JSON.stringify(editorial));
    const result = buildTryoutSets({ curriculumDir: curriculum, outDir: out2 });
    const ids = result.manifest.sets.map((s: { setId: string }) => s.setId);
    expect(ids).toContain("tryout-skd-l4-s01");
    expect(result.manifest.sets.find((s: { setId: string }) => s.setId === "tryout-skd-l4-s01").status).toBe("DRAFT");
  });

  it("generator mempertahankan snapshot VALIDATED yang ditandai editorial", async () => {
    const out3 = join(tmp, "tryouts-editorial-validated");
    const { buildTryoutSets } = await importGen();
    buildTryoutSets({ curriculumDir: curriculum, outDir: out3 });
    const editorial = {
      schemaVersion: "1.0", setId: "tryout-skd-l1-s02", title: "Editorial Set 02",
      examType: "tryout-skd", level: 1, status: "VALIDATED", version: 1,
      sourceIds: ["editorial-bank-l1-s02"], blueprint: { TWK: 30, TIU: 35, TKP: 45 },
      questionCount: 0, questions: [],
    };
    writeFileSync(join(out3, "sets", "tryout-skd-l1-s02.json"), JSON.stringify(editorial));
    const result = buildTryoutSets({ curriculumDir: curriculum, outDir: out3 });
    const preserved = result.manifest.sets.find((s: { setId: string }) => s.setId === "tryout-skd-l1-s02");
    expect(preserved?.status).toBe("VALIDATED");
    expect(preserved?.level).toBe(1);
  });
});

describe("validate-tryout-sets", () => {
  it("lulus pada output generator dan gagal pada konten rusak", async () => {
    const { validateTryoutSets } = await importVal();
    const good = validateTryoutSets({ tryoutsDir: out });
    expect(good.ok).toBe(true);
    expect(good.errors).toEqual([]);

    // Rusakkan: blueprint dilanggar
    const setPath = join(out, "sets", readdirSync(join(out, "sets"))[0]);
    const set = JSON.parse(readFileSync(setPath, "utf8"));
    set.questions.pop();
    set.questionCount = 109;
    writeFileSync(setPath, JSON.stringify(set));
    const bad = validateTryoutSets({ tryoutsDir: out });
    expect(bad.ok).toBe(false);
    expect(bad.errors.join("\n")).toMatch(/blueprint|110/i);

    // Rusakkan opsi: dua pilihan memiliki teks yang sama.
    const optionSet = JSON.parse(readFileSync(setPath, "utf8"));
    optionSet.questions = optionSet.questions ?? [];
    optionSet.questions[0].options[1].text = optionSet.questions[0].options[0].text;
    writeFileSync(setPath, JSON.stringify(optionSet));
    const duplicateOption = validateTryoutSets({ tryoutsDir: out });
    expect(duplicateOption.ok).toBe(false);
    expect(duplicateOption.errors.join("\n")).toMatch(/opsi|option/i);
  });

  it("tidak menghasilkan ID duplikat lintas set meski konten sumber ber-ID sama", async () => {
    const dir3 = join(tmp, "curriculum-dup");
    mkdirSync(dir3, { recursive: true });
    // Dua hari dengan soal ID sama → generator hanya memakai kemunculan pertama.
    dayPackage(dir3, 1, { twk: 30, tiu: 35, tkp: 45 }, "DUP", 1);
    dayPackage(dir3, 2, { twk: 30, tiu: 35, tkp: 45 }, "DUP", 1);
    const { buildTryoutSets } = await importGen();
    const out3 = join(tmp, "tryouts-dup");
    buildTryoutSets({ curriculumDir: dir3, outDir: out3 });
    const ids = new Set();
    for (const file of readdirSync(join(out3, "sets"))) {
      const set = JSON.parse(readFileSync(join(out3, "sets", file), "utf8"));
      for (const q of set.questions) {
        expect(ids.has(q.id)).toBe(false);
        ids.add(q.id);
      }
    }
    const { validateTryoutSets } = await importVal();
    expect(validateTryoutSets({ tryoutsDir: out3 }).ok).toBe(true);
  });
});
