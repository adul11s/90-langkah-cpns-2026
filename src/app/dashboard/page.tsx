import DashboardView from "@/components/dashboard/DashboardView";
import AppHeader from "@/components/ui/AppHeader";

export default function DashboardPage() {
  return (
    <>
      <AppHeader />
      <main className="app-main">
      <h1 className="page-title">Dashboard</h1>
      <DashboardView />
    </main>
    </>
  );
}
