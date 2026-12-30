import { notFound } from "next/navigation";
import Link from "next/link";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import AppHeader from "@/components/ui/AppHeader";
import { MarkdownView } from "@/components/lessons/Markdown";
import MarkLessonDone from "@/components/lessons/MarkLessonDone";
import { loadContentIndex } from "@/content/loader";
import { isSkbDay, SKB_NOTE } from "@/domain/skb";
import type { DayContentBundle } from "@/content/types";

const index = loadContentIndex();

function readBundle(day: number): DayContentBundle | null {
  const path = join(process.cwd(), "public", "content", `day-${String(day).padStart(3, "0")}.json`);
  if (!existsSync(path)) return null;
  try {
    return JSON.parse(readFileSync(path, "utf8")) as DayContentBundle;
  } catch {
    return null;
  }
}

export function generateStaticParams() {
  return index.indexedDays.map((entry) => ({ day: String(entry.day) }));
}

export function generateMetadata({ params }: { params: Promise<{ day: string }> }) {
  return params.then(({ day }) => {
    const parsed = Number(day);
    const entry = index.indexedDays.find((item) => item.day === parsed);
    return {
      title: entry
        ? `Hari ${entry.day}: ${entry.title}`
        : "Hari tidak ditemukan",
    };
  });
}

export default async function HariPage({ params }: { params: Promise<{ day: string }> }) {
  const { day } = await params;
  const parsed = Number(day);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 90) {
    notFound();
  }
  const entry = index.indexedDays.find((item) => item.day === parsed);
  if (entry === undefined) {
    notFound();
  }
  const bundle = readBundle(parsed);
  if (bundle === null) {
    notFound();
  }
  const prevDay = parsed > 1 ? parsed - 1 : null;
  const nextDay = parsed < 90 ? parsed + 1 : null;
  return (
    <>
      <AppHeader />
      <main className="app-main">
        <p>
          <Link href="/dashboard">← Dashboard</Link>
        </p>
        <header className="lesson-hero">
          <p className="hero-kicker">
            Hari {bundle.day} · <span data-status={entry.status}>{entry.status}</span>
            {entry.status === "DRAFT" ? " — materi menunggu review semantik" : ""}
          </p>
          <h1>{bundle.metadata.title}</h1>
          <p>Tujuan belajar hari ini:</p>
          <ul>
            {bundle.metadata.objectives.map((objective, i) => (
              <li key={i}>{objective}</li>
            ))}
          </ul>
        </header>

        {isSkbDay(parsed) && <p className="notice" role="note">{SKB_NOTE} Sedang mengejar SKD? <Link href="/jalur-cepat">Buka Jalur Cepat</Link>.</p>}

        <section className="card source-panel" aria-label="Sumber materi">
          <h2>Sumber materi</h2>
          {bundle.metadata.sources.map((source) => (
            <div className="source-card" key={source.id}>
              <strong>{source.title}</strong>
              <span className="locator">{source.locator}</span>
              <span>
                <span className={`badge badge--${source.status === "VERIFIED" ? "verified" : "unverified"}`} data-status={source.status}>
                  {source.status}
                </span>
              </span>
            </div>
          ))}
        </section>

        <section className="lesson-card" aria-label="Materi">
          <MarkdownView markdown={bundle.lessonMarkdown} />
        </section>

        <footer className="lesson-footer" aria-label="Selesai belajar">
          <MarkLessonDone day={parsed} />
          <p className="cta-row">
            <Link className="cta-gradient" href={`/latihan/${parsed}`}>
              Kerjakan latihan hari ini <span aria-hidden="true">→</span>
            </Link>
          </p>
        </footer>

        <nav className="lesson-nav" aria-label="Navigasi hari">
          {prevDay !== null ? (
            <Link className="btn btn--ghost" href={`/hari/${prevDay}`}>← Hari {prevDay}</Link>
          ) : <span />}
          {nextDay !== null ? (
            <Link className="btn btn--ghost" href={`/hari/${nextDay}`}>Hari {nextDay} →</Link>
          ) : <span />}
        </nav>
      </main>
    </>
  );
}
