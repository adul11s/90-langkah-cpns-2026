import { element } from "/assets/js/api.js";

export const examLabels = {
  practice: "Latihan",
  daily: "Ulangan harian",
  diagnostic: "Diagnostik",
  "tryout-skd": "Tryout SKD",
  "tryout-skb": "Tryout SKB",
  unknown: "Jenis tidak tercatat",
};

const dateTime = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta",
});

export async function request(path, payload) {
  const options = { cache: "no-store", headers: { Accept: "application/json" } };
  if (payload !== undefined) {
    const session = await request("/api/storage/session");
    if (typeof session.token !== "string") throw new Error("Sesi lokal tidak tersedia.");
    options.method = "POST";
    options.headers["Content-Type"] = "application/json";
    options.headers["X-CPNS-Session"] = session.token;
    options.body = JSON.stringify(payload);
  }
  let response;
  try {
    response = await fetch(path, options);
  } catch {
    throw new Error("Server lokal tidak dapat dihubungi.");
  }
  if (!response.ok) {
    const messages = {
      400: "Format data atau rentang tanggal tidak valid.",
      409: "Data lokal berubah. Muat ulang atau buat preview baru.",
      413: "Ukuran backup melebihi batas server. Gunakan skrip backup lokal.",
    };
    throw new Error(messages[response.status] || "Data lokal tidak dapat diproses.");
  }
  if (!response.headers.get("content-type")?.includes("application/json")) {
    throw new Error("Respons server lokal tidak valid.");
  }
  return response.json();
}

export function table(headers, rows) {
  const grid = element("table");
  const head = grid.createTHead().insertRow();
  for (const label of headers) {
    const cell = element("th", label);
    cell.scope = "col";
    head.append(cell);
  }
  const body = grid.createTBody();
  for (const row of rows) {
    const line = body.insertRow();
    for (const value of row) line.append(element("td", value ?? "—"));
  }
  const wrapper = element("div");
  wrapper.className = "table-wrap";
  wrapper.append(grid);
  return wrapper;
}

export function attemptRows(attempts) {
  return attempts.map(attempt => [
    dateTime.format(new Date(attempt.completedAt)), attempt.attemptId, attempt.questionCount,
    attempt.totalPoints == null ? null : `${attempt.totalPoints}/${attempt.maximumPoints}`,
    attempt.scorePercent == null ? null : `${attempt.scorePercent}%`,
    attempt.durationSeconds == null ? null : `${attempt.durationSeconds} dtk`,
  ]);
}

export const attemptHeaders = ["Selesai (WIB)", "ID hasil", "Soal", "Poin", "Skor", "Durasi"];

function rates(title, data) {
  const fragment = document.createDocumentFragment();
  if (Object.keys(data).length) {
    fragment.append(element("h4", title), table(["Nama", "Sampel", "Poin", "Skor"], Object.entries(data)
      .map(([key, row]) => [key, row.sampleSize, `${row.earnedPoints}/${row.maximumPoints}`, `${row.scorePercent}%`])));
  }
  return fragment;
}

export function mount(container) {
  const view = element("section");
  const status = element("p", "Memuat hasil tersimpan…");
  status.setAttribute("role", "status");
  view.append(status);
  container.replaceChildren(view);
  request("/api/analytics/summary").then(report => {
    if (!report.attemptCount) {
      status.textContent = "Belum ada hasil tersimpan.";
      return;
    }
    status.textContent = `${report.attemptCount} hasil tersimpan · ${report.questionCount} soal`;
    for (const [kind, attempts] of Object.entries(report.trends)) {
      const section = element("section");
      section.className = "card";
      section.append(element("h2", examLabels[kind]), element("p",
        report.averageByExamType[kind] == null
          ? "Belum ada skor yang tercatat."
          : `Rata-rata skor ${report.averageByExamType[kind]}%`));
      const plotted = attempts.filter(attempt => attempt.scorePercent != null);
      if (plotted.length) {
        const bars = element("ol");
        bars.setAttribute("aria-label", "Tren skor berdasarkan urutan penyelesaian");
        for (const attempt of plotted) {
          const entry = element("li");
          const label = element("label", `${dateTime.format(new Date(attempt.completedAt))} · ${attempt.scorePercent}% `);
          const meter = element("meter");
          meter.max = 100;
          meter.value = attempt.scorePercent;
          label.append(meter);
          entry.append(label);
          bars.append(entry);
        }
        section.append(bars);
      }
      section.append(table(attemptHeaders, attemptRows(attempts)),
        rates("Kategori", report.categories[kind] || {}),
        rates("Kompetensi", report.competencies[kind] || {}));
      view.append(section);
    }
  }).catch(error => { status.textContent = error.message; });
}
