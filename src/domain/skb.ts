/** Hari yang seluruhnya materi SKB jabatan kebijakan/administrasi, bukan SKD. */
export const SKB_DAYS = new Set([26, 39, 40, 41, 44, ...Array.from({ length: 30 }, (_, i) => 61 + i)]);
export const isSkbDay = (day: number) => SKB_DAYS.has(day);
export const SKB_NOTE =
  "Materi SKB. Hari ini disusun untuk jabatan Penelaah Teknis Kebijakan di Kemendikdasmen. Jabatan lain memakai materi SKB yang berbeda, jadi cocokkan dahulu dengan pengumuman instansimu.";
