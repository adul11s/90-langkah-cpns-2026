import type { AppState } from "@/state/persistence";

export const CURRENT_STATE_SCHEMA_VERSION = 1 as const;

export type StateSnapshotV1 = {
  schemaVersion: typeof CURRENT_STATE_SCHEMA_VERSION;
  state: AppState;
};

type SnapshotMigration = (raw: Record<string, unknown>) => Record<string, unknown>;

/** Registry version → migrator menuju versi berikutnya. Tambahkan langkah baru di sini. */
const STATE_MIGRATIONS: Record<number, SnapshotMigration> = {
  0: (raw) => ({
    schemaVersion: 1,
    state: {
      profile: raw.profile ?? null,
      progress: raw.progress ?? null,
      attempts: raw.attempts ?? [],
      drafts: raw.drafts ?? [],
    },
  }),
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function migrateStateSnapshot(
  raw: unknown,
): { ok: true; migrated: boolean; snapshot: StateSnapshotV1 } | { ok: false; error: string } {
  if (!isRecord(raw) || !Number.isInteger(raw.schemaVersion)) {
    return { ok: false, error: "Snapshot state tidak memiliki schemaVersion integer." };
  }

  const initialVersion = raw.schemaVersion as number;
  if (initialVersion > CURRENT_STATE_SCHEMA_VERSION) {
    return { ok: false, error: "Snapshot memakai schemaVersion masa depan." };
  }

  let candidate = raw;
  let version = initialVersion;
  while (version < CURRENT_STATE_SCHEMA_VERSION) {
    const migration = STATE_MIGRATIONS[version];
    if (migration === undefined) {
      return { ok: false, error: `Migrasi schemaVersion ${version} tidak tersedia.` };
    }
    candidate = migration(candidate);
    const nextVersion = candidate.schemaVersion;
    if (typeof nextVersion !== "number" || !Number.isInteger(nextVersion) || nextVersion <= version) {
      return { ok: false, error: `Migrasi schemaVersion ${version} menghasilkan versi tidak valid.` };
    }
    version = nextVersion;
  }

  if (!isRecord(candidate.state)) {
    return { ok: false, error: "Snapshot state tidak memiliki objek state." };
  }

  return {
    ok: true,
    migrated: initialVersion !== CURRENT_STATE_SCHEMA_VERSION,
    snapshot: {
      schemaVersion: CURRENT_STATE_SCHEMA_VERSION,
      state: candidate.state as unknown as AppState,
    },
  };
}
