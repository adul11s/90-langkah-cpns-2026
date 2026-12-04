"use client";

import { useEffect, useState } from "react";
import type { DayContentBundle } from "@/content/types";

/**
 * Mini kuis landing — mengambil satu soal contoh dari kurikulum tervalidasi
 * (Day 1, contoh), bukan bank soal demo. Kunci jawaban hanya ditampilkan
 * setelah peserta memilih.
 */
export default function MiniQuiz() {
  const [bundle, setBundle] = useState<DayContentBundle | null>(null);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch("/content/day-001.json")
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("konten tidak tersedia"))))
      .then((body: DayContentBundle) => {
        if (!cancelled) setBundle(body);
      })
      .catch(() => {
        if (!cancelled) setBundle(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (bundle === null) return null;
  const question = bundle.examples.questions[0];
  if (question === undefined) return null;
  const answered = selected !== null;

  return (
    <section className="mini-quiz" id="mini-kuis" aria-label="Mini kuis contoh">
      <div className="section-shell">
        <span className="eyebrow eyebrow--light">Mini kuis — contoh dari Hari 1</span>
        <h2>Coba satu soal contoh</h2>
        <p className="mini-quiz__question">{question.question}</p>
        <ul className="mini-quiz__options">
          {question.options.map((option) => {
            const isChosen = selected === option.id;
            const isKey = answered && option.id === question.correctOptionId;
            return (
              <li key={option.id}>
                <button
                  type="button"
                  className={`mini-quiz__option${isChosen ? " mini-quiz__option--chosen" : ""}${isKey ? " mini-quiz__option--key" : ""}`}
                  disabled={answered}
                  onClick={() => setSelected(option.id)}
                  aria-pressed={isChosen}
                >
                  {option.id}. {option.text}
                </button>
              </li>
            );
          })}
        </ul>
        {answered && (
          <p className="mini-quiz__answer" role="status">
            {selected === question.correctOptionId
              ? "Tepat! "
              : "Belum tepat. "}
            {question.correctOptionId} — {question.explanation}
          </p>
        )}
        <p className="mini-quiz__note">Soal contoh dari paket Hari 1 yang sudah tervalidasi.</p>
      </div>
    </section>
  );
}
