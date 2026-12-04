"use client";

import { useMemo, useState } from "react";
import type { RoadmapDay } from "@/content/types";
import Reveal from "./Reveal";

const PHASES = [
  {
    id: 1,
    range: [1, 30] as const,
    name: "Fase 1: Pondasi Kuat",
    shortName: "Pondasi Kuat",
    description: "Pahami konsep dasar dan kisi-kisi sebelum membangun kecepatan.",
    detail: "Mulai dari diagnostik, konsep inti, dan kebiasaan belajar yang membuat langkah pertama terasa ringan.",
  },
  {
    id: 2,
    range: [31, 60] as const,
    name: "Fase 2: Pendalaman & Trik",
    shortName: "Pendalaman & Trik",
    description: "Kuasai soal HOTS, strategi, dan teknik hitung cepat.",
    detail: "Pendalaman materi diarahkan pada akurasi, pola soal, dan pengelolaan waktu di setiap kategori SKD.",
  },
  {
    id: 3,
    range: [61, 90] as const,
    name: "Fase 3: Simulasi & Evaluasi",
    shortName: "Simulasi & Evaluasi",
    description: "Bangun stamina tryout dan manajemen waktu CAT.",
    detail: "Tutup program dengan simulasi, evaluasi kelemahan, dan rencana pemantapan yang realistis.",
  },
] as const;

export default function LandingPhases({ days }: { days: RoadmapDay[] }) {
  const [activeId, setActiveId] = useState(1);
  const activePhase = PHASES.find((phase) => phase.id === activeId) ?? PHASES[0];
  const phaseDays = useMemo(
    () => days.filter((day) => day.day >= activePhase.range[0] && day.day <= activePhase.range[1]),
    [activePhase, days],
  );
  const first = phaseDays[0];
  const last = phaseDays[phaseDays.length - 1];
  const progress = `${Math.round((phaseDays.length / (activePhase.range[1] - activePhase.range[0] + 1)) * 100)}%`;
  const focusTopics = Array.from(new Set(phaseDays.flatMap((day) => day.topics))).slice(0, 3);

  return (
    <section className="roadmap-section" id="peta-belajar">
      <div className="section-shell">
        <Reveal className="section-heading">
          <span className="eyebrow eyebrow--light">Roadmap belajar</span>
          <h2>Peta Belajar Interaktif 90 Langkah</h2>
          <p>Klik setiap fase untuk melihat strategi belajar terstruktur dari nol hingga siap menghadapi ujian CAT BKN.</p>
        </Reveal>

        <Reveal className="phase-tabs">
          {PHASES.map((phase) => {
            const selected = phase.id === activeId;
            const count = days.filter((day) => day.day >= phase.range[0] && day.day <= phase.range[1]).length;
            return (
              <button
                className={`phase-tab${selected ? " phase-tab--active" : ""}`}
                key={phase.id}
                onClick={() => setActiveId(phase.id)}
                type="button"
                aria-pressed={selected}
              >
                <span className="phase-tab__topline">
                  <span className="phase-tab__range">Hari {phase.range[0]} – {phase.range[1]}</span>
                  <span className="phase-tab__dot" aria-hidden="true" />
                </span>
                <strong>Fase {phase.id}: {phase.shortName}</strong>
                <small>{phase.description}</small>
                <em>{count} hari tersedia</em>
              </button>
            );
          })}
        </Reveal>

        <Reveal className="phase-detail">
          <div className="phase-detail__copy">
            <span className="phase-detail__badge">Hari {activePhase.range[0]} – {activePhase.range[1]}</span>
            <h3>{activePhase.name}</h3>
            <p>{activePhase.detail}</p>
            <ul>
              {focusTopics.length > 0 ? focusTopics.map((topic) => <li key={topic}>{topic}</li>) : <li>Konten fase sedang disiapkan.</li>}
            </ul>
          </div>
          <div className="phase-detail__meter">
            <div><span>Konten terpetakan</span><strong>{progress}</strong></div>
            <div className="meter"><span style={{ width: progress }} /></div>
            <p>{first && last ? `Hari ${first.day} sampai ${last.day} tersedia di kurikulum.` : "Kurikulum belum tersedia."}</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
