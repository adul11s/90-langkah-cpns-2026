/**
 * Generator soal TIU sesuai kisi-kisi KepmenPANRB 674/2026 (Lampiran I huruf F):
 * verbal (silogisme, penalaran induktif, analitis), numerik (berhitung, deret,
 * perbandingan kuantitatif, soal cerita), figural (serial, analogi, matriks).
 *
 * Kunci selalu DIHITUNG, bukan ditulis tangan. Seed sama → soal sama.
 * Level 1–5 mengubah jumlah langkah/syarat, bukan hanya label.
 */
export const LETTERS = ["A", "B", "C", "D", "E"];

export function rngFrom(seed) {
  let h = 0x811c9dc5;
  for (const ch of String(seed)) h = Math.imul(h ^ ch.charCodeAt(0), 0x01000193);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const int = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
const pick = (r, list) => list[Math.floor(r() * list.length)];
export function shuffle(r, list) {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
export function num(value) {
  const rounded = Math.round(value * 100) / 100;
  const [whole, frac] = Math.abs(rounded).toString().split(".");
  const text = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".") + (frac ? `,${frac}` : "");
  return rounded < 0 ? `−${text}` : text;
}
const rp = (value) => `Rp${num(value)}`;
const clean = (value, digits = 0) => Math.abs(value * 10 ** digits - Math.round(value * 10 ** digits)) < 1e-9;

/** Opsi angka: pengecoh dari kesalahan umum, lalu nilai dekat bila kurang. */
function numeric(r, value, wrong, format, explanation, question, extra) {
  const texts = new Set([format(value)]);
  const pool = wrong.filter((w) => Number.isFinite(w) && (w > 0 || value <= 0));
  const step = Math.max(1, Math.round(Math.abs(value) * 0.05));
  for (let i = 1; pool.length < 12; i += 1) pool.push(value + (i % 2 ? 1 : -1) * step * Math.ceil(i / 2));
  for (const w of pool) {
    if (texts.size === 5) break;
    if (w <= 0 && value > 0) continue;
    texts.add(format(w));
  }
  return { question, correct: format(value), distractors: [...texts].slice(1), explanation, sortNumeric: true, ...extra };
}

/* ---------- Berhitung ---------- */
const FRACTIONS = [[1, 4, 25], [3, 4, 75], [1, 8, 12.5], [3, 8, 37.5], [5, 8, 62.5], [7, 8, 87.5], [2, 5, 40], [3, 5, 60]];
function hitung(r, level) {
  if (level <= 1) {
    const p = pick(r, [15, 20, 25, 30, 35, 40, 45, 60]);
    const n = int(r, 4, 30) * 20;
    const v = (p * n) / 100;
    return numeric(r, v, [v + n / 20, v - n / 20, n - v, v * 2], num, `${p}% × ${num(n)} = ${num(v)}.`, `${p}% dari ${num(n)} adalah ...`, { comp: "tiu-persen", sub: "Berhitung" });
  }
  const [a, b, pct] = pick(r, FRACTIONS);
  const n = int(r, 3, 24) * 40;
  const x = (a * n) / b;
  if (level <= 2) {
    const p2 = pick(r, [10, 20, 25, 30, 40]);
    const m = int(r, 3, 15) * 20;
    const y = (p2 * m) / 100;
    return numeric(r, x + y, [x - y, x + m, n + y, x + y + 10, x + y - 10], num, `${a}/${b} × ${num(n)} = ${num(x)} dan ${p2}% × ${num(m)} = ${num(y)}; jumlahnya ${num(x + y)}.`, `Hasil dari ${a}/${b} × ${num(n)} + ${p2}% × ${num(m)} adalah ...`, { comp: "tiu-hitung", sub: "Berhitung" });
  }
  const [c, d, pct2] = pick(r, FRACTIONS.filter((f) => f[2] !== pct));
  const m = int(r, 3, 20) * 40;
  const y = (c * m) / d;
  const k = int(r, 2, 6);
  const extra = int(r, 5, 30) * k;
  if (level <= 3) {
    const v = x + y - extra;
    return numeric(r, v, [x + y + extra, x - y + extra, v + 10, v - 10, v + 20], num, `${num(pct)}% = ${a}/${b}, sehingga ${a}/${b} × ${num(n)} = ${num(x)}. ${c}/${d} × ${num(m)} = ${num(y)}. ${num(x)} + ${num(y)} − ${num(extra)} = ${num(v)}.`, `Hasil dari ${num(pct)}% × ${num(n)} + ${c}/${d} × ${num(m)} − ${num(extra)} adalah ...`, { comp: "tiu-hitung", sub: "Berhitung" });
  }
  const v = x + y - extra / k;
  return numeric(r, v, [(x + y - extra) / k, x + y - extra, x + y + extra / k, v + 10, v - 10], num, `Ubah ke pecahan: ${num(pct)}% = ${a}/${b} dan ${num(pct2 / 100 * 100)}% = ${c}/${d}. Nilainya ${num(x)} dan ${num(y)}. Pembagian didahulukan: ${num(extra)} ÷ ${k} = ${num(extra / k)}. Jadi ${num(x)} + ${num(y)} − ${num(extra / k)} = ${num(v)}.`, `Hasil dari ${num(pct)}% × ${num(n)} + ${num(pct2)}% × ${num(m)} − ${num(extra)} ÷ ${k} adalah ...`, { comp: "tiu-hitung", sub: "Berhitung" });
}

/* ---------- Deret ---------- */
function deret(r, level) {
  const kinds = level <= 1 ? ["arit"] : level <= 2 ? ["arit", "geo", "naik"] : level <= 3 ? ["naik", "seling", "kaliTambah"] : ["seling", "kaliTambah", "fibo", "selingGeo"];
  const kind = pick(r, kinds);
  let seq, why;
  if (kind === "arit") {
    const a = int(r, 2, 40), d = int(r, 3, 14) * (r() < 0.3 ? -1 : 1);
    const start = d < 0 ? a + 90 : a;
    seq = Array.from({ length: 6 }, (_, i) => start + d * i); why = `Selisih tetap ${num(d)}.`;
  } else if (kind === "geo") {
    const a = int(r, 2, 7), q = int(r, 2, 3);
    seq = Array.from({ length: 6 }, (_, i) => a * q ** i); why = `Setiap suku dikali ${q}.`;
  } else if (kind === "naik") {
    const d0 = int(r, 2, 7), dd = int(r, 2, 5); seq = [int(r, 1, 30)];
    for (let i = 0; i < 5; i += 1) seq.push(seq[i] + d0 + dd * i);
    why = `Selisihnya ${d0}, ${d0 + dd}, ${d0 + 2 * dd}, ... (bertambah ${dd} setiap langkah).`;
  } else if (kind === "seling") {
    const a = int(r, 3, 30), b = int(r, 40, 80), d = int(r, 3, 9), e = int(r, 3, 9);
    seq = [a, b, a + d, b - e, a + 2 * d, b - 2 * e, a + 3 * d]; why = `Dua deret berselang: posisi ganjil +${d}, posisi genap −${e}.`;
  } else if (kind === "selingGeo") {
    const a = int(r, 2, 6), b = int(r, 50, 90), e = int(r, 4, 11);
    seq = [a, b, a * 2, b - e, a * 4, b - 2 * e, a * 8]; why = `Dua deret berselang: posisi ganjil ×2, posisi genap −${e}.`;
  } else if (kind === "kaliTambah") {
    const q = int(r, 2, 3), c = int(r, 1, 6) * (r() < 0.4 ? -1 : 1); seq = [int(r, 4, 9)];
    for (let i = 0; i < 5; i += 1) seq.push(seq[i] * q + c);
    why = `Setiap suku dikali ${q} lalu ${c < 0 ? "dikurangi" : "ditambah"} ${Math.abs(c)}.`;
  } else {
    const c = int(r, 1, 5); seq = [int(r, 2, 8), int(r, 3, 10)];
    for (let i = 0; i < 5; i += 1) seq.push(seq[i] + seq[i + 1] + c);
    why = `Setiap suku adalah jumlah dua suku sebelumnya ditambah ${c}.`;
  }
  const v = seq[seq.length - 1], prev = seq[seq.length - 2];
  return numeric(r, v, [v + 2, v - 3, prev + (seq[1] - seq[0]), v + 5, v - 1, v + 1], num, `${why} Suku berikutnya ${num(v)}.`, `Bilangan berikutnya dari deret ${seq.slice(0, -1).map(num).join(", ")}, ... adalah`, { comp: "tiu-deret", sub: "Deret angka" });
}

/* ---------- Perbandingan kuantitatif ---------- */
function expr(r, level) {
  const t = int(r, 0, level >= 3 ? 4 : 2);
  if (t === 0) { const p = pick(r, [15, 20, 25, 30, 35, 40, 45]); const n = int(r, 3, 16) * 20; return [`${p}% dari ${num(n)}`, (p * n) / 100]; }
  if (t === 1) { const [a, b] = pick(r, FRACTIONS); const n = int(r, 3, 16) * 40 / 2; return clean((a * n) / b) ? [`${a}/${b} dari ${num(n)}`, (a * n) / b] : expr(r, level); }
  if (t === 2) { const a = int(r, 20, 60), d = int(r, 2, 9); return [`rata-rata dari ${a - d}, ${a}, dan ${a + d + 3}`, a + 1]; }
  if (t === 3) { const v = int(r, 6, 18) * 5, h = pick(r, [2, 3, 4]); return [`kecepatan (km/jam) mobil yang menempuh ${v * h} km dalam ${h} jam`, v]; }
  const x = int(r, 8, 40), k = int(r, 2, 6), c = int(r, 3, 20);
  return [`nilai x bila ${k}x + ${c} = ${k * x + c}`, x];
}
function banding(r, level) {
  let p = expr(r, level), q = expr(r, level);
  while (p[0] === q[0]) q = expr(r, level);
  if (r() < 0.25) { const n = p[1] * 4; q = [`25% dari ${num(n)}`, p[1]]; if (q[0] === p[0]) return banding(r, level); }
  if (level >= 4) {
    let s = expr(r, level);
    let guard = 0;
    while (new Set([p[1], q[1], s[1]]).size < 3 && guard++ < 50) { q = expr(r, level); s = expr(r, level); }
    if (new Set([p[1], q[1], s[1]]).size < 3) return banding(r, level);
    const items = [["P", p[1]], ["Q", q[1]], ["R", s[1]]];
    const order = (list) => list.map((x) => x[0]).join(" > ");
    const sorted = [...items].sort((a, b) => b[1] - a[1]);
    const perms = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].map((o) => order(o.map((i) => sorted[i])));
    return { question: `P = ${p[0]}. Q = ${q[0]}. R = ${s[0]}. Urutan yang benar adalah ...`, correct: perms[0], distractors: shuffle(r, perms.slice(1)).slice(0, 4), explanation: `P = ${num(p[1])}, Q = ${num(q[1])}, R = ${num(s[1])}. Jadi ${perms[0]}.`, comp: "tiu-perbandingan", sub: "Perbandingan kuantitatif" };
  }
  if (Math.abs(p[1] - 2 * q[1]) < 1e-9 || Math.abs(q[1] - 2 * p[1]) < 1e-9) return banding(r, level);
  const opts = ["P > Q", "P < Q", "P = Q", "P = 2Q", "Q = 2P"];
  const correct = Math.abs(p[1] - q[1]) < 1e-9 ? "P = Q" : p[1] > q[1] ? "P > Q" : "P < Q";
  return { question: `P = ${p[0]}. Q = ${q[0]}. Hubungan P dan Q yang benar adalah ...`, correct, distractors: opts.filter((o) => o !== correct), explanation: `P = ${num(p[1])} dan Q = ${num(q[1])}, sehingga ${correct}.`, comp: "tiu-perbandingan", sub: "Perbandingan kuantitatif" };
}

/* ---------- Soal cerita ---------- */
const PEOPLE = ["Rani", "Bagas", "Sinta", "Dimas", "Laras", "Fajar", "Wulan", "Yoga", "Nadia", "Arif", "Tika", "Hendra", "Maya", "Rizal", "Putri", "Galih"];
function cerita(r, level) {
  const kinds = level <= 1 ? ["diskon", "jarak", "rasio"] : level <= 2 ? ["untung", "orangHari", "rasio", "diskon2"] : level <= 3 ? ["diskon2", "bersama", "rataGabung", "papasan"] : ["susul", "keluarTim", "rataGabung", "campuran", "bersama3"];
  const kind = pick(r, kinds);
  const [a1, b1] = shuffle(r, PEOPLE);
  if (kind === "diskon") {
    const h = int(r, 6, 50) * 10000, d = pick(r, [10, 15, 20, 25, 30, 40]), v = (h * (100 - d)) / 100;
    return numeric(r, v, [(h * d) / 100, v + h / 20, v - h / 20, h - d * 100], rp, `Harga akhir = ${100 - d}% × ${rp(h)} = ${rp(v)}.`, `Harga sepatu ${rp(h)} mendapat diskon ${d}%. Uang yang harus dibayar ${a1} adalah ...`, { comp: "tiu-aritmetika-sosial", sub: "Soal cerita" });
  }
  if (kind === "diskon2") {
    const h = int(r, 4, 30) * 20000, d = pick(r, [10, 20, 30, 40]), e = pick(r, [5, 10, 15, 25].filter((x) => x !== d)), v = (h * (100 - d) * (100 - e)) / 10000;
    return numeric(r, v, [(h * (100 - d - e)) / 100, (h * (100 - d)) / 100, v + h / 50, v - h / 50], rp, `Setelah diskon pertama ${rp((h * (100 - d)) / 100)}. Diskon kedua dihitung dari harga baru: ${100 - e}% × ${rp((h * (100 - d)) / 100)} = ${rp(v)}. Diskon tidak boleh dijumlahkan.`, `Tas seharga ${rp(h)} didiskon ${d}%, lalu ${a1} memakai kupon tambahan ${e}% dari harga setelah diskon. Harga yang dibayar adalah ...`, { comp: "tiu-aritmetika-sosial", sub: "Soal cerita" });
  }
  if (kind === "untung") {
    const beli = int(r, 4, 25) * 20000, u = pick(r, [10, 15, 20, 25, 30, 35]), jual = (beli * (100 + u)) / 100;
    return numeric(r, u, [u + 5, u - 5, u + 10, Math.round((100 * (jual - beli)) / jual)], (x) => `${num(x)}%`, `Untung ${rp(jual - beli)} dibagi harga beli ${rp(beli)} = ${u}%. Pembaginya harga beli, bukan harga jual.`, `${a1} membeli barang ${rp(beli)} dan menjualnya ${rp(jual)}. Persentase keuntungannya adalah ...`, { comp: "tiu-aritmetika-sosial", sub: "Soal cerita" });
  }
  if (kind === "jarak") {
    const v = int(r, 8, 18) * 5, h = int(r, 2, 5);
    return numeric(r, v * h, [v * (h + 1), v * (h - 1), v + h, v * h + 10], (x) => `${num(x)} km`, `Jarak = ${v} × ${h} = ${v * h} km.`, `${a1} berkendara dengan kecepatan rata-rata ${v} km/jam selama ${h} jam. Jarak yang ditempuh adalah ...`, { comp: "tiu-jarak-waktu", sub: "Soal cerita" });
  }
  if (kind === "rasio") {
    const p = int(r, 2, 7), q = int(r, 2, 9), u = int(r, 4, 25); if (p === q) return cerita(r, level);
    return numeric(r, p * u, [q * u, (p + q) * u / 2, p * u + p, p * u - p], (x) => `${num(x)} buku`, `Satu bagian = ${(p + q) * u} ÷ ${p + q} = ${u}; bagian ${a1} = ${p} × ${u} = ${p * u}.`, `Buku ${a1} dan ${b1} berbanding ${p} : ${q}. Jumlah buku mereka ${(p + q) * u}. Banyak buku ${a1} adalah ...`, { comp: "tiu-rasio", sub: "Soal cerita" });
  }
  if (kind === "orangHari") {
    const w = int(r, 3, 10), d = int(r, 4, 20), w2 = w + int(r, 1, 6); if (!clean((w * d) / w2)) return cerita(r, level);
    const v = (w * d) / w2;
    return numeric(r, v, [d, (d * w2) / w, v + 2, v - 1, v + 1], (x) => `${num(x)} hari`, `Total kerja ${w} × ${d} = ${w * d} orang-hari; ${w * d} ÷ ${w2} = ${num(v)} hari.`, `Pengarsipan selesai oleh ${w} petugas dalam ${d} hari. Dengan kecepatan kerja sama, ${w2} petugas menyelesaikannya dalam ...`, { comp: "tiu-laju", sub: "Soal cerita" });
  }
  if (kind === "bersama" || kind === "bersama3") {
    const triples = kind === "bersama" ? [[6, 3, 2], [12, 6, 4], [15, 10, 6], [20, 5, 4], [30, 15, 10], [24, 12, 8], [30, 20, 12], [18, 9, 6], [28, 21, 12], [36, 18, 12], [40, 10, 8], [45, 36, 20], [60, 30, 20], [42, 21, 14]] : [[10, 15, 30, 5], [12, 24, 8, 4], [20, 30, 12, 6], [6, 12, 4, 2], [24, 40, 60, 12], [18, 36, 12, 6], [30, 45, 90, 15], [15, 20, 60, 7.5], [36, 45, 20, 10], [8, 24, 12, 4]];
    const t = pick(r, triples), v = t[t.length - 1], ws = t.slice(0, -1);
    const names = shuffle(r, PEOPLE).slice(0, ws.length);
    return numeric(r, v, [ws.reduce((s, x) => s + x, 0) / ws.length, v + 1, v - 1, v + 2, v + 3], (x) => `${num(x)} hari`, `Laju per hari dijumlahkan: ${ws.map((x) => `1/${x}`).join(" + ")} = 1/${num(v)}. Waktunya ${num(v)} hari.`, `Jika bekerja sendiri, ${ws.map((x, i) => `${names[i]} menyelesaikan rekap dalam ${x} hari`).join(", ")}. Jika bekerja bersama, rekap selesai dalam ...`, { comp: "tiu-laju", sub: "Soal cerita" });
  }
  if (kind === "keluarTim") {
    const w = int(r, 6, 12), d = int(r, 10, 24), x = int(r, 2, d - 5), keluar = int(r, 2, w - 3), sisa = w * (d - x);
    if (!clean(sisa / (w - keluar))) return cerita(r, level);
    const v = sisa / (w - keluar);
    return numeric(r, v, [d - x, v + x, v + 2, v - 2, v + 1], (y) => `${num(y)} hari`, `Total ${w * d} orang-hari; ${x} hari pertama memakai ${w * x}. Sisa ${sisa} dikerjakan ${w - keluar} orang: ${num(v)} hari lagi.`, `Pekerjaan direncanakan selesai oleh ${w} orang dalam ${d} hari. Setelah ${x} hari, ${keluar} orang pindah tugas. Sisa pekerjaan selesai dalam ... lagi`, { comp: "tiu-laju", sub: "Soal cerita" });
  }
  if (kind === "rataGabung") {
    const n1 = int(r, 2, 6) * 5, n2 = int(r, 2, 6) * 5, m1 = int(r, 60, 80), m2 = m1 + int(r, 3, 15); if (n1 === n2 || !clean((n1 * m1 + n2 * m2) / (n1 + n2), 1)) return cerita(r, level);
    const v = (n1 * m1 + n2 * m2) / (n1 + n2);
    return numeric(r, v, [(m1 + m2) / 2, v + 1, v - 1, v + 2], num, `(${n1} × ${m1} + ${n2} × ${m2}) ÷ ${n1 + n2} = ${num(v)}. Rata-rata dua kelompok berbeda ukuran harus dibobot.`, `Nilai rata-rata ${n1} peserta kelas A adalah ${m1}, sedangkan ${n2} peserta kelas B rata-ratanya ${m2}. Rata-rata seluruh peserta adalah ...`, { comp: "tiu-rasio", sub: "Soal cerita" });
  }
  if (kind === "papasan" || kind === "susul") {
    const v1 = int(r, 8, 14) * 5, v2 = v1 + int(r, 1, 6) * 5;
    if (kind === "papasan") {
      const t = pick(r, [1.5, 2, 2.5, 3, 4]), s = (v1 + v2) * t;
      return numeric(r, t, [s / v1, s / v2, t + 0.5, t + 1, t - 0.5], (x) => `${num(x)} jam`, `Bergerak saling mendekat: ${v1} + ${v2} = ${v1 + v2} km/jam. ${num(s)} ÷ ${v1 + v2} = ${num(t)} jam.`, `Kota P dan Q berjarak ${num(s)} km. ${a1} berangkat dari P dengan ${v1} km/jam dan ${b1} dari Q dengan ${v2} km/jam pada saat yang sama, saling mendekat. Mereka bertemu setelah ...`, { comp: "tiu-jarak-waktu", sub: "Soal cerita" });
    }
    const lead = pick(r, [0.5, 1, 1.5, 2]), v = (v1 * lead) / (v2 - v1); if (!clean(v, 1) || v > 12) return cerita(r, level);
    return numeric(r, v, [v + lead, v + 1, v / 2, v + 0.5, v + 2], (x) => `${num(x)} jam`, `Selisih jarak ${v1} × ${num(lead)} = ${num(v1 * lead)} km ditutup dengan selisih kecepatan ${v2 - v1} km/jam: ${num(v)} jam.`, `${a1} berangkat dengan ${v1} km/jam. Setelah ${num(lead)} jam, ${b1} menyusul di jalan yang sama dengan ${v2} km/jam. ${b1} menyusul ${a1} dalam waktu ... sejak ${b1} berangkat`, { comp: "tiu-jarak-waktu", sub: "Soal cerita" });
  }
  const k1 = int(r, 2, 6) * 5, k2 = int(r, 2, 6) * 5, h1 = int(r, 10, 16) * 1000, h2 = h1 + int(r, 2, 8) * 1000;
  if (k1 === k2 || !clean((k1 * h1 + k2 * h2) / (k1 + k2))) return cerita(r, level);
  const v = (k1 * h1 + k2 * h2) / (k1 + k2);
  return numeric(r, v, [(h1 + h2) / 2, h1, v + 500, v - 500], rp, `Total harga ${rp(k1 * h1 + k2 * h2)} dibagi ${k1 + k2} kg = ${rp(v)} per kg.`, `${k1} kg beras seharga ${rp(h1)}/kg dicampur ${k2} kg beras seharga ${rp(h2)}/kg. Harga campuran per kg adalah ...`, { comp: "tiu-rasio", sub: "Soal cerita" });
}

/* ---------- Silogisme ---------- */
const GROUPS = [["verifikator", "teliti", "disiplin"], ["arsiparis", "rapi", "sabar"], ["penyuluh", "komunikatif", "ramah"], ["auditor", "kritis", "jujur"], ["pustakawan", "gemar membaca", "tekun"], ["analis", "logis", "cermat"], ["relawan", "peduli", "tangguh"], ["operator", "terlatih", "sigap"], ["pengawas", "tegas", "adil"], ["perancang", "kreatif", "terbuka"], ["pendamping", "empatik", "sopan"], ["peneliti", "objektif", "ingin tahu"]];
const OTHERS = ["pegawai baru", "peserta pelatihan", "anggota tim", "pelamar", "pegawai kontrak", "tamu rapat", "alumni kampus"];
const EVENTS = [["hujan turun", "upacara dipindahkan ke aula", "peserta berkumpul di lantai dua"], ["sistem diperbarui", "loket daring ditutup", "pemohon datang langsung"], ["berkas lengkap", "permohonan diproses", "pemohon menerima nomor registrasi"], ["anggaran disetujui", "pelatihan dimulai", "jadwal piket berubah"], ["laporan terlambat", "rapat ditunda", "ruang rapat kosong"], ["listrik padam", "genset menyala", "teknisi berjaga"], ["kuota penuh", "pendaftaran ditutup", "daftar tunggu dibuka"], ["jalan utama ditutup", "bus memakai rute timur", "halte barat sepi"]];
const NOC = "Tidak ada kesimpulan yang pasti";
const cap = (s) => s[0].toUpperCase() + s.slice(1);
function silogisme(r, level) {
  const [g, p, q] = pick(r, GROUPS), o = pick(r, OTHERS), [e1, e2, e3] = pick(r, EVENTS);
  const kinds = level <= 1 ? ["rantai", "mp"] : level <= 2 ? ["rantai", "mt", "tidakAda", "sebagian"] : level <= 3 ? ["sebagian", "mt", "sebagianBukan", "jebak"] : ["sebagianBukan", "jebak", "rantaiMt", "jebakKondisi", "atau"];
  const kind = pick(r, kinds);
  const S = {
    rantai: [`Semua ${g} bersikap ${p}. Semua yang bersikap ${p} juga ${q}.`, `Semua ${g} juga ${q}`, [`Semua yang ${q} adalah ${g}`, `Sebagian ${g} tidak ${q}`, `Tidak ada ${g} yang ${q}`, NOC], `${cap(g)} termasuk kelompok ${p}, dan kelompok itu seluruhnya ${q}.`],
    mp: [`Jika ${e1}, maka ${e2}. Hari ini ${e1}.`, `Hari ini ${e2}`, [`Hari ini tidak ${e2}`, `Setiap ${e2}, pasti ${e1}`, `Besok ${e1} lagi`, NOC], `Syarat terpenuhi, sehingga akibatnya pasti terjadi.`],
    mt: [`Jika ${e1}, maka ${e2}. Ternyata tidak benar bahwa ${e2}.`, `Tidak benar bahwa ${e1}`, [`Benar bahwa ${e1}`, `Mungkin saja ${e1}`, `${cap(e2)} karena sebab lain`, NOC], `Akibat tidak terjadi, maka syaratnya pasti tidak terjadi (modus tollens).`],
    tidakAda: [`Tidak ada ${g} yang datang terlambat. Semua ${o} di ruangan ini adalah ${g}.`, `Tidak ada ${o} di ruangan ini yang datang terlambat`, [`Sebagian ${o} di ruangan ini datang terlambat`, `Semua yang tepat waktu adalah ${g}`, `Semua ${g} adalah ${o} di ruangan ini`, NOC], `Seluruh ${o} di ruangan termasuk ${g}, dan ${g} tidak pernah terlambat.`],
    sebagian: [`Semua ${g} bersikap ${p}. Sebagian ${o} adalah ${g}.`, `Sebagian ${o} bersikap ${p}`, [`Semua ${o} bersikap ${p}`, `Sebagian ${o} tidak bersikap ${p}`, `Semua yang ${p} adalah ${o}`, NOC], `Anggota ${o} yang merupakan ${g} pasti ${p}; anggota lainnya tidak diketahui.`],
    sebagianBukan: [`Semua ${g} bersikap ${p}. Sebagian ${o} tidak bersikap ${p}.`, `Sebagian ${o} bukan ${g}`, [`Semua ${o} bukan ${g}`, `Sebagian ${g} tidak bersikap ${p}`, `Sebagian ${o} adalah ${g}`, NOC], `Yang tidak ${p} mustahil ${g}, karena semua ${g} pasti ${p}.`],
    jebak: [`Semua ${g} bersikap ${p}. Sebagian ${o} bersikap ${p}.`, NOC, [`Sebagian ${o} adalah ${g}`, `Semua ${o} adalah ${g}`, `Sebagian ${o} bukan ${g}`, `Semua yang ${p} adalah ${g}`], `Sifat ${p} dapat dimiliki siapa pun, jadi hubungan ${o} dan ${g} tidak dapat dipastikan.`],
    rantaiMt: [`Jika ${e1}, maka ${e2}. Jika ${e2}, maka ${e3}. Ternyata tidak benar bahwa ${e3}.`, `Tidak benar bahwa ${e1}`, [`Benar bahwa ${e1}`, `Benar bahwa ${e2}`, `${cap(e2)}, tetapi tidak ${e1}`, NOC], `Akibat terakhir tidak terjadi, sehingga seluruh rantai sebelumnya juga tidak terjadi.`],
    jebakKondisi: [`Jika ${e1}, maka ${e2}. Hari ini ${e2}.`, NOC, [`Hari ini ${e1}`, `Hari ini tidak ${e1}`, `Setiap ${e2}, pasti ${e1}`, `Besok tidak ${e2}`], `Akibat yang sama dapat muncul dari sebab lain, jadi syaratnya tidak dapat dipastikan.`],
    atau: [`Rapat dipimpin oleh seorang ${g} atau seorang ${o}. Pemimpin rapat bukan ${o}. Semua ${g} bersikap ${p}.`, `Pemimpin rapat bersikap ${p}`, [`Pemimpin rapat tidak ${p}`, `Semua ${o} tidak ${p}`, `Semua yang ${p} memimpin rapat`, NOC], `Karena bukan ${o}, pemimpinnya ${g}, dan semua ${g} bersikap ${p}.`],
  }[kind];
  return { question: `${S[0]} Kesimpulan yang tepat adalah ...`, correct: S[1], distractors: S[2], explanation: S[3], comp: "tiu-logika", sub: "Silogisme" };
}

/* ---------- Analitis: urutan dengan jawaban tunggal (dicek menyeluruh) ---------- */
const PLACES = [["mendapat giliran wawancara", "giliran ke-"], ["presentasi pada hari yang sama", "urutan ke-"], ["duduk berjajar dari kiri ke kanan", "kursi ke-"], ["mengantre di loket", "antrean ke-"], ["menerima piagam satu per satu", "urutan ke-"], ["menjadwalkan piket bergantian", "piket ke-"]];
function permutations(list) {
  if (list.length <= 1) return [list];
  return list.flatMap((x, i) => permutations([...list.slice(0, i), ...list.slice(i + 1)]).map((rest) => [x, ...rest]));
}
function analitis(r, level) {
  const n = 5;
  const names = shuffle(r, PEOPLE).slice(0, n), [what, slot] = pick(r, PLACES);
  const truth = shuffle(r, names), all = permutations(names);
  const pos = (o, x) => o.indexOf(x);
  const clues = [];
  for (const a of names) for (const b of names) {
    if (a === b) continue;
    const gap = pos(truth, b) - pos(truth, a);
    if (gap > 0) clues.push([1, `${a} berada sebelum ${b}`, (o) => pos(o, a) < pos(o, b)]);
    if (gap === 1) clues.push([2, `${a} tepat sebelum ${b}`, (o) => pos(o, b) - pos(o, a) === 1]);
    if (gap > 1) clues.push([3, `ada tepat ${gap - 1} orang di antara ${a} dan ${b}`, (o) => Math.abs(pos(o, b) - pos(o, a)) === gap]);
  }
  for (const a of names) {
    const i = pos(truth, a);
    clues.push([1, `${a} menempati ${slot}${i + 1}`, (o) => pos(o, a) === i]);
    if (i !== 0 && i !== n - 1) clues.push([3, `${a} tidak menempati posisi pertama maupun terakhir`, (o) => pos(o, a) > 0 && pos(o, a) < n - 1]);
  }
  const allowed = level <= 2 ? clues.filter((c) => c[0] <= 2) : clues.filter((c) => !(level >= 4 && c[1].includes(slot)));
  let left = all; const used = [];
  for (const clue of shuffle(r, allowed)) {
    const next = left.filter(clue[2]);
    if (next.length < left.length) { used.push(clue); left = next; }
    if (left.length === 1) break;
  }
  if (left.length !== 1 || used.length < 3 || used.length > (level <= 2 ? 4 : 5)) return analitis(r, level);
  // Buang petunjuk yang tidak diperlukan.
  let need = used;
  for (const clue of used) { const rest = need.filter((c) => c !== clue); if (all.filter((o) => rest.every((c) => c[2](o))).length === 1) need = rest; }
  if (need.length < 2 || all.filter((o) => need.every((c) => c[2](o))).length !== 1) return analitis(r, level);
  const i = int(r, 0, n - 1);
  return { question: `${names.slice(0, -1).join(", ")}, dan ${names[n - 1]} ${what}. Diketahui: ${need.map((c) => c[1]).join("; ")}. Siapa yang menempati ${slot}${i + 1}?`, correct: truth[i], distractors: names.filter((x) => x !== truth[i]), explanation: `Satu-satunya urutan yang memenuhi semua petunjuk: ${truth.join(" – ")}. Jadi ${slot}${i + 1} ditempati ${truth[i]}.`, comp: "tiu-analitis", sub: "Analitis" };
}

/* ---------- Penalaran induktif ---------- */
// [tempat, tindakan, tolok ukur, benda, satuan, arah]
const DOMAINS = [
  ["kelurahan", "membuka loket daring", "antrean tatap muka", "orang per hari", -1], ["sekolah", "menambah jam membaca", "nilai literasi", "poin", 1],
  ["puskesmas", "mengirim pesan pengingat", "pasien yang tidak hadir", "orang per pekan", -1], ["kecamatan", "menambah petugas arsip", "waktu pencarian berkas", "menit", -1],
  ["perpustakaan", "membuka layanan malam", "jumlah pengunjung", "orang per hari", 1], ["desa", "membangun bank sampah", "sampah yang dibuang ke sungai", "kg per pekan", -1],
  ["terminal", "memasang papan jadwal digital", "keluhan penumpang", "laporan per bulan", -1], ["pasar", "menata ulang area parkir", "jumlah pembeli", "orang per hari", 1],
  ["kantor cabang", "memakai formulir singkat", "kesalahan pengisian", "berkas per pekan", -1], ["balai latihan", "menambah praktik lapangan", "peserta yang lulus uji", "orang per angkatan", 1],
  ["kebun", "memakai irigasi tetes", "pemakaian air", "liter per hari", -1], ["kampung", "menyalakan lampu jalan tambahan", "laporan pencurian", "kasus per bulan", -1],
  ["museum", "memberi tur berpemandu", "lama kunjungan", "menit", 1], ["koperasi", "mencatat stok harian", "barang yang kedaluwarsa", "unit per bulan", -1],
];
const LABELS = ["A", "B", "C", "D"];
function induktif(r, level) {
  const [place, act, measure, unit, dir] = pick(r, DOMAINS);
  const base = int(r, 6, 18) * 10, diff = () => int(r, 2, 5) * 5;
  const before = LABELS.map((_, i) => base + i * 5), after = before.map((x) => x + dir * diff());
  const down = dir < 0 ? "turun" : "naik", up = dir < 0 ? "naik" : "turun";
  const kinds = level <= 2 ? ["umum", "contoh"] : level <= 3 ? ["umum", "beda", "contoh"] : ["beda", "lemah", "kuat"];
  const kind = pick(r, kinds);
  const rows = LABELS.slice(0, 3).map((l, i) => `${place} ${l} dari ${before[i]} menjadi ${after[i]}`).join(", ");
  if (kind === "umum") return { question: `Setelah tiga ${place} ${act}, ${measure} (${unit}) berubah: ${rows}. Kesimpulan umum yang paling didukung data adalah ...`, correct: `${cap(measure)} cenderung ${down} setelah ${place} ${act}`, distractors: [`${cap(measure)} pasti ${down} di semua ${place} yang ${act}`, `${cap(measure)} cenderung ${up} setelah ${place} ${act}`, `${cap(measure)} tidak dipengaruhi oleh perubahan di ${place}`, `Hanya ${place} yang ${act} yang memiliki ${measure}`], explanation: `Ketiga kasus bergerak searah (${down}). Tiga contoh mendukung kecenderungan, tetapi belum cukup untuk kata “pasti” dan “semua”.`, comp: "tiu-induktif", sub: "Penalaran induktif" };
  if (kind === "contoh") return { question: `Data ${measure} (${unit}) setelah ${act}: ${rows}. ${cap(place)} D yang kondisinya serupa memiliki angka ${before[3]} dan baru saja ${act}. Perkiraan yang paling berpeluang benar adalah ...`, correct: `Angkanya menjadi ${dir < 0 ? "di bawah" : "di atas"} ${before[3]} ${unit}`, distractors: [`Angkanya menjadi ${dir < 0 ? "di atas" : "di bawah"} ${before[3]} ${unit}`, `Angkanya tetap tepat ${before[3]} ${unit}`, `Angkanya sama persis dengan ${place} A`, `Angkanya langsung menjadi 0 ${unit}`], explanation: `Pada semua kasus serupa angkanya ${down}. Arahnya dapat diperkirakan, tetapi besar perubahannya tidak pasti.`, comp: "tiu-induktif", sub: "Penalaran induktif" };
  const factor = pick(r, ["luas wilayahnya sama", "jumlah pegawainya sama", "jam bukanya sama", "anggarannya sama"]);
  const b = before[0];
  if (kind === "beda") return { question: `Dua ${place} memiliki ${measure} awal yang sama, yaitu ${b} ${unit}, dan ${factor}. Hanya ${place} A yang ${act}. Sebulan kemudian ${place} A mencatat ${after[0]}, sedangkan ${place} B tetap ${b}. Penjelasan yang paling didukung adalah ...`, correct: `Perubahan di ${place} A berkaitan dengan langkah ${act}`, distractors: [`Perubahan di ${place} A disebabkan karena ${factor}`, `${cap(measure)} di ${place} B segera ikut ${down}`, `${cap(measure)} selalu ${down} setiap bulan`, `Langkah ${act} tidak berkaitan dengan perubahan`], explanation: `Keduanya mirip kecuali satu hal: ${place} A ${act}. Perbedaan hasil paling masuk akal dikaitkan dengan faktor yang berbeda itu.`, comp: "tiu-induktif", sub: "Penalaran induktif" };
  const claim = `langkah ${act} membuat ${measure} ${down}`;
  if (kind === "lemah") return { question: `Data ${unit}: ${rows}. Dari data itu disimpulkan bahwa ${claim}. Fakta baru yang paling MELEMAHKAN kesimpulan adalah ...`, correct: `${cap(place)} yang tidak ${act} juga mencatat angka yang ${down}`, distractors: [`${cap(place)} D yang ${act} juga mencatat angka yang ${down}`, `Pencatatan di ketiga ${place} memakai cara yang sama`, `Ketiga ${place} berada di kabupaten yang berbeda`, `Petugas di ${place} A sudah bekerja lebih dari setahun`], explanation: `Bila yang tidak ${act} juga ${down}, perubahan mungkin berasal dari sebab lain.`, comp: "tiu-induktif", sub: "Penalaran induktif" };
  return { question: `Data ${unit}: ${rows}. Dari data itu disimpulkan bahwa ${claim}. Fakta baru yang paling MENGUATKAN kesimpulan adalah ...`, correct: `${cap(place)} serupa yang tidak ${act} mencatat angka tetap`, distractors: [`${cap(place)} serupa yang tidak ${act} juga mencatat angka ${down}`, `Cara mencatat ${measure} berubah pada bulan yang sama`, `Kepala ${place} A menyukai langkah tersebut`, `Data ${place} B dicatat dua hari lebih lambat`], explanation: `Kelompok pembanding yang tidak berubah menunjukkan bahwa langkah itulah pembedanya.`, comp: "tiu-induktif", sub: "Penalaran induktif" };
}

/* ---------- Figural ---------- */
// Sel: { k: bentuk, r: putaran, f: isian 0–2, n: titik 0–4, m: cermin }
const ASYM = ["panah", "bendera", "siku", "segitiga"];
const FILL = ["kosong", "abu-abu", "hitam"];
const cellText = (c) => `${c.k} ${FILL[c.f]}${c.m ? " tercermin" : ""}, putaran ${c.r}°${c.n ? `, ${c.n} titik` : ""}`;
const rot = (x) => ((x % 360) + 360) % 360;
function figureOptions(r, answer) {
  const seen = new Set([cellText(answer)]), out = [];
  const tweaks = shuffle(r, [(c) => ({ ...c, r: rot(c.r + 90) }), (c) => ({ ...c, r: rot(c.r + 180) }), (c) => ({ ...c, f: (c.f + 1) % 3 }), (c) => ({ ...c, f: (c.f + 2) % 3 }), (c) => ({ ...c, n: c.n ? c.n - 1 : 1 }), (c) => ({ ...c, n: Math.min(4, c.n + 1) }), (c) => ({ ...c, r: rot(c.r + 270) }), (c) => ({ ...c, k: ASYM[(ASYM.indexOf(c.k) + 1) % 4] })]);
  for (const t of tweaks) { const c = t(answer); const s = cellText(c); if (!seen.has(s)) { seen.add(s); out.push(c); } if (out.length === 4) break; }
  return out;
}
function figural(r, level, forced) {
  const kind = forced ?? pick(r, ["serial", "analogi", "matriks"]);
  const k = pick(r, ASYM), r0 = pick(r, [0, 90, 180, 270]);
  let cells, answer, why, question;
  if (kind === "serial") {
    const step = pick(r, level <= 2 ? [90] : [90, 180, 270]), fs = level >= 2 ? 1 : 0, ns = level >= 4 ? 1 : 0, f0 = int(r, 0, 2);
    const at = (i) => ({ k, r: rot(r0 + step * i), f: (f0 + fs * i) % 3, n: ns ? i : 0 });
    cells = [0, 1, 2, 3].map(at); answer = at(4);
    why = `Setiap langkah bentuk diputar ${step}° searah jarum jam${fs ? ", isian bergilir kosong → abu-abu → hitam" : ""}${ns ? ", dan titik bertambah satu" : ""}.`;
    question = "Perhatikan urutan gambar. Gambar yang tepat untuk menggantikan tanda tanya adalah ...";
  } else if (kind === "analogi") {
    const step = pick(r, [90, 180, 270]), df = level >= 2 ? int(r, 1, 2) : 0, dn = level >= 4 ? int(r, 1, 2) : 0;
    const k2 = pick(r, ASYM.filter((x) => x !== k)), f1 = int(r, 0, 2), f2 = int(r, 0, 2);
    const apply = (c) => ({ ...c, r: rot(c.r + step), f: (c.f + df) % 3, n: c.n + dn });
    const a = { k, r: r0, f: f1, n: level >= 4 ? 1 : 0 }, c = { k: k2, r: pick(r, [0, 90, 180, 270]), f: f2, n: level >= 4 ? 2 : 0 };
    cells = [a, apply(a), c]; answer = apply(c);
    why = `Dari gambar pertama ke kedua: diputar ${step}° searah jarum jam${df ? `, isian maju ${df} tahap (kosong → abu-abu → hitam → kosong)` : ""}${dn ? `, titik bertambah ${dn}` : ""}. Terapkan perubahan yang sama pada gambar ketiga.`;
    question = "Hubungan gambar pertama dengan kedua sama seperti gambar ketiga dengan ...";
  } else {
    const ks = shuffle(r, ASYM).slice(0, 3), step = pick(r, [90, 180, 270]), byRow = level >= 2, dots = level >= 3;
    const at = (row, col) => ({ k: ks[row], r: rot(r0 + step * col), f: byRow ? (level >= 4 ? (row + col) % 3 : col) : 0, n: dots ? row + 1 : 0 });
    cells = [0, 1, 2].flatMap((row) => [0, 1, 2].map((col) => at(row, col))); answer = cells.pop();
    why = `Bentuk${dots ? " dan jumlah titik" : ""} ditentukan baris. Ke kanan, bentuk diputar ${step}° searah jarum jam${byRow ? (level >= 4 ? " dan isian bergeser satu tahap setiap baris dan kolom" : " dan isian berubah menurut kolom") : ""}.`;
    question = "Perhatikan matriks 3 × 3. Gambar yang tepat untuk mengisi kotak kosong adalah ...";
  }
  const wrong = figureOptions(r, answer);
  return { question, correct: cellText(answer), distractors: wrong.map(cellText), figures: new Map([[cellText(answer), answer], ...wrong.map((c) => [cellText(c), c])]), media: [{ type: "figure", layout: kind, cells }], explanation: `${why} Jawabannya: ${cellText(answer)}.`, comp: "tiu-figural", sub: `Figural ${kind}` };
}

export const KINDS = { hitung, deret, banding, cerita, silogisme, analitis, induktif, figural,
  serial: (r, l) => figural(r, l, "serial"), analogi: (r, l) => figural(r, l, "analogi"), matriks: (r, l) => figural(r, l, "matriks") };

const HINTS = { "tiu-logika": "Gambar hubungan kelompoknya. Pilih hanya yang PASTI benar.", "tiu-induktif": "Cari pola yang berlaku pada semua kasus, lalu waspadai kata “pasti” dan “semua”.", "tiu-analitis": "Buat kotak 1–5, isi petunjuk yang paling pasti lebih dulu.", "tiu-figural": "Periksa satu ciri dahulu: putaran, isian, lalu jumlah titik.", "tiu-deret": "Hitung selisih antarsuku. Bila tidak beraturan, coba dua deret berselang.", "tiu-perbandingan": "Hitung nilai tiap kuantitas dulu, baru bandingkan." };
const TIME = { "tiu-analitis": 100, "tiu-figural": 45, "tiu-deret": 45, "tiu-logika": 45 };

/** Satu soal siap pakai. `seen` menjaga soal unik lintas paket. */
export function makeTiu({ kind, level, seed, id, seen, sourceReference }) {
  for (let attempt = 0; attempt < 400; attempt += 1) {
    const r = rngFrom(`${seed}:${attempt}`);
    const q = KINDS[kind](r, level);
    const key = fingerprint(q);
    if (seen.has(key) || q.distractors.length !== 4 || new Set([q.correct, ...q.distractors]).size !== 5) continue;
    seen.add(key);
    const texts = shuffle(r, [q.correct, ...q.distractors]);
    const last = texts.indexOf(NOC);
    if (last >= 0) texts.push(texts.splice(last, 1)[0]);
    const options = texts.map((text, i) => ({ id: LETTERS[i], text, ...(q.figures ? { figure: q.figures.get(text) } : {}) }));
    return {
      schemaVersion: "1.0", id, version: 1, category: "TIU", subcategory: q.sub, topic: q.sub, competencyId: q.comp, difficulty: level,
      question: q.question, options, correctOptionId: LETTERS[texts.indexOf(q.correct)], explanation: q.explanation, solutionSteps: [q.explanation],
      hints: [HINTS[q.comp] ?? "Tulis yang diketahui dan yang ditanya, lalu periksa satuannya."],
      estimatedTimeSeconds: TIME[q.comp] ?? 60, sourceType: "original-practice", sourceReference, media: q.media ?? [], status: "VALIDATED",
    };
  }
  throw new Error(`Variasi habis: ${kind} level ${level}`);
}
export function fingerprint(q) {
  return `${q.question.trim().toLowerCase()}|${q.media?.length ? JSON.stringify(q.media) : ""}`;
}
