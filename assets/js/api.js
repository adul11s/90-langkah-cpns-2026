async function getJson(path) {
  try {
    const response = await fetch(path, { headers: { Accept: "application/json" } });
    if (!response.headers.get("content-type")?.includes("application/json")) {
      return { error: "invalid_response" };
    }
    const payload = await response.json();
    if (!response.ok) return { error: payload?.error || "request_failed" };
    if (payload === null || typeof payload !== "object" || Array.isArray(payload)) {
      return { error: "invalid_response" };
    }
    return payload;
  } catch {
    return { error: "request_failed" };
  }
}

export const api = {
  analytics: () => getJson("/api/analytics/summary"),
  attendance: () => getJson("/api/attendance/report?period=90-days"),
  review: () => getJson("/api/review"),
  getReader: () => getJson("/api/reader"),
  async saveReader(payload) {
    const {token} = await getJson("/api/storage/session");
    const response = await fetch("/api/reader", {method:"POST",
      headers:{"Content-Type":"application/json","X-CPNS-Session":token}, body:JSON.stringify(payload)});
    if (!response.ok) throw new Error("Gagal menyimpan");
    return response.json();
  },
  getManifest: () => getJson("/curriculum/manifest.json"),
  getStatus: () => getJson("/api/status"),
  getProfile: () => getJson("/api/profile"),
  getLesson: (day) => Number.isInteger(day) && day >= 1 && day <= 90
    ? getJson(`/api/lesson/${day}`)
    : Promise.resolve({ error: "lesson_not_found" }),
  getRoadmap: () => getJson("/curriculum/roadmap.json"),
};

export function element(tag, text) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  return node;
}

export function link(text, href) {
  const node = element("a", text);
  node.href = href;
  return node;
}
