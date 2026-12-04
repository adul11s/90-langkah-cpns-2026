import { describe, expect, it } from "vitest";
import {
  BrowserStorageAdapter,
  SNAPSHOT_KEY,
} from "@/state/browser-adapter";
import type { PersistenceAdapter } from "@/state/persistence";
import { migrateStateSnapshot } from "@/state/migrations";

const now = "2026-12-04T00:00:00.000Z";
const profile = {
  schemaVersion: 1 as const, profileId: "p1", username: "Budi", targetScore: 500,
  targetMinistry: "Kemenkeu", createdAt: now, updatedAt: now,
};

class FakeStorage implements Storage {
  private map = new Map<string, string>();
  get length() { return this.map.size; }
  clear() { this.map.clear(); }
  getItem(key: string) { return this.map.get(key) ?? null; }
  key(index: number) { return [...this.map.keys()][index] ?? null; }
  removeItem(key: string) { this.map.delete(key); }
  setItem(key: string, value: string) { this.map.set(key, String(value)); }
}

class QuotaStorage extends FakeStorage {
  setItem(): void {
    throw new DOMException("Quota exceeded", "QuotaExceededError");
  }
}

function assertPersistenceAdapter(adapter: PersistenceAdapter): PersistenceAdapter {
  return adapter;
}

describe("persistence reliability", () => {
  it("BrowserStorageAdapter memenuhi kontrak PersistenceAdapter tanpa cast", () => {
    const adapter = assertPersistenceAdapter(new BrowserStorageAdapter(new FakeStorage()));
    expect(adapter).toBeInstanceOf(BrowserStorageAdapter);
  });

  it("menyimpan seluruh state sebagai satu versioned snapshot", async () => {
    const storage = new FakeStorage();
    const adapter = new BrowserStorageAdapter(storage);
    await adapter.save({ profile, progress: null, attempts: [], drafts: [] });

    expect(storage.length).toBe(1);
    expect(JSON.parse(storage.getItem(SNAPSHOT_KEY) ?? "null")).toMatchObject({
      schemaVersion: 1,
      state: { profile },
    });
    expect(await adapter.load()).toEqual({ profile, progress: null, attempts: [], drafts: [] });
  });

  it("mempertahankan snapshot lama saat penulisan gagal karena quota", async () => {
    const storage = new QuotaStorage();
    const adapter = new BrowserStorageAdapter(storage);
    await expect(adapter.save({ profile, progress: null, attempts: [], drafts: [] })).rejects.toThrow(/quota/i);
    expect(storage.getItem(SNAPSHOT_KEY)).toBeNull();
  });

  it("menolak snapshot dengan schema masa depan", () => {
    const result = migrateStateSnapshot({ schemaVersion: 99, state: {} });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/masa depan|future/i);
  });

  it("mengubah snapshot schema 0 melalui registry migrasi", () => {
    const result = migrateStateSnapshot({ schemaVersion: 0, profile, progress: null, attempts: [], drafts: [] });
    expect(result).toEqual({
      ok: true,
      migrated: true,
      snapshot: {
        schemaVersion: 1,
        state: { profile, progress: null, attempts: [], drafts: [] },
      },
    });
  });
});
