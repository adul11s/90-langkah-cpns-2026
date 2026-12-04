import { api, element, link } from "/assets/js/api.js";

const practiceModes = [
  ["guided", "terbimbing", "Latihan terbimbing"],
  ["independent", "mandiri", "Latihan mandiri"],
  ["diagnostic", "diagnostik", "Diagnostik awal"],
];

function inline(node, text) {
  const localLinks = new Map([
    ["examples.json", "#contoh"],
    ["practice.json", "#latihan"],
    ["metadata.json", "#kartu-ulang"],
  ]);
  const tokens = /\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)/g;
  let end = 0;
  for (const match of text.matchAll(tokens)) {
    const [token, bold, emphasis, code, label, destination] = match;
    node.append(text.slice(end, match.index));
    if (bold) node.append(element("strong", bold));
    else if (emphasis) node.append(element("em", emphasis));
    else if (code) node.append(element("code", code));
    else if (label) {
      const href = localLinks.get(destination) || (/^https:\/\//i.test(destination) ? destination : null);
      node.append(href ? link(label, href) : label);
    }
    end = match.index + token.length;
  }
  node.append(text.slice(end));
  return node;
}

function markdownTable(lines) {
  const table = element("table");
  const head = table.createTHead();
  const body = table.createTBody();
  const rows = [lines[0], ...lines.slice(2)];
  rows.forEach((line, index) => {
    const row = (index === 0 ? head : body).insertRow();
    for (const cell of line.trim().slice(1, -1).split("|")) {
      const column = element(index === 0 ? "th" : "td");
      if (index === 0) column.scope = "col";
      row.append(inline(column, cell.trim()));
    }
  });
  const wrapper = element("div");
  wrapper.className = "table-wrap";
  wrapper.append(table);
  return wrapper;
}

function renderMarkdown(article, markdown) {
  // The local Day 1 file uses headings, paragraphs, lists, tables and fenced text.
  const blocks = markdown.trim().split(/\r?\n\s*\r?\n/);
  for (const block of blocks) {
    const lines = block.split(/\r?\n/);
    if (block.startsWith("# ")) continue;
    if (block.startsWith("## ")) {
      article.append(inline(element("h3"), block.slice(3)));
    } else if (block.startsWith("```")) {
      const pre = element("pre");
      pre.append(element("code", lines.slice(1, -1).join("\n")));
      article.append(pre);
    } else if (block.startsWith("|") && lines.length >= 2) {
      article.append(markdownTable(lines));
    } else if (lines.every((line) => /^(?:- |\d+\. )/.test(line))) {
      const list = element(block.startsWith("- ") ? "ul" : "ol");
      for (const line of lines) {
        list.append(inline(element("li"), line.replace(/^(?:- |\d+\. )/, "")));
      }
      article.append(list);
    } else {
      article.append(inline(element("p"), lines.join(" ")));
    }
  }
}

function disclosure(label) {
  const details = element("details");
  details.append(element("summary", label));
  return details;
}

function questionOptions(options, scores) {
  const list = element("ul");
  for (const option of options) {
    const weight = scores ? ` (${scores[option.id]} poin)` : "";
    list.append(element("li", `${option.id}. ${option.text}${weight}`));
  }
  return list;
}

function workedExample(example) {
  const article = element("article");
  article.className = "card";
  article.append(
    element("h3", `${example.category} — ${example.topic}`),
    element("p", `${example.estimatedTimeSeconds} detik · Soal latihan`),
    element("p", example.question),
    questionOptions(example.options),
  );
  example.hints?.forEach((hint, index) => {
    const details = disclosure(`Petunjuk ${index + 1}`);
    details.append(element("p", hint));
    article.append(details);
  });

  const solution = disclosure("Lihat pembahasan");
  const steps = element("ol");
  for (const step of example.solutionSteps) steps.append(element("li", step));
  solution.append(steps);
  if (example.optionScores) solution.append(questionOptions(example.options, example.optionScores));
  else solution.append(element("p", `Jawaban: ${example.correctOptionId}`));
  solution.append(
    element("p", example.explanation),
    element("p", `Cara cepat: ${example.quickMethod}`),
    element("p", `Jebakan umum: ${example.commonTrap}`),
  );
  if (example.similarQuestionId) {
    solution.append(link("Buka soal sejenis", `#${example.similarQuestionId}`));
  }
  article.append(solution);
  return article;
}

function lessonSection(id, title) {
  const section = element("section");
  section.id = id;
  const heading = element("h2", title);
  heading.tabIndex = -1;
  section.append(heading);
  return section;
}

function practiceSection(mode, id, label, questions) {
  const section = lessonSection(id, label);
  const details = disclosure(`Buka ${questions.length} soal`);
  const list = element("ol");
  for (const question of questions) {
    const item = element("li");
    item.id = question.id;
    item.tabIndex = -1;
    item.append(element("p", question.question), questionOptions(question.options));
    if (mode === "guided") {
      question.hints.forEach((hint, index) => {
        const help = disclosure(`Petunjuk ${index + 1}`);
        help.append(element("p", hint));
        item.append(help);
      });
    }
    list.append(item);
  }
  details.append(list);
  section.append(details);
  return section;
}

export async function renderDayOne(container, day = 1) {
  const lesson = await api.getLesson(day);
  if (lesson.error) {
    container.append(element("p", "Materi hari ini tidak dapat dimuat."), link("Kembali ke perpustakaan", "#perpustakaan"));
    return;
  }
  const { metadata, examples, practice } = lesson;
  container.append(
    element("h2", metadata.title),
    element("p", `${metadata.durationMinutes} menit · ${metadata.status}`),
  );
  const contents = element("nav");
  contents.setAttribute("aria-label", "Daftar isi hari " + day);
  const list = element("ul");
  const sections = [
    ["materi", "Materi"],
    ["contoh", "Contoh soal"],
    ["kartu-ulang", "Kartu ulang"],
    ["latihan", "Latihan"],
  ];
  for (const [id, title] of sections) {
    const item = element("li");
    item.append(link(title, `#${id}`));
    list.append(item);
  }
  contents.append(list);
  const print = element("button", "Cetak Hari " + day);
  print.type = "button";
  print.className = "no-print";
  print.addEventListener("click", () => window.print());
  container.append(contents, print);

  const material = lessonSection("materi", "Materi");
  material.className = "reader";
  renderMarkdown(material, lesson.lesson);
  const worked = lessonSection("contoh", "Contoh soal dan cara pengerjaan");
  for (const example of examples) worked.append(workedExample(example));
  const flashcards = lessonSection("kartu-ulang", "Kartu ulang");
  for (const card of metadata.flashcards) {
    const details = disclosure(card.prompt);
    details.append(element("p", card.answer));
    flashcards.append(details);
  }

  const exercises = lessonSection("latihan", "Latihan");
  const modes = element("ul");
  for (const [mode, , label] of practiceModes) {
    if (!practice[mode].length) continue;
    const item = element("li");
    item.append(link(day > 1 && mode === "diagnostic" ? "Evaluasi harian" : label, "#latih-" + day + "-" + mode));
    modes.append(item);
  }
  exercises.append(modes);
  container.append(material, worked, flashcards, exercises);
  for (const [mode, id, label] of practiceModes) {
    if (mode === "guided") container.append(practiceSection(mode, id, label, practice[mode]));
  }
  for (const anchor of container.querySelectorAll('a[href^="#"]')) {
    const hash = anchor.getAttribute("href").slice(1);
    if (!hash.startsWith("latih-")) anchor.href = "#hari-" + day + "/" + hash;
  }
  const state = await api.saveReader({day, read:true}).catch(()=>({}));
  const record = state.days?.[day] || {};
  const settings = element("section");
  const note = element("textarea");
  note.value = record.note || "";
  note.maxLength = 2000;
  const bookmarked = element("input");
  bookmarked.type = "checkbox";
  bookmarked.checked = !!record.bookmark;
  const size = element("select");
  for (const n of [90,100,115,130,150]) size.add(new Option(n+"%",String(n)));
  size.value = String(state.textSize || 100);
  material.style.fontSize = size.value + "%";
  size.onchange = ()=>{material.style.fontSize = size.value + "%";};
  for (const [label, control] of [["Ukuran teks ",size],[" Bookmark ",bookmarked],["Catatan pribadi ",note]]) {
    const field = element("label",label);
    field.append(control);
    settings.append(field);
  }
  const save = element("button","Simpan catatan dan preferensi");
  const message = element("span");
  message.setAttribute("role","status");
  save.onclick = async ()=>{
    try {
      await api.saveReader({day,note:note.value,bookmark:bookmarked.checked,textSize:Number(size.value)});
      message.textContent = "Tersimpan.";
    } catch { message.textContent = "Belum tersimpan. Coba lagi."; }
  };
  settings.append(save,message);
  container.prepend(settings);
}
