import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = resolve(__dirname, "../..");

async function importBuilder() {
  return import(pathToFileURL(join(ROOT, "scripts", "generate-manifest.mjs")).href);
}

describe("generate-manifest (port Node dari generate_manifest.py)", () => {
  it("paritas: hasil identik dengan manifest.json + roadmap.json saat ini", async () => {
    const { buildManifest } = await importBuilder();
    const result = buildManifest({ curriculumDir: join(ROOT, "curriculum") });
    const currentManifest = JSON.parse(readFileSync(join(ROOT, "curriculum", "manifest.json"), "utf8"));
    const currentRoadmap = JSON.parse(readFileSync(join(ROOT, "curriculum", "roadmap.json"), "utf8"));
    expect(result.manifest.lessons).toEqual(currentManifest.lessons);
    expect(result.manifest.totalDays).toBe(currentManifest.totalDays);
    expect(result.roadmap.days).toEqual(currentRoadmap.days);
  });

  it("hari tanpa paket lengkap berstatus PLANNED dan tidak masuk lessons", async () => {
    const { mkdtempSync, mkdirSync, writeFileSync, rmSync } = await import("node:fs");
    const tmp = mkdtempSync(join(process.env.TEMP_DIR ?? "/tmp", "cpns-manifest-"));
    try {
      const curriculum = join(tmp, "curriculum");
      mkdirSync(join(curriculum, "day-001"), { recursive: true });
      mkdirSync(join(curriculum, "day-002"), { recursive: true });
      writeFileSync(
        join(curriculum, "day-001", "metadata.json"),
        JSON.stringify({
          schemaVersion: "1.0", id: "day-001", day: 1, version: 1, status: "VALIDATED",
          title: "hari satu", prerequisites: [], durationMinutes: 60,
          competencies: ["twk-pancasila"], questionCounts: { examples: 0, guided: 0, independent: 0, diagnostic: 0 },
          objectives: [], sources: [], flashcards: [], reviewOffsetsDays: [],
        })
      );
      writeFileSync(join(curriculum, "day-001", "lesson.md"), "# materi\n");
      writeFileSync(join(curriculum, "day-001", "examples.json"), JSON.stringify({ schemaVersion: "1.0", lessonId: "day-001", questions: [] }));
      writeFileSync(join(curriculum, "day-001", "practice.json"), JSON.stringify({ schemaVersion: "1.0", lessonId: "day-001", guided: [], independent: [], diagnostic: [] }));
      // day-002 folder ada tetapi tidak lengkap → PLANNED
      writeFileSync(
        join(curriculum, "manifest.json"),
        JSON.stringify({
          schemaVersion: "1.0", status: "DRAFT", defaultStartDate: "2026-12-04",
          totalDays: 2, timezone: "Asia/Jakarta", lessons: [],
        })
      );
      writeFileSync(
        join(curriculum, "roadmap.json"),
        JSON.stringify({
          schemaVersion: "1.0", scheduling: {}, extensionPlan: {},
          days: [
            { day: 1, status: "PLANNED" },
            { day: 2, status: "PLANNED" },
          ],
        })
      );
      const { buildManifest } = await importBuilder();
      const result = buildManifest({ curriculumDir: curriculum });
      expect(result.manifest.lessons.map((l: { day: number }) => l.day)).toEqual([1]);
      expect(result.roadmap.days[0].status).toBe("VALIDATED");
      expect(result.roadmap.days[1].status).toBe("PLANNED");
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
