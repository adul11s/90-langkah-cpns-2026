import TryoutCatalog from "@/components/tryout/TryoutCatalog";

export default function TryoutPage() {
  return (
    <main>
      <p>
        <a href="/dashboard">← Dashboard</a>
      </p>
      <h1>Tryout SKD</h1>
      <TryoutCatalog />
    </main>
  );
}
