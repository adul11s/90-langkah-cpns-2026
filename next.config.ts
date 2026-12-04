import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Konten kurikulum dibaca saat build dari public/content/, bukan filesystem runtime.
  // Server Action dan API write tidak digunakan untuk progres pengguna;
  // satu-satunya route internal adalah /api/local/state (mode filesystem saja).
};

export default nextConfig;
