const assert=require("node:assert/strict"),path=require("node:path"),{chromium}=require("playwright"),http=require("node:http"),fs=require("node:fs");
(async()=>{

 const pub=path.resolve(__dirname,"../public");
 const server=http.createServer((req,res)=>{
  const target=path.join(pub,new URL(req.url,"http://localhost").pathname.replace(/^\//,"")||"index.html");
  if(!target.startsWith(pub)||!fs.existsSync(target)){res.writeHead(404);res.end();return}
  const ext=path.extname(target);res.setHeader("Content-Type",({".html":"text/html",".js":"application/javascript",".png":"image/png",".webmanifest":"application/manifest+json"})[ext]||"text/plain");res.end(fs.readFileSync(target))
 }); await new Promise(r=>server.listen(8768,"127.0.0.1",r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||"/tmp/chromium",args:["--no-sandbox","--disable-dev-shm-usage","--disable-gpu","--single-process"],headless:true});
 try{
 const context=await browser.newContext({viewport:{width:1280,height:800}});
 const p=await context.newPage();const errors=[];p.on("pageerror",e=>errors.push(String(e)));
 await p.goto("http://localhost:8768/index.html");await p.getByRole("heading",{name:"Library",exact:true}).waitFor();
 await p.screenshot({path:"/tmp/koma-empty.png"});
 await p.getByRole("button",{name:"Import",exact:true}).click();await p.locator("#files").setInputFiles(path.join(__dirname,"test-library.zip"));await p.locator("#import-title").fill("Demo collection");await p.locator("#import-submit").click();
 await p.getByRole("heading",{name:"Demo collection",exact:true}).waitFor({timeout:60000});
 const series=await p.evaluate(async()=>new Promise((resolve,reject)=>{let r=indexedDB.open("koma-private-library-v1");r.onsuccess=()=>{let c=r.result.transaction("chapters").objectStore("chapters").getAll();c.onsuccess=()=>resolve(c.result.map(x=>({label:x.label,language:x.language,editions:x.editions})));};r.onerror=reject}));
 assert.equal(series.length,4);assert.ok(series.some(x=>x.label==="Chapter 2.1"&&x.language==="ja"));assert.ok(series.some(x=>x.label==="Chapter 1"&&x.language==="en"));console.log(series);
 await p.screenshot({path:"/tmp/koma-series.png"});await p.getByRole("button",{name:"Start reading"}).click();
 await p.locator("#page-surface img").first().evaluate(img=>img.decode());await p.locator("#reader-lang").selectOption("ja");await p.getByText("Switched to Japanese").waitFor();
 assert.equal(await p.locator("#reader-lang").inputValue(),"ja");await p.locator('[data-action="next-page"]').click();assert.equal(await p.locator("#page-seek").inputValue(),"2");
 await p.locator("#reader-mode").selectOption("webtoon");assert.equal(await p.locator("#page-surface figure").count(),3);await p.locator("#reader-mode").selectOption("spread");
 await p.screenshot({path:"/tmp/koma-reader.png"});
 await p.locator('[data-action="back-series"]').click();await p.locator('[data-action="library"]').click();await p.getByRole("heading",{name:"Library",exact:true}).waitFor();await p.screenshot({path:"/tmp/koma-library.png"});
 await p.evaluate(()=>navigator.serviceWorker.ready);await context.setOffline(true);await p.reload();await p.getByRole("heading",{name:"Library",exact:true}).waitFor();await p.getByRole("button",{name:/Demo collection/}).first().waitFor();await p.getByRole("button",{name:/Demo collection/}).first().click();await p.locator("#page-surface img").first().evaluate(img=>img.decode()).catch(()=>{});console.log("HTTP offline reload passed. JS errors:",errors);assert.equal(errors.length,0);
 const mobile=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:1});
 const m=await mobile.newPage();await m.goto("file://"+path.join(pub,"index.html"));await m.getByRole("heading",{name:"Library",exact:true}).waitFor();await m.screenshot({path:"/tmp/koma-mobile.png"});await m.getByRole("button",{name:"Import",exact:true}).click();await m.locator("#files").setInputFiles(path.join(__dirname,"test-library.zip"));await m.locator("#import-title").fill("Mobile demo");await m.locator("#import-submit").click();await m.getByRole("heading",{name:"Mobile demo",exact:true}).waitFor({timeout:60000}); console.log("Mobile-sized direct file mode ZIP import passed");
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
