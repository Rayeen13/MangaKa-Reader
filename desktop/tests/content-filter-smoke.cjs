// Synthetic labels and colored rectangles, never explicit images.
const assert=require("node:assert/strict"),path=require("node:path"),fs=require("node:fs");
let pw;try{pw=require("playwright")}catch{pw=require("../../source-project/node_modules/playwright")}
const F=require("../content-filter");
(async()=>{
 const browser=await pw.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:["--no-sandbox"]});
 try{
  const page=await browser.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  const media='<svg viewBox="0 0 20 20" width="40" height="40"><rect width="20" height="20" fill="red"/></svg>';
  await page.route("https://example.org/**",r=>r.fulfill({contentType:"text/html",body:'<!doctype html><article id="unknown">'+media+'</article><article id="suggestive" data-tags="ecchi">'+media+'</article><article id="adult" data-rating="18+">'+media+'</article><article id="single-tag" data-tags="ecchi">'+media+'</article><article id="both" data-tags="ecchi, nsfw">'+media+'</article><input id="test" value="kept">' }));
  await page.addInitScript({content:"(()=>{"+fs.readFileSync(path.join(__dirname,"../content-filter.js"),"utf8")+"\n"+fs.readFileSync(path.join(__dirname,"../src-tauri/src/guest-filter.js"),"utf8")+"\n})();"});
  await page.goto("https://example.org/");
  const visual=id=>page.locator("#"+id+" svg").evaluate(el=>({visibility:getComputedStyle(el).visibility,filter:getComputedStyle(el).filter,flag:el.getAttribute("data-mk-visual")}));
  await page.waitForFunction(()=>document.querySelector("#adult svg")?.getAttribute("data-mk-visual")==="blocked");
  assert.equal((await visual("unknown")).visibility,"hidden");
  assert.equal((await visual("adult")).visibility,"hidden");
  const apply=p=>page.evaluate(p=>window.__mangakaApplyContentFilter("example.org",p),p);
  await apply({mode:"blur",unknown:true,allowed:["suggestive"]});
  assert.equal((await visual("suggestive")).filter,"none");
  assert.match((await visual("unknown")).filter,/blur/);
  assert.match((await visual("both")).filter,/blur/);
  await apply({mode:"blur",unknown:true,allowedTags:["suggestive:ecchi"]});
  assert.equal((await visual("single-tag")).filter,"none");
  assert.match((await visual("both")).filter,/blur/);
  await page.locator("#test").fill("page state remains");
  await page.locator("#unknown").evaluate(el=>el.setAttribute("data-rating","mature"));
  await page.waitForFunction(()=>document.querySelector("#unknown svg").getAttribute("data-mk-visual")==="blocked");
  await apply({mode:"allow"});assert.equal((await visual("adult")).visibility,"visible");
  assert.equal((await visual("adult")).filter,"none");
  assert.equal(await page.locator("#test").inputValue(),"page state remains");
  await page.goto("https://example.org/another");assert.equal((await visual("adult")).visibility,"hidden");
  assert.deepEqual(errors,[]);
  assert.deepEqual(F.classify("adulting wholesome"),[]);
  console.log("PASS: first-paint default concealment, mature labels, category exemptions, overlapping tags, live changes, unknown media, navigation, no reload");
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
