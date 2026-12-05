import type { Metadata } from "next";
import Link from "next/link";
import AppHeader from "@/components/ui/AppHeader";
import { MarkdownView } from "@/components/lessons/Markdown";
import { loadHistoricalReference } from "@/lib/reference-content";

export const metadata: Metadata = {
  title: "Referensi Historis SKD dan SKB — CPNS Learning Center",
  description: "Ringkasan sumber resmi historis SKD dan SKB CPNS sebagai referensi belajar.",
};

export default function ReferencePage() {
  return (
    <>
      <AppHeader />
      <main className="app-main">
        <p><Link href="/dashboard">← Dashboard</Link></p>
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
