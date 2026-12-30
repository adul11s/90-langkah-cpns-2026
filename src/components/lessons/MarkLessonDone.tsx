"use client";

import { useState } from "react";
import Link from "next/link";
import { useApp } from "@/state/AppProvider";
import { persistThenCommit } from "@/state/commit";
import { buildInitialProgress, lessonStatus, markLessonCompleted } from "@/domain/progress";

export default function MarkLessonDone({ day }: { day: number }) {
  const { state, dispatch, persist } = useApp();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!state.hydrated) {
    return <p aria-live="polite">Memuat status materi…</p>;
  }
  const done = state.progress !== null && lessonStatus(state.progress, day) === "COMPLETED";
  if (done) {
    return <p className="done-note">Materi hari ini ditandai selesai.</p>;
  }

  async function onDone() {
    setBusy(true);
    setError(null);
    const now = new Date().toISOString();
    try {
      // Simpan dahulu; tampilan hanya berubah bila penyimpanan berhasil.
      await persistThenCommit(
        {
          profile: state.profile,
          progress: markLessonCompleted(state.progress ?? buildInitialProgress(now), day, now),
          attempts: state.attempts,
          drafts: state.drafts,
        },
        persist,
        () => dispatch({ type: "MARK_DAY_COMPLETED", day, now }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan progres.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <button type="button" className="btn btn--primary" onClick={onDone} disabled={busy || state.profile === null}>
        {busy ? "Menyimpan…" : "Tandai materi selesai"}
      </button>
      {state.profile === null && <p className="hint"><Link href="/mulai">Buat profil</Link> dahulu agar progres dapat disimpan.</p>}
      {error !== null && <p role="alert" className="field-error">{error}</p>}
    </div>
  );
}
