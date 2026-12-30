"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { validateOnboarding, type ValidationFailure } from "@/lib/validation";
import { randomId } from "@/lib/ids";
import { useApp } from "@/state/AppProvider";
import { buildInitialProgress } from "@/domain/progress";
import ExamFields from "./ExamFields";

const FIELD_ERROR: Record<ValidationFailure["field"], string> = {
  username: "Username harus 2–40 karakter.",
  targetScore: "Target nilai harus bilangan 0–550.",
  targetMinistry: "Target kementerian harus 2–120 karakter.",
};

export default function MulaiForm() {
  const router = useRouter();
  const { state, dispatch, persist } = useApp();
  const [errors, setErrors] = useState<ValidationFailure[]>([]);
  const [storageError, setStorageError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStorageError(null);
    const form = new FormData(event.currentTarget);
    const input = {
      username: String(form.get("username") ?? ""),
      targetScore: String(form.get("targetScore") ?? ""),
      targetMinistry: String(form.get("targetMinistry") ?? ""),
      targetPosition: String(form.get("targetPosition") ?? ""),
      formation: String(form.get("formation") ?? ""),
      skdDate: String(form.get("skdDate") ?? ""),
    };
    const result = validateOnboarding(input);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    setErrors([]);
    setBusy(true);
    const now = new Date().toISOString();
    const profile = {
      schemaVersion: 1 as const,
      profileId: randomId("profile"),
      ...result.value,
      createdAt: now,
      updatedAt: now,
    };
    try {
      await persist({ profile, progress: state.progress ?? buildInitialProgress(now), attempts: state.attempts, drafts: state.drafts });
      dispatch({ type: "SET_PROFILE", profile, now });
      router.push(state.profile ? "/dashboard" : "/diagnostik");
    } catch (err) {
      setStorageError(err instanceof Error ? err.message : "Gagal menyimpan profil.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} noValidate>
      <div className="field">
        <label htmlFor="username">Nama pengguna</label>
        <input className="input" id="username" name="username" type="text" required minLength={2} maxLength={40}  />
      </div>
      <div className="field">
        <label htmlFor="targetScore">Target nilai SKD (0–550)</label>
        <input className="input" id="targetScore" name="targetScore" type="number" min={0} max={550} step={1} required  />
      </div>
      <div className="field">
        <label htmlFor="targetMinistry">Target kementerian / instansi</label>
        <input className="input" id="targetMinistry" name="targetMinistry" type="text" required minLength={2} maxLength={120}  />
      </div>
      <div className="field">
        <label htmlFor="targetPosition">
          Target posisi/formasi (opsional — kosongkan bila belum ditentukan)
        </label>
        <input className="input" id="targetPosition" name="targetPosition" type="text" maxLength={120}  />
      </div>
      <ExamFields />
      {errors.map((error) => (
        <p key={error.field} role="alert" className="field-error">
          {FIELD_ERROR[error.field]}
        </p>
      ))}
      {storageError !== null && (
        <p role="alert" className="field-error">
          {storageError}
        </p>
      )}
      <button type="submit" className="btn btn--primary" disabled={busy}>
        {busy ? "Menyimpan…" : "Simpan profil dan mulai"}
      </button>
      <p className="hint">
        Profil tersimpan di perangkat ini ({state.hydrated ? "storage aktif" : "memuat storage…"}).
      </p>
    </form>
  );
}
