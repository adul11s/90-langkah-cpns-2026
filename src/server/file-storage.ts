/**
 * Node-only adapter untuk persistence mode filesystem.
 * Menulis ke data/local/ secara atomic (temporary file + rename).
 * Boleh hanya diimpor oleh kode server (route handler), tidak oleh komponen React.
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync, lstatSync } from "node:fs";
import { join, resolve } from "node:path";

/** Section top-level yang boleh disimpan di data/local/. Attempts, drafts,
 * dan reviews memakai pola berbeda dan baru aktif pada Tahap 3+ dengan
 * whitelist terpisah. */
const ALLOWED_SECTIONS = new Set(["profile", "progress", "reader"]);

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
  return join(dataDir(), `${section}.json`);
}

export function readSection(section: string): unknown | null {
  const path = sectionPath(section);
  if (!existsSync(path)) return null;
  const raw = readFileSync(path, "utf8");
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
    st = lstatSync(path);
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return;
    throw err;
  }
  if (st.isSymbolicLink()) {
    throw new Error(`Target adalah symlink, ditolak: ${path}`);
  }
}

export async function writeSection(section: string, data: unknown): Promise<void> {
  const payload = JSON.stringify(data, null, 2);
  if (Buffer.byteLength(payload, "utf8") > MAX_PAYLOAD_BYTES) {
    throw new Error(`Payload section "${section}" terlalu besar (batas ${MAX_PAYLOAD_BYTES} byte)`);
  }
  const path = sectionPath(section);
  mkdirSync(dataDir(), { recursive: true });
  // Tolak symlink pada target maupun file sementara (aturan setara core/storage.py).
  rejectSymlink(path);
  const tmpPath = `${path}.tmp`;
  rejectSymlink(tmpPath);
  writeFileSync(tmpPath, payload, "utf8");
  rejectSymlink(tmpPath);
  rejectSymlink(path);
  renameSync(tmpPath, path);
}
