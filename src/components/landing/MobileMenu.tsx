"use client";

import { useState } from "react";
import Link from "next/link";

const LINKS = [
  ["Beranda", "#beranda"],
  ["Peta 90 Hari", "#peta-belajar"],
  ["Materi SKD", "#materi-skd"],
  ["Jalur Cepat SKD", "/jalur-cepat"],
] as const;

export default function MobileMenu() {
  const [open, setOpen] = useState(false);

  return (
    <div className="mobile-menu">
      <button
        className="mobile-menu__button"
        type="button"
        aria-expanded={open}
        aria-controls="mobile-navigation"
        aria-label={open ? "Tutup menu" : "Buka menu"}
        onClick={() => setOpen((current) => !current)}
      >
        <span />
        <span />
        <span />
      </button>
      {open && (
        <nav className="mobile-menu__panel" id="mobile-navigation" aria-label="Navigasi mobile">
          {LINKS.map(([label, href]) => (
            <a href={href} key={href} onClick={() => setOpen(false)}>{label}</a>
          ))}
          <Link href="/mulai" onClick={() => setOpen(false)}>Mulai Belajar Sekarang <span aria-hidden="true">→</span></Link>
        </nav>
      )}
    </div>
  );
}
