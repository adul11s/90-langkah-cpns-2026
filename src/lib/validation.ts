/** Validasi onboarding — kontrak field dari migration.md. */

import { isFormation, type FormationId } from "@/domain/threshold";
import { isIsoDate } from "@/domain/short-plan";

export type OnboardingInput = {
  username: string | number;
  targetScore: string | number;
  targetMinistry: string | number;
  targetPosition?: string | number;
  formation?: string;
  skdDate?: string;
};

export type OnboardingValue = {
  username: string;
  targetScore: number;
  targetMinistry: string;
  targetPosition?: string;
  formation?: FormationId;
  skdDate?: string;
};

export type ValidationFailure = { field: "username" | "targetScore" | "targetMinistry"; message: string };

function asText(value: string | number | undefined): string {
  return value === undefined || value === null ? "" : String(value).trim();
}

export function validateOnboarding(input: OnboardingInput): { ok: true; value: OnboardingValue } | { ok: false; errors: ValidationFailure[] } {
  const errors: ValidationFailure[] = [];

  const username = asText(input.username);
  if (username.length < 2 || username.length > 40) {
    errors.push({ field: "username", message: "Username harus 2–40 karakter." });
  }

  const rawScore = asText(input.targetScore);
  const targetScore = Number(rawScore);
  if (rawScore === "" || !Number.isFinite(targetScore) || targetScore < 0 || targetScore > 550) {
    errors.push({ field: "targetScore", message: "Target nilai harus bilangan 0–550." });
  }

  const targetMinistry = asText(input.targetMinistry);
  if (targetMinistry.length < 2 || targetMinistry.length > 120) {
    errors.push({ field: "targetMinistry", message: "Target kementerian harus 2–120 karakter." });
  }

  if (errors.length > 0) return { ok: false, errors };

  const targetPosition = asText(input.targetPosition);
  return {
    ok: true,
    value: {
      username,
      targetScore,
      targetMinistry,
      ...(targetPosition ? { targetPosition } : {}),
      ...(isFormation(input.formation) ? { formation: input.formation } : {}),
      ...(isIsoDate(input.skdDate) ? { skdDate: input.skdDate } : {}),
    },
  };
}
