// Exercise the real hosted app under a GitHub Pages-like subdirectory.
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs"),http=require("node:http");
const {chromium}=require("../source-project/node_modules/playwright");
const dist=path.resolve(__dirname,"../.pages-dist"),prefix="/MangaKa-Reader/";
const mime={".html":"text/html",".js":"application/javascript",".css":"text/css",".svg":"image/svg+xml",".png":"image/png",".webmanifest":"application/manifest+json"};
(async()=>{
 const server=http.createServer((req,res)=>{
  const pathname=new URL(req.url,"http://localhost").pathname;
  if(!pathname.startsWith(prefix)){res.writeHead(404);res.end();return}
  const file=path.resolve(dist,pathname.slice(prefix.length)||"index.html");
  if(!file.startsWith(dist+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404);res.end();return}
  res.setHeader("Content-Type",mime[path.extname(file)]||"text/plain");res.end(fs.readFileSync(file));
 });
 await new Promise(r=>server.listen(0,"127.0.0.1",r));
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox","--disable-dev-shm-usage"]});
 try{
  const context=await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:1});
  const page=await context.newPage(),errors=[],external=[];
  page.on("pageerror",e=>errors.push(e.message));
  page.on("request",r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith("http://127.0.0.1:"))external.push(r.url())});
  await page.goto("http://127.0.0.1:"+server.address().port+prefix);
  await page.getByRole("heading",{name:"Library",exact:true}).waitFor();
  const shots=path.join(dist,"screenshots");fs.mkdirSync(shots,{recursive:true});
  await page.getByRole("button",{name:"Import",exact:true}).click();
  await page.locator("#files").setInputFiles({name:"tiny.png",mimeType:"image/png",buffer:Buffer.alloc(4)});
  assert.match(await page.locator("#file-summary").innerText(),/1 selected · 4 B/);
  await page.locator('[data-action="close-dialog"]').first().click();
  await page.getByRole("button",{name:"Try sample library"}).click();
  await page.getByRole("button",{name:/The Quiet Orbit \(Sample\)/}).waitFor();
  assert.equal(await page.locator("main [data-series]").count(),4);
  await page.waitForFunction(()=>document.querySelectorAll("[data-cover-id] img").length===4);
  await page.locator("[data-cover-id] img").evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
  await page.screenshot({path:path.join(shots,"library-graphite.png")});
  const settings=()=>page.locator('[data-action="settings"]:visible').first().click();
  await settings();await page.locator("#theme").selectOption("sakura");
  // Check overflow on a compact viewport, without removing native scrolling.
  await page.setViewportSize({width:850,height:550});
  await page.waitForFunction(()=>{const d=document.querySelector("dialog[open]");return d&&d.scrollHeight>d.clientHeight+1&&d.querySelector(".mk-depth--dialog:not([hidden])")});
  assert.equal(await page.locator("dialog[open]").evaluate(d=>getComputedStyle(d).scrollbarWidth),"none");
  await page.locator("dialog[open]").evaluate(d=>d.scrollTop=d.scrollHeight);
  await page.waitForFunction(()=>Number(document.querySelector(".mk-depth--dialog")?.style.getPropertyValue("--mk-depth"))>.98);
  const widthSlider=page.locator("#width");
  await widthSlider.focus();
  const oldWidth=Number(await widthSlider.inputValue());
  await widthSlider.press("ArrowRight");
  assert.equal(Number(await widthSlider.inputValue()),oldWidth+20);
  await page.waitForFunction(()=>parseFloat(document.querySelector("#width").style.getPropertyValue("--mk-range-progress"))>0);
  await page.setViewportSize({width:1440,height:1000});
  await page.locator('#mk-web-art input[value="illustrated"]').check();
  await page.locator('[data-action="close-dialog"]').first().click();
  await page.screenshot({path:path.join(shots,"library-sakura.png")});
  await page.getByRole("button",{name:/The Quiet Orbit \(Sample\)/}).click();
  await page.getByRole("button",{name:"Start reading"}).click();
  // The placeholder img is created before its IndexedDB blob arrives.
  const waitForPage=()=>page.waitForFunction(()=>[...document.querySelectorAll("#page-surface img")].some(img=>img.complete&&img.naturalWidth>0&&img.getBoundingClientRect().bottom>0&&img.getBoundingClientRect().top<innerHeight));
  await waitForPage();
  await page.locator("#reader-mode").selectOption("single");
  await page.locator('[data-action="next-page"]').click();
  await waitForPage();
  const heart=page.locator('[data-action="bookmark-page"]');
  assert.equal(await heart.getAttribute("aria-pressed"),"false");
  await heart.click();assert.equal(await heart.getAttribute("aria-pressed"),"true");
  assert.notEqual(await heart.locator("svg").evaluate(svg=>getComputedStyle(svg).fill),"none");
  await page.locator('[data-action="prev-page"]').click();await waitForPage();
  assert.equal(await heart.getAttribute("aria-pressed"),"false");
  await page.locator('[data-action="next-page"]').click();await waitForPage();
  assert.equal(await heart.getAttribute("aria-pressed"),"true");
  await heart.click();assert.equal(await heart.getAttribute("aria-pressed"),"false");
  await page.screenshot({path:path.join(shots,"reader-single.png")});
  await page.locator("#reader-mode").selectOption("spread");await waitForPage();
  await page.screenshot({path:path.join(shots,"reader-spread.png")});
  await page.locator("#reader-mode").selectOption("webtoon");await waitForPage();
  await page.screenshot({path:path.join(shots,"reader-webtoon.png")});
  await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForFunction(()=>!!navigator.serviceWorker.controller);
  await context.setOffline(true);await page.reload();await page.getByRole("heading",{name:"Library",exact:true}).waitFor();await page.getByRole("button",{name:/The Quiet Orbit \(Sample\)/}).waitFor();
  assert.equal(await page.locator("html").getAttribute("data-theme-art"),"illustrated");
  assert.equal(errors.length,0,errors.join("\n"));assert.deepEqual(external,[]);
  console.log("PASS: hosted subpath, exact tiny file size, four sample titles, theme artwork, scroll depth, keyboard slider and bookmark states, all reader modes, offline reload, no external requests");
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
