import AppHeader from "@/components/ui/AppHeader";
import TryoutResult from "@/components/tryout/TryoutResult";

export default async function HasilPage({ params }: { params: Promise<{ tryoutId: string }> }) {
  const { tryoutId } = await params;
  return (
    <>
      <AppHeader />
      <main className="app-main">
      <h1>Hasil Tryout</h1>
      <TryoutResult tryoutId={tryoutId} />
    </main>
    </>
  );
}
