import Link from "next/link";
import { assess, placementId } from "@/domain/placement";
import type { AttemptV1 } from "@/types/attempt";

export default function PlacementCard({attempts,completed=[]}:{attempts:AttemptV1[];completed?:number[]}) {
  const tests = attempts.filter(a=>a.examId===placementId).sort((a,b)=>Date.parse(b.completedAt)-Date.parse(a.completedAt));
  const latest = tests[0];
  const report = latest && assess(latest.answers,completed);
  const practice = latest && attempts.filter(a=>a.examId!==placementId && Date.parse(a.completedAt)>Date.parse(latest.completedAt)).flatMap(a=>a.answers);
  return <section className="placement-panel">
    <p className="app-eyebrow">DIAGNOSTIK SKD</p>
    {!latest ? <h2>Mulai dari materi yang kamu butuhkan</h2> : <>
      <h2>Hasil tes terakhir · {Math.round(latest.summary.totalPoints*100/latest.summary.maximumPoints)}%</h2>
      {["TWK","TIU","TKP"].map(key=>{
        const s=latest.categoryScores[key];
        if(!s) return null;
        const value=Math.round(s.earnedPoints*100/s.maximumPoints);
        return <label key={key}>{key} <progress max={100} value={value}/> {value}%</label>;
      })}
      {report ? <>
        <h3>Prioritas latihan</h3>
        <ul>{report.priorities.map(t=>{
          const rows=practice.filter(a=>a.competencyId===t.id && a.selectedOptionId!=null);
          const max=rows.reduce((n,a)=>n+Number(a.maximumPoints),0);
          return <li key={t.id}><Link href={"/hari/"+t.day}>{t.label} · Hari {t.day}</Link> — tes {t.percent}%
          {max>0 && <> → latihan berikutnya {Math.round(100*rows.reduce((n,a)=>n+Number(a.earnedPoints),0)/max)}% ({rows.length} soal)</>}</li>;
        })}</ul>
        <p>Persentase topik memakai jawaban terisi. Skor kategori juga menghitung soal kosong.</p>
        {report.focus ? <p>Mulai dari {report.focus.label} karena penguasaanmu {report.focus.percent}%, di bawah target latihan 70%. Materi dasar diprioritaskan.</p>
        : <p>Tidak ada topik tersisa di bawah target latihan 70%. Coba review awal atau lanjutkan jadwalmu.</p>}
        {!completed.includes(report.day) && <Link className="cta" href={"/hari/"+report.day}>Belajar dari Hari {report.day} →</Link>}
      </> : <p>Belum cukup data untuk memilih hari. Jawab minimal empat dari lima soal di setiap topik saat tes ulang.</p>}
      <details><summary>Pembahasan 50 soal</summary>{latest.answers.map((a,i)=><p key={i}><strong>{i+1}. {String(a.question)}</strong><br/>Jawabanmu {String(a.selectedOptionId??"kosong")} · {String(a.earnedPoints)}/5<br/>{String(a.explanation)}</p>)}</details>
    </>}
    <div className="cta-row"><Link href="/diagnostik">{latest?"Tes ulang":"Ikuti tes diagnostik"} · 45 menit</Link>
    <Link href="/hari/1">Mulai dari Hari 1</Link>
    {latest && <Link href="/dashboard">Dashboard</Link>}</div>
  </section>;
}
