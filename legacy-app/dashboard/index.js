import { api, element, link } from "/assets/js/api.js";

function statCard(label, value, sub) {
  const c = element("section");
  c.className = "card";
  c.append(element("div", label, "stat-label"));
  c.append(element("div", value, "stat-value"));
  c.append(element("div", sub, "stat-sub"));
  return c;
}

export async function renderDashboard(container) {
  const [status, profile, analytics, attendance, review, roadmap] = await Promise.all([
    api.getStatus(), api.getProfile(), api.analytics(), api.attendance(), api.review(), api.getRoadmap()
  ]);

  const day = status.progress?.day || 1;
  const days = attendance.days || [];
  const today = days.at(-1) || { activeSeconds: 0, targetMinutes: 120, attended: false };
  let streak = 0;
  let i = days.length - (today.attended ? 1 : 2);
  while (i >= 0 && days[i--]?.attended) streak++;

  const skdDate = new Date("2027-02-02T00:00:00+07:00");
  const diffDays = Math.max(0, Math.ceil((skdDate - new Date()) / 86400000));

  // Row 1: 4 Stat Cards
  const row1 = element("div");
  row1.className = "grid-4";
  row1.append(
    statCard("Hari Aktif", `Hari ${day} / 90`, `Target hari ini: ${today.targetMinutes || 120} menit`),
    statCard("Countdown SKD", `${diffDays} Hari`, "Estimasi 2–21 Feb 2027 (UNVERIFIED)"),
    statCard("Streak Belajar", `🔥 ${streak} Hari`, "Catat absensi harian untuk menjaga streak"),
    statCard("Target Skor SKD", "500+", "TWK 130 · TIU 160 · TKP 210")
  );

  // Row 2: Progress Target + Kesiapan Hari Ini
  const row2 = element("div");
  row2.className = "grid-2";

  const progCard = element("section");
  progCard.className = "card";
  progCard.append(element("h2", "Progres Target Kompetitif"));
  const attempts = analytics.attemptCount ?? 0;
  const qCount = analytics.questionCount ?? 0;
  progCard.append(element("p", `${attempts} sesi latihan tersimpan · ${qCount} soal`));

  const barGroup = element("div");
  barGroup.className = "bar-group";
  const avgMap = analytics.averageByExamType || {};
  const cats = Object.keys(avgMap).length ? Object.entries(avgMap) : [["TWK", 0], ["TIU", 0], ["TKP", 0], ["SKB", 0]];
  for (const [mode, pct] of cats) {
    const val = pct ?? 0;
    const item = element("div");
    const head = element("div");
    head.className = "bar-item-head";
    head.append(element("span", mode), element("span", `${val}%`));
    const track = element("div");
    track.className = "bar-track";
    const fill = element("div");
    fill.className = "bar-fill";
    fill.style.width = `${Math.min(100, Math.max(0, val))}%`;
    track.append(fill);
    item.append(head, track);
    barGroup.append(item);
  }
  progCard.append(barGroup);
  if (review.pendingAttempts?.length) {
    progCard.append(element("p", ""), link(`${review.pendingAttempts.length} hasil menunggu review →`, "#review"));
  }

  const readyCard = element("section");
  readyCard.className = "card";
  readyCard.append(element("h2", "Kesiapan Hari Ini"));
  const minsDone = Math.floor((today.activeSeconds || 0) / 60);
  const minsTarget = today.targetMinutes || 120;
  const pctToday = Math.min(100, Math.round((minsDone / minsTarget) * 100));
  const offset = 226 * (1 - pctToday / 100);

  const ringWrap = element("div");
  ringWrap.className = "ring-wrap";
  ringWrap.innerHTML = `
    <svg class="progress-ring" viewBox="0 0 88 88">
      <circle class="ring-bg" cx="44" cy="44" r="36"></circle>
      <circle class="ring-fg" cx="44" cy="44" r="36" style="stroke-dashoffset:${offset}"></circle>
    </svg>
    <div>
      <div style="font-size:1.45rem;font-weight:800;">${pctToday}%</div>
      <div class="stat-sub">${minsDone} dari ${minsTarget} menit hari ini</div>
    </div>`;
  readyCard.append(ringWrap);

  const current = roadmap.days?.find(entry => entry.day === day);
  if (current) {
    readyCard.append(element("p", `Materi: ${current.title}`));
  }
  const actions = element("div");
  actions.style.display = "flex";
  actions.style.gap = "10px";
  const start = link(`▶ Buka Materi Hari ${day}`, `#hari-${day}`);
  start.className = "button-link";
  const absen = link("✓ Absen", "#absensi");
  absen.className = "icon-btn";
  actions.append(start, absen);
  readyCard.append(actions);

  row2.append(progCard, readyCard);
  container.append(row1, row2);
}
