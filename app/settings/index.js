import {api, element, link} from "/assets/js/api.js";

export async function mount(container) {
  const [status, roadmap] = await Promise.all([api.getStatus(), api.getRoadmap()]);
  const form = element("form");
  form.className = "card";
  const day = element("input");
  day.type = "number";
  day.min = "1";
  day.max = "90";
  day.required = true;
  day.value = status.progress?.day || 1;
  const label = element("label","Hari belajar aktif ");
  label.append(day);
  const save = element("button","Simpan hari aktif");
  const feedback = element("p");
  feedback.setAttribute("role","status");
  form.append(label,save,feedback);
  form.onsubmit = async event => {
    event.preventDefault();
    try {
      const response = await fetch("/api/planner", {method:"POST",headers:{
        "Content-Type":"application/json","X-CPNS-Session":(await (await fetch("/api/storage/session")).json()).token
      },body:JSON.stringify({day:Number(day.value)})});
      if (!response.ok) throw new Error();
      feedback.textContent = "Hari belajar tersimpan.";
    } catch { feedback.textContent = "Hari belajar belum tersimpan."; }
  };
  container.append(form);
  const plan = element("section");
  plan.append(element("h2","Sesudah Hari 90"));
  for (const activity of roadmap.extensionPlan?.weeklyCycle || []) plan.append(element("p",activity));
  container.append(plan);
  const refs = await (await fetch("/references/source-index.json")).json();
  const sources = element("section");
  sources.append(element("h2","Referensi belajar"));
  for (const source of refs.sources) {
    const entry = element("p");
    entry.append(source.url ? link(source.title,source.url) : source.title,
      " · "+source.locator+" · "+source.status);
    sources.append(entry);
  }
  container.append(sources);
}
