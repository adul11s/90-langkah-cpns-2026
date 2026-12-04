// Run against the disposable server created by tests/browser_fixture.py.
import {spawn} from "node:child_process";
import {mkdtemp, readFile} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {once} from "node:events";
import assert from "node:assert/strict";

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const browser = process.env.CPNS_CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const profile = await mkdtemp(join(tmpdir(),"cpns-browser-"));
const server = spawn("python3",["-u","tests/browser_fixture.py"],{stdio:["ignore","pipe","inherit"]});
let chrome, socket;
try {
  const [line] = await Promise.race([once(server.stdout,"data"),once(server,"exit").then(()=>{throw Error("Fixture berhenti");})]);
  const origin = line.toString().trim();
  assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/);
  chrome = spawn(browser,["--headless=new","--disable-gpu","--no-first-run","--no-default-browser-check",
    "--disable-background-networking","--remote-debugging-port=0","--user-data-dir="+profile,"about:blank"],{stdio:"ignore"});
  let port;
  for(let i=0;i<150&&!port;i++){
    try {port=(await readFile(join(profile,"DevToolsActivePort"),"utf8")).split("\n")[0];}
    catch {await delay(100);}
  }
  assert.ok(port,"Chrome startup");
  const targets=await (await fetch("http://127.0.0.1:"+port+"/json/list")).json();
  socket=new WebSocket(targets.find(page=>page.type==="page").webSocketDebuggerUrl);
  await once(socket,"open");
  let sequence=0;
  const pending=new Map(), errors=[];
  socket.onmessage=({data})=>{
    const message=JSON.parse(data);
    if(message.method==="Runtime.exceptionThrown") errors.push(message.params.exceptionDetails.text);
    pending.get(message.id)?.(message);
    pending.delete(message.id);
  };
  function call(method,params={}){
    const id=++sequence;
    const response=new Promise(resolve=>pending.set(id,resolve));
    socket.send(JSON.stringify({id,method,params}));
    return response.then(msg=>{if(msg.error) throw Error(msg.error.message); return msg.result;});
  }
  async function evaluate(expression) {
    const value=await call("Runtime.evaluate",{expression,returnByValue:true,awaitPromise:true});
    if(value.exceptionDetails) throw Error(value.exceptionDetails.text);
    return value.result.value;
  }
  async function waitFor(expression) {
    for (let i=0;i<100;i++){
      if(await evaluate(expression))return;
      await delay(80);
    }
    throw Error("Kondisi UI belum terpenuhi: "+expression);
  }
  await call("Runtime.enable");
  for(const width of [1200,390]){
    await call("Emulation.setDeviceMetricsOverride",{width,height:900,deviceScaleFactor:1,mobile:false});
    for(const route of ["dashboard","perpustakaan","hari-1","hari-2","hari-3","hari-4","hari-5","hari-6","hari-7","hari-61","hari-62","hari-63","hari-64","hari-65","latih-2-diagnostic","latih-3-diagnostic","latih-4-diagnostic","latih-5-diagnostic","latih-6-diagnostic","latih-7-diagnostic","latih-61-diagnostic","latih-62-diagnostic","latih-63-diagnostic","latih-64-diagnostic","latih-65-diagnostic","latih-1-diagnostic","tryout","review","absensi","analisis","laporan","pengaturan"]){
      await call("Page.navigate",{url:origin+"/#"+route});
      let loaded=false;
      for(let i=0;i<100;i++){
        await delay(70);
        loaded=await evaluate(`location.hash===${JSON.stringify("#"+route)} && document.querySelector("#loading")?.textContent==="" && document.querySelector("#view")?.innerText.trim().length>0`);
        if(loaded)break;
      }
      assert.ok(loaded,route);
      const body=await evaluate('document.querySelector("#view").innerText');
      assert.doesNotMatch(body,/Konten tidak dapat dimuat|Modul gagal dimuat/i,route);
      assert.ok(await evaluate('document.documentElement.scrollWidth<=innerWidth+1'),"Overflow "+width+" "+route);
      if(route==="hari-1" && width===1200){
        const pdf=await call("Page.printToPDF",{preferCSSPageSize:true});
        assert.ok(pdf.data.startsWith("JVBER"),"A4 PDF");
      }
      if(route==="latih-1-diagnostic" && width===1200){
        const button = text => '[...document.querySelectorAll("button")].find(b=>b.textContent==='+JSON.stringify(text)+')';
        await waitFor(button("Mulai")+' !== undefined');
        await evaluate(button("Mulai")+'.click()');
        await waitFor('!!document.querySelector("input[type=radio]")');
        await evaluate('document.querySelector("input[type=radio]").click()');
        await waitFor('document.querySelector(".cpns-exam [role=status]")?.textContent==="Draft tersimpan."');
        await call("Page.reload",{ignoreCache:true});
        await delay(180);
        await waitFor('!!document.querySelector("input[type=radio]:checked")');
        await evaluate('window.confirm=()=>true; '+button("Kumpulkan jawaban")+'.click()');
        await waitFor('!!document.querySelector(".cpns-exam-result")');
        const proof = await evaluate(`(async()=>{
          const json=async url=>(await fetch(url)).json();
          const analytics=await json("/api/analytics/summary");
          const reviews=await json("/api/review");
          const archive=await json("/api/backup/export");
          const {token}=await json("/api/storage/session");
          const preview=await fetch("/api/backup/preview",{method:"POST",headers:{"Content-Type":"application/json","X-CPNS-Session":token},body:JSON.stringify({archive})});
          return [analytics.attemptCount,reviews.pendingAttempts.length,preview.status];
        })()`);
        assert.deepEqual(proof,[1,1,200],"Hasil, review dan preview backup");
      }
      console.log(width,route,body.split("\n")[0]);
    }
  }
  assert.deepEqual(errors,[]);
} finally {
  socket?.close();
  chrome?.kill();
  server.kill("SIGINT");
}
