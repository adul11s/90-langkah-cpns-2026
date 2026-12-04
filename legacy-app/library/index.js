import { api, element, link } from "/assets/js/api.js";

export async function renderLibrary(container) {
  const [manifest, roadmap, reader] = await Promise.all([api.getManifest(), api.getRoadmap(), api.getReader()]);
  if (!manifest.lessons || !roadmap.days) throw new Error("Perpustakaan gagal dimuat");
  const search = element("input");
  search.type = "search";
  search.placeholder = "Cari topik atau nomor hari";
  const category = element("select");
  for (const label of ["Semua kategori", "TWK", "TIU", "TKP", "SKB"]) category.add(new Option(label));
  const saved = element("input");
  saved.type = "checkbox";
  const filters = element("div");
  filters.className = "filters";
  for (const [text, control] of [["Cari materi ", search], ["Kategori ", category], [" Bookmark saja ", saved]]) {
    const label = element("label", text);
    label.append(control);
    filters.append(label);
  }
  const list = element("ol");
  const result = element("p");
  result.setAttribute("role","status");
  const available = new Map(manifest.lessons.map(item => [item.day,item]));
  function refresh() {
    list.replaceChildren();
    const query = search.value.trim().toLocaleLowerCase("id");
    for (const day of roadmap.days) {
      const record = reader.days?.[day.day];
      const topic = [day.title,...day.topics,...day.competencies, "Hari " + day.day].join(" ").toLocaleLowerCase("id");
      if (!topic.includes(query) || (category.selectedIndex && !day.competencies.some(id=>id.toUpperCase().startsWith(category.value))) || (saved.checked && !record?.bookmark)) continue;
      const item = element("li");
      const label = "Hari " + day.day + " · " + day.title;
      item.append(available.has(day.day) ? link(label,"#hari-"+day.day) : element("span",label+" (direncanakan)"));
      if (record?.read) item.append(" · pernah dibuka");
      list.append(item);
    }
    result.textContent = list.childElementCount + " sesi cocok";
  }
  filters.addEventListener("input",refresh);
  refresh();
  container.append(filters,result,list,link("Rencana lanjutan setelah Hari 90","#pengaturan"));
}
