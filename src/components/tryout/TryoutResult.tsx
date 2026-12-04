"use client";

import Link from "next/link";
import { useApp } from "@/state/AppProvider";
import { analyzeAttempt, weakCompetencies } from "@/domain/review";
import { formatTimer } from "@/lib/time";
import type { AttemptV1 } from "@/types/attempt";

function fmtPercent(earned: number, maximum: number): string {
  return maximum > 0 ? `${Math.round((earned / maximum) * 100)}%` : "—";
}

export default function TryoutResult({ tryoutId }: { tryoutId: string }) {
  const { state } = useApp();

  if (!state.hydrated) {
    return <p aria-live="polite">Memuat hasil…</p>;
  }
  const attempt: AttemptV1 | undefined = state.attempts.find((item) => item.attemptId === tryoutId);
  if (attempt === undefined) {
    return (
      <p>
        Hasil tryout ini tidak ditemukan di perangkat ini (bisa jadi dibuat di
        perangkat lain atau belum selesai). <Link href="/tryout">Kembali ke katalog</Link>
      </p>
    );
  }

  const objective = attempt.summary.objective;
  const tkp = attempt.categoryScores.TKP;
  const duration = attempt.durationSeconds;
  const avgSeconds = attempt.answers.length > 0 ? Math.round(duration / attempt.answers.length) : 0;
  const flaggedCount = attempt.answers.filter((a) => a.flagged === true).length;
  const blankCount = objective.blank;
  const weak = weakCompetencies([attempt]);
  const wrongItems = analyzeAttempt(attempt).filter((item) => item.outcome !== "blank");

  return (
    <div className="result">
      <section aria-label="Skor">
        <h2>
          Skor {attempt.summary.totalPoints} / {attempt.summary.maximumPoints}
        </h2>
        <p>
          {attempt.examMode === "mini" ? "Mini tryout" : "Real tryout"} · set {attempt.setId} · level {attempt.tryoutLevel} · attempt #{attempt.attemptNumber}
        </p>
        <p>
          Status konfigurasi:{" "}
          <span data-status={String(attempt.scoringConfigSnapshot.status)}>
            {String(attempt.scoringConfigSnapshot.status)}
          </span>{" "}
          · status ambang: {attempt.summary.thresholdStatus} — status ditampilkan apa adanya, bukan klaim kelulusan.
        </p>
      </section>

      <section aria-label="Rincian kategori">
        <table>
          <caption>Kategori</caption>
          <thead>
            <tr>
              <th>Kategori</th>
              <th>Soal</th>
              <th>Poin</th>
              <th>Rasio</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(attempt.categoryScores).map(([category, score]) => (
              <tr key={category}>
                <td>{category}</td>
                <td>{score.questionCount}</td>
                <td>
                  {score.earnedPoints}/{score.maximumPoints}
                </td>
                <td>{fmtPercent(score.earnedPoints, score.maximumPoints)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Objektif: benar {objective.correct}, salah {objective.wrong}, kosong {objective.blank}.
        </p>
        {tkp && (
          <p>
            Poin TKP {tkp.earnedPoints}/{tkp.maximumPoints} ({fmtPercent(tkp.earnedPoints, tkp.maximumPoints)}).
          </p>
        )}
      </section>

      <section aria-label="Waktu">
        <p>
          Durasi {formatTimer(duration)} · rata-rata {avgSeconds} detik/soal · ragu{" "}
          {flaggedCount} · kosong {blankCount}.
        </p>
      </section>

      <section aria-label="Kompetensi lemah">
        <h3>Kompetensi terlemah</h3>
        {weak.length === 0 ? (
          <p>Semua soal tepat.</p>
        ) : (
          <ul>
            {weak.slice(0, 5).map((item) => (
              <li key={item.competencyId}>
                {item.competencyId} — {item.earned}/{item.maximum} ({item.percent}%)
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-label="Soal salah dan kosong">
        <h3>Salah/kosong ({wrongItems.length + blankCount})</h3>
        <ul className="review-items">
          {wrongItems.slice(0, 10).map((item, i) => (
            <li key={`${item.questionId}-${i}`}>
              {item.category} · {item.competencyId} · {item.outcome}
            </li>
          ))}
        </ul>
        <p>
          <Link className="cta" href="/review">
            Buka review lengkap
          </Link>
        </p>
      </section>

      <p>
        <Link href="/tryout">Kembali ke katalog tryout</Link> ·{" "}
        <Link href="/dashboard">Dashboard</Link>
      </p>
    </div>
  );
}
