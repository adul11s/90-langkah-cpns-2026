import type { FigureCell, FigureMedia } from "@/content/types";

const FILLS = ["#ffffff", "#94a3b8", "#0f172a"];
const SHAPES: Record<string, string> = {
  panah: "M50 14 L76 46 H60 V84 H40 V46 H24 Z",
  bendera: "M32 14 H40 V20 L78 34 L40 50 V86 H32 Z",
  siku: "M28 16 H48 V64 H78 V84 H28 Z",
  segitiga: "M30 18 L78 80 L30 80 Z",
};
const DOTS = [[16, 108], [38, 108], [60, 108], [82, 108]];

export function describeCell(cell: FigureCell): string {
  return `${cell.k} ${["kosong", "abu-abu", "hitam"][cell.f]}, putaran ${cell.r} derajat${cell.n ? `, ${cell.n} titik` : ""}`;
}

export function FigureGlyph({ cell }: { cell: FigureCell }) {
  return (
    <svg className="figure-cell" viewBox="0 0 100 118" role="img" aria-label={describeCell(cell)}>
      <path d={SHAPES[cell.k]} transform={`rotate(${cell.r} 50 50)`} fill={FILLS[cell.f]} stroke="#0f172a" strokeWidth="4" strokeLinejoin="round" />
      {DOTS.slice(0, cell.n).map(([x, y]) => <circle key={x} cx={x} cy={y} r="6" fill="#0f172a" />)}
    </svg>
  );
}

/** Gambar soal figural: serial, analogi, atau matriks. Kotak terakhir selalu kosong. */
export default function QuestionFigure({ media }: { media?: unknown }) {
  const figure = (Array.isArray(media) ? media : []).find((m): m is FigureMedia => (m as FigureMedia | null)?.type === "figure");
  if (figure === undefined) return null;
  return (
    <div className={`figure figure--${figure.layout}`}>
      {figure.cells.map((cell, i) => (
        <span className="figure-box" key={i}>
          <FigureGlyph cell={cell} />
          {figure.layout === "analogi" && i === 1 && <span className="figure-sep" aria-hidden="true">=</span>}
        </span>
      ))}
      <span className="figure-box figure-box--empty" role="img" aria-label="kotak yang harus diisi">?</span>
    </div>
  );
}

export function OptionContent({ option }: { option: { id: string; text: string; figure?: FigureCell } }) {
  return option.figure ? <span className="option-figure">{option.id}. <FigureGlyph cell={option.figure} /></span> : <>{option.id}. {option.text}</>;
}
