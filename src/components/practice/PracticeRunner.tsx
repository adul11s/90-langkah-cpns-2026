"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/state/AppProvider";
import { randomId } from "@/lib/ids";
import { formatTimer } from "@/lib/time";
import {
  PRACTICE_MODES, startDraft, saveDraftAnswer, finishAttempt, draftToPublic,
  isExpired, nextAttemptNumber, type PracticeMode,
} from "@/domain/exam";
import type { DayContentBundle, PracticeQuestion } from "@/content/types";
import { placementId } from "@/domain/placement";
import PlacementCard from "./PlacementCard";
import type { AttemptV1 } from "@/types/attempt";

function ModePicker({
  bundle, onStart, busy,
}: {
  bundle: DayContentBundle;
  onStart: (mode: PracticeMode) => void;
  busy: boolean;
}) {
  const pools = bundle.practice;
  const modes = PRACTICE_MODES.filter((mode) => (pools[mode] ?? []).length > 0);
  if (modes.length === 0) {
    return <p>Paket soal hari ini belum tersedia.</p>;
  }
  return (
    <div className="mode-picker">
      <p>Pilih mode latihan:</p>
      <p className="cta-row">
        {modes.map((mode) => (
          <button key={mode} type="button" onClick={() => onStart(mode)} disabled={busy}>
            {mode} ({(pools[mode] ?? []).length} soal)
          </button>
        ))}
      </p>
    </div>
  );
}

export default function PracticeRunner({ day, placement }: { day: number; placement?: PracticeQuestion[] }) {
  const { state, dispatch, addAttempt, saveDraft, deleteDraft } = useApp();
  const [bundle, setBundle] = useState<DayContentBundle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<AttemptV1 | null>(null);
  const [nowTick, setNowTick] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/content/day-${String(day).padStart(3, "0")}.json`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("Paket hari tidak ditemukan."))))
      .then((body: DayContentBundle) => {
        if (!cancelled) setBundle(body);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Gagal memuat paket.");
      });
    return () => {
      cancelled = true;
    };
  }, [day]);

  // Timer sekali per detik untuk countdown (client interaktif).
  useEffect(() => {
    const interval = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const examPrefix = placement ? placementId : `day-${String(day).padStart(3, "0")}-`;
  // Draft dari satu sumber kebenaran: context state (ter-hydrate dari storage).
  const draft = state.drafts.find((item) => item.examId.startsWith(examPrefix)) ?? null;

  const persistDraft = useCallback(
    (next: Awaited<ReturnType<typeof startDraft>>) => {
      dispatch({ type: "UPSERT_DRAFT", draft: next });
      saveDraft(next).catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Gagal menyimpan draft.");
      });
    },
    [dispatch, saveDraft],
  );

  function start(mode: PracticeMode) {
    if (bundle === null || state.profile === null) return;
    setBusy(true);
    const attemptId = randomId("att");
    const now = new Date().toISOString();
    try {
      const source = placement ? {...bundle, practice:{...bundle.practice, diagnostic:placement}} : bundle;
      const next = startDraft(source, mode, now, attemptId, attemptId);
      if (placement) {
        next.examId = placementId;
        next.durationSeconds = 2700;
        next.deadlineAt = new Date(Date.parse(now)+2700000).toISOString();
      }
      persistDraft(next);
      setResult(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memulai latihan.");
    } finally {
      setBusy(false);
    }
  }

  function answer(questionId: string, selectedOptionId: string) {
    if (draft === null || isExpired(draft,new Date().toISOString())) return;
    try {
      const next = saveDraftAnswer(draft, {
        questionId,
        selectedOptionId,
        currentQuestionId: questionId,
        now: new Date().toISOString(),
      });
      persistDraft(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan jawaban.");
    }
  }

  async function submit() {
    if (draft === null) return;
    if (placement && !isExpired(draft,new Date().toISOString()) &&
      draft.questionIds.some(id=>!draft.answers[id]?.selectedOptionId) &&
      !window.confirm("Masih ada soal kosong. Hasil mungkin belum cukup untuk rekomendasi. Kumpulkan sekarang?")) return;
    setBusy(true);
    try {
      const now = new Date().toISOString();
      const attempt = finishAttempt(
        draft,
        now,
        nextAttemptNumber(state.attempts, draft.day ?? 0, draft.mode),
      );
      await addAttempt(attempt);
      await deleteDraft(draft.examId);
      dispatch({ type: "ADD_ATTEMPT", attempt });
      dispatch({ type: "DELETE_DRAFT", examId: draft.examId });
      setResult(attempt);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan attempt.");
    } finally {
      setBusy(false);
    }
  }

  if (error !== null) {
    return (
      <p role="alert" className="field-error">
        {error} <Link href="/dashboard">Kembali ke dashboard</Link>
      </p>
    );
  }
  if (bundle === null || !state.hydrated) {
    return <p aria-live="polite">Memuat paket latihan…</p>;
  }
  if (state.profile === null) {
    return (
      <p>
        Buat profil dulu untuk menyimpan latihan. <Link href="/mulai">Mulai onboarding</Link>
      </p>
    );
  }
  if (result !== null) {
    if (placement) return <PlacementCard attempts={[result]} completed={state.progress?.completedDays} />;
    return (
      <section className="result" aria-label="Hasil latihan">
        <h2>Hasil {result.examMode} hari {result.day}</h2>
        <p>
          Skor <strong>{result.summary.totalPoints} / {result.summary.maximumPoints}</strong>
          {` · benar ${result.summary.objective.correct}, salah ${result.summary.objective.wrong}, kosong ${result.summary.objective.blank} · poin TKP ${result.summary.tkpPoints}`}
        </p>
        <p>
          Status konfigurasi: <span data-status={result.scoringConfigSnapshot.status as string}>
            {String(result.scoringConfigSnapshot.status)}
          </span>{" "}
          · status ambang: {result.summary.thresholdStatus}
        </p>
        <p>
          <Link className="cta" href="/review">
            Lihat review jawaban
          </Link>
        </p>
      </section>
    );
  }
  if (draft !== null && draft.examId.startsWith(examPrefix)) {
    const pub = draftToPublic(draft);
    const questions = pub.questions;
    const current = questions.find((q) => q.id === draft.currentQuestionId) ?? questions[0];
    const selected = draft.answers[current.id]?.selectedOptionId ?? null;
    const answered = draft.questionIds.filter((id) => draft.answers[id]?.selectedOptionId != null).length;
    const remaining =
      draft.deadlineAt !== null && draft.deadlineAt !== undefined
        ? Math.max(0, Math.ceil((new Date(draft.deadlineAt).getTime() - (nowTick ?? Date.parse(draft.startedAt))) / 1000))
        : null;
    const expired = isExpired(draft, new Date().toISOString());
    return (
      <section className="runner" aria-label={`Latihan ${draft.mode}`}>
        <p>
          Mode <strong>{draft.mode}</strong> · {answered}/{draft.questionIds.length} terjawab
          {remaining !== null && <> · sisa waktu {formatTimer(remaining)}</>}
        </p>
        <p className="question">
          <strong>{current.id}</strong> · {current.category} · {current.question}
        </p>
        {draft.mode === "guided" && Array.isArray(current.hints) && current.hints.length > 0 && (
          <ul className="hints">
            {(current.hints as string[]).map((hint, i) => (
              <li key={i}>{hint}</li>
            ))}
          </ul>
        )}
        <ul className="options">
          {current.options.map((option) => (
            <li key={option.id}>
              <button
                type="button"
                className={selected === option.id ? "option selected" : "option"}
                onClick={() => answer(current.id, option.id)}
                disabled={busy || expired}
              >
                {option.id}. {option.text}
              </button>
            </li>
          ))}
        </ul>
        <p className="nav-row">
          <button
            type="button"
            onClick={() => {
              const idx = draft.questionIds.indexOf(current.id);
              if (idx > 0) {
                persistDraft(
                  saveDraftAnswer(draft, {
                    questionId: current.id,
                    currentQuestionId: draft.questionIds[idx - 1],
                    now: new Date().toISOString(),
                  }),
                );
              }
            }}
            disabled={busy || draft.questionIds.indexOf(current.id) === 0}
          >
            ← Sebelumnya
          </button>
          <button
            type="button"
            onClick={() => {
              const idx = draft.questionIds.indexOf(current.id);
              if (idx < draft.questionIds.length - 1) {
                persistDraft(
                  saveDraftAnswer(draft, {
                    questionId: current.id,
                    currentQuestionId: draft.questionIds[idx + 1],
                    now: new Date().toISOString(),
                  }),
                );
              }
            }}
            disabled={busy || draft.questionIds.indexOf(current.id) === draft.questionIds.length - 1}
          >
            Berikutnya →
          </button>
          <button type="button" className="submit" onClick={submit} disabled={busy}>
            {expired ? "Waktu habis — kumpulkan" : "Kumpulkan jawaban"}
          </button>
        </p>
        {placement && <nav className="placement-grid" aria-label="Nomor soal">
          {draft.questionIds.map((id,i)=><button key={id} disabled={busy}
            aria-current={id===current.id?"step":undefined}
            aria-label={`Soal ${i+1}, ${draft.answers[id]?.selectedOptionId?"terjawab":"kosong"}`}
            data-filled={!!draft.answers[id]?.selectedOptionId}
            onClick={()=>persistDraft(saveDraftAnswer(draft,{questionId:current.id,currentQuestionId:id,now:new Date().toISOString()}))}>{i+1}</button>)}
        </nav>}
        <p className="hint">Jawaban disimpan otomatis di perangkat ini; refresh tidak menghapus pekerjaan.</p>
      </section>
    );
  }
  if (placement) return <section className="placement-panel">
    <h2>50 soal · 45 menit</h2>
    <p>15 TWK, 20 TIU dan 15 TKP dari latihan harian. Jawab semuanya agar kami bisa menyarankan materi yang perlu kamu pelajari lebih dulu.</p>
    <p>Waktu tetap berjalan saat halaman ditutup. Tes ini opsional dan tidak menandai materi selesai.</p>
    <div className="cta-row"><button className="cta" disabled={busy} onClick={()=>start("diagnostic")}>Mulai tes diagnostik</button>
    <Link href="/hari/1">Mulai dari Hari 1</Link><Link href="/dashboard">Ke dashboard</Link></div>
  </section>;
  return <ModePicker bundle={bundle} onStart={start} busy={busy} />;
}
