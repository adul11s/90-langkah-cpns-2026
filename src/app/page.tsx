import { loadRoadmap } from "@/content/loader";
import LandingPhases from "@/components/landing/LandingPhases";

export default function Home() {
  const roadmap = loadRoadmap();
  return (
    <main>
      <section className="hero">
        <p className="hero-kicker">Program 90 hari</p>
        <h1>Belajar SKD CPNS secara terstruktur, satu hari satu sesi.</h1>
        <p>
          Materi, latihan, dan analisis kelemahan untuk TWK, TIU, dan TKP.
          Progres belajar Anda tersimpan di perangkat ini.
        </p>
        <p>
          <a href="/mulai">Mulai langkah pertama</a>
        </p>
      </section>
      <section aria-labelledby="fase-heading">
        <h2 id="fase-heading">Tiga fase belajar</h2>
        <LandingPhases days={roadmap.days} />
      </section>
    </main>
  );
}
