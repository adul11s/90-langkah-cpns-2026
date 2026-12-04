/**
 * Node-only adapter untuk persistence mode filesystem.
 * Menulis ke data/local/ secara atomic (temporary file + rename).
 * Boleh hanya diimpor oleh kode server (route handler), tidak oleh komponen React.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync, lstatSync } from "node:fs";
import { join, resolve } from "node:path";

/** Section top-level dan koleksi yang boleh disimpan di data/local/. */
const ALLOWED_SECTIONS = new Set(["profile", "progress", "reader"]);
const COLLECTION_FOLDERS = new Map([
  ["attempt", "attempts"],
  ["exam-draft", "exam-drafts"],
]);
const SAFE_ID = /^[A-Za-z0-9._-]{1,64}$/;

const MAX_PAYLOAD_BYTES = 1_048_576; // 1 MB per section

function dataDir(): string {
  const configured = process.env.CPNS_DATA_DIR;
  if (configured && configured.trim() !== "") return resolve(configured);
  return resolve(process.cwd(), "data", "local");
}

function sectionPath(section: string): string {
  if (!ALLOWED_SECTIONS.has(section)) {
    throw new Error(`Section tidak dikenal atau tidak diizinkan: ${section}`);
  }
  return join(/*turbopackIgnore: true*/dataDir(), `${section}.json`);
}

export function readSection(section: string): unknown | null {
  const path = sectionPath(section);
  if (!existsSync(/*turbopackIgnore: true*/path)) return null;
  const raw = readFileSync(/*turbopackIgnore: true*/path, "utf8");
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    // Record rusak tidak boleh merusak seluruh aplikasi; kembalikan null
    // agar lapisan di atas dapat menampilkan peringatan.
    return null;
  }
}

function rejectSymlink(path: string): void {
  let st;
  try {
    st = lstatSync(/*turbopackIgnore: true*/path);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return;
    throw err;
  }
  if (st.isSymbolicLink()) {
    throw new Error(`Target adalah symlink, ditolak: ${path}`);
  }
}

/** Tolak bila folder data (root atau subfolder) berupa symlink atau bukan direktori. */
function rejectSymlinkDir(dir: string): void {
  let st;
  try {
    st = lstatSync(/*turbopackIgnore: true*/ dir);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return;
    throw err;
  }
  if (st.isSymbolicLink()) {
    throw new Error(`Direktori adalah symlink, ditolak: ${dir}`);
  }
  if (!st.isDirectory()) {
    throw new Error(`Bukan direktori: ${dir}`);
  }
}

export async function writeSection(section: string, data: unknown): Promise<void> {
  const payload = JSON.stringify(data, null, 2);
  if (Buffer.byteLength(payload, "utf8") > MAX_PAYLOAD_BYTES) {
    throw new Error(`Payload section "${section}" terlalu besar (batas ${MAX_PAYLOAD_BYTES} byte)`);
  }
  const path = sectionPath(section);
  rejectSymlinkDir(dataDir());
  mkdirSync(/*turbopackIgnore: true*/dataDir(), { recursive: true });
  // Tolak symlink pada target maupun file sementara (aturan setara core/storage.py).
  rejectSymlink(path);
  const tmpPath = `${path}.tmp`;
  rejectSymlink(tmpPath);
  writeFileSync(/*turbopackIgnore: true*/tmpPath, payload, "utf8");
  rejectSymlink(tmpPath);
  rejectSymlink(path);
  renameSync(/*turbopackIgnore: true*/tmpPath, path);
}

/** Baca koleksi record (attempts, exam-drafts) sebagai map id → data. */
export function readCollection(kind: string): Record<string, unknown> {
  const folder = collectionFolder(kind);
  const dir = join(/*turbopackIgnore: true*/dataDir(), folder);
  rejectSymlinkDir(dataDir());
  rejectSymlinkDir(dir);
  if (!existsSync(/*turbopackIgnore: true*/dir)) return {};
  const out: Record<string, unknown> = {};
  for (const name of readdirSync(/*turbopackIgnore: true*/dir)) {
    if (!name.endsWith(".json")) continue;
    const id = name.slice(0, -5);
    if (!SAFE_ID.test(id)) continue;
    try {
      out[id] = JSON.parse(readFileSync(/*turbopackIgnore: true*/join(/*turbopackIgnore: true*/dir, name), "utf8"));
    } catch {
      out[id] = { __broken: true };
    }
  }
  return out;
}

function collectionFolder(kind: string): string {
  const folder = COLLECTION_FOLDERS.get(kind);
  if (folder === undefined) {
    throw new Error(`Koleksi tidak dikenal: ${kind}`);
  }
  return folder;
}

/** Hapus satu record koleksi; attempt immutable hanya terhapus via reset/sync eksplisit. */
export function deleteRecord(kind: string, id: string): boolean {
  const folder = collectionFolder(kind);
  if (!SAFE_ID.test(id) || id.includes("..")) {
    throw new Error(`ID record tidak valid: ${id}`);
  }
  const path = join(/*turbopackIgnore: true*/dataDir(), folder, `${id}.json`);
  rejectSymlinkDir(dataDir());
  rejectSymlinkDir(join(/*turbopackIgnore: true*/dataDir(), folder));
  if (!existsSync(/*turbopackIgnore: true*/path)) return false;
  rejectSymlink(path);
  rmSync(/*turbopackIgnore: true*/path);
  return true;
}

/** Hapus seluruh isi koleksi (dipakai reset). */
export function deleteCollection(kind: string): number {
  const folder = collectionFolder(kind);
  const dir = join(/*turbopackIgnore: true*/dataDir(), folder);
  rejectSymlinkDir(dataDir());
  rejectSymlinkDir(dir);
  if (!existsSync(/*turbopackIgnore: true*/dir)) return 0;
  let removed = 0;
  for (const name of readdirSync(/*turbopackIgnore: true*/dir)) {
    if (!name.endsWith(".json")) continue;
    const path = join(/*turbopackIgnore: true*/dir, name);
    rejectSymlink(path);
    rmSync(/*turbopackIgnore: true*/path);
    removed += 1;
  }
  return removed;
}

/**
 * Tulis record koleksi secara atomic. Attempt immutable: record dengan ID sama
 * yang sudah ada TIDAK ditimpa; mengembalikan false tanpa mengubah apa pun.
 */
export async function writeRecord(kind: string, id: string, data: unknown): Promise<boolean> {
  const folder = collectionFolder(kind);
  if (!SAFE_ID.test(id) || id.includes("..")) {
    throw new Error(`ID record tidak valid: ${id}`);
  }
  const payload = JSON.stringify(data, null, 2);
  if (Buffer.byteLength(payload, "utf8") > MAX_PAYLOAD_BYTES) {
    throw new Error(`Payload record "${id}" terlalu besar (batas ${MAX_PAYLOAD_BYTES} byte)`);
  }
  const dir = join(/*turbopackIgnore: true*/dataDir(), folder);
  rejectSymlinkDir(dataDir());
  rejectSymlinkDir(dir);
  mkdirSync(/*turbopackIgnore: true*/dir, { recursive: true });
  const path = join(/*turbopackIgnore: true*/dir, `${id}.json`);
  if (kind === "attempt" && existsSync(/*turbopackIgnore: true*/path)) {
    return false;
  }
  rejectSymlink(path);
  const tmpPath = `${path}.tmp`;
  rejectSymlink(tmpPath);
  writeFileSync(/*turbopackIgnore: true*/tmpPath, payload, "utf8");
  rejectSymlink(tmpPath);
  rejectSymlink(path);
  renameSync(/*turbopackIgnore: true*/tmpPath, path);
  return true;
}
