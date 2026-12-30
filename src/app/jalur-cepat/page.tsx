import type { Metadata } from "next";
import AppHeader from "@/components/ui/AppHeader";
import ShortPlanView from "@/components/plan/ShortPlanView";

export const metadata: Metadata = {
  title: "Jalur Cepat SKD 2026",
  description: "Jadwal belajar SKD CPNS 2026 yang menyesuaikan sisa hari menuju ujianmu.",
};

export default function ShortPlanPage() {
  return (
    <>
      <AppHeader />
      <main className="app-main">
        <p className="app-eyebrow">JALUR CEPAT SKD</p>
        <h1 className="page-title">Belajar sesuai sisa harimu</h1>
        <p className="page-lead">Tidak perlu menyelesaikan 90 hari. Jadwal ini hanya memuat materi SKD menurut kisi-kisi 2026, ditambah tryout berkala.</p>
        <ShortPlanView />
      </main>
    </>
  );
}
