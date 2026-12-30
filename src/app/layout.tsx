import type { Metadata } from "next";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { AppProvider } from "@/state/AppProvider";

const description =
  "Belajar SKD CPNS 2026 gratis: materi harian, latihan, tryout sesuai kisi-kisi terbaru, dan jadwal yang menyesuaikan sisa harimu.";

export const metadata: Metadata = {
  metadataBase: new URL("https://90-langkah-cpns-2026.vercel.app"),
  title: { default: "90 Langkah Lolos CPNS 2026", template: "%s — 90 Langkah CPNS" },
  description,
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "90 Langkah Lolos CPNS 2026",
    title: "90 Langkah Lolos CPNS 2026",
    description,
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "90 Langkah Lolos CPNS 2026: materi, latihan, dan tryout SKD gratis" }],
  },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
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
