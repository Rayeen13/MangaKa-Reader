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
  assert.equal(await page.locator("html").getAttribute("data-shell-layout"),"inset");
  // The initial inset layout animates margin and rail width for 200ms.
  // Wait for the final geometry rather than sampling the entering frame.
  await page.waitForFunction(()=>{const app=document.querySelector("#app"),rail=document.querySelector(".workspace-rail");if(!app||!rail)return false;const a=app.getBoundingClientRect(),r=rail.getBoundingClientRect();return a.x>=220&&r.width>=224&&Math.abs(a.x-r.right)<2});
  const frame=await page.locator("#app").evaluate(el=>({x:el.getBoundingClientRect().x,radius:parseFloat(getComputedStyle(el).borderTopLeftRadius),top:el.getBoundingClientRect().top}));
  assert.ok(frame.x>=220&&frame.radius>=12&&frame.top>0,JSON.stringify(frame));
  // A long library must scroll inside the inset frame, never move the window chrome.
  const initialGeometry=await page.evaluate(()=>{const box=s=>document.querySelector(s).getBoundingClientRect();return {frame:box("#app").top,header:box(".workspace-header").top,rail:box(".workspace-rail").top}});
  assert.ok(Math.abs(initialGeometry.header-initialGeometry.frame)<=2,"Header must start flush with frame");
  assert.equal(await page.locator(".mk-workspace-scroll").evaluate(el=>getComputedStyle(el).overscrollBehaviorY),"none");
  assert.equal(await page.locator(".workspace-header").evaluate(el=>el.parentElement.querySelector(".mk-workspace-scroll").contains(el)),false);
  const contentBounds=await page.locator(".mk-workspace-scroll").boundingBox();
  await page.mouse.move(contentBounds.x+Math.min(100,contentBounds.width/2),contentBounds.y+100);
  await page.mouse.wheel(0,-700);
  await page.waitForTimeout(150);
  assert.equal(await page.locator(".workspace-header").evaluate(el=>el.getBoundingClientRect().top),initialGeometry.header,"Upward scroll at top must not pull header down");

  await page.locator("#app>.mk-workspace-scroll>main").evaluate(el=>{const filler=document.createElement("div");filler.id="qa-scroll-filler";filler.style.height="1800px";el.append(filler)});
  await page.locator(".mk-workspace-scroll").evaluate(el=>el.scrollTop=350);
  await page.waitForFunction(()=>document.querySelector(".mk-workspace-scroll").scrollTop>=300);
  const scrollGeometry=await page.evaluate(()=>{const box=s=>document.querySelector(s).getBoundingClientRect();return {frame:box("#app").top,header:box(".workspace-header").top,rail:box(".workspace-rail").top,document:scrollY,height:document.documentElement.scrollHeight,viewport:innerHeight}});
  assert.equal(scrollGeometry.frame,initialGeometry.frame,"Inset frame must not move");
  assert.equal(scrollGeometry.header,initialGeometry.header,"Header must stay pinned");
  assert.equal(scrollGeometry.rail,initialGeometry.rail,"Sidebar must stay pinned");
  assert.equal(scrollGeometry.document,0,"Document must not scroll in inset workspace");
  assert.ok(scrollGeometry.height<=scrollGeometry.viewport+1,JSON.stringify(scrollGeometry));
  await page.locator(".workspace-header > .mk-depth--workspace:not([hidden])").waitFor();
  assert.equal(await page.locator(".mk-depth--window").evaluate(el=>el.hidden),true,"Document depth bar should not appear over the shell");
  await page.locator("#qa-scroll-filler").evaluate(el=>el.remove());
  await page.locator(".mk-workspace-scroll").evaluate(el=>el.scrollTop=0);

  assert.equal(await page.locator(".workspace-rail").evaluate(el=>getComputedStyle(el).backgroundColor),"rgba(0, 0, 0, 0)");
  await page.locator(".mk-shell-toggle").click();
  await page.waitForFunction(()=>document.documentElement.dataset.shellRail==="compact"&&document.querySelector(".workspace-rail").getBoundingClientRect().width<70);
  await page.locator(".mk-shell-toggle").click();
  await page.waitForFunction(()=>document.querySelector(".workspace-rail").getBoundingClientRect().width>=224);

  const shots=path.join(dist,"screenshots");fs.mkdirSync(shots,{recursive:true});
  await page.getByRole("button",{name:"Import",exact:true}).click();
  await page.locator("#files").setInputFiles({name:"tiny.png",mimeType:"image/png",buffer:Buffer.alloc(4)});
  assert.match(await page.locator("#file-summary").innerText(),/1 selected · 4 B/);
  await page.locator('[data-action="close-dialog"]').first().click();
  await page.getByRole("button",{name:"Try sample library"}).click();
  await page.locator('main [data-series="mangaka-original-demo-quiet-orbit"]').waitFor();
  assert.equal(await page.locator("main [data-series]").count(),4);
  await page.locator('[data-action="dashboard"]:visible').first().click();
  await page.getByRole("heading",{name:"Dashboard",exact:true}).waitFor();
  assert.equal(await page.locator('[data-kind="progress"][data-value="all"] strong').innerText(),"4");
  await page.screenshot({path:path.join(shots,"dashboard.png")});
  assert.match(await page.locator(".mk-dash-activity").innerText(),/statistics are off/);
  await page.locator('[data-action="dash-categories"]:visible').first().click();
  await page.locator('[data-kind="genre"][data-value=""]').click();
  assert.equal(await page.locator("main [data-series]").count(),4);
  await page.locator('[data-action="dash-clear"]').click();
  await page.locator('main [data-series="mangaka-original-demo-quiet-orbit"]').click();
  await page.locator('[data-action="edit-series"]').click();
  await page.locator("#mk-edit-genres").fill("Action, Adventure");
  await page.locator("#mk-edit-publication").selectOption("completed");
  await page.locator("#series-edit button[type=submit]").click();
  await page.locator('[data-action="dashboard"]:visible').first().click();
  await page.locator('[data-action="dash-categories"]').click();
  await page.locator('[data-kind="genre"][data-value="Adventure"]').click();
  assert.equal(await page.locator("main [data-series]").count(),1);
  await page.locator("#mk-dash-exact").check();
  assert.equal(await page.locator("main [data-series]").count(),0);
  await page.locator('[data-action="dash-clear"]').click();
  assert.equal(await page.locator("main [data-series]").count(),4);

  await page.waitForFunction(()=>document.querySelectorAll("[data-cover-id] img").length===4);
  await page.locator("[data-cover-id] img").evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));
  await page.screenshot({path:path.join(shots,"library-graphite.png")});
  const settings=()=>page.locator('[data-action="settings"]:visible').first().click();
 const assertWorkspaceModal=async()=>{
  await page.waitForFunction(()=>{
   const d=document.querySelector("dialog[open]"),a=document.querySelector("#app");if(!d||!a)return false;
   const b=d.getBoundingClientRect(),f=a.getBoundingClientRect(),l=Math.max(0,f.left),r=Math.min(document.documentElement.clientWidth,f.right),t=Math.max(0,f.top),bottom=Math.min(document.documentElement.clientHeight,f.bottom);
   return Math.abs((b.left+b.right-l-r)/2)<2&&Math.abs((b.top+b.bottom-t-bottom)/2)<2&&b.left>=l-1&&b.right<=r+1&&b.top>=t-1&&b.bottom<=bottom+1;
  },{},{timeout:5000});
 };
  await settings();await page.locator('[data-theme-choice="'+"sakura"+'"]').click();
  await assertWorkspaceModal();
  await page.locator("#mk-shell-compact").check();await assertWorkspaceModal();
  await page.locator("#mk-shell-compact").uncheck();await assertWorkspaceModal();
  const dimensions=await page.locator("dialog[open]").boundingBox();assert.ok(dimensions.width>dimensions.height,JSON.stringify(dimensions));
  await page.locator('dialog [data-action="storage"]').click();
  await page.getByRole("heading",{name:"Storage & offline"}).waitFor();
  await page.getByRole("button",{name:"Back to previous settings screen"}).click();
  assert.equal(await page.locator("#theme").inputValue(),"sakura");
  await page.locator('dialog [data-action="storage"]').click();
  await page.getByRole("heading",{name:"Storage & offline"}).waitFor();
  await page.keyboard.press("Escape");await page.locator(".mk-theme-carousel").waitFor();
  // Check overflow on a compact viewport, without removing native scrolling.
  await page.setViewportSize({width:850,height:550});
  await assertWorkspaceModal();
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
  await settings();await page.locator('[data-theme-choice="'+"liquid-glass"+'"]').click();
  await page.locator('#mk-web-art input[value="illustrated"]').check();
  await page.locator("#mk-motion-reduce").check();
  assert.equal(await page.locator("html").getAttribute("data-motion"),"reduced");
  await page.locator("#mk-motion-off").check();
  assert.equal(await page.locator("dialog[open]").evaluate(el=>getComputedStyle(el).animationName),"none");
  await page.locator("#mk-motion-off").uncheck();
  await page.locator("#mk-motion-reduce").check();
  await page.waitForFunction(()=>document.querySelector("dialog[open]")?.dataset.mkLens==="true");
  const opticalStyle=await page.locator("dialog[open]").evaluate(el=>({computed:getComputedStyle(el).backdropFilter,inline:el.style.backdropFilter,map:el.style.getPropertyValue("--mk-glass-lens"),engine:document.documentElement.dataset.glassEngine}));assert.match(opticalStyle.computed,/url\(/,JSON.stringify(opticalStyle));
  await page.locator("#mk-glass-profile").focus();
  await page.waitForFunction(()=>document.querySelector("#mk-glass-profile")?.hasAttribute("data-mk-lens"));
  assert.match(await page.locator("#mk-glass-profile").evaluate(el=>getComputedStyle(el).backdropFilter),/url\(/);
  const bevel=page.locator("#mk-glass-depth");await bevel.focus();await bevel.press("ArrowRight");
  assert.equal(await bevel.inputValue(),"13");
  assert.equal(await page.locator("#mk-glass-depth-value").innerText(),"13px");
  await page.locator("#mk-glass-reset").click();
  assert.equal(await bevel.inputValue(),"12");
  assert.equal(await page.locator("#mk-glass-profile").inputValue(),"lens");
  assert.equal(await page.locator("#mk-glass-frequency").inputValue(),"24");
  await page.locator("#mk-glass-profile").selectOption("lens");
  assert.ok(await page.locator("#mk-glass-frequency").isDisabled());
  await page.locator("#mk-glass-profile").selectOption("fluid");
  assert.ok(await page.locator("#mk-glass-frequency").isEnabled());
  assert.equal(await page.locator("#mk-glass-tint").inputValue(),"12");
  assert.equal(await page.locator("#mk-glass-strength").inputValue(),"48");
  assert.equal(await page.locator("#mk-glass-blur").inputValue(),"1");
  await page.locator('[data-glass-preset="deep"]').click();
  assert.equal(await bevel.inputValue(),"32");
  assert.equal(await page.locator("#mk-glass-radius").inputValue(),"100");
  const sample=page.locator(".mk-glass-lens-sample");await sample.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector(".mk-glass-lens-sample")?.dataset.mkLens==="true");
  assert.equal(await sample.evaluate(el=>getComputedStyle(el).borderTopLeftRadius),"999px");
  await sample.screenshot({path:path.join(shots,"glass-deep-lens.png"),animations:"disabled"});
  for(const preset of ["rounded","clear","frost","droplet","fluid"]){
   await page.locator('[data-glass-preset="'+preset+'"]').click();
   assert.equal(await page.locator('[data-glass-preset="'+preset+'"]').getAttribute("aria-pressed"),"true");
   await sample.screenshot({path:path.join(shots,"glass-"+preset+".png"),animations:"disabled"});
  }
  await page.locator('[data-theme-choice="'+"sakura"+'"]').click();
  await page.locator("#mk-glass-enabled").check();
  assert.equal(await page.locator("html").getAttribute("data-glass"),"on");
  await page.locator("#mk-glass-enabled").uncheck();
  assert.equal(await page.locator("html").getAttribute("data-glass"),"off");
  await page.locator('[data-theme-choice="'+"liquid-glass"+'"]').click();
  assert.match(await page.locator("dialog[open]").evaluate(el=>getComputedStyle(el).backdropFilter),/blur/);
  assert.match(await page.locator("#app").evaluate(el=>getComputedStyle(el).backgroundImage),/liquid-glass\.svg/);
  await page.locator('[data-action="close-dialog"]').first().click();
  await page.screenshot({path:path.join(shots,"library-liquid-glass-dark.png"),animations:"disabled"});
  // Verify actual compositing, not just a computed CSS string. A sharp striped
  // backdrop must render differently with a refractive lens than without it.
  await page.evaluate(()=>{
   const fixture=document.createElement("div");fixture.id="mk-optics-fixture";
   fixture.style.cssText="position:fixed;left:40px;top:80px;width:240px;height:140px;z-index:9999;background:repeating-linear-gradient(90deg,#112233 0px 7px,#ffe9c5 7px 14px);";
   const lens=document.createElement("button");lens.textContent="Test control";lens.className="btn mk-optics-lens";lens.style.cssText="position:absolute;inset:10px;width:220px;height:120px;border-radius:22px;background:transparent!important;border:0;box-shadow:none!important;--mk-glass-blur:0px";fixture.append(lens);const adjacent=lens.cloneNode(true);adjacent.className="btn mk-adjacent-lens";adjacent.style.left="260px";adjacent.style.right="auto";fixture.append(adjacent);document.body.append(fixture);window.dispatchEvent(new Event("resize"));
  });
  const lens=page.locator("#mk-optics-fixture .mk-optics-lens");
  await page.waitForFunction(()=>document.querySelector("#mk-optics-fixture .mk-optics-lens")?.dataset.mkLens==="true");
  const refracted=await lens.screenshot({animations:"disabled"});
  // Fluid preset keeps its static lens image intact while stable radial
  // textures expand and fade. Check real compositing, not just DOM state.
  const mapHref=()=>lens.evaluate(el=>{const id=el.style.getPropertyValue("--mk-glass-lens").match(/#([^"]+)/)[1];return document.getElementById(id).querySelector("feImage").getAttribute("href")});
  const setMotion=async mode=>{
   await settings();
   const off=page.locator("#mk-motion-off"),reduce=page.locator("#mk-motion-reduce");
   if(mode==="off")await off.check();
   else{await off.uncheck();await reduce.setChecked(mode==="reduced")}
   await page.locator('[data-action="close-dialog"]').first().click();
   assert.equal(await page.locator("html").getAttribute("data-motion"),mode);
   await page.waitForFunction(()=>document.querySelector(".mk-optics-lens")?.dataset.mkLens==="true");
  };
  const base=await mapHref(),bounds=await lens.boundingBox();
  const move=()=>page.mouse.move(bounds.x+bounds.width*.5,bounds.y+bounds.height*.45);
  await page.mouse.move(15,15);await move();
  assert.equal(await lens.getAttribute("data-mk-rippling"),null,"Reduced motion remains still");
  await setMotion("normal");
  const bg=page.locator("#mk-ripple-background");
  await page.waitForFunction(()=>document.querySelector("#mk-ripple-background")?.dataset.mkLens==="true");
  assert.equal(await bg.evaluate(el=>getComputedStyle(el).pointerEvents),"none");
  assert.equal(await page.locator("#app").evaluate(el=>getComputedStyle(el).filter),"none","Do not filter app content");
  const bgClip={x:1000,y:740,width:300,height:200};
  // Use the actual workspace artwork plane, with high-contrast test bands to
  // distinguish real refraction from a decorative animation or a hidden node.
  await bg.evaluate(el=>el.style.backgroundImage="repeating-linear-gradient(90deg,#112233 0px 10px,#ffe9c5 10px 20px)");
  await page.mouse.move(1150,840);
  await page.waitForFunction(()=>document.querySelector("#mk-ripple-background")?.dataset.mkRippling==="true");
  await page.waitForFunction(()=>!document.querySelector("#mk-ripple-background")?.hasAttribute("data-mk-rippling"));
  const bgStill=await page.screenshot({clip:bgClip});
  await page.mouse.move(1155,840);await page.mouse.move(1150,840);
  await page.waitForFunction(()=>{const el=document.querySelector("#mk-ripple-background"),f=document.getElementById(el.style.getPropertyValue("--mk-glass-lens").match(/#([^"]+)/)[1]);return +f.querySelector('[result="waveMixed0"]')?.getAttribute("k3")>.22});
  const bgMoving=await page.screenshot({clip:bgClip,path:path.join(shots,"workspace-ripple-optical.png")});
  assert.notDeepEqual(bgMoving,bgStill,"Workspace background actually refracts");
  await page.waitForFunction(()=>!document.querySelector("#mk-ripple-background")?.hasAttribute("data-mk-rippling"));
  assert.equal(await bg.evaluate(el=>getComputedStyle(el).filter),"none","Background stops compositing after waves fade");
  await bg.evaluate(el=>el.style.removeProperty("background-image"));
  // Check the unmodified illustrated artwork as well as the optical fixture.
  // A color token inside background-image used to silently erase every
  // non-Liquid-Glass palette's motif while the ripple layer was present.
  const paletteChecks=await bg.evaluate(el=>{
   const root=document.documentElement,old={theme:root.dataset.theme,motif:root.dataset.motif,art:root.dataset.themeArt},checks=[];
   const families={dark:"graphite",light:"graphite",onyx:"onyx","onyx-light":"onyx",midnight:"midnight","midnight-light":"midnight",jade:"jade","jade-light":"jade",burgundy:"burgundy","burgundy-light":"burgundy",lavender:"lavender","lavender-light":"lavender",mocha:"mocha","mocha-light":"mocha",ocean:"ocean","ocean-light":"ocean",sepia:"paper","sepia-dark":"paper",sakura:"sakura","sakura-dark":"sakura",nord:"frost","nord-dark":"frost","liquid-glass":"liquid-glass","liquid-glass-light":"liquid-glass"};
   try{for(const [theme,motif] of Object.entries(families)){
    root.dataset.theme=theme;root.dataset.motif=motif;
    for(const art of ["plain","header","illustrated"]){
     root.dataset.themeArt=art;const image=getComputedStyle(el).backgroundImage;
     checks.push({theme,art,valid:image!=="none"&&(art==="illustrated"?image.includes("/"+motif+".svg"):!image.includes(".svg"))});
    }
   }}finally{Object.assign(root.dataset,old)}
   return checks;
  });
  assert.equal(paletteChecks.length,72);
  assert.deepEqual(paletteChecks.filter(x=>!x.valid),[],"Every theme must retain the selected artwork mode");
  // Match Riyan's reported Sakura Dark / Illustrated / Fluid Ripple state.
  await settings();await page.locator('[data-theme-choice="sakura-dark"]').click();
  await page.locator("#mk-glass-enabled").check();
  await page.locator('#mk-web-art input[value="illustrated"]').check();
  const headerArt=await page.evaluate(()=>{
   const read=el=>{const s=getComputedStyle(el);return [s.backgroundImage,s.backgroundSize,s.backgroundPosition,s.backgroundRepeat]};
   return {actual:read(document.querySelector(".workspace-header")),sample:read(document.querySelector('.mk-art-sample[data-art-sample="illustrated"] span'))};
  });
  assert.deepEqual(headerArt.actual,headerArt.sample,"Hosted illustrated header must match its preview with glass enabled");
  assert.deepEqual(headerArt.actual[1].split(", "),["100% 100%","100% 100%","auto 480%"]);
  assert.equal((headerArt.actual[0].match(/gradient\(/g)||[]).length,2,"Glass must not shift the motif into an unconfigured fourth layer");
  assert.match(headerArt.actual[3],/repeat-x/);
  await page.locator('[data-action="close-dialog"]').first().click();
  await page.waitForFunction(()=>document.querySelector("#mk-ripple-background")?.dataset.mkLens==="true");
  assert.match(await bg.evaluate(el=>getComputedStyle(el).backgroundImage),/sakura\.svg/);
  await page.mouse.move(10,10);
  await page.waitForFunction(()=>!document.querySelector("#mk-ripple-background")?.hasAttribute("data-mk-rippling"));
  await page.screenshot({path:path.join(shots,"library-sakura-dark-ripple.png"),animations:"disabled"});
  // Compare painted pixels in the OUTER thirds, not just a CSS URL or centre.
  const header=page.locator(".workspace-header");
  const headerPaint=await header.screenshot({animations:"disabled"});
  await header.evaluate(el=>el.style.setProperty("--mk-motif","linear-gradient(transparent,transparent)"));
  const headerFlat=await header.screenshot({animations:"disabled"});
  await header.evaluate(el=>el.style.removeProperty("--mk-motif"));
  const headerCoverage=await page.evaluate(async ([a,b])=>{
   async function pixels(src){const i=new Image();i.src="data:image/png;base64,"+src;await i.decode();const c=document.createElement("canvas");c.width=i.width;c.height=i.height;const g=c.getContext("2d");g.drawImage(i,0,0);return g.getImageData(0,0,c.width,c.height)}
   const x=await pixels(a),y=await pixels(b),changed=[0,0,0],total=[0,0,0];
   for(let row=0;row<x.height;row++)for(let col=0;col<x.width;col++){const n=(row*x.width+col)*4,k=Math.min(2,Math.floor(col*3/x.width));total[k]++;if(Math.abs(x.data[n]-y.data[n])+Math.abs(x.data[n+1]-y.data[n+1])+Math.abs(x.data[n+2]-y.data[n+2])>30)changed[k]++}
   return changed.map((n,i)=>n/total[i]);
  },[headerPaint.toString("base64"),headerFlat.toString("base64")]);
  assert.ok(headerCoverage[0]>.015&&headerCoverage[2]>.015,"Artwork must visibly paint both outer thirds of the header: "+JSON.stringify(headerCoverage));

  const blossomClip={x:1000,y:100,width:380,height:260};
  const blossom=await page.screenshot({clip:blossomClip});
  await bg.evaluate(el=>el.style.setProperty("--mk-motif","linear-gradient(transparent,transparent)"));
  const noBlossom=await page.screenshot({clip:blossomClip});
  assert.notDeepEqual(blossom,noBlossom,"Actual Sakura artwork must be painted on the ripple plane");
  await bg.evaluate(el=>el.style.removeProperty("--mk-motif"));
  await settings();await page.locator('[data-theme-choice="liquid-glass"]').click();
  await page.locator('[data-action="close-dialog"]').first().click();
  // App default, category and explicit component precedence.
  await settings();await page.locator("#mk-ripple-enabled").uncheck();
  await page.locator(".mk-ripple-overrides summary").click();
  await page.locator("#mk-ripple-controls-mode").selectOption("on");
  await page.locator("#mk-ripple-background-mode").selectOption("off");
  await page.locator('[data-action="close-dialog"]').first().click();
  await bg.waitFor({state:"detached"});
  assert.equal(await page.locator("html").getAttribute("data-ripple-enabled"),"off");
  await lens.evaluate(el=>el.dataset.mkRipple="off");
  await page.mouse.move(15,15);await move();assert.equal(await lens.getAttribute("data-mk-rippling"),null);
  await page.locator(".mk-adjacent-lens").hover();
  await page.waitForFunction(()=>document.querySelector(".mk-adjacent-lens")?.dataset.mkRippling==="true");
  await settings();await page.locator("#mk-ripple-enabled").check();
  await page.locator(".mk-ripple-overrides summary").click();
  await page.locator("#mk-ripple-controls-mode").selectOption("inherit");
  await page.locator("#mk-ripple-background-mode").selectOption("inherit");
  await page.locator('[data-action="close-dialog"]').first().click();
  await lens.evaluate(el=>el.removeAttribute("data-mk-ripple"));
  await page.mouse.move(15,15);
  await page.waitForFunction(()=>!document.querySelector(".mk-adjacent-lens")?.hasAttribute("data-mk-rippling")&&!document.querySelector(".mk-optics-lens")?.hasAttribute("data-mk-rippling"));
  await move();
  await page.waitForFunction(()=>document.querySelector(".mk-optics-lens")?.dataset.mkRippling==="true");
  const waveState=()=>lens.evaluate(el=>{
   const filter=document.getElementById(el.style.getPropertyValue("--mk-glass-lens").match(/#([^"]+)/)[1]),image=filter.querySelector('[result="waveTexture0"]'),mix=filter.querySelector('[result="waveMixed0"]');
   return image?{href:image.getAttribute("href"),width:+image.getAttribute("width"),amplitude:+mix.getAttribute("k3")}:null;
  });
  await page.waitForFunction(()=>{const el=document.querySelector(".mk-optics-lens"),filter=document.getElementById(el.style.getPropertyValue("--mk-glass-lens").match(/#([^"]+)/)[1]);return +filter.querySelector('[result="waveMixed0"]')?.getAttribute("k3")>.22});
  const first=await waveState();
  const ripple=await lens.screenshot({animations:"disabled",path:path.join(shots,"glass-live-ripple.png")});
  await page.waitForFunction(width=>{const el=document.querySelector(".mk-optics-lens"),filter=document.getElementById(el.style.getPropertyValue("--mk-glass-lens").match(/#([^"]+)/)[1]);return +filter.querySelector('[result="waveTexture0"]')?.getAttribute("width")>width+24},first.width);
  const next=await waveState();
  assert.equal(next.href,first.href,"Wave texture is never re-encoded or swapped");
  assert.equal(await mapHref(),base,"Static lens map remains identical during motion");
  const later=await lens.screenshot({animations:"disabled",path:path.join(shots,"glass-live-ripple-later.png")});
  assert.notDeepEqual(later,ripple,"Expanding waves change optical pixels over time");
  await page.waitForFunction(()=>!document.querySelector(".mk-optics-lens")?.hasAttribute("data-mk-rippling"));
  const settled=await lens.screenshot({animations:"disabled"});
  assert.notDeepEqual(ripple,settled,"Wave optically distorts the backdrop, independent of hover");
  assert.equal(await mapHref(),base,"Settled lens keeps cached map");
  await page.mouse.move(15,15);await move();
  await page.waitForFunction(()=>document.querySelector(".mk-optics-lens")?.dataset.mkRippling==="true");
  await page.locator(".mk-adjacent-lens").hover();
  await page.waitForFunction(()=>document.querySelector(".mk-adjacent-lens")?.dataset.mkRippling==="true");
  assert.equal(await lens.getAttribute("data-mk-rippling"),"true","Previous surface keeps its travelling wave");
  await setMotion("off");
  assert.equal(await lens.getAttribute("data-mk-rippling"),null);
  assert.equal(await mapHref(),base);
  await setMotion("normal");
  await page.emulateMedia({reducedMotion:"reduce"});await page.mouse.move(15,15);await move();
  assert.equal(await lens.getAttribute("data-mk-rippling"),null);
  await page.emulateMedia({reducedMotion:"no-preference"});
  await setMotion("reduced");await page.evaluate(()=>window.getSelection().removeAllRanges());
  await lens.dblclick();
  assert.equal(await page.evaluate(()=>window.getSelection().toString()),"","Button text is not selectable");
  await page.evaluate(()=>{
   const box=document.createElement("div");box.id="mk-selection-test";box.style.cssText="position:fixed;left:50px;top:240px;z-index:10000;background:white;color:black;padding:10px";
   box.innerHTML='<input class="field" type="search" value="Editable"><p>Selectable</p>';document.querySelector("#app").append(box);
  });
  const editable=page.locator("#mk-selection-test input");await editable.dblclick({position:{x:24,y:15}});
  assert.equal(await editable.evaluate(el=>el.selectionEnd-el.selectionStart),8);
  await page.locator("#mk-selection-test p").dblclick({position:{x:25,y:8}});
  assert.equal(await page.evaluate(()=>window.getSelection().toString()),"Selectable");
  await page.evaluate(()=>{document.querySelector("#mk-selection-test").remove();window.getSelection().removeAllRanges()});
  await lens.evaluate(el=>el.style.setProperty("backdrop-filter","saturate(145%)","important"));
  const flat=await lens.screenshot({animations:"disabled"});
  const pixelChanges=async (before,after)=>page.evaluate(async ([a,b])=>{
   async function pixels(src){const i=new Image();i.src="data:image/png;base64,"+src;await i.decode();const c=document.createElement("canvas");c.width=i.width;c.height=i.height;const g=c.getContext("2d");g.drawImage(i,0,0);return g.getImageData(0,0,c.width,c.height)}
   const x=await pixels(a),y=await pixels(b);let edge=0,center=0;
   for(let row=24;row<x.height-24;row++)for(let col=2;col<x.width-2;col++){
    const i=(row*x.width+col)*4;const delta=Math.abs(x.data[i]-y.data[i])+Math.abs(x.data[i+1]-y.data[i+1])+Math.abs(x.data[i+2]-y.data[i+2]);
    if(delta>40){if(col<18||col>x.width-18)edge++;else if(col>40&&col<x.width-40)center++;}
   }return {edge,center};
  },[before.toString("base64"),after.toString("base64")]);
  const changes=await pixelChanges(refracted,flat);
  assert.ok(changes.edge>30,JSON.stringify(changes));
  assert.ok(changes.center<30,"Idle fluid centre must stay calm: "+JSON.stringify(changes));
  const moving=await pixelChanges(ripple,settled),movingLater=await pixelChanges(later,settled);
  assert.ok(Math.max(moving.center,movingLater.center)>30,"Actual wave must distort the interior backdrop: "+JSON.stringify({moving,movingLater}));
  await page.evaluate(()=>document.querySelector("#mk-optics-fixture").remove());

  await page.keyboard.press("u");await page.waitForFunction(()=>document.documentElement.dataset.theme==="liquid-glass-light");
  await page.screenshot({path:path.join(shots,"library-liquid-glass-light.png"),animations:"disabled"});
  await settings();
  const lightDialog=await page.locator("dialog[open]").evaluate(el=>({tone:document.documentElement.dataset.glassTone,background:getComputedStyle(el).backgroundColor,scrim:getComputedStyle(el,"::backdrop").backgroundColor,filter:getComputedStyle(el,"::backdrop").backdropFilter}));
  assert.equal(lightDialog.tone,"light");
  assert.match(lightDialog.background,/rgba\(/);
  assert.ok(Number(lightDialog.background.split(",").at(-1).replace(")",""))>=.68,JSON.stringify(lightDialog));
  assert.equal(lightDialog.filter,"none");
  await page.screenshot({path:path.join(shots,"settings-liquid-glass-light.png"),animations:"disabled"});
  await page.locator('[data-action="close-dialog"]').first().click();
  await page.setViewportSize({width:390,height:844});
  await page.screenshot({path:path.join(shots,"library-liquid-glass-mobile.png"),animations:"disabled"});
  await page.setViewportSize({width:1440,height:1000});
  await page.keyboard.press("u");await page.waitForFunction(()=>document.documentElement.dataset.theme==="liquid-glass");
  await page.locator('main [data-series="mangaka-original-demo-quiet-orbit"]').click();
  await page.getByRole("button",{name:"Start reading"}).click();
  // The placeholder img is created before its IndexedDB blob arrives.
  const waitForPage=()=>page.waitForFunction(()=>[...document.querySelectorAll("#page-surface img")].some(img=>img.complete&&img.naturalWidth>0&&img.getBoundingClientRect().bottom>0&&img.getBoundingClientRect().top<innerHeight));
  await waitForPage();
  assert.equal(await page.locator("#page-surface img").first().evaluate(el=>getComputedStyle(el).backdropFilter),"none");
  assert.equal(await page.locator("#app").evaluate(el=>getComputedStyle(el).backgroundImage),"none");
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
  await context.setOffline(true);await page.reload();await page.getByRole("heading",{name:"Library",exact:true}).waitFor();await page.locator('main [data-series="mangaka-original-demo-quiet-orbit"]').waitFor();
  assert.equal(await page.locator("html").getAttribute("data-theme-art"),"illustrated");
  assert.equal(await page.locator("html").getAttribute("data-theme"),"liquid-glass");
  assert.equal(await page.locator("html").getAttribute("data-motion"),"reduced");
  assert.equal(errors.length,0,errors.join("\n"));assert.deepEqual(external,[]);
  console.log("PASS: hosted subpath, exact tiny file size, four sample titles, theme artwork, scroll depth, keyboard slider and bookmark states, all reader modes, offline reload, no external requests");
 }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exit(1)});
