import { element, link } from "/assets/js/api.js";
import { button, download, field, printContent, request, select } from "./local.js";

const decisions = {
  REPEAT_LESSON: "Ulang dasar",
  REMEDIAL_REQUIRED: "Remedial",
  PASS_WITH_REVIEW: "Lanjut dengan review",
  PASS: "Tingkat berikutnya",
  MORE_EVIDENCE: "Perlu lebih banyak soal",
};
const errorTypes = ["konsep", "hitung", "salah baca", "waktu", "pengetahuan", "logika", "ceroboh", "confidence"];
const states = [["PENDING", "Menunggu"], ["IN_PROGRESS", "Sedang dikerjakan"], ["DONE", "Selesai"]];
const path = "/api/review";

function section(title) {
  const node = element("section");
  node.className = "card";
  node.append(element("h2", title));
  return node;
}

function reviewText(record) {
  const lines = [
    `# Review ${record.reviewId}`,
    `Percobaan ${(record.attemptIds ?? [record.attemptId]).join(", ")} · ${record.createdAt}`,
    decisions[record.decision],
  ];
  for (const [key, title] of [
    ["scoreVerification", "Verifikasi skor"], ["findings", "Temuan"],
    ["competencyAnalysis", "Analisis kompetensi"], ["corrections", "Koreksi"],
    ["remediationPlan", "Rencana remedial"], ["nextLessonRecommendations", "Materi berikutnya"],
    ["sourceReferences", "Sumber"],
  ]) {
    if (!record[key] || (Array.isArray(record[key]) && !record[key].length)) continue;
    lines.push("", `## ${title}`, ...[record[key]].flat().map(item =>
      typeof item === "string" ? `- ${item}` :
        `- ${Object.entries(item ?? {}).map(([name, value]) =>
          `${name} — ${typeof value === "object" ? JSON.stringify(value) : value}`).join(" · ")}`));
  }
  return lines.join("\n");
}

function pendingSummary(item) {
  const labels = {
    UNAVAILABLE: "Data untuk hitung ulang belum lengkap",
    MATCH: "Skor cocok dengan konfigurasi tersimpan",
    MISMATCH: "Hasil hitung ulang berbeda",
  };
  const score = item.scoreVerification;
  return `${item.attemptId} — ${labels[score.status]}${score.status === "UNAVAILABLE" ? "" :
    ` (${score.historicalPoints} → ${score.recalculatedPoints}, ${score.configurationStatus})`}`;
}

function renderRecommendations(data, save) {
  const panel = section("Rekomendasi belajar");
  if (!data.length) panel.append(element("p", "Belum ada jawaban dengan bukti penguasaan."));
  for (const item of data) {
    const card = element("article");
    const reason = element("input");
    reason.value = item.override?.reason ?? "";
    reason.maxLength = 2000;
    const choice = select([["", "Otomatis"], ...Object.entries(decisions).filter(([id]) => id !== "MORE_EVIDENCE")]);
    choice.value = item.override?.decision ?? "";
    card.append(
      element("h3", `${item.competencyId} · ${item.examType}`),
      element("p", `${item.percentage}% dari ${item.sampleSize} soal berbeda · ${item.attemptCount} percobaan`),
      element("p", `${decisions[item.decision]} — ${item.explanation}`),
      element("p", `Jadwal pengulangan ${item.reviewDates.join(", ")}`),
      field("Pilihan rekomendasi", choice), " ", field("Alasan", reason), " ",
      button("Simpan pilihan", () => save("/override", {
        examType: item.examType, competencyId: item.competencyId,
        decision: choice.value || null, reason: reason.value,
      })),
    );
    panel.append(card);
  }
  return panel;
}

function renderNotebook(data, save) {
  const panel = section("Buku kesalahan");
  if (!data.length) panel.append(element("p", "Belum ada soal dengan poin di bawah maksimum."));
  const printable = element("section");
  printable.append(element("h1", "Buku kesalahan"));
  if (data.length) panel.append(button("Cetak buku kesalahan", () => printContent(printable)));
  for (const entry of data) {
    const answer = entry.answer;
    const card = element("details");
    const content = element("article");
    const heading = `${entry.questionId} · ${answer.topic ?? answer.competencyId ?? entry.attemptId}`;
    const option = id => answer.options?.find(item => item.id === id)?.text ?? id;
    card.append(element("summary", heading));
    content.append(
      element("p", answer.question ?? answer.questionText ?? entry.questionId),
      element("p", `Jawaban peserta: ${option(answer.selectedOptionId) ?? "Kosong"}`),
      element("p", answer.correctOptionId ?
        `Kunci: ${option(answer.correctOptionId)}` :
        `Poin: ${answer.earnedPoints}/${answer.maximumPoints}`),
      element("p", answer.explanation ?? "Pembahasan belum tersedia."),
      element("p", `Jadwal ${entry.reviewDates.join(", ")} · ${entry.repetitions.length} pengulangan dicatat`),
    );
    const label = select([["", "Belum diberi label"], ...errorTypes.map(type => [type, type])]);
    label.value = entry.errorType ?? "";
    const state = select(states);
    state.value = entry.status;
    const note = element("textarea");
    note.value = entry.note;
    note.maxLength = 2000;
    const update = repeated => save("/notebook", {
      eventId: crypto.randomUUID(), attemptId: entry.attemptId, questionId: entry.questionId,
      errorType: label.value || null, status: state.value, note: note.value, repeated,
    });
    card.append(content, field("Jenis kesalahan", label), " ", field("Status remedial", state),
      field("Catatan", note), button("Simpan catatan", () => update(false)), " ",
      button("Catat pengulangan", () => update(true)));
    panel.append(card);
    const page = element("article");
    page.append(element("h2", heading), content.cloneNode(true),
      element("p", `${entry.errorType ?? "Belum diberi label"} · ${states.find(([value]) => value === entry.status)[1]}`),
      element("p", entry.note));
    printable.append(page);
  }
  return panel;
}

function renderRemediation(data) {
  const panel = section("Latihan remedial");
  if (!data.length) panel.append(element("p", "Belum ada rekomendasi remedial berdasarkan hasil latihan."));
  for (const plan of data) {
    const card = element("article");
    card.append(element("h3", `${plan.competencyId} · ${plan.examType}`));
    for (const lesson of plan.lessons) {
      card.append(element("p"), link(`Ulangi materi Hari ${lesson.day} — ${lesson.title}`, `#hari-${lesson.day}`));
    }
    if (!plan.exercises.length) card.append(element("p", "Belum ada soal baru untuk kompetensi ini."));
    for (const question of plan.exercises) {
      const exercise = element("fieldset");
      const options = select([["", "Pilih jawaban"], ...question.options.map(item => [item.id, item.text])]);
      const feedback = element("p");
      feedback.setAttribute("role", "status");
      exercise.append(element("legend", question.question), field("Jawaban", options),
        button("Periksa jawaban", () => {
          if (!options.value) {
            feedback.textContent = "Pilih satu jawaban dulu.";
            return;
          }
          const result = question.optionScores ?
            `Poin ${question.optionScores[options.value]}/${Math.max(...Object.values(question.optionScores))}.` :
            options.value === question.correctOptionId ? "Benar." : `Kunci ${question.correctOptionId}.`;
          feedback.textContent = `${result} ${question.explanation}`;
        }), feedback);
      card.append(exercise);
    }
    panel.append(card);
  }
  return panel;
}

export function mount(container) {
  let alive = true;
  let busy = false;
  const status = element("p", "Memuat review…");
  status.setAttribute("role", "status");
  const view = element("div");
  container.append(status, view);

  async function refresh() {
    const data = await request(path);
    if (!alive) return;
    const panel = section("Review percobaan");
    const file = element("input");
    file.type = "file";
    file.accept = ".json,application/json";
    panel.append(field("File review JSON", file), " ", button("Impor review", () => {
      run(async () => {
        if (!file.files[0] || file.files[0].size > 1024 * 1024) {
          throw new Error("Pilih satu JSON berukuran maksimal 1 MiB.");
        }
        await request(path, JSON.parse(await file.files[0].text()));
        await refresh();
      });
    }));
    if (!data.reviews.length) panel.append(element("p", "Belum ada review yang tertaut."));
    if (data.pendingAttempts.length) {
      const list = element("ul");
      for (const item of data.pendingAttempts) list.append(element("li", pendingSummary(item)));
      panel.append(element("h3", "Menunggu review"), list);
    }
    for (const record of data.reviews) {
      const item = element("details");
      const text = reviewText(record);
      const content = element("div");
      for (const line of text.split("\n").filter(Boolean)) {
        content.append(element(line.startsWith("# ") ? "h1" : line.startsWith("## ") ? "h2" : "p",
          line.replace(/^#{1,2} |^- /, "")));
      }
      item.append(element("summary", `${record.reviewId} · ${decisions[record.decision]}`), content,
        button("Unduh Markdown", () => download(`${record.reviewId}.md`, text, "text/markdown;charset=utf-8")),
        " ", button("Cetak review", () => printContent(content)));
      panel.append(item);
    }
    view.replaceChildren(panel, renderRecommendations(data.recommendations, save),
      renderRemediation(data.remediation), renderNotebook(data.notebook, save));
  }

  async function run(work, message = "Review diperbarui.") {
    if (busy || !alive) return;
    busy = true;
    status.textContent = "Memproses…";
    try {
      await work();
      if (alive) status.textContent = message;
    } catch (error) {
      if (alive) status.textContent = `Review gagal diproses. ${error.message}`;
    } finally {
      busy = false;
    }
  }

  const save = (suffix, data) => run(async () => {
    await request(path + suffix, data);
    await refresh();
  });
  run(refresh, "");
  return () => { alive = false; };
}
