"use client";

import Link from "next/link";
import { useState } from "react";
import { loadContentIndex } from "@/content/loader";
import { buildShortPlan, localDate } from "@/domain/short-plan";
import { SKD_WINDOW } from "@/lib/official-2026";

const titles = new Map(loadContentIndex().indexedDays.map((entry) => [entry.day, entry.title]));

export default function PlanCard({ exam, completed }: { exam?: string; completed?: number[] }) {
  const [today] = useState(() => localDate());
  const plan = buildShortPlan(today, exam ?? SKD_WINDOW.start, completed);
  if (plan.daysLeft <= 0) return null;
  const labels = plan.days[0].items.map((item) =>
    item.type === "lesson" ? titles.get(item.day) : item.type === "tryout" ? (item.mode === "real" ? "tryout penuh" : "tryout mini") : "istirahat dan siapkan dokumen");
  return (
    <section className="placement-panel">
      <p className="app-eyebrow">JALUR CEPAT SKD</p>
      <h2>{plan.daysLeft} hari menuju {exam ? "SKD" : "hari pertama SKD"}</h2>
      <p>Hari ini: {labels.join(" dan ")}.</p>
      <Link className="cta" href="/jalur-cepat">Lihat jadwal lengkap</Link>
    </section>
  );
}
