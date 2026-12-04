import { element } from "/assets/js/api.js";
import { button, download, field, printContent, request, select } from "../reviews/local.js";

const path = "/api/attendance";
const statuses = {
  HADIR: "Hadir", SEBAGIAN: "Sebagian", TARGET_TERCAPAI: "Target tercapai",
  TIDAK_BELAJAR: "Tidak belajar", LIBUR: "Libur", REMEDIAL: "Remedial",
};
const periods = [["daily", "Harian"], ["weekly", "Mingguan"], ["monthly", "Bulanan"],
  ["90-days", "90 hari"], ["custom", "Rentang sendiri"]];
const headings = ["Tanggal", "Hari belajar", "Masuk", "Keluar", "Durasi aktif", "Materi",
  "Soal", "Nilai", "Target", "Status", "Catatan"];
const clock = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

function duration(seconds) {
  return `${Math.floor(seconds / 3600)} jam ${Math.floor(seconds % 3600 / 60)} menit ${seconds % 60} detik`;
}

function cells(day) {
  return [day.date, day.dayNumbers.join(", "), day.checkIns.map(at => clock.format(new Date(at))).join(", "),
    day.checkOuts.map(at => clock.format(new Date(at))).join(", "), duration(day.activeSeconds),
    day.topics.join(", "), day.questionCount, day.scores.map(score =>
      `${score.examType ?? score.attemptId} ${score.earnedPoints}/${score.maximumPoints}`).join(", "),
    day.targetMinutes ?? "", statuses[day.status] ?? "—", day.notes.join(" · ")];
}

function reportContent(report) {
  const result = element("section");
  const { participant, totals } = report;
  result.append(element("h2", "Laporan absensi"), element("p",
    `${participant.name || "Nama peserta belum diisi"} · ${report.start} s.d. ${report.end} · ${report.timezone}`));
  const placement = [participant.targetInstitution, participant.targetPosition].filter(Boolean);
  if (placement.length) result.append(element("p", placement.join(" · ")));
  result.append(element("p", [
    `${totals.attendanceDays} hari hadir`, duration(totals.activeSeconds), `${totals.questionCount} soal`,
    `${totals.achievedDays} hari mencapai target`,
    totals.averagePercentage == null ? "Belum ada nilai" : `Rata-rata ${totals.averagePercentage}%`,
  ].join(" · ")));
  const table = element("table");
  const header = element("thead");
  const headingsRow = element("tr");
  for (const value of headings) {
    const heading = element("th", value);
    heading.scope = "col";
    headingsRow.append(heading);
  }
  header.append(headingsRow);
  const body = element("tbody");
  for (const day of report.days) {
    const row = element("tr");
    for (const value of cells(day)) row.append(element("td", value));
    body.append(row);
  }
  table.append(header, body);
  const signature = element("p", "Tanda tangan peserta ________________________");
  signature.className = "signature";
  result.append(table, signature);
  return result;
}

function reportCsv(report) {
  const quote = value => {
    const text = String(value);
    // Prevent spreadsheet formula execution from participant-supplied text.
    const safe = /^[\s]*[=+\-@]|^[\t\r\n]/.test(text) ? "'" + text : text;
    return '"' + safe.replaceAll('"', '""') + '"';
  };
  const meta = [
    ["Nama peserta", report.participant.name], ["Instansi", report.participant.targetInstitution],
    ["Jabatan", report.participant.targetPosition], ["Periode", report.start, report.end],
    ["Zona waktu", report.timezone], ["Hari hadir", report.totals.attendanceDays],
    ["Total durasi aktif (detik)", report.totals.activeSeconds], ["Total soal", report.totals.questionCount],
    ["Hari mencapai target", report.totals.achievedDays],
    ["Rata-rata (%)", report.totals.averagePercentage ?? ""],
  ];
  return "\uFEFF" + [...meta, [], headings, ...report.days.map(cells)]
    .map(row => row.map(quote).join(",")).join("\r\n");
}

export function mount(container) {
  let alive = true;
  let session;
  let idleSeconds;
  let lastActivity = Date.now();
  let busy = false;
  let timer;
  let reportRequest = 0;
  const status = element("p", "Memuat absensi…");
  status.setAttribute("role", "status");
  const sessionPanel = element("section");
  sessionPanel.className = "card";
  const reportPanel = element("section");
  reportPanel.className = "card";
  const output = element("div");
  output.style.overflowX = "auto";
  const period = select(periods);
  const anchor = element("input");
  const start = element("input");
  const end = element("input");
  anchor.type = start.type = end.type = "date";
  const anchorField = field("Tanggal acuan", anchor);
  const startField = field("Mulai", start);
  const endField = field("Sampai", end);

  async function refreshReport() {
    const revision = ++reportRequest;
    const params = new URLSearchParams({ period: period.value });
    if (period.value === "custom") {
      params.set("start", start.value);
      params.set("end", end.value);
    } else {
      params.set("date", anchor.value);
    }
    output.replaceChildren(element("p", "Memuat laporan…"));
    try {
      const report = await request(`${path}/report?${params}`);
      if (!alive || revision !== reportRequest) return;
      const content = reportContent(report);
      const filename = `absensi-${report.start}-${report.end}`;
      output.replaceChildren(
        button("Unduh JSON", () => download(`${filename}.json`, JSON.stringify(report, null, 2), "application/json")),
        " ", button("Unduh CSV", () => download(`${filename}.csv`, reportCsv(report), "text/csv;charset=utf-8")),
        " ", button("Cetak / simpan PDF", () => printContent(content, report.period !== "daily")),
        content,
      );
    } catch (error) {
      if (alive && revision === reportRequest) {
        output.replaceChildren(element("p", `Laporan gagal dimuat. ${error.message}`));
      }
    }
  }

  async function send(endpoint, payload, update, message) {
    if (busy || !alive) return;
    busy = true;
    try {
      const result = await request(endpoint, payload);
      if (!alive) return;
      update(result);
      status.textContent = message;
      refreshReport();
    } catch (error) {
      if (alive) status.textContent = `Absensi gagal diperbarui. ${error.message}`;
    } finally {
      busy = false;
    }
  }

  function transition(action, data = {}, message = "Sesi absensi diperbarui.") {
    return send(path, {
      sessionId: session?.sessionId ?? crypto.randomUUID(),
      eventId: crypto.randomUUID(), action, ...data,
    }, result => {
      session = result.state === "closed" ? null : result;
      lastActivity = Date.now();
      renderSession();
    }, message);
  }

  function renderSession() {
    sessionPanel.replaceChildren(element("h2", "Sesi belajar"));
    if (!session) {
      const day = element("input");
      day.type = "number";
      day.min = 1;
      day.max = 90;
      const topic = element("input");
      const note = element("input");
      topic.maxLength = note.maxLength = 2000;
      sessionPanel.append(field("Hari belajar", day), " ", field("Materi", topic), " ",
        field("Catatan", note), " ", button("Check-in", () => transition("check-in", {
          day: day.value ? Number(day.value) : null, topic: topic.value, note: note.value,
        })));
      return;
    }
    sessionPanel.append(element("p",
      `Masuk pukul ${clock.format(new Date(session.events[0].at))} WIB · ${session.state === "active" ? "Aktif" : "Dijeda"}`));
    if (session.state === "active") {
      sessionPanel.append(button("Jeda", () => transition("pause")));
    } else {
      if (session.events.at(-1).idleSeconds) {
        sessionPanel.append(element("p", "Sesi dijeda saat tidak ada aktivitas. Pilih Lanjutkan jika masih belajar."));
      }
      sessionPanel.append(button("Lanjutkan", () => transition("resume")));
    }
    sessionPanel.append(" ", button("Check-out", () => transition("check-out")));
  }

  function fieldsForPeriod() {
    const custom = period.value === "custom";
    anchorField.hidden = custom;
    startField.hidden = endField.hidden = !custom;
  }

  function activity() {
    if (session?.state !== "active" || Date.now() - lastActivity < idleSeconds * 1000) {
      lastActivity = Date.now();
    }
  }

  const interactionEvents = ["pointerdown", "keydown", "pointermove", "scroll"];
  const dailyStatus = select([["", "Otomatis"], ...Object.entries(statuses)]);
  const dailyNote = element("input");
  dailyNote.maxLength = 2000;
  const annotation = element("details");
  annotation.append(element("summary", "Ubah status atau catatan tanggal acuan"),
    field("Status", dailyStatus), " ", field("Catatan", dailyNote), " ",
    button("Simpan perubahan harian", () => send(`${path}/day`, {
      date: period.value === "custom" ? start.value : anchor.value, eventId: crypto.randomUUID(),
      status: dailyStatus.value || null, note: dailyNote.value,
    }, () => {}, "Perubahan harian dicatat.")));
  reportPanel.append(element("h2", "Rekap"), field("Periode", period), " ", anchorField, startField,
    endField, " ", button("Tampilkan laporan", refreshReport), annotation, output);
  period.addEventListener("change", fieldsForPeriod);
  fieldsForPeriod();
  // Quick Check-in / Logout + Daily Notes
  const quickGrid = element("div");
  quickGrid.className = "grid-2";

  const quickCard = element("section");
  quickCard.className = "card";
  quickCard.append(element("h2", "Absensi Cepat"));
  const liveClock = element("p", "");
  liveClock.style.fontWeight = "700";
  const checkinInfo = element("p", "");
  const totalInfo = element("p", "");

  const fmtTime = (d) => new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium", timeStyle: "medium", timeZone: "Asia/Jakarta"
  }).format(d);
  const todayKey = () => new Date().toLocaleDateString("sv-SE", { timeZone: "Asia/Jakarta" });

  function renderQuick() {
    liveClock.textContent = `🕒 ${fmtTime(new Date())}`;
    const startIso = localStorage.getItem("cpns_checkin_at");
    checkinInfo.textContent = startIso ? `Mulai (Check-in): ${fmtTime(new Date(startIso))}` : "Belum check-in hari ini.";
    const logs = JSON.parse(localStorage.getItem("cpns_study_logs") || "{}");
    const sec = logs[todayKey()] || 0;
    totalInfo.textContent = `Total belajar hari ini: ${duration(sec)}`;
  }

  const quickMsg = element("p", "");
  quickMsg.style.fontSize = "0.85rem";

  const btnStart = button("▶ Mulai Belajar (Check-in)", () => {
    localStorage.setItem("cpns_checkin_at", new Date().toISOString());
    quickMsg.textContent = "✅ Check-in berhasil dicatat!";
    renderQuick();
  });
  const btnLogout = button("⏹ Logout Belajar", () => {
    const startIso = localStorage.getItem("cpns_checkin_at");
    if (!startIso) {
      quickMsg.textContent = "⚠️ Klik 'Mulai Belajar' terlebih dahulu sebelum Logout.";
      return;
    }
    const diffSec = Math.max(1, Math.floor((Date.now() - new Date(startIso).getTime()) / 1000));
    const logs = JSON.parse(localStorage.getItem("cpns_study_logs") || "{}");
    logs[todayKey()] = (logs[todayKey()] || 0) + diffSec;
    localStorage.setItem("cpns_study_logs", JSON.stringify(logs));
    localStorage.removeItem("cpns_checkin_at");
    quickMsg.textContent = `✅ Logout berhasil! Durasi sesi: ${duration(diffSec)}.`;
    renderQuick();
  });
  const btnRow = element("div");
  btnRow.style.display = "flex";
  btnRow.style.gap = "10px";
  btnRow.style.flexWrap = "wrap";
  btnRow.append(btnStart, btnLogout);
  quickCard.append(liveClock, checkinInfo, totalInfo, btnRow, quickMsg);

  const notesCard = element("section");
  notesCard.className = "card";
  notesCard.append(element("h2", "Catatan Belajar Harian"));
  const noteInput = element("textarea");
  noteInput.rows = 3;
  noteInput.style.width = "100%";
  noteInput.style.marginBottom = "8px";
  noteInput.placeholder = "Tulis catatan belajar hari ini...";
  const noteSelect = element("select");
  noteSelect.style.marginLeft = "8px";
  const notePreview = element("p", "");

  function syncNotes() {
    const notes = JSON.parse(localStorage.getItem("cpns_daily_notes") || "{}");
    const keys = Object.keys(notes).sort().reverse();
    noteSelect.replaceChildren();
    if (!keys.length) {
      const opt = element("option", "Belum ada catatan");
      opt.value = "";
      noteSelect.append(opt);
      notePreview.textContent = "";
    } else {
      for (const k of keys) {
        const opt = element("option", k);
        opt.value = k;
        noteSelect.append(opt);
      }
      notePreview.textContent = notes[noteSelect.value] || "";
    }
  }

  noteSelect.addEventListener("change", () => {
    const notes = JSON.parse(localStorage.getItem("cpns_daily_notes") || "{}");
    notePreview.textContent = notes[noteSelect.value] || "";
  });

  const btnSaveNote = button("💾 Simpan Catatan Hari Ini", () => {
    const text = noteInput.value.trim();
    if (!text) return;
    const notes = JSON.parse(localStorage.getItem("cpns_daily_notes") || "{}");
    notes[todayKey()] = text;
    localStorage.setItem("cpns_daily_notes", JSON.stringify(notes));
    noteInput.value = "";
    syncNotes();
  });

  const readRow = element("div");
  readRow.style.marginTop = "12px";
  readRow.append(element("label", "Baca catatan tanggal:"), noteSelect, notePreview);
  notesCard.append(noteInput, btnSaveNote, readRow);

  renderQuick();
  syncNotes();
  const quickClockTimer = setInterval(() => {
    if (alive) liveClock.textContent = `🕒 ${fmtTime(new Date())}`;
  }, 1000);

  quickGrid.append(quickCard, notesCard);
  container.append(quickGrid, status, reportPanel);

  request(path).then(data => {
    if (!alive) return;
    session = data.session;
    idleSeconds = data.idleSeconds;
    anchor.value = start.value = end.value = data.today;
    status.textContent = "";
    renderSession();
    refreshReport();
    for (const event of interactionEvents) document.addEventListener(event, activity, { passive: true });
    timer = setInterval(() => {
      if (session?.state === "active" && Date.now() - lastActivity >= idleSeconds * 1000) {
        transition("pause", { idleSeconds: Math.floor((Date.now() - lastActivity) / 1000) },
          "Sesi dijeda karena tidak ada aktivitas.");
      }
    }, 1000);
  }).catch(error => {
    if (alive) status.textContent = `Absensi gagal dimuat. ${error.message}`;
  });

  return () => {
    alive = false;
    clearInterval(timer);
    clearInterval(quickClockTimer);
    for (const event of interactionEvents) document.removeEventListener(event, activity);
  };
}
