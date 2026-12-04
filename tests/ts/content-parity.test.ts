import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { mkdtempSync, rmSync, mkdirSync, writeFileSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = resolve(__dirname, "../..");

let tmp: string;
const REPO_CONTENT = join(ROOT, "public", "content");
const REPO_CURRICULUM = join(ROOT, "curriculum");

beforeAll(() => {
  tmp = mkdtempSync(join(process.env.TEMP_DIR ?? "/tmp", "cpns-parity-"));
});

afterAll(() => {
  rmSync(tmp, { recursive: true, force: true });
});

async function importValidator() {
  return import(pathToFileURL(join(ROOT, "scripts", "validate-content.mjs")).href);
}

function makeBundle(lesson: Record<string, unknown>, overrides: Partial<Record<string, unknown>> = {}) {
  return {
    id: lesson.id,
    day: lesson.day,
    metadata: { id: lesson.id, day: lesson.day, title: "t", status: "VALIDATED", ...overrides },
    lessonMarkdown: "# materi",
    examples: { questions: [] },
    practice: { guided: [], independent: [], diagnostic: [] },
  };
}

describe("validate-content: parity adapter TypeScript vs kurikulum repo", () => {
  it("validasi konten repo asli lulus dengan ringkasan yang dipetakan", async () => {
    const { validateContent } = await importValidator();
    const result = validateContent({ contentDir: REPO_CONTENT, curriculumDir: REPO_CURRICULUM });
    expect(result.ok).toBe(true);
    expect(result.summary.days).toBe(90);
    expect(result.summary.manifestLessons).toBe(90);
    // Semua paket yang terdaftar memiliki bundle di build.
    expect(result.summary.missingBundles).toEqual([]);
    // Jumlah soal per mode sama dengan manifest untuk hari pertama yang tervalidasi.
    const day1 = result.summary.dayChecks.find((d: { day: number }) => d.day === 1);
    expect(day1?.ok).toBe(true);
  });

  it("fail-fast ketika bundle satu hari hilang", async () => {
    const { validateContent } = await importValidator();
    const out = join(tmp, "missing-day");
    mkdirSync(out, { recursive: true });
    const manifest = JSON.parse(readFileSync(join(REPO_CURRICULUM, "manifest.json"), "utf8"));
    writeFileSync(join(out, "manifest.json"), JSON.stringify(manifest));
    writeFileSync(
      join(out, "roadmap.json"),
      JSON.stringify(JSON.parse(readFileSync(join(REPO_CURRICULUM, "roadmap.json"), "utf8")))
    );
    // hanya menulis bundle day-001; 89 bundle lain hilang
    const bundle = makeBundle(manifest.lessons[0]);
    writeFileSync(join(out, "day-001.json"), JSON.stringify(bundle));

    const result = validateContent({ contentDir: out, curriculumDir: REPO_CURRICULUM });
    expect(result.ok).toBe(false);
    expect(result.summary.missingBundles.length).toBe(89);
  });

  it("menandai status konten tidak valid dan jumlah soal tidak cocok manifest", async () => {
    const { validateContent } = await importValidator();
    const out = join(tmp, "bad-status");
    mkdirSync(out, { recursive: true });
    const manifest = JSON.parse(readFileSync(join(REPO_CURRICULUM, "manifest.json"), "utf8"));
    // paket kecil hanya 1 hari agar pengecekan fokus
    const lesson = { ...manifest.lessons[0], questionCounts: { examples: 1, guided: 1, independent: 1, diagnostic: 1 } };
    const smallManifest = { ...manifest, lessons: [lesson], totalDays: 1 };
    writeFileSync(join(out, "manifest.json"), JSON.stringify(smallManifest));
    writeFileSync(
      join(out, "roadmap.json"),
      JSON.stringify(JSON.parse(readFileSync(join(REPO_CURRICULUM, "roadmap.json"), "utf8")))
    );

    const question = {
      id: "D001-GUIDED-01",
      version: 1,
      category: "BUKAN",
      subcategory: "x",
      competencyId: "c",
      difficulty: 1,
      question: "q",
      options: [{ id: "A", text: "a" }],
      status: "HARUSNYA_TIDAK_ADA",
    };
    const bundle = makeBundle(lesson, {
      status: "HARUSNYA_TIDAK_ADA",
    });
    // prettier-ignore
    (bundle as Record<string, unknown>).examples = { questions: [question] };
    (bundle as Record<string, unknown>).practice = {
      guided: [question],
      independent: [],
      diagnostic: [],
    };
    writeFileSync(join(out, "day-001.json"), JSON.stringify(bundle));

    const result = validateContent({ contentDir: out, curriculumDir: REPO_CURRICULUM });
    expect(result.ok).toBe(false);
    const text = JSON.stringify(result);
    expect(text).toMatch(/HARUSNYA_TIDAK_ADA/);
    expect(text).toMatch(/BUKAN/);
    expect(text).toMatch(/jumlah soal/i);
  });

  it("menandai ID soal duplikat dalam satu hari", async () => {
    const { validateContent } = await importValidator();
    const out = join(tmp, "dup-id");
    mkdirSync(out, { recursive: true });
    const manifest = JSON.parse(readFileSync(join(REPO_CURRICULUM, "manifest.json"), "utf8"));
    const lesson = { ...manifest.lessons[0], questionCounts: { examples: 0, guided: 2, independent: 0, diagnostic: 0 } };
    const smallManifest = { ...manifest, lessons: [lesson], totalDays: 1 };
    writeFileSync(join(out, "manifest.json"), JSON.stringify(smallManifest));
    writeFileSync(
      join(out, "roadmap.json"),
      JSON.stringify(JSON.parse(readFileSync(join(REPO_CURRICULUM, "roadmap.json"), "utf8")))
    );
    const q = () => ({
      id: "D001-GUIDED-01",
      version: 1,
      category: "TWK",
      subcategory: "x",
      competencyId: "c",
      difficulty: 1,
      question: "q",
      options: [{ id: "A", text: "a" }],
      status: "VALIDATED",
    });
    const bundle = makeBundle(lesson);
    (bundle as Record<string, unknown>).practice = { guided: [q(), q()], independent: [], diagnostic: [] };
    writeFileSync(join(out, "day-001.json"), JSON.stringify(bundle));

    const result = validateContent({ contentDir: out, curriculumDir: REPO_CURRICULUM });
    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).toMatch(/duplikat/i);
  });
});

describe("loader konten (src/content/loader.ts)", () => {
  it("memuat roadmap 90 hari dari artefak generate", async () => {
    const { loadRoadmap } = await import(pathToFileURL(join(ROOT, "src", "content", "loader.ts")).href);
    const roadmap = loadRoadmap();
    expect(roadmap.days.length).toBe(90);
    expect(roadmap.days[0].day).toBe(1);
    expect(roadmap.days[89].day).toBe(90);
  });
});
