import { FORMATIONS, type FormationId } from "@/domain/threshold";
import { SKD_WINDOW } from "@/lib/official-2026";

/** Jenis kebutuhan dan tanggal SKD — dipakai onboarding dan pengaturan. */
export default function ExamFields({ formation, skdDate }: { formation?: FormationId; skdDate?: string }) {
  return (
    <>
      <div className="field">
        <label htmlFor="formation">Jenis kebutuhan yang dilamar</label>
        <select className="input" id="formation" name="formation" defaultValue={formation ?? "umum"}>
          {FORMATIONS.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </div>
      <div className="field">
        <label htmlFor="skdDate">Tanggal SKD (opsional, bila sudah tahu)</label>
        <input className="input" id="skdDate" name="skdDate" type="date" min={SKD_WINDOW.start} max={SKD_WINDOW.end} defaultValue={skdDate ?? ""} />
      </div>
    </>
  );
}
