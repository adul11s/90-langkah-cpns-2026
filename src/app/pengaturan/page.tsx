import SettingsView from "@/components/settings/SettingsView";
import AppHeader from "@/components/ui/AppHeader";

export default function PengaturanPage() {
  return (
    <>
      <AppHeader />
      <main className="app-main">
      <h1 className="page-title">Pengaturan</h1>
      <SettingsView />
    </main>
    </>
  );
}
