"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useApp } from "@/state/AppProvider";
import { analyzeAttempt, weakCompetencies, type ReviewItem } from "@/domain/review";
import { hasFaultyTkp } from "@/domain/known-issues";
import QuestionFigure from "@/components/ui/QuestionFigure";
import { loadRoadmap } from "@/content/loader";

const roadmap = loadRoadmap();

const competencyDays = new Map<string, number[]>();
for (const day of roadmap.days) {
  for (const competency of day.competencies) {
    competencyDays.set(competency, [...(competencyDays.get(competency) ?? []), day.day]);
  }
}

function answerLabel(item: ReviewItem, id?: string | null): string {
  if (!id) return "kosong";
  const text = item.options?.find((option) => option.id === id)?.text;
  return text ? `${id}. ${text}` : id;
}

export default function ReviewList() {
  const { state } = useApp();

  const { items, weak } = useMemo(() => {
    if (!state.hydrated || state.attempts.length === 0) {
      return { items: [] as ReviewItem[], weak: [] };
    }
    const attempts = [...state.attempts].sort((a, b) => (a.completedAt < b.completedAt ? 1 : -1));
    const allItems = attempts.flatMap((attempt) => analyzeAttempt(attempt));
    return { items: allItems, weak: weakCompetencies(attempts) };
  }, [state.hydrated, state.attempts]);

  if (!state.hydrated) {
    return <p aria-live="polite">Memuat review…</p>;
  }
  if (state.attempts.length === 0) {
    return (
      <p>
        Belum ada attempt untuk direview. Kerjakan latihan dulu.{" "}
        <Link href="/dashboard">Ke dashboard</Link>
      </p>
    );
  }

  const recs = weak
    .map((item) => ({
      competencyId: item.competencyId,
      days: [...(competencyDays.get(item.competencyId) ?? [])].sort((a, b) => a - b).slice(0, 5),
    }))
    .filter((item) => item.days.length > 0);

  return (
    <div>
      {state.attempts.some(hasFaultyTkp) && <p className="notice" role="note">Soal TKP dari beberapa tryout lama tidak disertakan karena bobot jawabannya dulu keliru.</p>}
      <section aria-label="Kompetensi lemah">
        <h2 className="page-title" style={{ fontSize: "1.25rem" }}>Kompetensi terlemah</h2>
        {weak.length === 0 ? (
          <p>Semua jawaban pada attempt terakhir tepat.</p>
        ) : (
          <ul>
            {weak.map((item) => (
              <li key={item.competencyId}>
                <strong>{item.competencyId}</strong> — {item.earned}/{item.maximum} poin ({item.percent}%)
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-label="Rekomendasi hari belajar">
        <h2>Rekomendasi hari</h2>
        {recs.length === 0 ? (
          <p>Belum ada rekomendasi.</p>
        ) : (
          <ul>
            {recs.map((rec) => (
              <li key={rec.competencyId}>
                {rec.competencyId}:{" "}
                {rec.days.map((day, i) => (
                  <span key={day}>
                    {i > 0 && ", "}
                    <Link href={`/hari/${day}`}>Hari {day}</Link>
                  </span>
                ))}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section aria-label="Soal salah dan kosong">
        <h2>Soal salah/kosong ({items.length})</h2>
        <ul className="review-items">
          {items.map((item, i) => (
            <li key={`${item.attemptId}-${item.questionId}-${i}`}>
              <p>
                {item.day !== null ? (
                  <strong>Hari {item.day}</strong>
                ) : (
                  <strong>
                    Tryout {item.examMode} · {item.setId} (level {item.tryoutLevel})
                  </strong>
                )}{" "}
                · {item.category} · {item.competencyId} · {item.outcome}
              </p>
              <p>{item.question}</p>
              <QuestionFigure media={item.media} />
              <p>
                Jawaban Anda: {answerLabel(item, item.selectedOptionId)}
                {item.category === "TKP" && item.bestOptionId
                  ? ` · opsi terbaik: ${answerLabel(item, item.bestOptionId)}`
                  : item.correctOptionId
                    ? ` · kunci: ${answerLabel(item, item.correctOptionId)}`
                    : ""}
              </p>
              {item.explanation && <p className="explanation">{item.explanation}</p>}
              <p>
                {item.day !== null ? (
                  <Link href={`/latihan/${item.day}`}>Ulangi latihan hari {item.day}</Link>
                ) : (
                  <Link href="/tryout">Ulangi tryout</Link>
                )}
              </p>
            </li>
          ))}
        </ul>
      </section>
      {state.rejected.length > 0 && (
        <p role="alert" className="field-error">
          Beberapa data rusak diabaikan: {state.rejected.join(", ")}
        </p>
      )}
    </div>
  );
}
