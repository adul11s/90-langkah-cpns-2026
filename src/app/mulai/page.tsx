import MulaiForm from "@/components/onboarding/MulaiForm";
import AppHeader from "@/components/ui/AppHeader";

export default function MulaiPage() {
  return (
    <>
      <AppHeader />
      <main className="app-main">
      <h1 className="page-title">Mulai langkah pertama</h1>
      <p>
        Buat profil belajar lokal. Data belajar disimpan di perangkat Anda — tidak
        ada server yang menyimpannya. Di situs publik, kami hanya menghitung
        kunjungan halaman secara anonim.
      </p>
      <MulaiForm />
    </main>
    </>
  );
}
