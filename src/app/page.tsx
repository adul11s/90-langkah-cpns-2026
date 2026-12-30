import Link from "next/link";
import ShortHighlight from "@/components/landing/ShortHighlight";
import { loadRoadmap } from "@/content/loader";
import BrandMark from "@/components/landing/BrandMark";
import HeroEffects from "@/components/landing/HeroEffects";
import LandingPhases from "@/components/landing/LandingPhases";
import LandingCta from "@/components/landing/LandingCta";
import MiniQuiz from "@/components/landing/MiniQuiz";
import MobileMenu from "@/components/landing/MobileMenu";
import Reveal from "@/components/landing/Reveal";
import SkdPillars from "@/components/landing/SkdPillars";

export default function Home() {
  const roadmap = loadRoadmap();

  return (
    <>
      <header className="site-header">
        <div className="site-header__inner">
          <Link className="brand-link" href="#beranda" aria-label="90 Langkah Lolos CPNS 2026">
            <BrandMark />
          </Link>
          <nav className="desktop-nav" aria-label="Navigasi utama">
            <a href="#beranda">Beranda</a>
            <a href="#peta-belajar">Peta 90 Hari</a>
            <a href="#mini-kuis">Mini Kuis</a>
            <a href="#materi-skd">Materi SKD</a>
          </nav>
          <Link className="header-cta" href="/mulai">Mulai Belajar <span aria-hidden="true">→</span></Link>
          <MobileMenu />
        </div>
      </header>

      <main>
        <HeroEffects />

        <section className="stats-section" aria-label="Ringkasan program">
          <div className="section-shell stats-grid">
            <Reveal className="stat-card"><strong>{roadmap.days.length}</strong><span>Hari terstruktur</span><small>Kurikulum harian anti-bingung</small></Reveal>
            <Reveal className="stat-card"><strong>3</strong><span>Pilar utama SKD</span><small>TWK, TIU, dan TKP</small></Reveal>
            <Reveal className="stat-card"><strong>Offline</strong><span>Progress pribadi</span><small>Tersimpan di perangkatmu</small></Reveal>
            <Reveal className="stat-card stat-card--gold"><strong>100%</strong><span>Fokus & konsisten</span><small>Kunci latihan berkelanjutan</small></Reveal>
          </div>
        </section>

        <section className="section-shell quick-plan">
          <div>
            <h2>SKD berlangsung 2–21 Februari 2027</h2>
            <p>Tidak sempat 90 hari? Jalur Cepat menyusun materi SKD terpenting sesuai sisa harimu.</p>
          </div>
          <Link className="button button--primary" href="/jalur-cepat">Buat jadwalku <span aria-hidden="true">→</span></Link>
        </section>
        <ShortHighlight />
        <LandingPhases days={roadmap.days} />
        <SkdPillars />
        <MiniQuiz />

        <section className="final-cta">
          <div className="section-shell">
            <Reveal>
              <h2>Siap Memulai Langkah Pertamamu Hari Ini?</h2>
              <p>Isi target belajarmu, lalu lanjutkan progres 90 hari sesuai ritmemu sendiri.</p>
              <LandingCta />
            </Reveal>
          </div>
        </section>
      </main>

      <footer className="site-footer">
        <div className="section-shell site-footer__inner">
          <div><strong>90 Langkah Lolos</strong><span>•</span><span>Persiapan cerdas menuju ASN</span></div>
          <div className="site-footer__credit">
            <small>Credit: Abdullah Romli Mubarrok</small>
            <nav aria-label="Kontak pembuat">
              <a href="mailto:abdullahromli11@gmail.com">Email</a>
              <a href="https://github.com/adul11s/" target="_blank" rel="noreferrer">GitHub</a>
              <a href="https://www.linkedin.com/in/abdullah-romli-mubarrok/" target="_blank" rel="noreferrer">LinkedIn</a>
            </nav>
          </div>
          <small>© 2026 90 Langkah Lolos CPNS</small>
        </div>
      </footer>
    </>
  );
}
