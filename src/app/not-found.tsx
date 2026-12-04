import Link from "next/link";

export default function NotFound() {
  return (
    <main>
      <h1>Halaman tidak ditemukan</h1>
      <p>Halaman yang Anda minta tidak tersedia.</p>
      <p>
        <Link href="/">Kembali ke halaman utama</Link>
      </p>
    </main>
  );
}
