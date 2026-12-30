"use client";

import Link from "next/link";
import { useState } from "react";
import { loadContentIndex } from "@/content/loader";
import { buildShortPlan, isIsoDate, localDate, type PlanItem } from "@/domain/short-plan";
import { SKD_WINDOW } from "@/lib/official-2026";
import { persistThenCommit } from "@/state/commit";
import { useApp } from "@/state/AppProvider";

const titles = new Map(loadContentIndex().indexedDays.map((entry) => [entry.day, entry.title]));
const dayFormat = new Intl.DateTimeFormat("id-ID", { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" });
const longDate = (iso: string) => dayFormat.format(new Date(`${iso}T00:00:00Z`));

function Item({ item }: { item: PlanItem }) {
  if (item.type === "rest") return <span>Baca kartu kesalahan, siapkan dokumen, lalu istirahat</span>;
  if (item.type === "tryout") return <Link href="/tryout">{item.mode === "real" ? "Tryout penuh: 110 soal, 100 menit" : "Tryout mini: 30 soal, 30 menit"}</Link>;
  return <><Link href={`/hari/${item.day}`}>{titles.get(item.day)}</Link> <small>(Hari {item.day})</small></>;
}

export default function ShortPlanView() {
  const { state, dispatch, persist } = useApp();
  const [today] = useState(() => localDate());
  const [draftDate, setDraftDate] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (!state.hydrated) return <p aria-live="polite">Menyusun jadwal…</p>;

  const exam = draftDate ?? state.profile?.skdDate ?? SKD_WINDOW.start;
  const plan = buildShortPlan(today, exam, state.progress?.completedDays);

  async function choose(value: string) {
    if (!isIsoDate(value)) return;
    setDraftDate(value);
    setError(null);
    if (state.profile === null) return;
    const now = new Date().toISOString();
    try {
      await persistThenCommit(
        { profile: { ...state.profile, skdDate: value, updatedAt: now }, progress: state.progress, attempts: state.attempts, drafts: state.drafts },
        persist,
        () => dispatch({ type: "UPDATE_PROFILE", profile: { skdDate: value }, now }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan tanggal.");
    }
  }

  return (
    <>
      <section className="card">
        <div className="field">
          <label htmlFor="skd-date">Tanggal SKD kamu</label>
          <input className="input" id="skd-date" type="date" min={SKD_WINDOW.start} max={SKD_WINDOW.end} value={exam} onChange={(event) => void choose(event.target.value)} />
        </div>
        <p className="hint">
          Jadwal nasional 2–21 Februari 2027. Tanggal dan sesi pribadimu diumumkan instansi dan SSCASN.
          {state.profile === null && <> Tanggal belum disimpan. <Link href="/mulai">Buat profil</Link> agar tersimpan.</>}
        </p>
        {error !== null && <p role="alert" className="field-error">{error}</p>}
      </section>
      {plan.daysLeft <= 0 ? (
        <section className="card"><h2>Tanggal ini sudah tiba</h2><p>Pilih tanggal ujian lain, atau lanjutkan ke materi SKB sesuai jabatanmu.</p></section>
      ) : (
        <section className="card" aria-label="Jadwal harian">
          <h2>{plan.daysLeft} hari lagi menuju SKD</h2>
          <p>Materi terpenting didahulukan. Materi yang sudah kamu tandai selesai tidak muncul lagi, dan jadwal menyesuaikan setiap hari.</p>
          <ol className="plan-list">
            {plan.days.map((day, i) => (
              <li key={day.date} className={i === 0 ? "plan-today" : undefined}>
                <strong>{i === 0 ? "Hari ini" : longDate(day.date)}</strong>
                <span>{day.items.map((item, k) => <span className="plan-item" key={k}><Item item={item} /></span>)}</span>
              </li>
            ))}
          </ol>
          {plan.dropped.length > 0 && <p className="hint">Tidak sempat dijadwalkan: {plan.dropped.map((day) => `Hari ${day}`).join(", ")}.</p>}
        </section>
      )}
    </>
  );
}
