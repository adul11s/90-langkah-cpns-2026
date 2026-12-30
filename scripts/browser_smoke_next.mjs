// Browser smoke test untuk jalur Next.js (Tahap 7 migration.md).
// Menjalankan `next dev` mode browser, lalu menguji alur onboarding → dashboard,
// materi, latihan, dan guard route via headless Chrome (CDP).
import { spawn } from "node:child_process";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { once } from "node:events";
import assert from "node:assert/strict";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const browser = process.env.CPNS_CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

let server = null;
let origin = process.env.CPNS_SMOKE_ORIGIN || null;
if (origin === null) {
  server = spawn("npx", ["cross-env", "NEXT_PUBLIC_CPNS_PERSISTENCE_MODE=browser", "next", "dev", "-p", "3199"], {
    stdio: ["ignore", "pipe", "inherit"],
  });
  origin = "http://localhost:3199";
  await new Promise((resolve, reject) => {
    let settled = false;
    const poll = async () => {
      try {
        const res = await fetch(`${origin}/`);
        if (res.status === 200 && !settled) {
          settled = true;
          resolve();
        }
      } catch {
        // belum siap
      }
    };
    const interval = setInterval(poll, 500);
    setTimeout(() => {
      clearInterval(interval);
      if (!settled) reject(Error("Dev server tidak siap"));
    }, 90000);
  });
}
console.log("origin:", origin);

const chromeProfile = await mkdtemp(join(tmpdir(), "cpns-next-smoke-"));
let chrome, socket;
const pending = new Map();
let sequence = 0;

try {
  // Guard route API pada mode browser harus 404 sebelum UI apapun diuji.
  const guard = await fetch(`${origin}/api/local/state`);
  assert.equal(guard.status, 404, "guard /api/local/state harus 404 di mode browser");
  const postGuard = await fetch(`${origin}/api/local/state`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ kind: "profile", data: { a: 1 } }),
  });
  assert.equal(postGuard.status, 404, "guard POST harus 404 di mode browser");
  console.log("guard 404 OK");

  chrome = spawn(browser, [
    "--headless=new", "--disable-gpu", "--no-first-run", "--no-default-browser-check",
    "--disable-background-networking", "--remote-debugging-port=0", "--user-data-dir=" + chromeProfile, "about:blank",
  ], { stdio: "ignore" });
  let port;
  for (let i = 0; i < 150 && !port; i += 1) {
    try {
      port = (await readFile(join(chromeProfile, "DevToolsActivePort"), "utf8")).split("\n")[0];
    } catch {
      await delay(100);
    }
  }
  assert.ok(port, "Chrome startup");
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  socket = new WebSocket(targets.find((page) => page.type === "page").webSocketDebuggerUrl);
  await once(socket, "open");
  const errors = [];
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    if (message.method === "Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.text);
    pending.get(message.id)?.(message);
    pending.delete(message.id);
  };
  function call(method, params = {}) {
    const id = ++sequence;
    const response = new Promise((resolve) => pending.set(id, resolve));
    socket.send(JSON.stringify({ id, method, params }));
    return response.then((msg) => { if (msg.error) throw Error(msg.error.message); return msg.result; });
  }
  async function evaluate(expression) {
    const value = await call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (value.exceptionDetails) throw Error(value.exceptionDetails.text);
    return value.result.value;
  }
  async function waitFor(expression) {
    for (let i = 0; i < 125; i += 1) {
      if (await evaluate(expression)) return;
      await delay(80);
    }
    throw Error("Kondisi UI belum terpenuhi: " + expression);
  }
  await call("Runtime.enable");
  await call("Page.enable");
  await call("Emulation.setDeviceMetricsOverride", { width: 1200, height: 900, deviceScaleFactor: 1, mobile: false });

  // 1. Landing memuat tiga fase dari roadmap dan mini kuis dari kurikulum.
  await call("Page.navigate", { url: `${origin}/` });
  await waitFor("document.readyState==='complete'");
  await waitFor(`document.body.innerText.includes("Fase 1") && document.body.innerText.includes("Pendalaman")`);
  await waitFor(`!!document.querySelector(".mini-quiz__options")`);
  await evaluate(`document.querySelector(".mini-quiz__options button").click()`);
  await waitFor(`(document.querySelector(".mini-quiz__answer")?.textContent ?? "").length > 0`);
  console.log("landing + mini kuis OK");
  await call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "no-preference" }] });
  await call("Page.navigate", { url: origin + "/?short-test" });
  await waitFor('location.search === "?short-test" && !!document.querySelector(".short-highlight button")');
  await evaluate('document.querySelector(".short-highlight button").scrollIntoView({block:"center",behavior:"instant"})');
  await waitFor('!!document.querySelector(\'.short-highlight iframe[src*="autoplay=1"][src*="mute=1"]\')');
  console.log("Short dimuat dengan autoplay senyap saat scroll OK");
  await call("Page.navigate", { url: origin + "/?sound-test" });
  await waitFor('location.search === "?sound-test" && !!document.querySelector(".short-highlight button") && scrollY===0');
  // Simulasi penolakan autoplay pertama tanpa mengandalkan kebijakan audio mesin CI.
  await evaluate(`window.YT = {Player: class {
    muted=false;
    constructor(frame,{events}) { this.events=events; window.testPlays=[]; events.onReady({target:this}); }
    mute(){this.muted=true}
    unMute(){this.muted=false}
    isMuted(){return this.muted}
    playVideo(){
      window.testPlays.push(this.muted);
      if(window.testPlays.length===1) this.events.onAutoplayBlocked({target:this});
      else this.events.onStateChange({target:this,data:1});
    }
  }}; void 0`);
  await delay(400);
  for (const type of ["mousePressed","mouseReleased"]) {
    await call("Input.dispatchMouseEvent",{type,x:5,y:320,button:"left",clickCount:1});
  }
  await evaluate('document.querySelector(".short-highlight button").scrollIntoView({block:"center",behavior:"instant"})');
  await waitFor('!!document.querySelector(".sound-toggle")');
  assert.deepEqual(await evaluate("window.testPlays"),[false,true]);
  await evaluate('document.querySelector(".sound-toggle").click()');
  assert.deepEqual(await evaluate("window.testPlays"),[false,true,false]);
  console.log("Smart autoplay + fallback + unmute OK");

  // 2. Onboarding: isi form, submit, diarahkan ke /dashboard.
  await call("Page.navigate", { url: `${origin}/mulai` });
  await waitFor("document.readyState==='complete' && !!document.querySelector('#username')");
  await evaluate(`
    const set = (sel, value) => {
      const el = document.querySelector(sel);
      const proto = Object.getPrototypeOf(el);
      const setter = Object.getOwnPropertyDescriptor(proto, "value").set;
      setter.call(el, value);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    };
    set("#username", "Uji Smoke");
    set("#targetScore", "500");
    set("#targetMinistry", "Kemenkeu Uji");
  `);
  await evaluate(`document.querySelector('button[type=submit]').click()`);
  await waitFor(`location.pathname==='/diagnostik' && document.body.innerText.includes("Mulai tes diagnostik")`);
  await evaluate(`document.querySelector('.placement-panel a[href="/dashboard"]').click()`);
  await waitFor(`location.pathname==='/dashboard' && document.body.innerText.includes("Uji Smoke")`);
  console.log("onboarding → dashboard OK");

  // 3. Refresh: profil bertahan dari localStorage.
  await call("Page.navigate", { url: `${origin}/dashboard` });
  await waitFor(`document.readyState==='complete'`);
  await waitFor(`document.body.innerText.includes("Uji Smoke") && document.body.innerText.includes("Kemenkeu Uji")`);
  console.log("persistence localStorage OK");
  await call("Page.navigate", {url: origin + "/diagnostik"});
  await waitFor('!!document.querySelector(".placement-panel button")');
  await evaluate('document.querySelector(".placement-panel button").click()');
  await waitFor('document.querySelectorAll(".placement-grid button").length===50');
  await evaluate('document.querySelector(".options button").click()');
  await waitFor('document.body.innerText.includes("1/50")');
  await call("Page.reload");
  await waitFor('document.body.innerText.includes("1/50")');
  console.log("diagnostik 50 soal + refresh OK");

  // 4. Materi hari 1 memuat konten dan tombol tandai selesai.
  await call("Page.navigate", { url: `${origin}/hari/1` });
  await waitFor(`document.readyState==='complete' && document.body.innerText.includes("Tujuan belajar hari ini")`);
  await waitFor(`document.body.innerText.includes("Diagnostik")`);
  const hariInvalid = await fetch(`${origin}/hari/999`);
  assert.equal(hariInvalid.status, 404, "hari 999 harus not-found");
  console.log("materi OK");

  // 5. Latihan hari 1: mode picker muncul, mulai guided, jawab satu soal.
  await call("Page.navigate", { url: `${origin}/latihan/1` });
  await waitFor(`document.body.innerText.includes("Pilih mode latihan")`);
  await evaluate(`[...document.querySelectorAll("button")].find(b=>b.textContent.startsWith("Terbimbing")).click()`);
  await waitFor(`!!document.querySelector(".options")`);
  await evaluate(`document.querySelector(".options button").click()`);
  await waitFor(`document.querySelector(".runner p strong") !== null && document.body.innerText.includes("terjawab")`);
  console.log("latihan + draft OK");

  // 6. Draft bertahan setelah refresh.
  await call("Page.navigate", { url: `${origin}/latihan/1` });
  await waitFor(`document.body.innerText.includes("terjawab") && document.body.innerText.includes("Mode")`);
  console.log("draft bertahan setelah refresh OK");

  // 7. Data rusak tidak merusak aplikasi.
  await evaluate(`localStorage.setItem("cpns.progress.v1", "{{{rusak")`);
  await call("Page.navigate", { url: `${origin}/dashboard` });
  await waitFor(`document.readyState==='complete'`);
  await waitFor(`document.body.innerText.includes("Uji Smoke")`);
  console.log("data rusak tidak merusak aplikasi OK");

  // 8. Tryout mini: katalog → runner → draft bertahan refresh → jawab semua → submit → hasil.
  await call("Page.navigate", { url: `${origin}/tryout` });
  await waitFor(`document.body.innerText.includes("Mini — 30 soal")`);
  await evaluate(`[...document.querySelectorAll("button")].find(b=>b.textContent.includes("Mulai mini")).click()`);
  await waitFor(`location.pathname.startsWith('/tryout/tr-') && !!document.querySelector(".status-grid")`);
  // refresh → draft tryout bertahan
  const runnerPath = await evaluate(`location.pathname`);
  await call("Page.navigate", { url: `${origin}${runnerPath}` });
  await waitFor(`!!document.querySelector(".status-grid")`);
  await waitFor(`!document.body.innerText.includes("penjelasan")`);
  // jawab semua soal; tandai satu ragu — navigasi via status grid (deterministik)
  const answeredAfterLoop = await evaluate(`
    (async () => {
      for (let i = 0; i < 60; i += 1) {
        const cells = [...document.querySelectorAll(".status-grid .status-cell")];
        const answered = cells.filter((c) => c.classList.contains("answered"));
        if (answered.length === cells.length) break;
        const blankTarget = cells.find((c) => !c.classList.contains("answered") && !c.classList.contains("current"));
        const option = document.querySelector(".options button");
        if (option) option.click();
        if (i === 1) {
          const flag = [...document.querySelectorAll("button")].find(b => b.textContent.trim() === "Ragu-ragu");
          if (flag) flag.click();
        }
        await new Promise((r) => setTimeout(r, 45));
        if (blankTarget) {
          blankTarget.click();
          await new Promise((r) => setTimeout(r, 45));
        }
      }
      return [...document.querySelectorAll(".status-grid .status-cell.answered")].length;
    })()
  `);
  console.log("answered after loop:", answeredAfterLoop);
  await waitFor(`document.body.innerText.includes("terjawab 30/30") || [...document.querySelectorAll(".status-grid .status-cell.answered")].length === 30`);
  await evaluate(`[...document.querySelectorAll("button")].find(b=>b.textContent.trim()==="Kumpulkan").click()`);
  await waitFor(`document.body.innerText.includes("ragu 1")`);
  await evaluate(`[...document.querySelectorAll("button")].find(b=>b.textContent.includes("Ya, kumpulkan")).click()`);
  await waitFor(`location.pathname.endsWith('/hasil')`);
  await waitFor(`document.body.innerText.includes("Skor") && document.body.innerText.includes("Ambang batas hanya dinilai")`);
  const hasilPath = await evaluate(`location.pathname`);
  await call("Page.navigate", { url: `${origin}${hasilPath}` });
  await waitFor(`document.body.innerText.includes("Skor")`);
  console.log("tryout mini OK");

  assert.deepEqual(errors, [], "Tidak ada exception runtime di console: " + errors.join("; "));
  console.log("SMOKE NEXT.JS LULUS");
} finally {
  if (socket) socket.close();
  if (chrome) chrome.kill();
  if (server) server.kill("SIGTERM");
}
