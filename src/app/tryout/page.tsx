import AppHeader from "@/components/ui/AppHeader";
import TryoutCatalog from "@/components/tryout/TryoutCatalog";

export default function TryoutPage() {
  return (
    <>
      <AppHeader />
      <main className="app-main">
      <p>
        <a href="/dashboard">← Dashboard</a>
      </p>
      <h1 className="page-title">Tryout SKD</h1>
      <TryoutCatalog />
    </main>
    </>
  );
}
