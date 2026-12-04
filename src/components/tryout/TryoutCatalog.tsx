"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loadTryoutManifest, catalogSets, pickSetId, startTryoutDraft, type TryoutMode } from "@/domain/tryout";
import type { TryoutManifest, TryoutManifestEntry, TryoutSet } from "@/content/types";
import { randomId } from "@/lib/ids";
import { useApp } from "@/state/AppProvider";

export default function TryoutCatalog() {
  const router = useRouter();
  const { state, dispatch, saveDraft } = useApp();
  const [manifest, setManifest] = useState<TryoutManifest | null>(null);
  const [mode, setMode] = useState<TryoutMode>("mini");
  const [level, setLevel] = useState<number | "any">("any");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadTryoutManifest().then((body) => {
      if (!cancelled) setManifest(body);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (manifest === null) {
    return (
      <p>
        Set tryout belum tersedia. Konten tryout sedang disiapkan.{" "}
        <Link href="/dashboard">Kembali ke dashboard</Link>
      </p>
    );
  }
  const sets = catalogSets(manifest);
  if (sets.length === 0) {
    return (
      <p>
        Belum ada set tryout VALIDATED. Konten tryout menunggu review.{" "}
        <Link href="/dashboard">Kembali ke dashboard</Link>
      </p>
    );
  }
  const availableLevels = [...new Set(sets.map((s) => s.level))].sort();
  const visibleSets = level === "any" ? sets : sets.filter((s) => s.level === level);

  async function start(entry: TryoutManifestEntry | null) {
    setError(null);
    if (state.profile === null) {
      router.push("/mulai");
      return;
    }
    setBusy(true);
    try {
      const tryoutId = randomId("tr");
      const setId = entry !== null ? entry.setId : pickSetId(manifest!, mode, level as 1 | 2 | 3 | 4 | 5 | "any", tryoutId);
      const res = await fetch(`/content/tryouts/sets/${setId}.json`);
      if (!res.ok) throw new Error("Set tidak dapat dimuat.");
      const set = (await res.json()) as TryoutSet;
      const now = new Date().toISOString();
      const draft = startTryoutDraft(set, mode, tryoutId, now, tryoutId);
      dispatch({ type: "UPSERT_DRAFT", draft });
      await saveDraft(draft);
      router.push(`/tryout/${tryoutId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memulai tryout.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <section aria-label="Pilihan mode" className="mode-picker">
        <p>Mode:</p>
        <p className="cta-row">
          {(["mini", "real"] as TryoutMode[]).map((m) => (
            <button key={m} type="button" className={mode === m ? "option selected" : "option"} onClick={() => setMode(m)}>
              {m === "mini" ? "Mini — 30 soal, 30 menit" : "Real — 110 soal, 100 menit"}
            </button>
          ))}
        </p>
        <p>Level:</p>
        <p className="cta-row">
          {(["any", ...availableLevels] as Array<number | "any">).map((l) => (
            <button key={String(l)} type="button" className={level === l ? "option selected" : "option"} onClick={() => setLevel(l)}>
              {l === "any" ? "Acak semua level" : `Level ${l}`}
            </button>
          ))}
        </p>
      </section>

      {error !== null && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}

      <section aria-label="Katalog set" className="tryout-catalog">
        <ul>
          {visibleSets.map((entry) => (
            <li key={entry.setId} className="tryout-card">
              <h3>{entry.title}</h3>
              <p>
                Blueprint {entry.blueprint.TWK} TWK · {entry.blueprint.TIU} TIU · {entry.blueprint.TKP} TKP ·{" "}
                {entry.questionCount} soal
              </p>
              <button type="button" className="btn btn--primary" onClick={() => start(entry)} disabled={busy}>
                Mulai {mode}
              </button>
            </li>
          ))}
        </ul>
        <button type="button" className="btn btn--ghost" onClick={() => start(null)} disabled={busy}>
          Acak set (seed baru)
        </button>
      </section>
      <p className="hint">
        Status jadwal dan ambang tryout masih <span data-status="UNVERIFIED">UNVERIFIED</span> — bukan aturan resmi.
      </p>
    </div>
  );
}
