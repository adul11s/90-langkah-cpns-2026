"use client";

import Link from "next/link";
import PlacementCard from "../practice/PlacementCard";
import { loadRoadmap, loadContentIndex } from "@/content/loader";
import { useApp } from "@/state/AppProvider";
import PlanCard from "./PlanCard";
import { hasFaultyTkp } from "@/domain/known-issues";
import { dashboardSummary } from "@/state/selectors";
import type { Roadmap } from "@/content/types";

const roadmap: Roadmap = loadRoadmap();
const index = loadContentIndex();

export default function DashboardView() {
  const { state } = useApp();

  if (!state.hydrated) {
    return <p aria-live="polite">Memuat data belajar…</p>;
  }
  if (state.storageError !== null) {
    return (
      <p role="alert" className="field-error">
        Storage tidak tersedia atau data tidak dapat dibaca: {state.storageError}
      </p>
    );
  }
  if (state.profile === null) {
    return (
      <div className="empty-state">
        <h2>Belum ada profil</h2>
        <p>Buat profil dulu agar dashboard dapat menghitung progres Anda.</p>
        <p>
          <Link href="/mulai">Buat profil</Link>
        </p>
      </div>
    );
  }

  const summary = dashboardSummary(state, roadmap, index);
  return (
    <div>
      <section className="dashboard-hero">
        <h2>{summary.username}</h2>
        <p>
          Target {summary.targetScore} poin — {summary.targetMinistry}
        </p>
      </section>
      <section className="stats-grid" aria-label="Ringkasan progres">
        <div className="stat">
          <span className="stat-value">{summary.percentComplete}%</span>
          <span className="stat-label">
            hari selesai ({summary.completedCount}/90)
          </span>
        </div>
        <div className="stat">
          <span className="stat-value">Hari {summary.currentDay}</span>
          <span className="stat-label">
            fase {summary.activePhase?.name ?? "—"}
          </span>
        </div>
        <div className="stat">
          <span className="stat-value">
            {summary.lastAttempt
              ? `${summary.lastAttempt.summary.totalPoints}/${summary.lastAttempt.summary.maximumPoints}`
              : "—"}
          </span>
          <span className="stat-label">skor attempt terakhir</span>
        </div>
        <div className="stat">
          <span className="stat-value">
            {summary.bestAttemptPercent === null ? "—" : `${summary.bestAttemptPercent}%`}
          </span>
          <span className="stat-label">skor terbaik</span>
        </div>
      </section>
      {state.rejected.length > 0 && (
        <p role="alert" className="field-error">
          Beberapa data rusak diabaikan: {state.rejected.join(", ")}. Data yang
          terhapus tidak dapat dipulihkan tanpa backup.
        </p>
      )}
      <PlanCard exam={state.profile.skdDate} completed={state.progress?.completedDays} />
      {state.attempts.some(hasFaultyTkp) && <p className="notice" role="note">Nilai TKP dari sebagian tryout lamamu keliru karena kesalahan bobot jawaban. Bobotnya sudah diperbaiki. Ulangi tryout itu untuk nilai yang benar.</p>}
      <PlacementCard attempts={state.attempts} completed={state.progress?.completedDays} />
      <section className="next-actions">
        <h3>Lanjutkan belajar</h3>
        <p>
          Hari {summary.currentDay}
          {summary.nextTitle ? ` — ${summary.nextTitle}` : ""}
        </p>
        <p className="cta-row">
          <Link className="cta" href={`/hari/${summary.currentDay}`}>
            Baca materi
          </Link>
          <Link className="cta" href={`/latihan/${summary.currentDay}`}>
            Kerjakan latihan
          </Link>
          <Link className="cta" href="/review">
            Review kelemahan
          </Link>
        </p>
      </section>
    </div>
  );
}
