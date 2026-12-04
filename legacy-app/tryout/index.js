import { mount as mountExam } from "../practice/index.js";

export function mount(container) {
  const panel = document.createElement("div");
  const label = document.createElement("label");
  const mode = document.createElement("select");
  for (const [id, name] of [
    ["tryout-skd", "CAT SKD"], ["tryout-skb", "CAT SKB"],
    ["mini", "Tryout mini"], ["weekly", "Tryout mingguan"],
  ]) {
    const option = document.createElement("option");
    option.value = id;
    option.textContent = name;
    mode.append(option);
  }
  label.append("Jenis tryout ", mode);
  const dayLabel = document.createElement("label");
  const day = document.createElement("select");
  for (let number = 1; number <= 90; number += 1) {
    const option = document.createElement("option");
    option.value = String(number);
    option.textContent = String(number);
    day.append(option);
  }
  dayLabel.append("Hari belajar ", day);
  const stage = document.createElement("div");
  const controls = document.createElement("div");
  controls.className = "cpns-tryout-controls";
  controls.append(label, " ", dayLabel);
  panel.append(controls, stage);
  container.replaceChildren(panel);
  let cleanup;
  function show() {
    cleanup?.();
    cleanup = mountExam(stage, Number(day.value), mode.value);
  }
  mode.addEventListener("change", show);
  day.addEventListener("change", show);
  show();
  return () => cleanup?.();
}
