"use client";

import { useMemo, useState } from "react";
import type { RoadmapDay } from "@/content/types";
import { SKB_NOTE } from "@/domain/skb";
import Reveal from "./Reveal";

const PHASES = [
  {
    id: 1,
    range: [1, 30] as const,
    name: "Fase 1: Pondasi Kuat",
    shortName: "Pondasi Kuat",
  },
  {
    id: 2,
    range: [31, 60] as const,
    name: "Fase 2: Pendalaman & Trik",
    shortName: "Pendalaman & Trik",
  },
  {
    id: 3,
    range: [61, 90] as const,
    name: "Fase 3: SKB Kebijakan & Administrasi",
    shortName: "SKB Kebijakan",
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
  const objectives = Array.from(new Set(phaseDays.flatMap((day) => day.objectives))).slice(0, 2);

  return (
    <section className="roadmap-section" id="peta-belajar">
      <div className="section-shell">
        <Reveal className="section-heading">
          <span className="eyebrow eyebrow--light">Roadmap belajar</span>
          <h2>Peta Belajar Interaktif 90 Langkah</h2>
          <p>Klik setiap fase untuk melihat strategi belajar terstruktur Hari 1–60 untuk SKD, Hari 61–90 untuk SKB jabatan kebijakan.</p>
        </Reveal>

        <Reveal className="phase-tabs">
          {PHASES.map((phase) => {
            const selected = phase.id === activeId;
            const phaseDaysForTab = days.filter((day) => day.day >= phase.range[0] && day.day <= phase.range[1]);
            const sourcePhasesForTab = Array.from(new Set(phaseDaysForTab.map((day) => day.phase))).join(" · ");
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
                <small>{phaseDaysForTab[0]?.objectives[0] ?? "Konten fase sedang disiapkan."}</small>
                <em>{phaseDaysForTab.length} hari · {sourcePhasesForTab || "Belum berstatus"}</em>
              </button>
            );
          })}
        </Reveal>

        <Reveal className="phase-detail">
          <div className="phase-detail__copy">
            <span className="phase-detail__badge">Hari {activePhase.range[0]} – {activePhase.range[1]}</span>
            <h3>{activePhase.name}</h3>
            {activePhase.id === 3 && <p className="notice">{SKB_NOTE}</p>}
            <p>{objectives[0] ?? "Konten fase sedang disiapkan."}</p>
            <ul>
              {objectives.slice(1).map((objective) => <li key={objective}>{objective}</li>)}
              {focusTopics.map((topic) => <li key={topic}>{topic}</li>)}
              {objectives.length === 0 && focusTopics.length === 0 ? <li>Konten fase sedang disiapkan.</li> : null}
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
