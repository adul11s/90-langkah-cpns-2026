import type { RoadmapDay } from "@/content/types";

const PHASES: Array<{ name: string; range: [number, number]; focus: string }> = [
  { name: "Fase 1 — Fundamental", range: [1, 30], focus: "Pembiasaan konsep dasar TWK, TIU, dan TKP." },
  { name: "Fase 2 — Pengembangan", range: [31, 60], focus: "Peningkatan kecepatan dan akurasi pengerjaan." },
  { name: "Fase 3 — Simulasi", range: [61, 90], focus: "Simulasi penuh dan penguatan SKB." },
];

function phaseFor(day: RoadmapDay): string | null {
  for (const p of PHASES) {
    if (day.day >= p.range[0] && day.day <= p.range[1]) return p.name;
  }
  return null;
}

export default function LandingPhases({ days }: { days: RoadmapDay[] }) {
  if (days.length === 0) {
    return <p>Kurikulum belum tersedia.</p>;
  }
  const byPhase = new Map<string, RoadmapDay[]>();
  for (const day of days) {
    const phase = phaseFor(day);
    if (phase === null) continue;
    const list = byPhase.get(phase) ?? [];
    list.push(day);
    byPhase.set(phase, list);
  }
  return (
    <div className="phase-grid">
      {PHASES.map((phase) => {
        const phaseDays = byPhase.get(phase.name) ?? [];
        const first = phaseDays[0];
        const last = phaseDays[phaseDays.length - 1];
        if (first === undefined || last === undefined) return null;
        return (
          <article key={phase.name} className="phase-card">
            <h3>{phase.name}</h3>
            <p className="phase-range">
              Hari {first.day}–{last.day}
            </p>
            <p>{phase.focus}</p>
            <p className="phase-topic">
              Contoh topik: {first.topics[0]}
              {first.topics.length > 1 ? `; ${first.topics[first.topics.length - 1]}` : ""}
            </p>
          </article>
        );
      })}
    </div>
  );
}
