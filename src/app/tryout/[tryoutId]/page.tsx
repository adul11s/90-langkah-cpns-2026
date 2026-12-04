import TryoutRunner from "@/components/tryout/TryoutRunner";
import Link from "next/link";

export default async function TryoutRunnerPage({ params }: { params: Promise<{ tryoutId: string }> }) {
  const { tryoutId } = await params;
  return (
    <main>
      <p>
        <Link href="/tryout">← Katalog tryout</Link>
      </p>
      <TryoutRunner tryoutId={tryoutId} />
    </main>
  );
}
