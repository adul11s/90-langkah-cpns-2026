import { element } from "/assets/js/api.js";
import { attemptHeaders, attemptRows, examLabels, request, table } from "../analytics/index.js";

const attendanceHeaders = [
  "Tanggal", "Hari belajar", "Masuk", "Keluar", "Durasi aktif", "Materi", "Soal", "Nilai", "Status", "Catatan",
];

const localTime = new Intl.DateTimeFormat("id-ID", { timeStyle: "short", timeZone: "Asia/Jakarta" });

function button(label, action) {
  const node = element("button", label);
  node.type = "button";
  node.addEventListener("click", action);
  return node;
}

function field(form, label, input) {
  const wrapper = element("label", `${label} `);
  wrapper.append(input);
  form.append(wrapper, " ");
}

function select(options) {
  const input = element("select");
  for (const [value, label] of options) {
    const option = element("option", label);
    option.value = value;
    input.append(option);
  }
  return input;
}

function download(filename, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const anchor = element("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function downloadJson(filename, value) {
  download(filename, JSON.stringify(value), "application/json;charset=utf-8");
}

function csv(headers, rows) {
  const cell = value => {
    let text = String(value ?? "");
    if (/^\s*[=+\-@]|^[\t\r\n]/u.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  return [headers, ...rows].map(row => row.map(cell).join(",")).join("\r\n") + "\r\n";
}

function duration(seconds) {
  return `${Math.floor(seconds / 60)} mnt ${seconds % 60} dtk`;
}

function attendanceRows(days) {
  const times = values => values.map(value => localTime.format(new Date(value))).join(", ");
  return days.filter(day => day.attended || day.status || day.notes.length || day.questionCount)
    .map(day => [
      day.date, day.dayNumbers.join(", "), times(day.checkIns), times(day.checkOuts),
      duration(day.activeSeconds), day.topics.join(", "), day.questionCount,
      day.scores.map(score =>
        `${examLabels[score.examType] || examLabels.unknown} ${score.earnedPoints}/${score.maximumPoints}`).join(", "),
      day.status, day.notes.join("; "),
    ]);
}

function reportPanel() {
  const section = element("section");
  const style = element("link");
  style.rel = "stylesheet";
  style.href = new URL("./print.css", import.meta.url);
  const controls = element("form");
  controls.className = "no-print";
  const reportType = select([["attendance", "Absensi"], ["attempts", "Hasil belajar"]]);
  const period = select([
    ["daily", "Harian"], ["weekly", "Mingguan"], ["monthly", "Bulanan"],
    ["90-days", "90 hari"], ["custom", "Rentang kustom"],
  ]);
  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Jakarta" }).format(new Date());
  const anchor = element("input");
  const start = element("input");
  const end = element("input");
  for (const input of [anchor, start, end]) {
    input.type = "date";
    input.value = today;
    input.required = true;
  }
  const dateField = element("span");
  const rangeFields = element("span");
  field(controls, "Laporan", reportType);
  field(controls, "Periode", period);
  field(dateField, "Tanggal acuan", anchor);
  field(rangeFields, "Dari", start);
  field(rangeFields, "Sampai", end);
  controls.append(dateField, rangeFields);
  const load = element("button", "Muat laporan");
  load.type = "submit";
  controls.append(load);
  const status = element("p");
  status.className = "no-print";
  status.setAttribute("role", "status");
  const output = element("article");
  let shown;
  const actions = element("div");
  actions.className = "no-print";
  actions.hidden = true;
  actions.append(
    button("Unduh JSON", () => downloadJson("laporan-cpns.json", shown.report)),
    " ", button("Unduh CSV", () => download("laporan-cpns.csv", csv(shown.headers, shown.rows), "text/csv;charset=utf-8")),
    " ", button("Cetak / simpan PDF", () => window.print()),
  );
  const updateFields = () => {
    const custom = period.value === "custom";
    rangeFields.hidden = !custom;
    dateField.hidden = custom;
    anchor.disabled = custom;
    start.disabled = !custom;
    end.disabled = !custom;
  };
  period.addEventListener("change", updateFields);
  updateFields();
  controls.addEventListener("submit", async event => {
    event.preventDefault();
    const query = new URLSearchParams({ period: period.value });
    if (period.value === "custom") {
      query.set("start", start.value);
      query.set("end", end.value);
    } else {
      query.set("date", anchor.value);
    }
    const type = reportType.value;
    actions.hidden = true;
    load.disabled = true;
    output.replaceChildren();
    status.textContent = "Memuat laporan…";
    try {
      const attendance = await request(`/api/attendance/report?${query}`);
      let report = attendance;
      let headers = attendanceHeaders;
      let rows = attendanceRows(attendance.days);
      if (type === "attempts") {
        const range = new URLSearchParams({ start: attendance.start, end: attendance.end });
        report = await request(`/api/analytics/summary?${range}`);
        headers = ["Jenis", ...attemptHeaders];
        rows = Object.entries(report.trends).flatMap(([kind, attempts]) =>
          attemptRows(attempts).map(row => [examLabels[kind], ...row]));
      }
      shown = { report, headers, rows };
      output.className = period.value === "daily" ? "report-portrait" : "report-landscape";
      output.append(element("h2", type === "attendance" ? "Laporan absensi" : "Laporan hasil belajar"),
        element("p", `${report.start} s.d. ${report.end} · Asia/Jakarta`));
      const participant = attendance.participant;
      for (const item of [participant.name, participant.targetInstitution, participant.targetPosition]) {
        if (item) output.append(element("p", item));
      }
      if (type === "attendance") {
        const totals = attendance.totals;
        output.append(element("p", `${totals.attendanceDays} hari hadir · ${duration(totals.activeSeconds)} aktif · ${totals.achievedDays} hari mencapai target · ${totals.questionCount} soal`));
      } else {
        for (const [kind, average] of Object.entries(report.averageByExamType)) {
          if (average != null) output.append(element("p", `Rata-rata ${examLabels[kind]} ${average}%`));
        }
      }
      output.append(rows.length ? table(headers, rows) : element("p", "Tidak ada data tersimpan pada periode ini."));
      const signature = element("p", "Tanda tangan peserta ____________________");
      signature.className = "report-signature";
      output.append(signature);
      actions.hidden = false;
      status.textContent = "";
    } catch (error) {
      status.textContent = error.message;
    } finally {
      load.disabled = false;
    }
  });
  section.append(style, controls, status, output, actions);
  return section;
}

function backupPanel() {
  const section = element("section");
  section.className = "card no-print";
  const input = element("input");
  input.type = "file";
  input.accept = ".json,application/json";
  const status = element("p");
  status.setAttribute("role", "status");
  const result = element("div");
  const confirm = element("input");
  confirm.type = "checkbox";
  const confirmation = element("label");
  confirmation.append(confirm, " Pulihkan record yang hilang sesuai preview.");
  confirmation.hidden = true;
  let pending;
  let previewId;
  let generation = 0;
  const restore = button("Pulihkan backup", async () => {
    restore.disabled = true;
    input.disabled = true;
    try {
      const data = await request("/api/backup/restore", { archive: pending, previewId, confirm: true });
      status.textContent = `${data.restored} record dipulihkan.` + (data.recoveryFile
        ? ` Salinan pemulihan tersimpan di data/local/backups/${data.recoveryFile}.` : "");
    } catch (error) {
      status.textContent = error.message;
    } finally {
      input.disabled = false;
      restore.hidden = true;
      confirmation.hidden = true;
      pending = undefined;
    }
  });
  restore.hidden = true;
  confirm.addEventListener("change", () => { restore.disabled = !confirm.checked; });
  input.addEventListener("change", async () => {
    const sequence = ++generation;
    const file = input.files[0];
    pending = undefined;
    confirm.checked = false;
    confirmation.hidden = true;
    restore.hidden = true;
    result.replaceChildren();
    status.textContent = "";
    if (!file) return;
    if (file.size > 32 * 1024 * 1024) {
      status.textContent = "Ukuran file melebihi 32 MiB.";
      return;
    }
    status.textContent = "Memeriksa konflik backup…";
    try {
      const archive = JSON.parse(await file.text());
      const preview = await request("/api/backup/preview", { archive });
      if (sequence !== generation) return;
      const { add, duplicate, conflict } = preview.counts;
      status.textContent = `${add} baru · ${duplicate} duplikat · ${conflict} konflik`;
      const conflicts = preview.entries.filter(entry => entry.status === "conflict");
      if (conflicts.length) result.append(table(["Jenis konflik", "ID"], conflicts.map(entry =>
        [entry.kind, entry.id])));
      if (add) {
        pending = archive;
        previewId = preview.previewId;
        confirmation.hidden = false;
        restore.disabled = true;
        restore.hidden = false;
      }
    } catch (error) {
      if (sequence === generation) status.textContent = error instanceof SyntaxError
        ? "File bukan JSON yang valid." : error.message;
    }
  });
  const exportButton = button("Unduh backup JSON", async () => {
    exportButton.disabled = true;
    try {
      const archive = await request("/api/backup/export");
      downloadJson("backup-cpns.json", archive);
    } catch (error) {
      status.textContent = error.message;
    } finally {
      exportButton.disabled = false;
    }
  });
  section.append(element("h2", "Backup lokal"),
    element("p", "File backup berisi data belajar pribadi. Simpan di tempat yang kamu percayai."),
    exportButton, " ");
  field(section, "Pilih backup untuk preview", input);
  section.append(status, result, confirmation, " ", restore);
  return section;
}

export function mount(container) {
  container.replaceChildren(reportPanel(), backupPanel());
}
