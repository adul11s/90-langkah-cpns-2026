/** Nilai ambang batas SKD 2026 per jenis kebutuhan (KepmenPANRB 674/2026, Lampiran II). */
import { OFFICIAL_SKD } from "@/lib/official-2026";

export const FORMATIONS = [
  { id: "umum", label: "Kebutuhan umum" },
  { id: "cumlaude", label: "Lulusan terbaik (cum laude)", total: 311, tiu: 85 },
  { id: "diaspora", label: "Diaspora", total: 311, tiu: 85 },
  { id: "disabilitas", label: "Penyandang disabilitas", total: 286, tiu: 60 },
  { id: "papua", label: "Putra/putri Papua", total: 286, tiu: 60 },
  { id: "olahragawan", label: "Olahragawan berprestasi" },
] as const;
export type FormationId = (typeof FORMATIONS)[number]["id"];
export const isFormation = (value: unknown): value is FormationId => FORMATIONS.some((f) => f.id === value);

export type ThresholdCheck = { label: string; score: number; minimum: number; pass: boolean };
type Scores = Record<string, { questionCount: number; earnedPoints: number } | undefined>;

/**
 * null = tidak dapat dinilai: bukan paket penuh 30/35/45, atau olahragawan
 * berprestasi yang ambang batasnya mengikuti nilai terendah pelamar.
 */
export function checkThresholds(scores: Scores, formation: FormationId = "umum"): { pass: boolean; checks: ThresholdCheck[] } | null {
  const counts = OFFICIAL_SKD.counts ?? {};
  const categories = ["TWK", "TIU", "TKP"] as const;
  if (categories.some((c) => scores[c]?.questionCount !== counts[c])) return null;
  const rule = FORMATIONS.find((f) => f.id === formation) ?? FORMATIONS[0];
  if (rule.id === "olahragawan") return null;
  const earned = (c: (typeof categories)[number]) => scores[c]?.earnedPoints ?? 0;
  const check = (label: string, score: number, minimum: number): ThresholdCheck => ({ label, score, minimum, pass: score >= minimum });
  const checks = "total" in rule
    ? [check("Nilai kumulatif", categories.reduce((sum, c) => sum + earned(c), 0), rule.total), check("TIU", earned("TIU"), rule.tiu)]
    : categories.map((c) => check(c, earned(c), OFFICIAL_SKD.thresholds?.[c] ?? 0));
  return { pass: checks.every((c) => c.pass), checks };
}
