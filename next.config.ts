import type { NextConfig } from "next";

/**
 * Security headers untuk semua route (dev, produksi, dan Vercel).
 * CSP: pemutar YouTube dimuat saat terlihat atau diklik. 'unsafe-inline' untuk
 * script/style diperlukan oleh payload RSC inline Next.js. Penguatan lanjutan
 * (nonce via middleware) dapat mengganti 'unsafe-inline' bila diperlukan.
 *
 * 'unsafe-eval' HANYA aktif di mode development (React dev tooling butuh eval);
 * produksi tidak pernah memakainya.
 */
const isDev = process.env.NODE_ENV === "development";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline' https://www.youtube.com/iframe_api https://www.youtube.com/s/player/${isDev ? " 'unsafe-eval'" : ""}`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "frame-src https://www.youtube-nocookie.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  // Konten kurikulum dibaca saat build dari public/content/, bukan filesystem runtime.
  // Server Action dan API write tidak digunakan untuk progres pengguna;
  // satu-satunya route internal adalah /api/local/state (mode filesystem saja).
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
