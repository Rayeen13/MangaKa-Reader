// Real Chromium fixture reproducing nested cover/title containers and SPA reuse.
const assert=require('node:assert/strict'),path=require('node:path');
let playwright;try{playwright=require('playwright')}catch{playwright=require('../../source-project/node_modules/playwright')}
(async()=>{
 const browser=await playwright.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage();const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const id='a25cd4ce-cde7-4c85-88c3-9d04a9070c16',other='a9ac0295-0e9a-4965-a2e7-edfdcf81681f';
  const markup=(name,uuid=id)=>`<article id="${name}" style="display:grid;grid-template-columns:80px 1fr;gap:8px;width:400px;margin:8px"><a href="/title/${uuid}"><img width="70" height="100" alt="cover"></a><div class="manga-card"><a href="/title/${uuid}/fixture"><img width="10" height="10" alt="">Fixture</a><p>Chapter 1</p></div></article>`;
  await page.route('https://mangadex.org/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body><section>'+markup('first')+markup('repeat')+markup('other',other)+'</section></body>'}));
  await page.addInitScript({path:path.resolve(__dirname,'../src-tauri/src/guest-metadata.js')});
  await page.addInitScript({content:require('node:fs').readFileSync(path.resolve(__dirname,'../source-policy.js'),'utf8')+'\n'+require('node:fs').readFileSync(path.resolve(__dirname,'../src-tauri/src/guest-addon.js'),'utf8')});
  await page.goto('https://mangadex.org/');
  await page.waitForFunction(()=>document.querySelectorAll('mangaka-actions').length>=3);
  const counts=()=>page.locator('article').evaluateAll(cards=>cards.map(c=>c.querySelectorAll('mangaka-actions').length));
  assert.deepEqual(await counts(),[1,1,1]);
  const metadata=await page.locator('#first').evaluate(el=>{const span=document.createElement('span');span.innerHTML='<i itemprop="genre">Action, Adventure</i><i data-publication-status="ongoing"></i>';el.append(span);return window.__mangakaReadMetadata(el)});
  assert.deepEqual(metadata,{genres:['Action','Adventure'],status:'ongoing'});
  const initial=await page.locator('#first mangaka-actions').elementHandle();
  await page.locator('#first p').evaluate(p=>p.textContent='Chapter 2');
  await page.waitForTimeout(350);
  assert.deepEqual(await counts(),[1,1,1]);
  assert.ok(await initial.evaluate(el=>el.isConnected),'Do not recreate valid rows');
  await page.locator('#first').evaluate((el,uuid)=>el.querySelectorAll('a').forEach(a=>a.href='/title/'+uuid+'/new'),other);
  await page.waitForFunction(uuid=>document.querySelector('#first mangaka-actions')?.dataset.mangakaTarget.includes(uuid),other);
  assert.deepEqual(await counts(),[1,1,1]);
  await page.locator('#first').evaluate(el=>el.innerHTML='<p>Empty recycled card</p>');
  await page.waitForTimeout(350);
  assert.deepEqual(await counts(),[0,1,1]);
  await page.locator('#first').evaluate((el,html)=>el.outerHTML=html,markup('first',id));
  await page.waitForFunction(()=>document.querySelectorAll('mangaka-actions').length===3);
  assert.deepEqual(await counts(),[1,1,1]);
  // Carousel structure from the inspected custom-site layout: the image
  // wrapper clips overflow and the positioned slide owns the action strip.
  await page.route('https://example.org/**',r=>r.fulfill({contentType:'text/html',body:`<!doctype html><div style="overflow:hidden;width:400px;height:224px"><div style="display:flex;gap:8px">${['one','two'].map(slug=>`<div class="owl-item active" style="position:relative;width:176px;height:224px;flex-shrink:0"><div style="width:fit-content;height:fit-content"><div style="width:176px;height:224px;overflow:hidden"><a href="/comic/${slug}"><img width="176" height="224" alt="cover"></a></div></div></div>`).join('')}</div></div>`}));
  await page.goto('https://example.org/home');
  await page.waitForFunction(()=>document.querySelectorAll('.owl-item mangaka-actions').length===2);
  const slides=await page.locator('.owl-item').evaluateAll(items=>items.map(slide=>{
   const rect=slide.getBoundingClientRect(),row=slide.querySelector('mangaka-actions'),r=row.getBoundingClientRect();
   return {count:slide.querySelectorAll('mangaka-actions').length,h:rect.height,inside:r.top>=rect.top&&r.bottom<=rect.bottom&&r.left>=rect.left&&r.right<=rect.right,target:row.dataset.mangakaTarget,position:getComputedStyle(row).position};
  }));
  assert.ok(slides.every(s=>s.count===1&&s.h===224&&s.inside&&s.position==='absolute'),JSON.stringify(slides));
  assert.notEqual(slides[0].target,slides[1].target);assert.deepEqual(errors,[]);
  await page.route('https://comicatch.com/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><article><a href="/manga/demo"><img width="70" height="100">Demo</a><p>Chapter 1</p></article>'}));
  await page.goto('https://comicatch.com/');
  await page.waitForTimeout(350);
  assert.equal(await page.locator('mangaka-actions').count(),0,'Browser-only source must not get unsupported actions');
  console.log('PASS: one injected row per nested card, same-title cards remain independent, SPA updates retain/reconcile rows');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
