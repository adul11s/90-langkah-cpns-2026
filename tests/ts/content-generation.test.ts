import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { mkdtempSync, rmSync, existsSync, readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = resolve(__dirname, "../..");

let tmp: string;
let out: string;

beforeAll(() => {
  tmp = mkdtempSync(join(process.env.TEMP_DIR ?? "/tmp", "cpns-content-"));
  out = join(tmp, "public", "content");
});

afterAll(() => {
  rmSync(tmp, { recursive: true, force: true });
});

async function importBuilder() {
  return import(
    pathToFileURL(join(ROOT, "scripts", "generate-content.mjs")).href
  );
}

const REPO_CURRICULUM = join(ROOT, "curriculum");
const REPO_MANIFEST_LESSONS = () =>
  JSON.parse(readFileSync(join(REPO_CURRICULUM, "manifest.json"), "utf8")).lessons.length;

describe("generate-content: membangun payload per hari", () => {
  it("menghasilkan bundle per hari, manifest, roadmap, dan index di outDir", async () => {
    const { buildContent } = await importBuilder();
    const result = buildContent({ curriculumDir: REPO_CURRICULUM, outDir: out });

    expect(existsSync(join(out, "manifest.json"))).toBe(true);
    expect(existsSync(join(out, "roadmap.json"))).toBe(true);
    expect(existsSync(join(out, "index.json"))).toBe(true);

    const lessonCount = REPO_MANIFEST_LESSONS();
    const dayFiles = readdirSync(out).filter((f) => /^day-\d+\.json$/.test(f));
    expect(dayFiles.length).toBe(lessonCount);

    const day1 = JSON.parse(readFileSync(join(out, "day-001.json"), "utf8"));
    expect(day1.id).toBe("day-001");
    expect(day1.day).toBe(1);
    expect(day1.metadata.title.length).toBeGreaterThan(0);
    expect(day1.lessonMarkdown.length).toBeGreaterThan(0);
    expect(day1.examples.questions.length).toBe(5);
    expect(day1.practice.guided.length).toBe(10);
    // Kunci jawaban ikut dalam bundle (deployment statis), UI tidak menampilkannya sebelum submit.
    expect(day1.practice.guided[0].correctOptionId).toBeTruthy();

    const index = JSON.parse(readFileSync(join(out, "index.json"), "utf8"));
    expect(index.indexedDays.length).toBe(lessonCount);
    expect(result.dayBundles.length).toBe(lessonCount);
  });

  it("gagal cepat saat paket hari yang terdaftar di manifest hilang file-nya", async () => {
    const { buildContent } = await importBuilder();

    const fake = join(tmp, "fake-curriculum");
    mkdirSync(join(fake, "day-001"), { recursive: true });
    writeFileSync(
      join(fake, "manifest.json"),
      JSON.stringify({
        schemaVersion: "1.0",
        status: "DRAFT",
        defaultStartDate: "2026-12-03",
        totalDays: 90,
        timezone: "Asia/Jakarta",
        lessons: [
          {
            id: "day-001",
            day: 1,
            version: 1,
            status: "VALIDATED",
            title: "fiktif",
            prerequisites: [],
            durationMinutes: 120,
            competencies: [],
            questionCounts: { examples: 0, guided: 0, independent: 0, diagnostic: 0 },
            sourceIds: [],
            files: {
              metadata: "curriculum/day-001/metadata.json",
              lesson: "curriculum/day-001/lesson.md",
              examples: "curriculum/day-001/examples.json",
              practice: "curriculum/day-001/practice.json",
            },
          },
        ],
      })
    );
    writeFileSync(
      join(fake, "roadmap.json"),
      JSON.stringify({ schemaVersion: "1.0", scheduling: {}, extensionPlan: {}, days: [] })
    );
    // metadata.json sengaja tidak dibuat → harus throw.

    expect(() =>
      buildContent({ curriculumDir: fake, outDir: join(tmp, "fake-out") })
    ).toThrow(/day-001/);
  });
});
