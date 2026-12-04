import { element } from "/assets/js/api.js";

export async function request(path, payload) {
  const options = { cache: "no-store" };
  if (payload !== undefined) {
    const { token } = await request("/api/storage/session");
    Object.assign(options, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-CPNS-Session": token },
      body: JSON.stringify(payload),
    });
  }
  const response = await fetch(path, options);
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || String(response.status));
  return result;
}

export function button(label, handler) {
  const node = element("button", label);
  node.type = "button";
  node.addEventListener("click", handler);
  return node;
}

export function field(label, input) {
  const node = element("label");
  node.append(element("span", label), " ", input);
  return node;
}

export function select(options) {
  const node = element("select");
  for (const [value, label] of options) {
    const option = element("option", label);
    option.value = value;
    node.append(option);
  }
  return node;
}

export function download(name, content, mime) {
  const url = URL.createObjectURL(new Blob([content], { type: mime }));
  const anchor = element("a");
  anchor.download = name;
  anchor.href = url;
  anchor.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function printContent(content, landscape = false) {
  const frame = element("iframe");
  frame.title = "Dokumen cetak";
  frame.style.cssText = "position:fixed;width:0;height:0;border:0";
  document.body.append(frame);
  const doc = frame.contentDocument;
  doc.documentElement.lang = "id";
  doc.title = "CPNS Learning Center";
  const styles = doc.createElement("style");
  styles.textContent = `
    @page { size: A4 ${landscape ? "landscape" : "portrait"}; margin: 12mm; }
    body { font: 10pt system-ui, sans-serif; color: #111; background: white; }
    table { border-collapse: collapse; width: 100%; }
    thead { display: table-header-group; }
    th, td { border: 1px solid #666; padding: 4px; vertical-align: top; overflow-wrap: anywhere; }
    tr, article { break-inside: avoid; }
    .signature { break-inside: avoid; margin-top: 2em; }
  `;
  doc.head.append(styles);
  doc.body.append(doc.importNode(content, true));
  frame.contentWindow.addEventListener("afterprint", () => frame.remove(), { once: true });
  frame.contentWindow.focus();
  frame.contentWindow.print();
}
