import Reveal from "./Reveal";

const PILLARS = [
  {
    code: "TWK",
    title: "Tes Wawasan Kebangsaan",
    tone: "navy",
    description: "Menguatkan pemahaman nilai kebangsaan dan penerapannya dalam kehidupan bernegara.",
    topics: ["Nasionalisme, integritas & bela negara", "Empat konsensus kebangsaan", "Bahasa Indonesia"],
  },
  {
    code: "TIU",
    title: "Tes Intelegensia Umum",
    tone: "emerald",
    description: "Melatih kemampuan verbal, numerik, logis, dan analitis untuk memecahkan masalah dengan cepat.",
    topics: ["Silogisme, penalaran induktif & analitis", "Berhitung, deret, perbandingan & soal cerita", "Figural: serial, analogi & matriks"],
  },
  {
    code: "TKP",
    title: "Tes Karakteristik Pribadi",
    tone: "gold",
    description: "Mengenali pilihan sikap terbaik untuk pelayanan publik, profesionalisme, dan adaptasi kerja ASN.",
    topics: ["Pelayanan publik & jejaring kerja", "Sosial budaya & TIK", "Profesionalisme & antiradikalisme"],
  },
] as const;

export default function SkdPillars() {
  return (
    <section className="pillars-section" id="materi-skd">
      <div className="section-shell">
        <Reveal className="section-heading">
          <span className="eyebrow eyebrow--gold">3 pilar seleksi kompetensi dasar</span>
          <h2>Kuasai Materi SKD Secara Menyeluruh</h2>
          <p>Setiap subtes memiliki strategi pengerjaan yang berbeda. Kenali fokus materinya dan susun latihanmu.</p>
        </Reveal>
        <div className="pillar-grid">
          {PILLARS.map((pillar) => (
            <Reveal className={`pillar-card pillar-card--${pillar.tone}`} key={pillar.code}>
              <div>
                <div className="pillar-card__icon" aria-hidden="true">{pillar.code}</div>
                <div className="pillar-card__heading">
                  <h3>{pillar.code}</h3>
                  <span>SKD</span>
                </div>
                <p className="pillar-card__title">{pillar.title}</p>
                <p>{pillar.description}</p>
                <ul>{pillar.topics.map((topic) => <li key={topic}>{topic}</li>)}</ul>
              </div>
              <div className="pillar-card__footer"><span>Fokus latihan</span><strong>Berjenjang</strong></div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
