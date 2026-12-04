"use client";

import Link from "next/link";
import { useApp } from "@/state/AppProvider";

export default function LandingCta() {
  const { state } = useApp();
  if (!state.hydrated) {
    return (
      <p>
        <Link className="cta" href="/mulai">
          Mulai langkah pertama
        </Link>
      </p>
    );
  }
  if (state.profile !== null) {
    return (
      <p>
        <Link className="button button--light" href="/dashboard">
          Lanjutkan belajar — Hari {state.progress?.currentDay ?? 1} <span aria-hidden="true">→</span>
        </Link>
      </p>
    );
  }
  return (
    <p>
      <Link className="button button--light" href="/mulai">
        Mulai Program 90 Hari <span aria-hidden="true">→</span>
      </Link>
    </p>
  );
}
