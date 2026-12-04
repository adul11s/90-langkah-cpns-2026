/**
 * Port Node dari scripts/generate_manifest.py (dihapus pada Tahap 8 migration.md).
 * Mengindeks paket hari lengkap ke manifest.json dan menyinkronkan status roadmap.
 * Validasi konten mendalam tetap ditangani scripts/validate-content.mjs dan
 * scripts/validate-tryout-sets.mjs (oracle yang hasilnya telah dibandingkan
 * dengan validator Python pada Tahap 2).
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(SCRIPT_DIR, "..");

const MANIFEST_FIELDS = [
  "id", "day", "version", "status", "title", "prerequisites",
  "durationMinutes", "competencies", "questionCounts",
];
const LESSON_FILES = { metadata: ".json", lesson: ".md", examples: ".json", practice: ".json" };

function save(path, data) {
  const text = JSON.stringify(data, null, 2) + "\n";
  if (readFileSync(path, "utf8") !== text) {
    writeFileSync(path, text, "utf8");
  }
}

/** Bangun manifest + sinkronkan status roadmap dari paket hari di curriculum. */
export function buildManifest({ curriculumDir, repoRoot = REPO_ROOT }) {
  const manifestPath = join(curriculumDir, "manifest.json");
  const roadmapPath = join(curriculumDir, "roadmap.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
  const roadmap = JSON.parse(readFileSync(roadmapPath, "utf8"));
  const entries = [];

  for (const day of roadmap.days) {
    const folder = join(curriculumDir, `day-${String(day.day).padStart(3, "0")}`);
    const files = {};
    let complete = existsSync(folder);
    if (complete) {
      for (const [key, ext] of Object.entries(LESSON_FILES)) {
        const path = join(folder, key + ext);
        if (!existsSync(path)) {
          complete = false;
          break;
        }
        files[key] = path;
      }
    }
    if (!complete) {
      console.log(`Belum diindeks: day-${String(day.day).padStart(3, "0")} (paket belum lengkap)`);
      day.status = "PLANNED";
      continue;
    }
    const metadata = JSON.parse(readFileSync(files.metadata, "utf8"));
    if (metadata.day !== day.day) {
      throw new Error(`Hari tidak sesuai: day-${String(day.day).padStart(3, "0")}`);
    }
    const entry = {};
    for (const key of MANIFEST_FIELDS) entry[key] = metadata[key];
    entry.sourceIds = metadata.sources.map((s) => s.id);
    entry.files = {};
    for (const [key, path] of Object.entries(files)) {
      entry.files[key] = relative(repoRoot, path).split("\\").join("/");
    }
    entries.push(entry);
    day.status = metadata.status;
  }

  manifest.lessons = entries;
  manifest.notes = [
    "Status tiap modul berasal dari metadata paket lokal.",
    "Jadwal seleksi dan kisi-kisi SKB masih perlu konfirmasi.",
  ];
  return { manifest, roadmap };
}

export function main() {
  const curriculumDir = join(REPO_ROOT, "curriculum");
  const { manifest, roadmap } = buildManifest({ curriculumDir });
  save(join(curriculumDir, "manifest.json"), manifest);
  save(join(curriculumDir, "roadmap.json"), roadmap);
  console.log(`generate-manifest: ${manifest.lessons.length} hari terindeks.`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  main();
}
