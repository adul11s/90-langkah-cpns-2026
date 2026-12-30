import type { AttemptV1 } from "@/types/attempt";

/** Set yang bobot TKP-nya salah pada versi 1 (diperbaiki di versi 2). */
const FAULTY = new Set(["l1-s02", "l3-s02", "l3-s03", "l4-s01", "l4-s02", "l4-s03", "l5-s01", "l5-s02", "l5-s03", "l5-s04"].map((id) => `tryout-skd-${id}`));

/** Attempt bersifat tetap, jadi nilai lama tidak diubah; UI memberi tahu dan mengabaikan TKP-nya. */
export function hasFaultyTkp(attempt: Pick<AttemptV1, "setId" | "examVersion">): boolean {
  return attempt.setId !== undefined && attempt.examVersion < 2 && FAULTY.has(attempt.setId);
}
