import AppHeader from "@/components/ui/AppHeader";
import TryoutRunner from "@/components/tryout/TryoutRunner";
import Link from "next/link";

export default async function TryoutRunnerPage({ params }: { params: Promise<{ tryoutId: string }> }) {
  const { tryoutId } = await params;
  return (
    <>
      <AppHeader />
      <main className="app-main">
      <p>
        <Link href="/tryout">← Katalog tryout</Link>
      </p>
      <TryoutRunner tryoutId={tryoutId} />
    </main>
    </>
  );
}
