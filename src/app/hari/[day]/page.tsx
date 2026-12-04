import { notFound } from "next/navigation";
import Link from "next/link";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { MarkdownView } from "@/components/lessons/Markdown";
import MarkLessonDone from "@/components/lessons/MarkLessonDone";
import { loadContentIndex } from "@/content/loader";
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
        ? `Hari ${entry.day}: ${entry.title} — CPNS Learning Center`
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
  return (
    <main>
      <p>
        <Link href="/dashboard">← Dashboard</Link>
      </p>
      <header className="lesson-header">
        <p className="hero-kicker">
          Hari {bundle.day} · {entry.status}
          {entry.status === "DRAFT" ? " (materi menunggu review semantik)" : ""}
        </p>
        <h1>{bundle.metadata.title}</h1>
        <p>Tujuan hari ini:</p>
        <ul>
          {bundle.metadata.objectives.map((objective, i) => (
            <li key={i}>{objective}</li>
          ))}
        </ul>
      </header>
      <section aria-label="Sumber materi">
        <h2>Sumber</h2>
        <ul>
          {bundle.metadata.sources.map((source) => (
            <li key={source.id}>
              {source.title} — {source.locator}.{" "}
              <span data-status={source.status}>{source.status}</span>
            </li>
          ))}
        </ul>
      </section>
      <section aria-label="Materi">
        <MarkdownView markdown={bundle.lessonMarkdown} />
      </section>
      <section className="lesson-footer" aria-label="Selesai belajar">
        <MarkLessonDone day={parsed} />
        <p className="cta-row">
          <Link className="cta" href={`/latihan/${parsed}`}>
            Kerjakan latihan hari ini
          </Link>
        </p>
      </section>
    </main>
  );
}
