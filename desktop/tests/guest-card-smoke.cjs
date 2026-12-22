// Real Chromium fixture reproducing nested cover/title containers and SPA reuse.
const assert=require('node:assert/strict'),path=require('node:path');
let playwright;try{playwright=require('playwright')}catch{playwright=require('../../source-project/node_modules/playwright')}
(async()=>{
 const browser=await playwright.chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const page=await browser.newPage();
  const id='a25cd4ce-cde7-4c85-88c3-9d04a9070c16',other='a9ac0295-0e9a-4965-a2e7-edfdcf81681f';
  const markup=(name,uuid=id)=>`<article id="${name}" style="display:grid;grid-template-columns:80px 1fr;gap:8px;width:400px;margin:8px"><a href="/title/${uuid}"><img width="70" height="100" alt="cover"></a><div class="manga-card"><a href="/title/${uuid}/fixture"><img width="10" height="10" alt="">Fixture</a><p>Chapter 1</p></div></article>`;
  await page.route('https://mangadex.org/**',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><body><section>'+markup('first')+markup('repeat')+markup('other',other)+'</section></body>'}));
  await page.addInitScript({path:path.resolve(__dirname,'../src-tauri/src/guest-addon.js')});
  await page.goto('https://mangadex.org/');
  await page.waitForFunction(()=>document.querySelectorAll('mangaka-actions').length>=3);
  const counts=()=>page.locator('article').evaluateAll(cards=>cards.map(c=>c.querySelectorAll('mangaka-actions').length));
  assert.deepEqual(await counts(),[1,1,1]);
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
  console.log('PASS: one injected row per nested card, same-title cards remain independent, SPA updates retain/reconcile rows');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
