/**
 * Jembatan persistence mode lokal (filesystem).
 *
 * Kontrak wajib dari migration.md:
 * - Saat NEXT_PUBLIC_CPNS_PERSISTENCE_MODE = "browser" (deployment web/Vercel),
 *   route ini HARUS menolak (404) — tidak pernah fallback diam-diam ke filesystem.
 * - Hanya aktif saat mode "filesystem" (menjalankan aplikasi di laptop pengguna).
 *
 * GET  → { sections: {profile, progress, reader}, attempts: {id: data}, drafts: {examId: data} }
 * POST → { kind: "profile"|"progress"|"reader"|"attempt"|"exam-draft", id?, data }
 *        Attempt immutable: ID sama tidak ditimpa (respons { stored: false }).
 */

import { readSection, writeSection, readCollection, writeRecord } from "@/server/file-storage";

const ALLOWED_SECTIONS = new Set(["profile", "progress", "reader"]);
const KINDS = new Set(["profile", "progress", "reader", "attempt", "exam-draft"]);
const SECTION_KINDS = new Set(["profile", "progress", "reader"]);

function getMode(): "browser" | "filesystem" {
  const raw = process.env.NEXT_PUBLIC_CPNS_PERSISTENCE_MODE;
  if (raw === "filesystem") return "filesystem";
  // Default aman: browser. Tanpa env var, tidak ada write ke repo.
  return "browser";
}

function notFound(): Response {
  return Response.json(
    {
      error: "Route /api/local/state hanya tersedia pada mode filesystem lokal.",
      mode: "browser",
    },
    { status: 404 }
  );
}

export async function GET(): Promise<Response> {
  if (getMode() === "browser") return notFound();

  const sections: Record<string, unknown> = {};
  for (const section of ALLOWED_SECTIONS) {
    sections[section] = readSection(section);
  }
  return Response.json({
    sections,
    attempts: readCollection("attempt"),
    drafts: readCollection("exam-draft"),
  });
}

export async function POST(request: Request): Promise<Response> {
  if (getMode() === "browser") return notFound();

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
      await writeSection(kind, data);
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
    const stored = await writeRecord(kind, id, data);
    return Response.json({ ok: true, kind, id, stored });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menulis record lokal.";
    return Response.json({ error: message }, { status: 400 });
  }
}
