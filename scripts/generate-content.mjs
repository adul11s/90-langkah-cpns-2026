/**
 * Pipeline build konten: membaca curriculum/ dan menulis payload siap-browser
 * ke public/content/. Browser tidak pernah membaca filesystem kurikulum
 * pada runtime.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, "..");

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function resolveFile(curriculumDir, relativePath) {
  // Jalur di manifest ditulis relatif terhadap root repo (mis.
  // "curriculum/day-001/metadata.json"); fallback relatif curriculumDir
  // agar generator tetap dapat diuji dengan fixture sementara.
  const fromRepo = resolve(dirname(curriculumDir), relativePath);
  if (existsSync(fromRepo)) return fromRepo;
  const fromCurriculum = resolve(curriculumDir, relativePath);
  if (existsSync(fromCurriculum)) return fromCurriculum;
  return null;
}

/**
 * Membangun payload konten. Gagal cepat bila satu hari terdaftar di manifest
 * tetapi file paketnya tidak lengkap atau JSON-nya rusak.
 */
export function buildContent({ curriculumDir, outDir }) {
  mkdirSync(outDir, { recursive: true });
  const manifest = readJson(join(curriculumDir, "manifest.json"));
  const roadmap = readJson(join(curriculumDir, "roadmap.json"));
  const scoringConfig = readJson(join(REPO_ROOT, "config", "exam-config.json"));

  if (!Array.isArray(manifest.lessons)) {
    throw new Error("manifest.json tidak memiliki lessons[]");
  }

  const dayBundles = [];

  for (const lesson of manifest.lessons) {
    const paths = {
      metadata: resolveFile(curriculumDir, lesson.files?.metadata ?? ""),
      lesson: resolveFile(curriculumDir, lesson.files?.lesson ?? ""),
      examples: resolveFile(curriculumDir, lesson.files?.examples ?? ""),
      practice: resolveFile(curriculumDir, lesson.files?.practice ?? ""),
    };

    for (const [kind, path] of Object.entries(paths)) {
      if (path === null) {
        throw new Error(`Paket hari hilang: ${lesson.id} (${kind}: ${lesson.files?.[kind]})`);
      }
    }

    let metadata;
    let examples;
    let practice;
    try {
      metadata = readJson(paths.metadata);
      examples = readJson(paths.examples);
      practice = readJson(paths.practice);
    } catch (err) {
      throw new Error(`JSON rusak pada paket ${lesson.id}: ${err.message}`);
    }
    const lessonMarkdown = readFileSync(paths.lesson, "utf8");

    if (metadata.id !== lesson.id || metadata.day !== lesson.day) {
      throw new Error(
        `Identitas paket tidak cocok: manifest ${lesson.id}/day ${lesson.day}, metadata ${metadata.id}/day ${metadata.day}`
      );
    }

    const bundle = {
      id: lesson.id,
      day: lesson.day,
      metadata,
      lessonMarkdown,
      examples,
      practice,
      // Snapshot konfigurasi scoring untuk latihan client-side.
      scoringConfig: {
        schemaVersion: scoringConfig.schemaVersion,
        status: scoringConfig.status,
        skd: scoringConfig.skd,
      },
    };
    dayBundles.push(bundle);
    writeFileSync(join(outDir, `${lesson.id}.json`), JSON.stringify(bundle), "utf8");
  }

  // Copy roadmap dan manifest apa adanya; UI menampilkan label status apa adanya.
  writeFileSync(join(outDir, "manifest.json"), JSON.stringify(manifest), "utf8");
  writeFileSync(join(outDir, "roadmap.json"), JSON.stringify(roadmap), "utf8");

  const index = {
    schemaVersion: "1.0",
    generatedAt: new Date().toISOString(),
    totalDays: manifest.totalDays,
    indexedDays: dayBundles.map((b) => ({
      id: b.id,
      day: b.day,
      title: b.metadata.title,
      status: b.metadata.status,
    })),
  };
  writeFileSync(join(outDir, "index.json"), JSON.stringify(index), "utf8");

  // Salinan build-time untuk import statis di src/content/loader.ts
  // (server component tidak membaca filesystem pada runtime).
  const generatedDir = resolve(dirname(curriculumDir), "src", "content", "generated");
  mkdirSync(generatedDir, { recursive: true });
  writeFileSync(join(generatedDir, "roadmap.generated.json"), JSON.stringify(roadmap), "utf8");
  writeFileSync(join(generatedDir, "index.generated.json"), JSON.stringify(index), "utf8");

  // Copy set tryout ke public/content/tryouts bila sudah digenerasi.
  const tryoutsSource = resolve(dirname(curriculumDir), "curriculum", "tryouts");
  if (existsSync(join(tryoutsSource, "manifest.json"))) {
    const targetDir = join(outDir, "tryouts");
    mkdirSync(join(targetDir, "sets"), { recursive: true });
    writeFileSync(join(targetDir, "manifest.json"), readFileSync(join(tryoutsSource, "manifest.json"), "utf8"));
    const setsSource = join(tryoutsSource, "sets");
    for (const file of readdirSync(setsSource)) {
      if (file.endsWith(".json")) {
        writeFileSync(join(targetDir, "sets", file), readFileSync(join(setsSource, file), "utf8"));
      }
    }
  }

  return { dayBundles, index };
}

export function main() {
  const curriculumDir = join(REPO_ROOT, "curriculum");
  const outDir = join(REPO_ROOT, "public", "content");
  mkdirSync(outDir, { recursive: true });
  const { dayBundles } = buildContent({ curriculumDir, outDir });
  console.log(
    `generate-content: ${dayBundles.length} paket hari ditulis ke public/content/`
  );
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main();
}
