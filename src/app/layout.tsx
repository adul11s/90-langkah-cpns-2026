import type { Metadata } from "next";
import "./globals.css";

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
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
