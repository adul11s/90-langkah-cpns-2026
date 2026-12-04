"use client";

import { useEffect, useRef } from "react";
import BrandMark from "./BrandMark";

export default function HeroEffects() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const heroRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const hero = heroRef.current;
    const canvas = canvasRef.current;
    if (!hero || !canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let animationFrame = 0;
    let particles: Array<{ x: number; y: number; radius: number; dx: number; dy: number }> = [];

    const resize = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = hero.clientWidth * ratio;
      canvas.height = hero.clientHeight * ratio;
      canvas.style.width = `${hero.clientWidth}px`;
      canvas.style.height = `${hero.clientHeight}px`;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      particles = Array.from({ length: Math.min(45, Math.floor(window.innerWidth / 28)) }, () => ({
        x: Math.random() * hero.clientWidth,
        y: Math.random() * hero.clientHeight,
        radius: Math.random() * 2.2 + 0.8,
        dx: (Math.random() - 0.5) * 0.45,
        dy: (Math.random() - 0.5) * 0.45,
      }));
    };

    const draw = () => {
      context.clearRect(0, 0, hero.clientWidth, hero.clientHeight);
      context.fillStyle = "rgba(52, 211, 153, 0.55)";
      particles.forEach((particle, index) => {
        particle.x += particle.dx;
        particle.y += particle.dy;
        if (particle.x < 0 || particle.x > hero.clientWidth) particle.dx *= -1;
        if (particle.y < 0 || particle.y > hero.clientHeight) particle.dy *= -1;
        context.beginPath();
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);
        context.fill();

        for (let next = index + 1; next < particles.length; next += 1) {
          const other = particles[next];
          const distance = Math.hypot(particle.x - other.x, particle.y - other.y);
          if (distance < 110) {
            context.strokeStyle = `rgba(52, 211, 153, ${0.15 * (1 - distance / 110)})`;
            context.lineWidth = 0.8;
            context.beginPath();
            context.moveTo(particle.x, particle.y);
            context.lineTo(other.x, other.y);
            context.stroke();
          }
        }
      });
      animationFrame = window.requestAnimationFrame(draw);
    };

    const handlePointer = (event: PointerEvent) => {
      if (window.innerWidth < 1024 || reducedMotion.matches) return;
      const x = (window.innerWidth / 2 - event.clientX) / 35;
      const y = (window.innerHeight / 2 - event.clientY) / 35;
      hero.style.setProperty("--parallax-x", `${x}px`);
      hero.style.setProperty("--parallax-y", `${y}px`);
    };

    const handleLeave = () => {
      hero.style.setProperty("--parallax-x", "0px");
      hero.style.setProperty("--parallax-y", "0px");
    };

    resize();
    if (!reducedMotion.matches) draw();
    window.addEventListener("resize", resize);
    hero.addEventListener("pointermove", handlePointer);
    hero.addEventListener("pointerleave", handleLeave);

    return () => {
      window.cancelAnimationFrame(animationFrame);
      window.removeEventListener("resize", resize);
      hero.removeEventListener("pointermove", handlePointer);
      hero.removeEventListener("pointerleave", handleLeave);
    };
  }, []);

  return (
    <section ref={heroRef} className="hero-section" id="beranda">
      <canvas ref={canvasRef} className="hero-canvas" aria-hidden="true" />
      <div className="hero-orb hero-orb--emerald" aria-hidden="true" />
      <div className="hero-orb hero-orb--gold" aria-hidden="true" />
      <div className="hero-section__content">
        <div className="hero-copy">
          <div className="eyebrow eyebrow--glass">
            <span className="eyebrow__pulse" aria-hidden="true" />
            Persiapan terstruktur menuju ASN 2026
          </div>
          <h1>
            Wujudkan Impian Jadi ASN dengan <span>90 Langkah Terukur</span>
          </h1>
          <p>
            Kuasai materi TWK, TIU, dan TKP secara bertahap, terarah, dan bebas stres bersama panduan belajar harian menuju lolos CPNS 2026.
          </p>
          <div className="hero-actions">
            <a className="button button--primary button--glow" href="/mulai">
              Mulai Langkah Pertama <span aria-hidden="true">→</span>
            </a>
            <a className="button button--glass" href="#peta-belajar">
              <span className="button__bulb" aria-hidden="true">✦</span>
              Lihat Peta Belajar
            </a>
          </div>
          <div className="trust-row" aria-label="Keunggulan program">
            <span>✓ Sesuai roadmap kurikulum</span>
            <span>✓ Sistem latihan CAT</span>
            <span>✓ Gratis dicoba</span>
          </div>
        </div>
        <div className="hero-visual" aria-label="Ilustrasi program belajar">
          <div className="hero-badge hero-badge--top">
            <BrandBadge />
            <span><small>Passing grade</small><strong>Siap tembus SKD!</strong></span>
          </div>
          <div className="hero-illustration" aria-hidden="true">
            <div className="hero-illustration__halo" />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              className="hero-illustration__logo"
              src="/logo-pejuang-cpns.png"
              alt=""
              width={400}
              height={400}
            />
          </div>
          <div className="hero-badge hero-badge--bottom">
            <strong>CAT</strong>
            <span><small>Simulasi real-time</small><b>110 soal • 100 menit</b></span>
          </div>
        </div>
      </div>
    </section>
  );
}

function BrandBadge({ compact = false }: { compact?: boolean }) {
  return compact ? <BrandMark compact /> : <span className="hero-badge__mark"><BrandMark compact /></span>;
}
