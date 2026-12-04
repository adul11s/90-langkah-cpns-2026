/**
 * Jembatan persistence mode lokal (filesystem).
 *
 * Kontrak wajib dari migration.md:
 * - Saat NEXT_PUBLIC_CPNS_PERSISTENCE_MODE = "browser" (deployment web/Vercel),
 *   route ini HARUS menolak (404) — tidak pernah fallback diam-diam ke filesystem,
 *   dan modul filesystem tidak pernah diimpor.
 * - Hanya aktif saat mode "filesystem" (menjalankan aplikasi di laptop pengguna).
 *
 * GET  → { sections: {profile, progress, reader}, attempts: {id: data}, drafts: {examId: data} }
 * POST → { kind: "profile"|"progress"|"reader"|"attempt"|"exam-draft", id?, data }
 * DELETE → { kind: "attempt"|"exam-draft", id? } — id kosong mengosongkan koleksi (reset).
 *        Attempt immutable: ID sama tidak ditimpa (respons { stored: false }).
 */

type Storage = typeof import("@/server/file-storage");

function getMode(): "browser" | "filesystem" {
  const raw = process.env.NEXT_PUBLIC_CPNS_PERSISTENCE_MODE;
  if (raw === "filesystem") return "filesystem";
  // Default aman: browser. Tanpa env var, tidak ada write ke repo.
  return "browser";
}

async function getStorage(): Promise<Storage> {
  if (getMode() !== "filesystem") {
    // Guard utama: mode browser tidak pernah menyentuh modul filesystem.
    throw new Error("FileStorage tidak aktif pada mode browser.");
  }
  return import("@/server/file-storage");
}

const ALLOWED_SECTIONS = new Set(["profile", "progress", "reader"]);
const KINDS = new Set(["profile", "progress", "reader", "attempt", "exam-draft"]);
const SECTION_KINDS = new Set(["profile", "progress", "reader"]);
const COLLECTION_KINDS = new Set(["attempt", "exam-draft"]);
const LOOPBACK_HOSTNAMES = new Set(["localhost", "127.0.0.1", "::1"]);

function notFound(): Response {
  return Response.json(
    {
      error: "Route /api/local/state hanya tersedia pada mode filesystem lokal.",
      mode: "browser",
    },
    { status: 404 }
  );
}

function forbidden(): Response {
  return Response.json(
    { error: "Route local hanya menerima request dari loopback dengan origin yang dipercaya." },
    { status: 403, headers: { "cache-control": "no-store" } },
  );
}

function normalizedHost(value: string): string | null {
  try {
    const url = new URL(`http://${value}`);
    const hostname = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
    return `${hostname}:${url.port || "80"}`;
  } catch {
    return null;
  }
}

function isLoopbackHost(value: string | null): boolean {
  if (value === null) return false;
  try {
    const hostname = new URL(`http://${value}`).hostname.replace(/^\[|\]$/g, "").toLowerCase();
    return LOOPBACK_HOSTNAMES.has(hostname);
  } catch {
    return false;
  }
}

function isTrustedLocalRequest(request: Request): boolean {
  // Next/Node supplies Host in production. URL fallback keeps direct route tests deterministic.
  const host = request.headers.get("host") ?? new URL(request.url).host;
  if (!isLoopbackHost(host)) return false;

  const origin = request.headers.get("origin");
  if (origin === null) return true; // CLI/local tooling tanpa Origin tetap didukung.
  try {
    const originUrl = new URL(origin);
    return originUrl.protocol === "http:"
      && isLoopbackHost(originUrl.host)
      && normalizedHost(originUrl.host) === normalizedHost(host);
  } catch {
    return false;
  }
}

export async function GET(request: Request): Promise<Response> {
  if (getMode() === "browser") return notFound();
  if (!isTrustedLocalRequest(request)) return forbidden();
  const storage = await getStorage();

  const sections: Record<string, unknown> = {};
  for (const section of ALLOWED_SECTIONS) {
    sections[section] = storage.readSection(section);
  }
  return Response.json({
    sections,
    attempts: storage.readCollection("attempt"),
    drafts: storage.readCollection("exam-draft"),
  });
}

export async function POST(request: Request): Promise<Response> {
  if (getMode() === "browser") return notFound();
  if (!isTrustedLocalRequest(request)) return forbidden();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body bukan JSON valid." }, { status: 400 });
  }

  if (
    typeof body !== "object" ||
    body === null ||
    !("kind" in body) ||
    !("data" in body) ||
    typeof (body as { kind: unknown }).kind !== "string" ||
    !KINDS.has((body as { kind: string }).kind)
  ) {
    return Response.json(
      { error: "Body harus berupa { kind: <kind>, id?, data } dengan kind yang dikenal." },
      { status: 400 }
    );
  }

  const { kind, data } = body as { kind: string; data: unknown };
  const rawId = (body as { id?: unknown }).id;
  const id = typeof rawId === "string" ? rawId : undefined;

  if (SECTION_KINDS.has(kind)) {
    if (id !== undefined) {
      return Response.json({ error: `Section ${kind} tidak menerima id.` }, { status: 400 });
    }
    try {
      const storage = await getStorage();
      await storage.writeSection(kind, data);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Gagal menulis state lokal.";
      return Response.json({ error: message }, { status: 400 });
    }
    return Response.json({ ok: true, kind });
  }

  if (typeof id !== "string" || id.length === 0) {
    return Response.json({ error: `Koleksi ${kind} memerlukan id record.` }, { status: 400 });
  }

  try {
    const storage = await getStorage();
    const stored = await storage.writeRecord(kind, id, data);
    return Response.json({ ok: true, kind, id, stored });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menulis record lokal.";
    return Response.json({ error: message }, { status: 400 });
  }
}

/**
 * DELETE { kind, id? } — penghapusan record.
 * Draft: per-id atau koleksi, bebas (bukan record immutable).
 * Attempt: per-id ditolak (immutable); koleksi hanya dengan `confirm: true`
 * (reset eksplisit pengguna di /pengaturan).
 */
export async function DELETE(request: Request): Promise<Response> {
  if (getMode() === "browser") return notFound();
  if (!isTrustedLocalRequest(request)) return forbidden();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Body bukan JSON valid." }, { status: 400 });
  }

  if (typeof body !== "object" || body === null || !("kind" in body)) {
    return Response.json({ error: "Body harus berupa { kind, id? }." }, { status: 400 });
  }
  const kind = (body as { kind: unknown }).kind;
  const id = (body as { id?: unknown }).id;
  const confirmed = (body as { confirm?: unknown }).confirm === true;
  if (typeof kind !== "string" || !COLLECTION_KINDS.has(kind)) {
    return Response.json({ error: `Koleksi tidak dikenal: ${String(kind)}` }, { status: 400 });
  }
  if (id !== undefined && id !== null && typeof id !== "string") {
    return Response.json({ error: "id harus berupa string." }, { status: 400 });
  }

  // Attempt immutable: tidak ada penghapusan per-id; koleksi (reset) wajib confirm.
  if (kind === "attempt" && (typeof id === "string" || !confirmed)) {
    return Response.json(
      { error: "Penghapusan attempt hanya melalui reset dengan confirm eksplisit." },
      { status: 403 }
    );
  }

  try {
    const storage = await getStorage();
    if (typeof id === "string") {
      const removed = storage.deleteRecord(kind, id);
      return Response.json({ ok: true, kind, id, removed });
    }
    const removed = storage.deleteCollection(kind);
    return Response.json({ ok: true, kind, removed });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menghapus record lokal.";
    return Response.json({ error: message }, { status: 400 });
  }
}
