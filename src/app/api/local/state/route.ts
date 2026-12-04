/**
 * Jembatan persistence mode lokal (filesystem).
 *
 * Kontrak wajib dari migration.md:
 * - Saat NEXT_PUBLIC_CPNS_PERSISTENCE_MODE = "browser" (deployment web/Vercel),
 *   route ini HARUS menolak (404) — tidak pernah fallback diam-diam ke filesystem.
 * - Hanya aktif saat mode "filesystem" (menjalankan aplikasi di laptop pengguna).
 */

import { readSection, writeSection } from "@/server/file-storage";

type PersistenceMode = "browser" | "filesystem";

const ALLOWED_SECTIONS = new Set(["profile", "progress", "reader"]);

function getMode(): PersistenceMode {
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
  return Response.json({ sections });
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
    !("section" in body) ||
    !("data" in body) ||
    typeof (body as { section: unknown }).section !== "string"
  ) {
    return Response.json({ error: "Body harus berupa { section, data }." }, { status: 400 });
  }

  const { section, data } = body as { section: string; data: unknown };

  if (!ALLOWED_SECTIONS.has(section)) {
    return Response.json(
      { error: `Section tidak dikenal atau tidak diizinkan: ${section}` },
      { status: 400 }
    );
  }

  try {
    writeSection(section, data);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal menulis state lokal.";
    return Response.json({ error: message }, { status: 400 });
  }

  return Response.json({ ok: true, section });
}
