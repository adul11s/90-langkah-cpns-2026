import { describe, it, expect, beforeAll } from "vitest";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { validateTryoutSet, catalogSets } from "@/domain/tryout";
import type { TryoutSet } from "@/content/types";

const ROOT = resolve(__dirname, "../..");

let set: TryoutSet;

beforeAll(() => {
  set = JSON.parse(
    readFileSync(join(ROOT, "curriculum", "tryouts", "sets", "tryout-skd-l3-h01.json"), "utf8")
  ) as TryoutSet;
});

describe("set tryout historis (references/historical-skd-skb.md)", () => {
  it("ada, berstatus DRAFT, dan tidak tampil di katalog peserta", () => {
    expect(set.setId).toBe("tryout-skd-l3-h01");
    expect(set.status).toBe("DRAFT");
    const manifest = JSON.parse(readFileSync(join(ROOT, "curriculum", "tryouts", "manifest.json"), "utf8"));
    const entry = manifest.sets.find((s: { setId: string }) => s.setId === set.setId);
    expect(entry?.status).toBe("DRAFT");
    // catalogSets hanya VALIDATED → set historis tetap tersembunyi sampai direview
    expect(catalogSets(manifest).some((s) => s.setId === set.setId)).toBe(false);
  });

  it("blueprint penuh 30/35/45 dan lulus gate domain", () => {
    expect(set.questions.length).toBe(110);
    expect(set.blueprint).toEqual({ TWK: 30, TIU: 35, TKP: 45 });
    expect(validateTryoutSet(set)).toEqual([]);
  });

  it("setiap soal berasal dari referensi historis dengan rujukan sumber", () => {
    for (const q of set.questions) {
      expect(q.sourceType).toBe("historical-reference");
      expect(typeof q.sourceReference).toBe("string");
      expect(q.sourceReference!.length).toBeGreaterThan(0);
      expect(q.difficulty).toBe(3);
    }
  });

  it("tidak menyalin angka historis sebagai aturan tahun berjalan", () => {
    const text = JSON.stringify(set);
    // 65/80/166 adalah ambang 2021 — hanya boleh muncul dengan penanda historis
    if (text.includes("65/80/166")) {
      expect(text).toMatch(/2021|historis/i);
    }
  });

  it("sumber historis tercatat di references/source-index.json dengan scope historis", () => {
    const index = JSON.parse(readFileSync(join(ROOT, "references", "source-index.json"), "utf8"));
    const historical = index.sources.filter((s: { scope?: string }) => /historis/i.test(s.scope ?? ""));
    expect(historical.length).toBeGreaterThanOrEqual(5);
  });
});
