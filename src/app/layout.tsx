import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { AppProvider } from "@/state/AppProvider";

export const metadata: Metadata = {
  title: "CPNS Learning Center",
  description:
    "Program belajar terstruktur 90 hari untuk persiapan SKD CPNS: materi harian, latihan, dan analisis kelemahan. Data belajar tersimpan di perangkat Anda.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" data-scroll-behavior="smooth">
      <body>
        <AppProvider>{children}</AppProvider>
        {/* Hitung kunjungan halaman; hanya di Vercel, mode lokal tetap offline. */}
        {process.env.VERCEL === "1" && <Analytics />}
      </body>
    </html>
  );
}
