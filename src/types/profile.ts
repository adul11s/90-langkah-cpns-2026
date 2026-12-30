import type { FormationId } from "@/domain/threshold";

export type ProfileV1 = {
  schemaVersion: 1;
  profileId: string;
  username: string;
  targetScore: number;
  targetMinistry: string;
  targetPosition?: string;
  /** Jenis kebutuhan yang dilamar; menentukan ambang batas SKD. */
  formation?: FormationId;
  /** Tanggal SKD peserta (YYYY-MM-DD). */
  skdDate?: string;
  createdAt: string;
  updatedAt: string;
};
