import type { AttemptV1 } from "@/types/attempt";

export const placementId = "placement-skd-v1";
export const topics = [
  [2,"tiu-hitung","Operasi hitung",[]],
  [3,"twk-pancasila","Pancasila",[]],
  [5,"tiu-persen","Persentase",[2,4]],
  [6,"twk-uud","UUD 1945",[3]],
  [19,"tiu-induktif","Penalaran induktif",[18]],
  [9,"twk-sejarah","Sejarah pergerakan",[3,6]],
  [12,"tkp-layanan","Pelayanan publik",[2,4,5]],
  [12,"tkp-integritas","Integritas",[2,4,5]],
  [18,"tiu-logika","Logika",[3,6]],
  [29,"tkp-jejaring","Jejaring kerja",[12,25]],
] as const;

export function assess(answers: AttemptV1["answers"], completed: number[] = []) {
  // Hasil tes sebelum kisi-kisi 2026 memakai hubungan verbal, bukan penalaran induktif.
  const old = answers.some(a => a.competencyId === "tiu-verbal");
  const list = topics.map(t => old && t[1] === "tiu-induktif" ? [6,"tiu-verbal","Hubungan verbal",[3]] as const : t);
  const ranked = list.map(([day,id,label,requires]) => {
    const rows = answers.filter(a => a.competencyId === id && a.selectedOptionId != null);
    const max = rows.reduce((n,a)=>n+Number(a.maximumPoints),0);
    const score = rows.reduce((n,a)=>n+Number(a.earnedPoints),0);
    return {day,id,label,requires,count:rows.length,percent:Math.round(100*score/max)};
  }).sort((a,b)=>a.percent-b.percent || a.day-b.day);
  if (ranked.some(t=>t.count<4 || !Number.isFinite(t.percent))) return null;
  const weak = ranked.filter(t=>t.percent<70 && !completed.includes(t.day));
  const focus = weak.find(t=>!weak.some(other=>(t.requires as readonly number[]).some(day=>day===other.day)));
  return {day:focus?.day ?? 7, focus, priorities: ranked.slice(0,3)};
}
