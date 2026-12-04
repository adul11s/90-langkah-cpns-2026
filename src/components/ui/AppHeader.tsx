"use client";

import Link from "next/link";
import { useState } from "react";
import { useApp } from "@/state/AppProvider";

const LINKS: Array<[string, string]> = [
  ["Dashboard", "/dashboard"],
  ["Materi", "/hari/1"],
  ["Tryout", "/tryout"],
  ["Review", "/review"],
  ["Pengaturan", "/pengaturan"],
];

/** Header aplikasi (non-landing) dengan keluarga visual mock. */
export default function AppHeader() {
  const [open, setOpen] = useState(false);
  const { state } = useApp();
  const started = state.hydrated && state.profile !== null;

  return (
    <header className="site-header">
      <div className="site-header__inner">
        <Link className="brand-link" href="/" aria-label="CPNS Learning Center">
          <span className="brand-mark">
            <span className="brand-mark__shield" aria-hidden="true">
              <svg viewBox="0 0 64 64" fill="none">
                <path d="M32 4 10 13v17c0 14.5 9.4 26.2 22 30 12.6-3.8 22-15.5 22-30V13L32 4Z" fill="#0f172a" stroke="#10b981" strokeWidth="2.5" strokeLinejoin="round" />
                <path d="M18 44h7v-6h7v-6h7v12H18Z" fill="#fbbf24" />
              </svg>
            </span>
            <span className="brand-mark__text">
              <span>CPNS Learning</span>
              <small>90 Langkah</small>
            </span>
          </span>
        </Link>
        <nav className="desktop-nav" aria-label="Navigasi aplikasi">
          {LINKS.map(([label, href]) => (
            <Link key={href} href={href}>{label}</Link>
          ))}
        </nav>
        <Link className="header-cta" href={started ? "/dashboard" : "/mulai"}>
          {started ? "Lanjutkan Belajar" : "Mulai Program"} <span aria-hidden="true">→</span>
        </Link>
        <div className="mobile-menu">
          <button
            className="mobile-menu__button"
            type="button"
            aria-expanded={open}
            aria-controls="app-navigation"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            onClick={() => setOpen((current) => !current)}
          >
            <span />
            <span />
            <span />
          </button>
          {open && (
            <nav className="mobile-menu__panel" id="app-navigation" aria-label="Navigasi mobile">
              {LINKS.map(([label, href]) => (
                <Link key={href} href={href} onClick={() => setOpen(false)}>{label}</Link>
              ))}
              <Link href={started ? "/dashboard" : "/mulai"} onClick={() => setOpen(false)}>
                {started ? "Lanjutkan Belajar" : "Mulai Program"} <span aria-hidden="true">→</span>
              </Link>
            </nav>
          )}
        </div>
      </div>
    </header>
  );
}
