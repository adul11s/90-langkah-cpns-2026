"use client";

import { useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { useApp } from "@/state/AppProvider";
import ExamFields from "@/components/onboarding/ExamFields";
import { validateOnboarding } from "@/lib/validation";
import { buildBackup, downloadBackup, applyBackup, type BackupV1, type ImportReport } from "@/lib/export-import";
import { persistThenCommit } from "@/state/commit";

export default function SettingsView() {
  const router = useRouter();
  const { state, dispatch, persist, reset } = useApp();
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [report, setReport] = useState<ImportReport | null>(null);

  if (!state.hydrated) {
    return <p aria-live="polite">Memuat pengaturan…</p>;
  }
  if (state.profile === null) {
    return <p>Belum ada profil. <a href="/mulai">Buat profil</a></p>;
  }

  async function onProfileSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const form = new FormData(event.currentTarget);
    const result = validateOnboarding({
      username: String(form.get("username") ?? ""),
      targetScore: String(form.get("targetScore") ?? ""),
      targetMinistry: String(form.get("targetMinistry") ?? ""),
      targetPosition: String(form.get("targetPosition") ?? ""),
      formation: String(form.get("formation") ?? ""),
      skdDate: String(form.get("skdDate") ?? ""),
    });
    if (!result.ok) {
      setError("Periksa kembali field yang tidak valid.");
      return;
    }
    const now = new Date().toISOString();
    const changes = { targetPosition: undefined, skdDate: undefined, ...result.value };
    const profile = { ...state.profile!, ...changes, updatedAt: now };
    try {
      await persistThenCommit(
        { profile, progress: state.progress, attempts: state.attempts, drafts: state.drafts },
        persist,
        () => dispatch({ type: "UPDATE_PROFILE", profile: changes, now }),
      );
      setNotice("Profil tersimpan.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan profil.");
    }
  }

  function onExport() {
    setError(null);
    try {
      downloadBackup(
        buildBackup({ profile: state.profile, progress: state.progress, attempts: state.attempts, drafts: state.drafts }),
      );
      setNotice("Backup diunduh.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat backup.");
    }
  }

  async function onImportFile(event: ChangeEvent<HTMLInputElement>) {
    setError(null);
    setReport(null);
    setNotice(null);
    const file = event.target.files?.[0];
    if (file === undefined) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());
      const next = applyBackup(parsed as BackupV1, { profile: state.profile, progress: state.progress, attempts: state.attempts, drafts: state.drafts }, "merge");
      await persistThenCommit(
        next.state,
        persist,
        (committed) => dispatch({ type: "REPLACE_STATE", state: committed }),
      );
      setReport(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Backup tidak dapat dibaca.");
    } finally {
      event.target.value = "";
    }
  }

  async function onReset() {
    setError(null);
    try {
      await reset();
      dispatch({ type: "RESET" });
      router.push("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus data.");
    }
  }

  return (
    <div>
      <section aria-label="Profil">
        <h2>Edit profil</h2>
        <form onSubmit={onProfileSubmit}>
          <div className="field">
            <label htmlFor="username">Nama pengguna</label>
            <input className="input" id="username" name="username" defaultValue={state.profile.username} minLength={2} maxLength={40} required  />
          </div>
          <div className="field">
            <label htmlFor="targetScore">Target nilai</label>
            <input className="input" id="targetScore" name="targetScore" type="number" min={0} max={550} defaultValue={state.profile.targetScore} required  />
          </div>
          <div className="field">
            <label htmlFor="targetMinistry">Target kementerian</label>
            <input className="input" id="targetMinistry" name="targetMinistry" defaultValue={state.profile.targetMinistry} minLength={2} maxLength={120} required  />
          </div>
          <div className="field">
            <label htmlFor="targetPosition">Target posisi (opsional)</label>
            <input className="input" id="targetPosition" name="targetPosition" defaultValue={state.profile.targetPosition ?? ""} maxLength={120}  />
          </div>
          <ExamFields formation={state.profile.formation} skdDate={state.profile.skdDate} />
          <button type="submit" className="btn btn--primary">Simpan perubahan</button>
        </form>
      </section>

      <section aria-label="Backup">
        <h2>Backup &amp; pemulihan</h2>
        <p>
          Ekspor berisi profil, progres, draft, dan attempt Anda. Simpan file
          tersebut — menghapus storage browser menghapus progres tanpa backup.
        </p>
        <button type="button" className="btn btn--ghost" onClick={onExport}>
          Export backup JSON
        </button>
        <div className="field">
          <label htmlFor="import-file">Import backup JSON (merge idempotent)</label>
          <input className="input" id="import-file" type="file" accept="application/json" onChange={onImportFile}  />
        </div>
        {report !== null && (
          <p role="status">
            Import: {report.counts.add} ditambah, {report.counts.duplicate} duplikat diabaikan,{" "}
            {report.counts.conflict} konflik dipertahankan lama
            {report.counts.rejected > 0 && `, ${report.counts.rejected} ditolak`} —{" "}
            {report.rejected.join(", ")}
          </p>
        )}
      </section>

      <section aria-label="Reset data">
        <h2>Reset data lokal</h2>
        <p className="field-error">
          Menghapus seluruh profil, progres, draft, dan attempt di perangkat ini.
          Data yang terhapus tidak dapat dipulihkan tanpa backup.
        </p>
        {!confirmReset ? (
          <button type="button" className="btn btn--danger" onClick={() => setConfirmReset(true)}>
            Reset data…
          </button>
        ) : (
          <p className="cta-row">
            <button type="button" className="btn btn--danger" onClick={onReset}>
              Ya, hapus semua data lokal
            </button>
            <button type="button" className="btn btn--ghost" onClick={() => setConfirmReset(false)}>
              Batal
            </button>
          </p>
        )}
      </section>

      {notice !== null && <p role="status">{notice}</p>}
      {error !== null && (
        <p role="alert" className="field-error">
          {error}
        </p>
      )}
      <p>
        <a href="/dashboard">← Kembali ke dashboard</a>
      </p>
    </div>
  );
}
