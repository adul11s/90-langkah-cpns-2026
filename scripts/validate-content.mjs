/**
 * Parity validator konten untuk jalur Next.js.
 * Memvalidasi artefak generate (public/content/) terhadap manifest:
 * jumlah hari, status, kategori, jumlah soal, dan question IDs.
 * Selama transisi, validator Python (scripts/validate_content.py) tetap
 * menjadi oracle pembanding.
 */
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = resolve(fileURLToPath(import.meta.url), "..");
const REPO_ROOT = resolve(SCRIPT_DIR, "..");

const VALID_LESSON_STATUS = new Set(["DRAFT", "VALIDATED", "PUBLISHED"]);
const VALID_QUESTION_STATUS = new Set(["PLANNED", "DRAFT", "VALIDATED", "PUBLISHED"]);
const VALID_CATEGORIES = new Set(["TWK", "TIU", "TKP", "SKB"]);
const PRACTICE_MODES = ["examples", "guided", "independent", "diagnostic"];

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function collectQuestions(bundle) {
  const groups = [];
  const examples = bundle.examples?.questions ?? [];
  groups.push(["examples", examples]);
  const practice = bundle.practice ?? {};
  for (const mode of ["guided", "independent", "diagnostic"]) {
    groups.push([mode, practice[mode] ?? []]);
  }
  return groups;
}

function validateBundle(bundle, lesson, errors, seenQuestionIds) {
  const label = lesson.id;
  const errorsBeforeBundle = errors.length;

  if (bundle.id !== lesson.id) {
    errors.push(`${label}: id bundle tidak cocok manifest (${bundle.id})`);
    return;
  }
  if (bundle.day !== lesson.day) {
    errors.push(`${label}: hari bundle tidak cocok manifest (${bundle.day} != ${lesson.day})`);
    return;
  }
  if (!VALID_LESSON_STATUS.has(bundle.metadata?.status)) {
    errors.push(`${label}: status metadata tidak valid (${bundle.metadata?.status})`);
  }

  const groups = collectQuestions(bundle);

  const counts = {
    examples: groups[0][1].length,
    guided: groups[1][1].length,
    independent: groups[2][1].length,
    diagnostic: groups[3][1].length,
  };
  const expected = lesson.questionCounts ?? {};
  for (const mode of PRACTICE_MODES) {
    if ((counts[mode] ?? 0) !== (expected[mode] ?? 0)) {
      errors.push(
        `${label}: jumlah soal ${mode} tidak cocok manifest (${counts[mode] ?? 0} != ${expected[mode] ?? 0})`
      );
    }
  }

  const seenIds = new Set();
  for (const [mode, questions] of groups) {
    for (const q of questions) {
      if (!VALID_QUESTION_STATUS.has(q.status)) {
        errors.push(`${label}: status soal ${q.id} (${mode}) tidak valid (${q.status})`);
      }
      if (!VALID_CATEGORIES.has(q.category)) {
        errors.push(`${label}: kategori soal tidak valid ${q.id} (${q.category})`);
      }
      if (seenIds.has(q.id)) {
        errors.push(`${label}: ID soal duplikat ${q.id} (${mode})`);
      }
      if (seenQuestionIds.has(q.id) && seenQuestionIds.get(q.id) !== lesson.id) {
        errors.push(`${label}: ID soal duplikat lintas hari ${q.id} (juga di ${seenQuestionIds.get(q.id)})`);
      }
      seenIds.add(q.id);
      seenQuestionIds.set(q.id, lesson.id);
    }
  }

  return { counts, ok: errors.length === errorsBeforeBundle };
}

function deepEqual(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Memvalidasi konten hasil generate. Parameter curriculumDir opsional:
 * bila diberikan, salinan manifest/roadmap di contentDir dibandingkan dengan
 * sumber curriculum agar artefak usang tidak lolos validasi.
 */
export function validateContent({ contentDir, curriculumDir }) {
  const manifestPath = join(contentDir, "manifest.json");
  const roadmapPath = join(contentDir, "roadmap.json");
  if (!existsSync(manifestPath) || !existsSync(roadmapPath)) {
    return {
      ok: false,
      summary: { days: 0, manifestLessons: 0, missingBundles: [], dayChecks: [], errors: ["manifest.json atau roadmap.json tidak ditemukan di contentDir"] },
    };
  }

  const manifest = readJson(manifestPath);
  const roadmap = readJson(roadmapPath);
  const missingBundles = [];
  const errors = [];
  const dayChecks = [];

  // Artefak usang: salinan di contentDir harus sama dengan sumber curriculum.
  if (curriculumDir) {
    const sourceManifest = join(curriculumDir, "manifest.json");
    const sourceRoadmap = join(curriculumDir, "roadmap.json");
    if (existsSync(sourceManifest) && !deepEqual(readJson(sourceManifest), manifest)) {
      errors.push("manifest.json di contentDir usang; tidak sama dengan curriculum/manifest.json — jalankan generate-content");
    }
    if (existsSync(sourceRoadmap) && !deepEqual(readJson(sourceRoadmap), roadmap)) {
      errors.push("roadmap.json di contentDir usang; tidak sama dengan curriculum/roadmap.json — jalankan generate-content");
    }
  }

  // Cakupan hari manifest: 1..totalDays, unik dan berurutan.
  const lessonDays = manifest.lessons.map((l) => l.day);
  const expectedDays = Array.from({ length: manifest.totalDays }, (_, i) => i + 1);
  const covered = new Set(lessonDays);
  if (new Set(lessonDays).size !== lessonDays.length) {
    errors.push("nomor hari di manifest tidak unik");
  }
  for (const day of expectedDays) {
    if (!covered.has(day)) {
      errors.push(`hari ${day} hilang dari manifest`);
    }
  }

  // Status manifest ↔ roadmap harus konsisten.
  const roadmapStatusByDay = new Map(roadmap.days.map((d) => [d.day, d.status]));
  for (const lesson of manifest.lessons) {
    const roadmapStatus = roadmapStatusByDay.get(lesson.day);
    if (roadmapStatus !== undefined && roadmapStatus !== lesson.status) {
      errors.push(`status tidak konsisten untuk hari ${lesson.day}: manifest ${lesson.status} vs roadmap ${roadmapStatus}`);
    }
  }

  const seenQuestionIds = new Map();

  for (const lesson of manifest.lessons) {
    const bundlePath = join(contentDir, `${lesson.id}.json`);
    if (!existsSync(bundlePath)) {
      missingBundles.push(lesson.id);
      continue;
    }
    let bundle;
    try {
      bundle = readJson(bundlePath);
    } catch (err) {
      errors.push(`${lesson.id}: JSON bundle rusak (${err.message})`);
      continue;
    }
    const bundleErrors = [];
    const check = validateBundle(bundle, lesson, bundleErrors, seenQuestionIds);
    errors.push(...bundleErrors);
    dayChecks.push({ day: lesson.day, id: lesson.id, ok: bundleErrors.length === 0, ...check });
  }

  if (roadmap.days?.length !== manifest.totalDays) {
    errors.push(
      `roadmap.days (${roadmap.days?.length ?? 0}) tidak sama dengan manifest.totalDays (${manifest.totalDays})`
    );
  }

  return {
    ok: errors.length === 0 && missingBundles.length === 0,
    summary: {
      days: roadmap.days?.length ?? 0,
      manifestLessons: manifest.lessons.length,
      totalDays: manifest.totalDays,
      missingBundles,
      dayChecks,
      errors,
    },
  };
}

export function main() {
  const contentDir = join(REPO_ROOT, "public", "content");
  const curriculumDir = join(REPO_ROOT, "curriculum");
  const result = validateContent({ contentDir, curriculumDir });
  const { summary } = result;
  console.log(
    `validate-content: hari roadmap=${summary.days}, manifest=${summary.manifestLessons}, bundle hilang=${summary.missingBundles.length}, error=${summary.errors.length}`
  );
  for (const err of summary.errors.slice(0, 20)) {
    console.log(`  - ${err}`);
  }
  if (!result.ok) {
    process.exitCode = 1;
    console.log("Validasi konten GAGAL.");
  } else {
    console.log("Validasi konten lulus.");
  }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main();
}
