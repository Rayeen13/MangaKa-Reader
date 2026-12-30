// Real Chromium desktop frontend, mock native transport; Windows CI separately tests real IPC.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
let playwright;try{playwright=require('playwright')}catch{playwright=require('../../source-project/node_modules/playwright')}
const image=fs.readFileSync(path.join(__dirname,'../../source-project/tests/Folder Example/Arabic/Chapter 1/001.png')).toString('base64');
(async()=>{
 const browser=await playwright.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
 const page=await browser.newPage({viewport:{width:1920,height:1080}});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(({image})=>{
  const state=new Map(),titles=[{id:'a',title:'First comic',type:'manga',genres:['Action','Adventure'],publicationStatus:'ongoing'},{id:'b',title:'A very long manga title that deliberately wraps across many more than three lines so the full title is visible in a modern tooltip without changing the position of the cover',type:'manga',genres:['Adventure'],publicationStatus:'completed'}];
  window.__TAURI__={event:{listen:async()=>()=>{}},core:{invoke:async(name,args)=>{
   switch(name){
    case 'library_status':return {root:'QA/mangas'};
    case 'library_all':return args.store==='series'?titles:[];
    case 'library_state_get':return state.get(args.key)||null;
    case 'library_state_put':state.set(args.key,args.value);return null;
    case 'connector_status':return {version:'2.0',ready:window.__mkConnectorReady!==false};
    case 'guest_open':window.__mkGuestSearchURL=args.url;return 'qa-browser';
    case 'guest_url':return window.__mkGuestSearchURL||null;
    case 'connector_catalog':window.__mkCatalogueCalls=(window.__mkCatalogueCalls||0)+1;return {total:2,offset:0,limit:24,items:titles.map(t=>({...t,url:'https://example.org/title/'+t.id,cover:'https://example.org/art/'+t.id+'.png',languages:['en'],description:'Original fixture',status:'ongoing'}))};
    case 'connector_list':return {url:args.url,title:'First comic',grabber:'Fixture',chapters:[{number:"1",language:"en",group:"QA"}],languages:{values:["en"],all:true}};
    case 'connector_cover':return {cover:'data:image/png;base64,'+image};
    default:return null;
   }
  }}};
 },{image});
 await page.goto(pathToFileURL(path.resolve(__dirname,'../frontend/index.html')).href);
 const click=action=>page.locator('[data-action="'+action+'"]:visible').first().click();
 await page.getByRole('heading',{name:'Library',exact:true}).waitFor();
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
  await page.setViewportSize({width:1322,height:900});
  const compactGeometry=await page.evaluate(()=>({frame:document.querySelector("#app").getBoundingClientRect().top,header:document.querySelector(".workspace-header").getBoundingClientRect().top}));
  const paneBounds=await page.locator(".mk-workspace-scroll").boundingBox();
  await page.mouse.move(paneBounds.x+100,paneBounds.y+100);
  await page.mouse.wheel(0,-2200);
  await page.waitForFunction(()=>document.querySelector(".mk-workspace-scroll").scrollTop===0);
  await page.mouse.wheel(0,-900);
  await page.waitForTimeout(150);
  assert.deepEqual(await page.evaluate(()=>({frame:document.querySelector("#app").getBoundingClientRect().top,header:document.querySelector(".workspace-header").getBoundingClientRect().top})),compactGeometry,"Upward wheel across the top boundary at restored window size");
  await page.setViewportSize({width:1920,height:1080});
  await page.locator("#qa-scroll-filler").evaluate(el=>el.remove());
  await page.locator(".mk-workspace-scroll").evaluate(el=>el.scrollTop=0);

  assert.equal(await page.locator(".workspace-rail").evaluate(el=>getComputedStyle(el).backgroundColor),"rgba(0, 0, 0, 0)");
  await page.locator(".mk-shell-toggle").click();
  await page.waitForFunction(()=>document.documentElement.dataset.shellRail==="compact"&&document.querySelector(".workspace-rail").getBoundingClientRect().width<70);
  await page.locator(".mk-shell-toggle").click();
  await page.waitForFunction(()=>document.querySelector(".workspace-rail").getBoundingClientRect().width>=224);

 assert.equal(await page.locator('dialog[open] #mk-onboarding').count(),0,'Existing library must not be interrupted');
 await click("dashboard");await page.getByRole("heading",{name:"Dashboard",exact:true}).waitFor();
 assert.equal(await page.locator('[data-kind="progress"][data-value="all"] strong').innerText(),"2");
 assert.equal(await page.locator('[data-kind="progress"][data-value="unread"] strong').innerText(),"2");
 await click("dash-categories");await page.getByRole("heading",{name:"Categories",exact:true}).waitFor();
 await page.locator('[data-kind="genre"][data-value="Adventure"]').click();
 assert.equal(await page.locator("main [data-series]").count(),2);
 await page.locator("#mk-dash-exact").check();assert.equal(await page.locator("main [data-series]").count(),1);
 await click("dash-categories");await page.locator('[data-kind="genre"][data-value="Action"]').click();
 assert.equal(await page.locator("main [data-series]").count(),1);
 await click("dash-clear");assert.equal(await page.locator("main [data-series]").count(),2);


 const assertWorkspaceModal=async()=>{
  await page.waitForFunction(()=>{
   const d=document.querySelector("dialog[open]"),a=document.querySelector("#app");if(!d||!a)return false;
   const b=d.getBoundingClientRect(),f=a.getBoundingClientRect(),l=Math.max(0,f.left),r=Math.min(document.documentElement.clientWidth,f.right),t=Math.max(0,f.top),bottom=Math.min(document.documentElement.clientHeight,f.bottom);
   return Math.abs((b.left+b.right-l-r)/2)<2&&Math.abs((b.top+b.bottom-t-bottom)/2)<2&&b.left>=l-1&&b.right<=r+1&&b.top>=t-1&&b.bottom<=bottom+1;
  },{},{timeout:5000});
 };
 await click('settings');
 await assertWorkspaceModal();
 await page.locator("#mk-shell-compact").check();
 await assertWorkspaceModal();
 await page.setViewportSize({width:1322,height:900});
 await assertWorkspaceModal();
 await page.locator("#mk-shell-compact").uncheck();
 await assertWorkspaceModal();
 await page.setViewportSize({width:1920,height:1080});
 await assertWorkspaceModal();
 await page.locator("#mk-shell-layout").selectOption("classic");
 assert.equal(await page.locator("html").getAttribute("data-shell-layout"),"classic");
 await page.locator("#mk-shell-layout").selectOption("inset");
 assert.equal(await page.locator("html").getAttribute("data-shell-layout"),"inset");

 const modal=await page.locator('dialog[open]').boundingBox();assert.ok(modal.width>modal.height,JSON.stringify(modal));
 await page.locator('dialog [data-action="storage"]').click();await assertWorkspaceModal();await page.getByRole('button',{name:'Back to previous settings screen'}).click();await assertWorkspaceModal();
 assert.ok(await page.locator('.mk-theme-carousel').isVisible());
 await click('welcome-tour');
 assert.match(await page.locator('#mk-onboarding').innerText(),/does not collect personal information/);
 await page.locator('#mk-tour-next').click();await page.locator('[data-theme-choice="'+'jade-light'+'"]').click();
 await page.locator('#mk-tour-art input[value=illustrated]').check();
 assert.equal(await page.locator('#mk-tour-art').getAttribute('data-motif'),'jade');
 await page.locator('#mk-tour-next').click();await page.locator('#mk-profile-name').fill('Not saved');
 await page.locator('#mk-tour-skip').click();
 assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
 assert.equal(await page.locator('html').getAttribute('data-theme-art'),'plain');
 await click('local-profile');await page.locator('#mk-profile-name').fill('QA Reader');
 await page.locator('[data-avatar="mint"]').click();
 await page.locator('#mk-avatar-file').setInputFiles({name:'avatar.png',mimeType:'image/png',buffer:Buffer.from(image,'base64')});
 await page.locator('#mk-avatar-status').filter({hasText:'Photo ready'}).waitFor();
 await page.locator('#mk-profile-save').click();
 await page.locator('.mk-profile-button strong').filter({hasText:'QA Reader'}).waitFor();
 assert.match(await page.locator('.mk-profile-button img').getAttribute('src'),/^data:image\/jpeg;base64,/);
 await click('local-profile');assert.equal(await page.locator('#mk-profile-name').inputValue(),'QA Reader');
 await page.locator('#mk-profile-reset').click();
 await page.locator('#library-desktop-layout').selectOption('fluid');
 const sizes=async selector=>page.locator(selector).evaluateAll(nodes=>nodes.map(n=>({w:n.getBoundingClientRect().width,h:n.getBoundingClientRect().height})));
 const fluid=await sizes('.mk-fluid .cover');assert.equal(fluid.length,2);assert.ok(fluid.every(x=>x.w<=181&&Math.abs(x.w/x.h-2/3)<.025),JSON.stringify(fluid));
 // Exercise uneven titles in all portrait layouts, just like the reported screenshot.
 const coversAtLevel=async()=>{
  const rects=await page.locator('.mk-offline-card .cover').evaluateAll(nodes=>nodes.map(n=>({top:n.getBoundingClientRect().top,w:n.getBoundingClientRect().width,h:n.getBoundingClientRect().height})));
  assert.equal(rects.length,2);assert.ok(Math.abs(rects[0].top-rects[1].top)<1,JSON.stringify(rects));
  const names=await page.locator('.mk-offline-card .mk-card-name').evaluateAll(nodes=>nodes.map(n=>({height:n.clientHeight,scroll:n.scrollHeight,line:parseFloat(getComputedStyle(n).lineHeight),clamp:getComputedStyle(n).webkitLineClamp})));
  assert.ok(names.every(n=>n.clamp==='2'&&Math.abs(n.height-2*n.line)<2),JSON.stringify(names));
  assert.ok(names.some(n=>n.scroll>n.height+1),'Expected a genuinely truncated title');
 };
 for(const layout of ['cards','grid','fluid']){
  await page.locator('#library-desktop-layout').selectOption(layout);await coversAtLevel();
 }
 const longName=page.locator('.mk-offline-card .mk-card-name').filter({hasText:'A very long manga title'});
 const fullTitle=await longName.textContent();
 await longName.hover();await page.locator('#mk-card-tooltip').waitFor();
 assert.equal(await page.locator('#mk-card-tooltip').textContent(),fullTitle);
 const tipBounds=await page.locator('#mk-card-tooltip').boundingBox();
 assert.ok(tipBounds.x>=0&&tipBounds.y>=0&&tipBounds.x+tipBounds.width<=1920&&tipBounds.y+tipBounds.height<=1080);
 await page.mouse.move(2,2);await page.locator('#mk-card-tooltip').waitFor({state:'detached'});
 await longName.locator('..').focus();await page.locator('#mk-card-tooltip').waitFor();await page.keyboard.press('Escape');await page.locator('#mk-card-tooltip').waitFor({state:'detached'});

 // A print-only keyboard reference, with no art or library in the PDF.
 await page.evaluate(()=>{window.print=()=>window.__shortcutPrinted=true});
 await click("settings");await click("reader-shortcuts");
 await page.locator('#mk-shortcuts').waitFor();
 await page.locator('[data-action="shortcut-print"]').click();
 await page.waitForFunction(()=>window.__shortcutPrinted===true);
 await page.emulateMedia({media:'print'});
 const printLayout=await page.evaluate(()=>({app:getComputedStyle(document.querySelector('#app')).display,sheet:getComputedStyle(document.querySelector('#mk-shortcuts')).display,actions:getComputedStyle(document.querySelector('.mk-shortcut-actions')).display}));
 assert.equal(printLayout.app,'none');assert.notEqual(printLayout.sheet,'none');assert.equal(printLayout.actions,'none');
 const pdf=await page.pdf({format:'A4'});assert.equal(pdf.subarray(0,5).toString(),'%PDF-');
 await page.emulateMedia({media:'screen'});await click('shortcut-back');await click('close-dialog');
 // Test paired palettes through the real settings and keyboard event path.
 for(const [base,other] of [['dark','light'],['onyx','onyx-light'],['midnight','midnight-light'],['jade','jade-light'],['burgundy','burgundy-light'],['lavender','lavender-light'],['mocha','mocha-light'],['ocean','ocean-light'],['sepia','sepia-dark'],['sakura','sakura-dark'],['nord','nord-dark'],['liquid-glass','liquid-glass-light']]){
  await click('settings');await page.locator('[data-theme-choice="'+base+'"]').click();
  const mode=await page.evaluate(()=>getComputedStyle(document.documentElement).colorScheme);
  await click('close-dialog');await page.keyboard.press('u');
  await page.waitForFunction(other=>document.documentElement.dataset.theme===other,other);
  assert.notEqual(await page.evaluate(()=>getComputedStyle(document.documentElement).colorScheme),mode);
  await page.keyboard.press('u');await page.waitForFunction(base=>document.documentElement.dataset.theme===base,base);
 }
 // Verify local SVGs decode in Chromium and the artwork modes really change the painted surfaces.
 const motifs=['graphite','paper','onyx','midnight','jade','burgundy','lavender','mocha','ocean','sakura','frost','liquid-glass'];
 const decoded=await page.evaluate(async motifs=>Promise.all(motifs.map(async motif=>{const image=new Image();image.src='./theme-art/'+motif+'.svg';await image.decode();return image.naturalWidth})),motifs);
 assert.ok(decoded.every((w,i)=>w===(motifs[i]==="liquid-glass"?900:720)));
 await click('settings');await page.locator('[data-theme-choice="'+'sakura'+'"]').click();
 await page.locator('#mk-settings-art input[value=header]').check();
 const background=selector=>page.locator(selector).evaluate(el=>getComputedStyle(el).backgroundImage);
 assert.match(await background('.workspace-header'),/sakura\.svg/);
 assert.doesNotMatch(await background('#app'),/sakura\.svg/);
 // Compare the actual painted band against the selected miniature,
 // not merely whether an SVG URL appears in the header.
 const checkHeaderArt=async()=>{
  const checks=await page.evaluate(()=>{
   const header=document.querySelector(".workspace-header"),preview=document.querySelector('.mk-art-sample[data-art-sample="header"] span');
   const style=el=>{const c=getComputedStyle(el);return {size:c.backgroundSize,position:c.backgroundPosition,repeat:c.backgroundRepeat,image:c.backgroundImage}};
   return {header:style(header),preview:style(preview),width:header.clientWidth};
  });
  assert.deepEqual(checks.header,checks.preview,"Header and miniature must share the same crop, layers and tiling");
  assert.deepEqual(checks.header.size.split(", "),["100% 100%","100% 100%","auto 480%"]);
  assert.equal((checks.header.image.match(/gradient\(/g)||[]).length,2,"Two gradients plus one motif, even when glass is enabled");
  assert.match(checks.header.repeat,/repeat-x/);
 };
 await checkHeaderArt();
 const artGlass=page.locator("#mk-glass-enabled");
 const previousGlass=await artGlass.isChecked();
 await artGlass.check();await checkHeaderArt();
 await page.setViewportSize({width:1322,height:900});await checkHeaderArt();
 await page.setViewportSize({width:1920,height:1080});
 if(!previousGlass)await artGlass.uncheck();

 await page.locator('#mk-settings-art input[value=illustrated]').check();
 assert.match(await background('#app'),/sakura\.svg/);
 assert.equal(await page.locator('html').getAttribute('data-theme-art'),'illustrated');
 await click('close-dialog');await page.keyboard.press('u');
 assert.equal(await page.locator('html').getAttribute('data-theme'),'sakura-dark');
 assert.equal(await page.locator('html').getAttribute('data-theme-art'),'illustrated');
 assert.match(await background('.workspace-header'),/sakura\.svg/);
 await page.emulateMedia({media:'print'});assert.doesNotMatch(await background('.workspace-header'),/sakura\.svg/);await page.emulateMedia({media:'screen'});
 await click('settings');await page.locator('#mk-settings-art input[value=plain]').check();
 assert.doesNotMatch(await background('.workspace-header'),/sakura\.svg/);
 assert.doesNotMatch(await background('#app'),/sakura\.svg/);
 await page.locator('[data-theme-choice="'+'liquid-glass'+'"]').click();
 await page.locator('#mk-settings-art input[value=illustrated]').check();
 assert.match(await background('#app'),/liquid-glass\.svg/);
 const glass=await page.locator('dialog[open]').evaluate(el=>({blur:getComputedStyle(el).backdropFilter,bg:getComputedStyle(el).backgroundColor,motion:getComputedStyle(el).animationName}));
 assert.match(glass.blur,/blur/);assert.match(glass.bg,/rgba/);assert.match(glass.motion,/mk-panel-enter/);
 await page.waitForFunction(()=>document.querySelector("dialog[open]")?.dataset.mkLens==="true");
 const opticalStyle=await page.locator("dialog[open]").evaluate(el=>({computed:getComputedStyle(el).backdropFilter,inline:el.style.backdropFilter,map:el.style.getPropertyValue("--mk-glass-lens"),engine:document.documentElement.dataset.glassEngine}));assert.match(opticalStyle.computed,/url\(/,JSON.stringify(opticalStyle));
 await page.locator('#mk-glass-profile').focus();
 await page.waitForFunction(()=>document.querySelector('dialog[open] #mk-glass-profile')?.hasAttribute('data-mk-lens'));
 assert.match(await page.locator('#mk-glass-profile').evaluate(el=>getComputedStyle(el).backdropFilter),/url\(/);
 await page.locator('#mk-glass-depth').press('End');
 await page.locator('#mk-glass-tint').press('End');
 await page.locator('#mk-glass-reset').click();
 assert.equal(await page.locator('#mk-glass-depth').inputValue(),'12');
 assert.equal(await page.locator('#mk-glass-profile').inputValue(),'lens');
 assert.equal(await page.locator('#mk-glass-frequency').inputValue(),'24');
 assert.equal(await page.locator('#mk-glass-tint').inputValue(),'12');
 assert.equal(await page.locator('#mk-glass-strength').inputValue(),'48');
 assert.equal(await page.locator('#mk-glass-blur').inputValue(),'1');

 assert.ok(await page.locator('svg filter feDisplacementMap').count()>0);
 await page.locator('[data-glass-preset="fluid"]').click();
 const lensSample=page.locator('.mk-glass-lens-sample');
 await lensSample.scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('.mk-glass-lens-sample')?.dataset.mkLens==="true");
 const sampleBox=await lensSample.boundingBox();
 await page.mouse.move(sampleBox.x+10,sampleBox.y+10);await page.mouse.move(sampleBox.x+sampleBox.width/2,sampleBox.y+sampleBox.height/2,{steps:5});
 await page.waitForFunction(()=>document.querySelector('.mk-glass-lens-sample')?.dataset.mkRippling==="true");
 await page.locator('#mk-motion-off').check();assert.equal(await lensSample.getAttribute('data-mk-rippling'),null);
 await page.locator('#mk-motion-off').uncheck();await page.locator('#mk-glass-reset').click();
 assert.equal(await page.locator('dialog .mk-theme-card').first().evaluate(el=>getComputedStyle(el).userSelect),'none');

 await page.locator('[data-theme-choice="'+'sakura'+'"]').click();
 await page.locator('#mk-glass-enabled').check();
 assert.equal(await page.locator('html').getAttribute('data-glass'),'on');
 assert.equal(await page.locator('html').getAttribute('data-theme'),'sakura');
 await page.locator('#mk-glass-enabled').uncheck();
 assert.equal(await page.locator('html').getAttribute('data-glass'),'off');
 await page.locator('[data-theme-choice="'+'liquid-glass'+'"]').click();
 await page.emulateMedia({reducedMotion:'reduce'});assert.equal(await page.locator('dialog[open]').evaluate(el=>getComputedStyle(el).animationName),'none');
 await page.emulateMedia({reducedMotion:'no-preference'});
 await page.locator('#mk-motion-reduce').check();
 assert.equal(await page.locator('html').getAttribute('data-motion'),'reduced');
 await page.locator('#mk-motion-off').check();
 assert.equal(await page.locator('html').getAttribute('data-motion'),'off');
 assert.equal(await page.locator('#mk-motion-reduce').isDisabled(),true);
 assert.equal(await page.locator('dialog[open]').evaluate(el=>getComputedStyle(el).animationName),'none');
 await page.locator('#mk-motion-off').uncheck();
 assert.equal(await page.locator('html').getAttribute('data-motion'),'normal');
 await page.locator('#mk-card-ratio').selectOption('compact');
 assert.equal(await page.locator('html').getAttribute('data-card-ratio'),'compact');
 await page.locator('#mk-card-actions').selectOption('hover');
 assert.equal(await page.locator('html').getAttribute('data-card-actions'),'hover');
 await page.locator('#mk-card-ratio').selectOption('manga');
 await page.locator('#mk-card-actions').selectOption('always');
 const picker=await page.locator('#mk-glass-profile').evaluate(el=>CSS.supports('appearance','base-select')?getComputedStyle(el,'::picker(select)').borderRadius:null);
 if(picker!==null)assert.equal(picker,'15px');
 // Verify the actual normal button, dialog close button and each workspace
 // segment in the light theme, not merely the settings material preview.
 await page.locator('[data-theme-choice="'+'liquid-glass-light'+'"]').click();
 const checkOpticalButton=async locator=>{
  await locator.waitFor();
  await locator.scrollIntoViewIfNeeded();
  const element=await locator.elementHandle();
  await page.waitForFunction(el=>el.dataset.mkLens==="true",element);
  await element.dispose();
  const style=await locator.evaluate(el=>{const s=getComputedStyle(el);return {radius:s.borderTopLeftRadius,background:s.backgroundImage,shadow:s.boxShadow,filter:s.backdropFilter}});
  assert.equal(style.radius,"999px",JSON.stringify(style));assert.match(style.background,/radial-gradient/);assert.match(style.shadow,/inset/);assert.match(style.filter,/url\(/);
 };
 await checkOpticalButton(page.locator('dialog[open] .icon-btn[data-action="close-dialog"]'));
 await click('close-dialog');
 const checkSwitch=async expected=>{
  const group=page.locator('.workspace-switch:visible').first();
  const active=group.locator('button.active'),inactive=group.locator('button:not(.active)');
  assert.equal(await active.getAttribute('data-action'),expected);
  await checkOpticalButton(active);
  const style=await inactive.evaluate(el=>{const s=getComputedStyle(el);return {radius:s.borderTopLeftRadius,background:s.backgroundColor,image:s.backgroundImage,shadow:s.boxShadow,filter:s.backdropFilter,lens:el.hasAttribute('data-mk-lens')}});
  assert.deepEqual(style,{radius:"999px",background:"rgba(0, 0, 0, 0)",image:"none",shadow:"none",filter:"none",lens:false});
  assert.equal(await group.evaluate(el=>getComputedStyle(el).backdropFilter),"none");
 };
 await checkSwitch('mode-offline');
 await page.evaluate(()=>window.__mkConnectorReady=false);
 await click('mode-online');await checkSwitch('mode-online');
 const retry=page.locator('[data-action="online-check"]');
 await retry.waitFor();assert.equal(await retry.innerText(),'Retry');await checkOpticalButton(retry);
 await page.evaluate(()=>window.__mkConnectorReady=true);await retry.click();await retry.waitFor({state:'detached'});
 await page.locator('#connection-pill').filter({hasText:'Connector ready'}).waitFor();
 assert.equal(await retry.count(),0,'A healthy connector needs no Check button');
 await click('mode-offline');await checkSwitch('mode-offline');
 await click('settings');await page.locator('[data-theme-choice="'+'dark'+'"]').click();await click('close-dialog');
 await click('mode-online');await click('online-catalog');
 await page.locator('#catalog-search').fill('test');await page.locator('#catalog-form button[type=submit]').click();
 await page.waitForFunction(()=>document.querySelectorAll('.mk-catalog-art').length===2);
 const checkCatalogue=async()=>{
  for(const layout of ['cards','grid','fluid','list']){
   await page.locator('#desktop-catalog-layout').selectOption(layout);
   for(const width of [1920,1320,768,360]){
    await page.setViewportSize({width,height:900});
    const covers=await sizes('.mk-title .mk-cover');
    assert.equal(covers.length,2);
    assert.ok(covers.every(x=>x.w<=(layout==="list"?93:181)&&Math.abs(x.w/x.h-(2/3))<.035),JSON.stringify({width,layout,covers}));
    if(layout!=="list"){const columns=await page.locator('.mk-collection').last().evaluate(el=>getComputedStyle(el).gridTemplateColumns.split(" ").length);assert.equal(columns,width>=1251?6:width>=841?4:width>=561?3:2);
      const cards=await sizes('.mk-title.card');assert.ok(cards.every(c=>c.h<=350&&Math.abs(c.w/c.h-2/3)<.025),JSON.stringify({width,layout,cards}));}
   }
  }
 };
 await checkCatalogue();
 await page.setViewportSize({width:1320,height:900});
 const before=await page.locator('[data-action="catalog-save"]').first().evaluate(el=>getComputedStyle(el).backgroundColor);
 await click('catalog-save');
 await page.locator('[data-action="catalog-save"][data-saved="true"].mk-state-active').waitFor();
 await page.locator('[data-action="catalog-save"][data-saved="true"]:not([disabled])').waitFor();
 await page.waitForFunction(()=>{const f=document.querySelector("#app").getBoundingClientRect(),t=document.querySelector("#toast").getBoundingClientRect();return t.width>0&&Math.abs((f.left+f.right-t.left-t.right)/2)<2});
 await page.locator('[data-action="catalog-save"][data-saved="true"]').click();
 await page.locator('[data-action="catalog-save"][data-saved="false"]:not([disabled])').first().waitFor();
 assert.equal(await page.locator('[data-action="catalog-save"][data-saved="true"]').count(),0);
 await click('catalog-save');await page.locator('[data-action="catalog-save"][data-saved="true"]:not([disabled])').waitFor();

 assert.notEqual(await page.locator('[data-action="catalog-save"][data-saved="true"]').evaluate(el=>getComputedStyle(el).backgroundColor),before);
 await click('online-popular');await page.getByRole('heading',{name:'Popular titles',exact:true}).waitFor();
 await page.waitForFunction(()=>document.querySelectorAll('.mk-catalog-art').length===2);
 await checkCatalogue();
 await page.setViewportSize({width:1320,height:900});
 await page.locator('#desktop-catalog-layout').selectOption('cards');
 // Hovering a non-interactive title overlay still reveals the long title;
 // the cover underneath remains the actual click target.
 const onlineName=page.locator('.mk-title .mk-card-name').filter({hasText:'A very long manga title'});
 const onlineBounds=await onlineName.boundingBox();
 await page.mouse.move(onlineBounds.x+onlineBounds.width/2,onlineBounds.y+onlineBounds.height/2);
 await page.waitForFunction(name=>document.querySelector("#mk-card-tooltip")?.textContent===name,await onlineName.textContent());
 await page.mouse.move(2,2);await page.locator('#mk-card-tooltip').waitFor({state:'detached'});
 await click('catalog-open');
 await page.locator('[data-action="online-save"][data-saved="true"].mk-state-active').waitFor();
 await page.locator('[data-action="online-save"]').click();
 await page.locator('[data-action="online-save"][data-saved="false"]:not([disabled])').waitFor();
 assert.equal(await page.locator('[data-action="series-updates"]').count(),0);
 await page.locator('[data-action="online-save"]').click();
 await page.locator('[data-action="online-save"][data-saved="true"]:not([disabled])').waitFor();
 await page.locator('[data-action="series-updates"]').waitFor();

 await click('desktop-back');
 await page.getByRole('heading',{name:'Popular titles',exact:true}).waitFor();
 await click('online-saved');await page.waitForFunction(()=>document.querySelector('.mk-saved-cover')?.naturalWidth>0);
 for(const width of [1920,1320,768,360]){
  await page.setViewportSize({width,height:900});
  const compact=await page.locator('.mk-saved-actions').first().evaluate(el=>{
   const buttons=[...el.querySelectorAll('button')],rects=buttons.map(b=>b.getBoundingClientRect());
   const card=el.closest('article').getBoundingClientRect();return {height:card.height,ratio:card.width/card.height,buttons:rects.map(r=>({y:r.y,h:r.height,w:r.width,inside:r.left>=card.left&&r.right<=card.right+.5&&r.bottom<=card.bottom+.5&&r.top>=card.top})),labels:buttons.slice(1).map(b=>b.getAttribute('aria-label'))};
  });
  assert.ok(compact.height<350&&Math.abs(compact.ratio-2/3)<.025,JSON.stringify(compact));
  assert.equal(compact.buttons.length,4);assert.ok(compact.buttons.every(b=>b.h<=44&&b.w>=32&&b.inside));
  assert.ok(compact.buttons.every(b=>b.h<=44));assert.ok(compact.labels.every(Boolean));
 }
 await page.setViewportSize({width:1320,height:900});
 await page.locator('body').click({position:{x:5,y:5}});
 await page.keyboard.press('Backspace');await page.getByRole('heading',{name:'Popular titles',exact:true}).waitFor();
 await click('desktop-back');await page.getByRole('heading',{name:'Find titles',exact:true}).waitFor();
 await click('desktop-back');await page.getByRole('heading',{name:'Sources',exact:true}).waitFor();
 await click('desktop-back');await page.getByRole('heading',{name:'Library',exact:true}).waitFor();
 // Regression: a non-MangaDex provider must not dispatch to the MangaDex catalogue.
 await click('mode-online');await click('online-popular');
 await page.waitForFunction(()=>document.querySelectorAll('.mk-catalog-art').length===2);
 const calls=await page.evaluate(()=>window.__mkCatalogueCalls);
 await page.locator('#catalog-search').fill('mieruko');
 await page.locator('#search-provider').selectOption('arenascan.com');
 await page.getByRole('heading',{name:'Find titles',exact:true}).waitFor();
 assert.equal(await page.locator('.mk-catalog-art').count(),0);
 assert.match(await page.locator('#catalog-form button[type=submit]').innerText(),/Search arenascan.com/);
 await page.locator('#catalog-search').press('Enter');
 await page.waitForFunction(()=>!!window.__mkGuestSearchURL);
 assert.equal(new URL(await page.evaluate(()=>window.__mkGuestSearchURL)).hostname,'duckduckgo.com');
 assert.equal(new URL(await page.evaluate(()=>window.__mkGuestSearchURL)).searchParams.get('q'),'mieruko manga site:arenascan.com');
 assert.equal(await page.evaluate(()=>window.__mkCatalogueCalls),calls);
 await click('desktop-back');await page.getByRole('heading',{name:'Find titles',exact:true}).waitFor();
 assert.equal(await page.locator('#search-provider').inputValue(),'arenascan.com');
 assert.equal(await page.locator('#catalog-search').inputValue(),'mieruko');
 await page.locator('#search-provider').selectOption('mangadex.org');
 await page.locator('#catalog-form button[type=submit]').click();
 await page.waitForFunction(()=>document.querySelectorAll('.mk-catalog-art').length===2);
 assert.equal(await page.evaluate(()=>window.__mkCatalogueCalls),calls+1);
 assert.deepEqual(errors,[]);
 console.log('PASS: real Chromium catalogue/saved covers, aligned portrait covers, fixed two-line title slots, hover/focus tooltips, six-column compact card geometry at 1920/1320/768, keyboard and button navigation');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
