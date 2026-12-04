import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { mkdtempSync, rmSync, existsSync, readdirSync, writeFileSync, symlinkSync, mkdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = resolve(__dirname, "../..");

let tmp: string;
let dataDir: string;
const OLD_ENV = { ...process.env };

beforeEach(() => {
  tmp = mkdtempSync(join(process.env.TEMP_DIR ?? "/tmp", "cpns-filestorage-"));
  dataDir = join(tmp, "data-local");
  process.env.CPNS_DATA_DIR = dataDir;
});

afterEach(() => {
  process.env = { ...OLD_ENV };
  rmSync(tmp, { recursive: true, force: true });
});

async function importStorage() {
  return import(pathToFileURL(join(ROOT, "src", "server", "file-storage.ts")).href);
}

describe("file-storage: baca/tulis atomic ke data/local", () => {
  it("menulis section dan membaca kembali", async () => {
    const storage = await importStorage();
    const state = { schemaVersion: 1, profileId: "p1" };
    await storage.writeSection("profile", state);
    expect(existsSync(join(dataDir, "profile.json"))).toBe(true);
    expect(storage.readSection("profile")).toEqual(state);
  });

  it("mengembalikan null untuk section yang belum ada", async () => {
    const storage = await importStorage();
    expect(storage.readSection("progress")).toBeNull();
  });

  it("menolak nama section di luar whitelist (path traversal)", async () => {
    const storage = await importStorage();
    expect(() => storage.readSection("../secrets")).toThrow(/section/i);
    await expect(storage.writeSection("attempts/x", {})).rejects.toThrow(/section/i);
  });

  it("menolak payload terlalu besar", async () => {
    const storage = await importStorage();
    const big = { blob: "x".repeat(3 * 1024 * 1024) };
    await expect(storage.writeSection("profile", big)).rejects.toThrow(/besar|payload/);
  });

  it("menimpa section yang sama dengan isi baru tanpa meninggalkan file sementara", async () => {
    const storage = await importStorage();
    await storage.writeSection("progress", { v: 1 });
    await storage.writeSection("progress", { v: 2 });
    expect(storage.readSection("progress")).toEqual({ v: 2 });
    const files = readdirSync(dataDir);
    expect(files.filter((f: string) => f.endsWith(".tmp")).length).toBe(0);
  });
  it("menolak menulis ke file yang sudah ada sebagai symlink", async () => {
    const storage = await importStorage();
    const evil = join(tmp, "evil.json");
    writeFileSync(evil, "isu");
    mkdirSync(dataDir, { recursive: true });
    symlinkSync(evil, join(dataDir, "profile.json"));
    await expect(storage.writeSection("profile", { a: 1 })).rejects.toThrow(/symlink/i);
    // file target symlink tidak ikut tertimpa
    expect(readFileSync(evil, "utf8")).toBe("isu");
  });
});

describe("route /api/local/state: guard mode", () => {
  beforeEach(() => {
    process.env.CPNS_DATA_DIR = dataDir;
  });

  it("menolak GET dan POST saat mode browser (404), tanpa menulis apa pun", async () => {
    process.env.NEXT_PUBLIC_CPNS_PERSISTENCE_MODE = "browser";
    const route = await import(pathToFileURL(join(ROOT, "src", "app", "api", "local", "state", "route.ts")).href);

    const getRes = await route.GET(new Request("http://localhost/api/local/state"));
    expect(getRes.status).toBe(404);

    const postRes = await route.POST(
      new Request("http://localhost/api/local/state", {
        method: "POST",
        body: JSON.stringify({ kind: "profile", data: { a: 1 } }),
        headers: { "content-type": "application/json" },
      })
    );
    expect(postRes.status).toBe(404);
    expect(existsSync(dataDir)).toBe(false);
  });

  it("menolak request filesystem dari Host non-loopback", async () => {
    process.env.NEXT_PUBLIC_CPNS_PERSISTENCE_MODE = "filesystem";
    const route = await import(pathToFileURL(join(ROOT, "src", "app", "api", "local", "state", "route.ts")).href);

    const response = await route.GET(new Request("http://localhost/api/local/state", {
      headers: { host: "192.168.1.20:3000" },
    }));
    expect(response.status).toBe(403);
    expect(existsSync(dataDir)).toBe(false);
  });

  it("menolak request filesystem dengan Origin asing", async () => {
    process.env.NEXT_PUBLIC_CPNS_PERSISTENCE_MODE = "filesystem";
    const route = await import(pathToFileURL(join(ROOT, "src", "app", "api", "local", "state", "route.ts")).href);

    const response = await route.POST(new Request("http://localhost/api/local/state", {
      method: "POST",
      body: JSON.stringify({ kind: "profile", data: { profileId: "p1" } }),
      headers: {
        "content-type": "application/json",
        origin: "https://evil.example",
      },
    }));
    expect(response.status).toBe(403);
    expect(existsSync(dataDir)).toBe(false);
  });

  it("menyimpan dan mengembalikan state saat mode filesystem", async () => {
    process.env.NEXT_PUBLIC_CPNS_PERSISTENCE_MODE = "filesystem";
    const route = await import(pathToFileURL(join(ROOT, "src", "app", "api", "local", "state", "route.ts")).href);

    const postRes = await route.POST(
      new Request("http://localhost/api/local/state", {
        method: "POST",
        body: JSON.stringify({ kind: "profile", data: { profileId: "p9" } }),
        headers: { "content-type": "application/json" },
      })
    );
    expect(postRes.status).toBe(200);

    const getRes = await route.GET(new Request("http://localhost/api/local/state"));
    expect(getRes.status).toBe(200);
    const body = JSON.parse(await getRes.text());
    expect(body.sections.profile).toEqual({ profileId: "p9" });
  });

  it("menyimpan attempt immutable: ID sama tidak ditimpa", async () => {
    process.env.NEXT_PUBLIC_CPNS_PERSISTENCE_MODE = "filesystem";
    const route = await import(pathToFileURL(join(ROOT, "src", "app", "api", "local", "state", "route.ts")).href);

    const post = (data: unknown) =>
      route.POST(
        new Request("http://localhost/api/local/state", {
          method: "POST",
          body: JSON.stringify({ kind: "attempt", id: "att-1", data }),
          headers: { "content-type": "application/json" },
        })
      );

    const first = await post({ attemptId: "att-1", totalPoints: 1 });
    expect(first.status).toBe(200);
    expect(JSON.parse(await first.text()).stored).toBe(true);

    const second = await post({ attemptId: "att-1", totalPoints: 999 });
    expect(JSON.parse(await second.text()).stored).toBe(false);

    const getRes = await route.GET(new Request("http://localhost/api/local/state"));
    const body = JSON.parse(await getRes.text());
    expect(body.attempts["att-1"].totalPoints).toBe(1);
  });

  it("menolak body POST yang tidak valid (400)", async () => {
    process.env.NEXT_PUBLIC_CPNS_PERSISTENCE_MODE = "filesystem";
    const route = await import(pathToFileURL(join(ROOT, "src", "app", "api", "local", "state", "route.ts")).href);

    const res = await route.POST(
      new Request("http://localhost/api/local/state", {
        method: "POST",
        body: JSON.stringify({ kind: "attempt", id: "../../etc/passwd", data: {} }),
        headers: { "content-type": "application/json" },
      })
    );
    expect(res.status).toBe(400);
  });
});
