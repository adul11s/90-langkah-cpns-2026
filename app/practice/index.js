const titles = {
  guided: "Latihan terbimbing",
  independent: "Latihan mandiri",
  diagnostic: "Diagnostik",
  daily: "Ulangan harian",
  mini: "Tryout mini",
  weekly: "Tryout mingguan",
  "tryout-skd": "CAT SKD",
  "tryout-skb": "CAT SKB",
};

function element(tag, text, ...children) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  node.append(...children);
  return node;
}

function button(label, handler) {
  const node = element("button", label);
  node.type = "button";
  node.addEventListener("click", handler);
  return node;
}

function download(name, body, mime) {
  const url = URL.createObjectURL(new Blob([body], { type: mime }));
  const anchor = element("a");
  anchor.href = url;
  anchor.download = name;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function explanation(answer) {
  const key = answer.correctOptionId ?? answer.bestOptionId;
  const correct = answer.options.find(option => option.id === key);
  const details = element("div");
  if (correct) details.append(element("p", `Jawaban terbaik: ${correct.text}`));
  details.append(element("p", answer.explanation));
  if (answer.optionScores) {
    const weights = element("ul");
    for (const option of answer.options) {
      const note = answer.optionExplanations?.[option.id];
      weights.append(element("li", `${option.text} — ${answer.optionScores[option.id]} poin${note ? ` · ${note}` : ""}`));
    }
    details.append(weights);
  }
  if (answer.solutionSteps?.length) {
    details.append(element("ol", "", ...answer.solutionSteps.map(step => element("li", step))));
  }
  return details;
}

export function mount(container, day = 1, mode = "daily") {
  const route = `/api/exam/${day}/${mode}`;
  const controller = new AbortController();
  const heading = element("h2", `${mode === "diagnostic" && day > 1 ? "Evaluasi harian" : titles[mode] ?? titles.daily} · Hari ${day}`);
  const body = element("div");
  const status = element("p", "Memuat paket soal…");
  status.setAttribute("role", "status");
  const panel = element("section", "", heading, body, status);
  panel.className = "cpns-exam";
  const printStyle = element("style", `
    @page { size: A4 portrait; margin: 15mm; }
    @media print {
      body:has(.cpns-exam-result) header,
      body:has(.cpns-exam-result) nav,
      .cpns-tryout-controls,
      .cpns-exam-result button, .cpns-exam [role=status] { display: none !important; }
      .cpns-exam-result details { break-inside: avoid; }
    }
  `);
  container.replaceChildren(panel);
  let state;
  let busy = false;
  let pending;
  let questionClock = performance.now();
  let cutoff;
  let timer;
  let lastAutosave = questionClock;
  let feedback;
  let timeoutRetryAt = 0;

  function currentTime() {
    const draft = state.draft;
    const id = draft.currentQuestionId;
    return (draft.answers[id]?.timeSpentSeconds ?? 0)
      + Math.floor((performance.now() - questionClock) / 1000);
  }

  function apply(data, redraw) {
    const previousId = state?.draft?.attemptId;
    state = data;
    const estimate = data.draft?.deadlineAt
      ? performance.now() + Date.parse(data.draft.deadlineAt) - Date.parse(data.draft.serverNow)
      : null;
    cutoff = estimate !== null && cutoff != null && previousId === data.draft.attemptId
      ? Math.min(cutoff, estimate) : estimate;
    questionClock = performance.now();
    lastAutosave = questionClock;
    if (data.feedback) feedback = data.feedback;
    if (redraw || data.result) render();
  }

  async function request(action, payload, redraw = true) {
    if (busy || controller.signal.aborted) return false;
    busy = true;
    panel.setAttribute("aria-busy", "true");
    const controls = [...body.querySelectorAll("button, input, select, textarea")];
    if (redraw || action !== "save") {
      for (const control of controls) control.disabled = true;
    }
    status.replaceChildren(document.createTextNode(action ? "Menyimpan…" : "Memuat…"));
    try {
      const options = { signal: controller.signal, cache: "no-store" };
      if (action) {
        const session = await fetch("/api/storage/session", options);
        if (!session.ok) throw new Error("Sesi server lokal belum tersedia.");
        const { token } = await session.json();
        Object.assign(options, {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-CPNS-Session": token },
          body: JSON.stringify(payload),
        });
      }
      const response = await fetch(action ? `${route}/${action}` : route, options);
      const data = await response.json();
      if (response.status === 409) {
        status.textContent = "Sesi berubah di tab lain. Muat ulang status untuk melanjutkan.";
        status.append(" ", button("Muat status", () => request()));
        pending = null;
        timeoutRetryAt = performance.now() + 5000;
        return false;
      }
      if (!response.ok || data.error) throw new Error("Server lokal gagal memproses permintaan.");
      pending = null;
      apply(data, redraw);
      status.textContent = data.result ? "Hasil tersimpan di folder ekspor."
        : action && data.draft ? "Draft tersimpan." : "";
      return true;
    } catch {
      if (controller.signal.aborted) return false;
      pending = { action, payload, redraw };
      status.textContent = action
        ? "Penyimpanan belum dikonfirmasi. Coba lagi saat server lokal aktif."
        : "Paket soal belum bisa dimuat. Cek server lokal.";
      status.append(" ", button("Coba lagi", () => request(action, payload, redraw)));
      if (state?.draft && action) {
        status.append(" ", button("Unduh draft JSON", () => download(
          `DRAFT-${state.draft.attemptId}.json`,
          JSON.stringify({ day, mode, draft: state.draft, pending: { action, payload } }, null, 2),
          "application/json",
        )));
      }
      return false;
    } finally {
      busy = false;
      panel.removeAttribute("aria-busy");
      for (const control of controls) control.disabled = Boolean(pending?.action);
    }
  }

  function save(changes = {}, action = "save", redraw = true) {
    const draft = state.draft;
    return request(action, {
      attemptId: draft.attemptId, revision: draft.revision, questionId: draft.currentQuestionId,
      timeSpentSeconds: currentTime(),
      userReasoning: body.querySelector("[data-exam-reasoning]")?.value ?? "",
      ...changes,
    }, redraw);
  }

  async function submit(timedOut = false) {
    const draft = state.draft;
    if (!timedOut && !window.confirm("Kumpulkan jawaban sekarang?")) return;
    if (!timedOut && !await save({}, "save", false)) return;
    if (state.draft) {
      timeoutRetryAt = performance.now() + 5000;
      await request("submit", { attemptId: draft.attemptId });
    }
  }

  function renderResult() {
    const result = state.result;
    const summary = result.summary;
    const report = element("section", "",
      printStyle,
      element("h3", `Skor ${summary.totalPoints} / ${summary.maximumPoints}`),
      element("p", `Objektif: ${summary.objective.correct} benar, ${summary.objective.wrong} salah, ${summary.objective.blank} kosong · Poin TKP: ${summary.tkpPoints}`),
      element("p", `Konfigurasi ${result.scoringConfigSnapshot.status} · Ambang ${summary.thresholdStatus}`),
      element("p", result.submissionReason === "timeout" ? "Dikumpulkan saat waktu habis." : "Jawaban dikumpulkan."),
    );
    report.className = "cpns-exam-result";
    for (const [category, score] of Object.entries(result.categoryScores)) {
      report.append(element("p", `${category} · ${score.earnedPoints} / ${score.maximumPoints} · ${score.thresholdStatus}`));
    }
    const formats = { json: "application/json", markdown: "text/markdown", csv: "text/csv" };
    for (const [format, mime] of Object.entries(formats)) {
      report.append(button(`Unduh ${format === "markdown" ? "Markdown" : format.toUpperCase()}`, () => {
        download(state.exports[format].split("/").pop(), format === "json"
          ? JSON.stringify(result, null, 2) : state.downloads[format], mime);
      }), " ");
    }
    report.append(button("Cetak A4", () => {
      const closed = [...report.querySelectorAll("details:not([open])")];
      for (const item of closed) item.open = true;
      window.print();
      for (const item of closed) item.open = false;
    }), " ", button("Mulai percobaan baru", () => request("start", {})));
    result.answers.forEach((answer, index) => {
      const picked = answer.options.find(option => option.id === answer.selectedOptionId);
      report.append(element("details", "",
        element("summary", `Soal ${index + 1} · ${answer.earnedPoints} / ${answer.maximumPoints} poin`),
        element("p", answer.question),
        element("p", picked ? `Pilihan: ${picked.text}` : "Jawaban kosong."),
        explanation(answer),
      ));
    });
    body.append(report);
  }

  function renderDraft() {
    const draft = state.draft;
    const questions = draft.questions;
    const index = questions.findIndex(item => item.id === draft.currentQuestionId);
    const question = questions[index];
    const answer = draft.answers[question.id] ?? {};
    timer = element("p");
    timer.setAttribute("role", "timer");
    body.append(timer);
    updateTimer();
    const navigation = element("div");
    navigation.setAttribute("aria-label", "Navigasi soal");
    for (const [number, item] of questions.entries()) {
      const saved = draft.answers[item.id];
      const jump = button(`${number + 1}${saved?.flagged ? " ?" : saved?.selectedOptionId ? " ✓" : ""}`,
        () => { feedback = null; save({ currentQuestionId: item.id }); });
      jump.setAttribute("aria-label", `Soal ${number + 1}${saved?.selectedOptionId ? ", dijawab" : ", kosong"}${saved?.flagged ? ", ragu" : ""}`);
      if (number === index) jump.setAttribute("aria-current", "step");
      navigation.append(jump, " ");
    }
    body.append(navigation, element("h3", `Soal ${index + 1} dari ${questions.length} · ${question.category}`));
    const choices = element("fieldset", "", element("legend", question.question));
    for (const option of question.options) {
      const radio = element("input");
      radio.type = "radio";
      radio.name = `exam-${draft.attemptId}`;
      radio.checked = answer.selectedOptionId === option.id;
      radio.addEventListener("change", () => {
        feedback = null;
        save({ selectedOptionId: option.id });
      });
      choices.append(element("div", "", element("label", "", radio, ` ${option.text}`)));
    }
    body.append(choices,
      button("Kosongkan jawaban", () => { feedback = null; save({ selectedOptionId: null }); }), " ",
      button(answer.flagged ? "Hapus tanda ragu" : "Tandai ragu", () => save({ flagged: !answer.flagged })), " ",
    );
    if (index > 0) body.append(button("Sebelumnya", () => {
      feedback = null;
      save({ currentQuestionId: questions[index - 1].id });
    }), " ");
    if (index + 1 < questions.length) body.append(button("Berikutnya", () => {
      feedback = null;
      save({ currentQuestionId: questions[index + 1].id });
    }), " ");
    if (mode === "guided") {
      if (question.hints?.length) {
        body.append(element("details", "", element("summary", "Petunjuk"),
          element("ol", "", ...question.hints.map(hint => element("li", hint)))));
      }
      if (answer.selectedOptionId) body.append(button("Periksa jawaban", () => save({}, "feedback")), " ");
      if (feedback?.id === question.id) body.append(
        element("p", `Poin ${feedback.earnedPoints} / ${feedback.maximumPoints}`),
        explanation(feedback),
      );
    }
    const notes = element("details", "", element("summary", "Catatan jawaban (opsional)"));
    const confidence = element("select");
    for (const value of ["", "1", "2", "3", "4", "5"]) {
      const option = element("option", value || "Belum diisi");
      option.value = value;
      confidence.append(option);
    }
    confidence.value = answer.confidence ?? "";
    const reasoning = element("textarea");
    reasoning.maxLength = 1000;
    reasoning.value = answer.userReasoning ?? "";
    notes.append(element("label", "", "Keyakinan (1–5) ", confidence), " ",
      element("label", "", "Alasan jawaban ", reasoning));
    body.append(notes, button("Kumpulkan jawaban", () => submit()));

    confidence.addEventListener("change", () => save({
      confidence: confidence.value ? Number(confidence.value) : null,
    }, "save", false));
    reasoning.addEventListener("input", () => { lastAutosave = performance.now() - 4000; });
    reasoning.setAttribute("data-exam-reasoning", "");
  }

  function render() {
    timer = null;
    body.replaceChildren();
    if (state.contentStatus === "DRAFT") body.append(element("p", "Materi berstatus DRAFT."));
    if (state.result) renderResult();
    else if (state.draft) renderDraft();
    else if (state.available) body.append(button("Mulai", () => request("start", {})));
    else body.append(element("p", state.reason));
  }

  function updateTimer() {
    if (!timer) return;
    const now = performance.now();
    if (cutoff === null) {
      timer.textContent = "Latihan tanpa batas waktu";
      return;
    }
    const remaining = Math.max(0, Math.ceil((cutoff - now) / 1000));
    timer.textContent = `Sisa waktu ${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`;
  }

  const ticker = setInterval(() => {
    if (!state?.draft) return;
    updateTimer();
    const now = performance.now();
    if (busy) return;
    if (cutoff !== null && now >= cutoff) {
      if (now >= timeoutRetryAt) void submit(true);
    } else if (!pending && !document.hidden && now - lastAutosave >= 5000) {
      lastAutosave = now;
      void save({}, "save", false);
    }
  }, 250);

  void request();
  return () => {
    clearInterval(ticker);
    controller.abort();
  };
}
