"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useApp } from "@/state/AppProvider";import { saveDraftAnswer } from "@/domain/exam";
import {
  tryoutPublicQuestions, finishTryoutAttempt,
} from "@/domain/tryout";
import type { AttemptV1 } from "@/types/attempt";

const MAX_INDEX = 5000;

export default function TryoutRunner({ tryoutId }: { tryoutId: string }) {
  const { state, dispatch, saveDraft, addAttempt, deleteDraft } = useApp();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [result, setResult] = useState<AttemptV1 | null>(null);
  const [nowTick, setNowTick] = useState<number | null>(null);

  // Draft tryout dari context (ter-hydrate dari storage).
  const draft = state.drafts.find((item) => item.examId === tryoutId) ?? null;

  useEffect(() => {
    const interval = setInterval(() => setNowTick(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  const expired =
    draft !== null && draft.deadlineAt != null && (nowTick ?? 0) >= new Date(draft.deadlineAt).getTime();

  const persist = (next: typeof draft) => {
    if (next === null) return;
    dispatch({ type: "UPSERT_DRAFT", draft: next });
    saveDraft(next).catch((err: unknown) => {
      setError(err instanceof Error ? err.message : "Gagal menyimpan draft.");
    });
  };

  async function submit() {
    if (draft === null) return;
    setBusy(true);
    setConfirmOpen(false);
    try {
      const now = new Date().toISOString();
      const attempt = finishTryoutAttempt(draft, now, state.attempts);
      await addAttempt(attempt);
      await deleteDraft(draft.examId);
      dispatch({ type: "ADD_ATTEMPT", attempt });
      dispatch({ type: "DELETE_DRAFT", examId: draft.examId });
      setResult(attempt);
      router.push(`/tryout/${tryoutId}/hasil`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan attempt.");
    } finally {
      setBusy(false);
    }
  }

  // Auto-submit ketika deadline tercapai (di-defer agar tidak setState sinkron di effect).
  useEffect(() => {
    if (!expired || draft === null || busy) return;
    const timer = setTimeout(() => void submit(), 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expired]);

  if (result !== null) {
    return <p>Hasil tersimpan. Mengalihkan ke halaman hasil…</p>;
  }
  if (!state.hydrated) {
    return <p aria-live="polite">Memuat tryout…</p>;
  }
  if (state.profile === null) {
    return (
      <p>
        Buat profil dulu. <Link href="/mulai">Mulai onboarding</Link>
      </p>
    );
  }
  if (draft === null) {
    return (
      <p>
        Draft tryout ini tidak ditemukan atau sudah selesai.{" "}
        <Link href="/tryout">Kembali ke katalog</Link>
      </p>
    );
  }

  const questions = tryoutPublicQuestions(draft);
  const order = draft.questionOrder ?? draft.questionIds;
  const activeId = draft.currentQuestionId;
  const index = Math.max(0, order.indexOf(activeId));
  const current = questions.find((q) => q.id === activeId) ?? questions[0];
  const options = (current.options as Array<{ id: string; text: string }>);
  const currentId = String(current.id);
  const answeredCount = order.filter((id) => draft.answers[id]?.selectedOptionId != null).length;
  const flaggedCount = order.filter((id) => draft.answers[id]?.flagged === true).length;
  const blankCount = order.length - answeredCount;
  const remainingSeconds =
    draft.deadlineAt != null ? Math.max(0, Math.ceil((new Date(draft.deadlineAt).getTime() - (nowTick ?? 0)) / 1000)) : null;

  return (
    <section className="runner tryout-runner" aria-label={`Tryout ${draft.setId}`}>
      <header className="tryout-header">
        <span>
          {draft.examType === "tryout-skd" ? `Tryout ${draft.mode}` : draft.examType} · Level{" "}
          {draft.tryoutLevel} · {draft.setId}
        </span>
        <span className="tryout-timer" aria-label="Sisa waktu">
          {remainingSeconds === null
            ? "—"
            : `${String(Math.floor(remainingSeconds / 60)).padStart(2, "0")}:${String(remainingSeconds % 60).padStart(2, "0")}`}
        </span>
      </header>

      <div className="status-grid" aria-label="Status jawaban">
        {order.map((id, i) => {
          const answer = draft.answers[id];
          const state2 = answer?.selectedOptionId != null ? "answered" : "blank";
          return (
            <button
              key={id}
              type="button"
              className={`status-cell ${state2}${id === activeId ? " current" : ""}`}
              onClick={() => persist(saveDraftAnswer(draft, { questionId: activeId, currentQuestionId: id, now: new Date().toISOString() }))}
              aria-label={`Soal ${i + 1}, ${state2 === "answered" ? "terjawab" : "kosong"}`}
            >
              {i + 1}
              {answer?.flagged === true ? "!" : ""}
            </button>
          );
        })}
      </div>

      <p className="question">
        <strong>
          Soal {index + 1}/{order.length}
        </strong>{" "}
        · {String(current.category)} · {String(current.question)}
      </p>
      <ul className="options">
        {options.map((option) => (
          <li key={option.id}>
            <button
              type="button"
              className={
                draft.answers[currentId]?.selectedOptionId === option.id ? "option selected" : "option"
              }
              onClick={() =>
                persist(
                  saveDraftAnswer(draft, {
                    questionId: currentId,
                    selectedOptionId: option.id,
                    currentQuestionId: currentId,
                    now: new Date().toISOString(),
                  }),
                )
              }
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
          onClick={() =>
            index > 0 &&
            persist(saveDraftAnswer(draft, { questionId: currentId, currentQuestionId: order[index - 1], now: new Date().toISOString() }))
          }
          disabled={busy || index === 0}
        >
          ← Sebelumnya
        </button>
        <button
          type="button"
          onClick={() =>
            index < order.length - 1 &&
            persist(saveDraftAnswer(draft, { questionId: currentId, currentQuestionId: order[index + 1], now: new Date().toISOString() }))
          }
          disabled={busy || index >= order.length - 1 || index > MAX_INDEX}
        >
          Berikutnya →
        </button>
        <button
          type="button"
          onClick={() =>
            persist(
              saveDraftAnswer(draft, {
                questionId: currentId,
                flagged: !(draft.answers[currentId]?.flagged === true),
                now: new Date().toISOString(),
              }),
            )
          }
          disabled={busy}
        >
          {draft.answers[currentId]?.flagged === true ? "Batal ragu" : "Ragu-ragu"}
        </button>
        <button type="button" className="submit" onClick={() => setConfirmOpen(true)} disabled={busy}>
          Kumpulkan
        </button>
      </p>

      {confirmOpen && (
        <div className="confirm-submit" role="dialog" aria-label="Konfirmasi pengumpulan">
          <p>
            Terjawab {answeredCount}/{order.length} · kosong {blankCount} · ragu {flaggedCount}.
          </p>
          <p className="cta-row">
            <button type="button" className="submit" onClick={submit} disabled={busy}>
              {expired ? "Kumpulkan (waktu habis)" : "Ya, kumpulkan"}
            </button>
            <button type="button" onClick={() => setConfirmOpen(false)} disabled={busy}>
              Kembali mengerjakan
            </button>
          </p>
        </div>
      )}

      {error !== null && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
      <p className="hint">Jawaban disimpan otomatis; refresh tidak menghapus pekerjaan. Dukungan keyboard dan layar kecil tersedia.</p>
    </section>
  );
}
