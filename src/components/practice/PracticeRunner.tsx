"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useApp } from "@/state/AppProvider";
import { randomId } from "@/lib/ids";
import {
  PRACTICE_MODES, startDraft, saveDraftAnswer, finishAttempt, draftToPublic,
  isExpired, nextAttemptNumber, type PracticeMode,
} from "@/domain/exam";
import type { DayContentBundle } from "@/content/types";
import type { DraftV1 } from "@/types/exam";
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

export default function PracticeRunner({ day }: { day: number }) {
  const { state, dispatch, addAttempt, saveDraft, deleteDraft } = useApp();
  const [bundle, setBundle] = useState<DayContentBundle | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState<DraftV1 | null>(null);
  const [result, setResult] = useState<AttemptV1 | null>(null);
  const [submittedExamId, setSubmittedExamId] = useState<string | null>(null);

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

  // Pulihkan draft aktif dari storage lokal saat hydrate.
  useEffect(() => {
    if (bundle === null || draft !== null) return;
    const examId = `day-${String(day).padStart(3, "0")}-`;
    const active = state.drafts.find((item) => item.examId.startsWith(examId));
    if (active !== undefined && state.profile !== null && !isExpired(active, new Date().toISOString())) {
      setDraft(active);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.hydrated, bundle]);

  const persistDraft = useCallback(
    (next: DraftV1) => {
      setDraft(next);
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
      const next = startDraft(bundle, mode, now, attemptId, attemptId);
      persistDraft(next);
      setResult(null);
      setSubmittedExamId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memulai latihan.");
    } finally {
      setBusy(false);
    }
  }

  function answer(questionId: string, selectedOptionId: string) {
    if (draft === null) return;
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
    setBusy(true);
    try {
      const now = new Date().toISOString();
      const attempt = finishAttempt(
        draft,
        now,
        nextAttemptNumber(state.attempts, draft.day, draft.mode),
      );
      await addAttempt(attempt);
      await deleteDraft(draft.examId);
      dispatch({ type: "ADD_ATTEMPT", attempt });
      dispatch({ type: "DELETE_DRAFT", examId: draft.examId });
      setDraft(null);
      setResult(attempt);
      setSubmittedExamId(draft.examId);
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
  if (bundle === null) {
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
  if (draft !== null && draft.examId === `day-${String(day).padStart(3, "0")}-${draft.mode}`) {
    const pub = draftToPublic(draft);
    const questions = pub.questions;
    const current = questions.find((q) => q.id === draft.currentQuestionId) ?? questions[0];
    const currentHints = draft.mode === "guided" ? ((current.hints as string[] | undefined) ?? []) : [];
    const selected = draft.answers[current.id]?.selectedOptionId ?? null;
    const answered = draft.questionIds.filter((id) => draft.answers[id]?.selectedOptionId != null).length;
    return (
      <section className="runner" aria-label={`Latihan ${draft.mode}`}>
        <p>
          Mode <strong>{draft.mode}</strong> · {answered}/{draft.questionIds.length} terjawab
          {draft.durationSeconds !== null && (
            <>
              {" "}· sisa waktu {Math.max(0, Math.ceil((new Date(draft.deadlineAt ?? "").getTime() - Date.now()) / 1000))} dtk
            </>
          )}
        </p>
        <p className="question">
          <strong>{current.id}</strong> · {current.category} · {current.question}
        </p>
        {draft.mode === "guided" && currentHints.length > 0 && (
          <ul className="hints">
            {currentHints.map((hint, i) => (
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
                disabled={busy}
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
                const prevId = draft.questionIds[idx - 1];
                setDraft(saveDraftAnswer(draft, { questionId: current.id, currentQuestionId: prevId, now: new Date().toISOString() }));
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
                const nextId = draft.questionIds[idx + 1];
                setDraft(saveDraftAnswer(draft, { questionId: current.id, currentQuestionId: nextId, now: new Date().toISOString() }));
              }
            }}
            disabled={busy || draft.questionIds.indexOf(current.id) === draft.questionIds.length - 1}
          >
            Berikutnya →
          </button>
          <button type="button" className="submit" onClick={submit} disabled={busy}>
            {isExpired(draft, new Date().toISOString()) ? "Waktu habis — kumpulkan" : "Kumpulkan jawaban"}
          </button>
        </p>
        <p className="hint">Jawaban disimpan otomatis di perangkat ini; refresh tidak menghapus pekerjaan.</p>
      </section>
    );
  }
  return <ModePicker bundle={bundle} onStart={start} busy={busy} />;
}
