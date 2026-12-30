"use client";

import Link from "next/link";
import { useApp } from "@/state/AppProvider";
import { analyzeAttempt, weakCompetencies } from "@/domain/review";
import { checkThresholds, FORMATIONS } from "@/domain/threshold";
import { hasFaultyTkp } from "@/domain/known-issues";
import { RULE_SOURCE } from "@/lib/official-2026";
import { formatTimer } from "@/lib/time";
import type { AttemptV1 } from "@/types/attempt";

function fmtPercent(earned: number, maximum: number): string {
  return maximum > 0 ? `${Math.round((earned / maximum) * 100)}%` : "—";
}

/** Kosong bila attempt lama belum mencatat waktu per soal. */
function timeByCategory(attempt: AttemptV1): Array<{ category: string; average: number }> {
  const seconds = (answer: Record<string, unknown>) => Number(answer.timeSpentSeconds ?? 0);
  if (!attempt.answers.some((answer) => seconds(answer) > 0)) return [];
  return ["TWK", "TIU", "TKP"].flatMap((category) => {
    const rows = attempt.answers.filter((answer) => answer.category === category);
    return rows.length ? [{ category, average: Math.round(rows.reduce((sum, row) => sum + seconds(row), 0) / rows.length) }] : [];
  });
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
  const faulty = hasFaultyTkp(attempt);
  const formation = FORMATIONS.find((item) => item.id === state.profile?.formation) ?? FORMATIONS[0];
  const verdict = checkThresholds(attempt.categoryScores, formation.id);
  const timed = timeByCategory(attempt);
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
        {faulty ? (
          <p className="notice" role="note">
            Nilai TKP pada hasil ini tidak dapat dipakai. Bobot jawaban TKP di set ini dulu keliru dan kini sudah diperbaiki.
            Ulangi set ini untuk memperoleh nilai yang benar.
          </p>
        ) : verdict !== null ? (
          <div className={`verdict verdict--${verdict.pass ? "pass" : "fail"}`}>
            <h3>{verdict.pass ? "Memenuhi" : "Belum memenuhi"} ambang batas {formation.label.toLowerCase()}</h3>
            <ul>
              {verdict.checks.map((check) => (
                <li key={check.label}>{check.pass ? "✓" : "✗"} {check.label}: {check.score} dari minimal {check.minimum}</li>
              ))}
            </ul>
            <p className="hint">Sumber: {RULE_SOURCE.title}, Lampiran II. Ini hasil latihan. Kelulusan SKD juga ditentukan peringkat.</p>
          </div>
        ) : (
          <p className="hint">
            {attempt.examMode === "mini" ? "Ambang batas hanya dinilai pada tryout penuh 110 soal." : "Ambang batas olahragawan berprestasi mengikuti nilai terendah pelamar, jadi tidak dapat dihitung di sini."}
          </p>
        )}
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
        {timed.length > 0 && <p>Rata-rata per soal: {timed.map((item) => `${item.category} ${item.average} detik`).join(" · ")}.</p>}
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
