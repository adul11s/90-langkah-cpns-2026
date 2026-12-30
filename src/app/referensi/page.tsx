import type { Metadata } from "next";
import Link from "next/link";
import AppHeader from "@/components/ui/AppHeader";
import { MarkdownView } from "@/components/lessons/Markdown";
import { OFFICIAL_SKD, RULE_SOURCE } from "@/lib/official-2026";
import { loadHistoricalReference } from "@/lib/reference-content";

export const metadata: Metadata = {
  title: "Aturan SKD 2026 dan Referensi Historis",
  description: "Ringkasan sumber resmi historis SKD dan SKB CPNS sebagai referensi belajar.",
};

export default function ReferencePage() {
  return (
    <>
      <AppHeader />
      <main className="app-main">
        <p><Link href="/dashboard">← Dashboard</Link></p>
        <section className="card" aria-label="Aturan SKD 2026">
          <h2>Aturan SKD 2026 yang berlaku</h2>
          <ul>
            <li>110 soal dalam {OFFICIAL_SKD.durationMinutes} menit: 30 TWK, 35 TIU, 45 TKP. Pelamar disabilitas sensorik netra pada kebutuhan khusus mendapat 130 menit.</li>
            <li>Ambang batas kebutuhan umum: TWK 65, TIU 80, dan TKP 166.</li>
            <li>Cum laude dan diaspora: kumulatif 311 dan TIU 85. Disabilitas dan putra/putri Papua: kumulatif 286 dan TIU 60.</li>
            <li>TWK dan TIU: benar 5, salah atau kosong 0. TKP: 1 sampai 5, kosong 0.</li>
          </ul>
          <p>Sumber: <a href={RULE_SOURCE.url}>{RULE_SOURCE.title}</a>, {RULE_SOURCE.locator}.</p>
        </section>
        <p className="app-eyebrow app-eyebrow--gold">REFERENCE ONLY</p>
        <h1 className="page-title">Referensi Historis SKD dan SKB</h1>
        <p className="page-lead">
          Ringkasan dokumen seleksi tahun sebelumnya untuk membantu membaca pola belajar.
          Selalu cocokkan kembali dengan pengumuman resmi tahun berjalan.
        </p>
        <section className="lesson-card" aria-label="Materi referensi historis">
          <MarkdownView markdown={loadHistoricalReference()} />
        </section>
      </main>
    </>
  );
}
