const assert=require("node:assert/strict"),path=require("node:path"),{chromium}=require("playwright"),fs=require("node:fs");
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/tmp/chromium",args:["--no-sandbox","--disable-dev-shm-usage","--disable-gpu","--single-process"],headless:true});
 try {
 const p=await browser.newPage({viewport:{width:390,height:844}});p.on("pageerror",e=>console.log("PAGEERROR",e.message));p.on("console",m=>{if(m.type()==="error"||m.type()==="warning")console.log(m.type(),m.text().slice(0,300))});
 await p.goto("file://"+path.resolve(__dirname,"../public/index.html"));await p.getByRole("heading",{name:"Library",exact:true}).waitFor();
 const files=fs.readdirSync(path.join(__dirname,"formats")).map(x=>path.join(__dirname,"formats",x));for(const file of files){
  console.log("Testing",path.basename(file));await p.getByRole('button',{name:'Import',exact:true}).click();await p.locator("#files").setInputFiles(file);if(await p.locator("#import-title").isVisible())await p.locator("#import-title").fill("Format tests");await p.locator("#import-submit").click();
  await p.waitForFunction(()=>!document.querySelector("#dialog").open||(!document.querySelector("#import-submit")?.disabled&&document.querySelector("#import-message")?.textContent?.startsWith("Import stopped")),null,{timeout:180000});
  if(await p.locator("#dialog").evaluate(d=>d.open)){throw Error(await p.locator("#import-message").textContent())}
  const cs=await p.evaluate(async()=>new Promise((res,rej)=>{let r=indexedDB.open("koma-private-library-v1");r.onsuccess=()=>{let c=r.result.transaction("chapters").objectStore("chapters").getAll();c.onsuccess=()=>res(c.result.map(x=>x.label));};r.onerror=rej}));
  console.log("Saved:",cs);
 }
 const cs=await p.evaluate(async()=>new Promise(res=>{let r=indexedDB.open("koma-private-library-v1");r.onsuccess=()=>{let c=r.result.transaction("chapters").objectStore("chapters").getAll();c.onsuccess=()=>res(c.result)};}));
 assert.equal(cs.length,5);assert.ok(cs.every(c=>c.editions.original===1));console.log("CBR, CB7, CBT, EPUB, PDF direct-file import verified.");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
