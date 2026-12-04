import AppHeader from "@/components/ui/AppHeader";
import { notFound } from "next/navigation";
import Link from "next/link";
import { loadContentIndex } from "@/content/loader";
import PracticeRunner from "@/components/practice/PracticeRunner";

const index = loadContentIndex();

export function generateStaticParams() {
  return index.indexedDays.map((entry) => ({ day: String(entry.day) }));
}

export default async function LatihanPage({ params }: { params: Promise<{ day: string }> }) {
  const { day } = await params;
  const parsed = Number(day);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 90) {
    notFound();
  }
  const entry = index.indexedDays.find((item) => item.day === parsed);
  if (entry === undefined) {
    notFound();
  }
  return (
    <>
      <AppHeader />
      <main className="app-main">
      <p>
        <Link href={`/hari/${parsed}`}>← Materi hari {parsed}</Link>
      </p>
      <h1>Latihan hari {parsed}</h1>
      <p>{entry.title}</p>
      <PracticeRunner day={parsed} />
    </main>
    </>
  );
}
