const assert=require('node:assert/strict'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const {chromium}=require('../source-project/node_modules/playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:900}});
  const errors=[],external=[];
  page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))external.push(r.url())});
  await page.goto(pathToFileURL(path.resolve(__dirname,'../.pages-dist/ui-kit.html')).href);
  for(const key of ['framed','split','command','bento','dock']){
   await page.locator('[data-layout="'+key+'"]').click();
   assert.equal(await page.locator('#layout-preview').getAttribute('data-rui-layout'),key);
   assert.match(await page.locator('#layout-code').inputValue(),new RegExp('data-rui-layout="'+key+'"'));
  }
  assert.equal(await page.locator('[data-rui-select-all]').evaluate(el=>el.indeterminate),true);
  await page.locator('[data-rui-select-all]').click();
  assert.equal(await page.locator('#checklist output').innerText(),'3 selected');
  await page.locator('[data-rui-item]').first().uncheck();
  assert.equal(await page.locator('[data-rui-select-all]').evaluate(el=>el.indeterminate),true);
  await page.locator('#tag-editor input').fill('Mystery');await page.locator('#tag-editor input').press('Enter');
  assert.equal(await page.locator('[data-rui-tags] .rui-chip').count(),3);
  await page.getByRole('button',{name:'Remove Mystery'}).click();assert.equal(await page.locator('[data-rui-tags] .rui-chip').count(),2);
  await page.locator('[data-rui-next]').click();assert.equal(await page.locator('#stepper [aria-current=step]').innerText(),'Configure');
  await page.locator('#block-search').fill('web');assert.equal(await page.locator('#search-results .rui-chip:visible').count(),1);
  await page.locator('#clear-search').click();assert.equal(await page.locator('#search-results .rui-chip:visible').count(),3);
  await page.locator('#load-demo').click();assert.equal(await page.locator('#load-demo').getAttribute('aria-busy'),'true');
  await page.waitForFunction(()=>document.querySelector('#load-status').textContent==='Done.');
  await page.locator('button[data-mode=light]').click();assert.equal(await page.locator('html').getAttribute('data-mode'),'light');
  await page.locator('#accent-color').fill('#0e9f6e');
  assert.equal(await page.locator('html').evaluate(el=>el.style.getPropertyValue('--accent')),'14 159 110');
  await page.locator('#reset-accent').click();
  assert.equal(await page.locator('html').evaluate(el=>el.style.getPropertyValue('--accent')),'');
  await page.locator('#motion-policy').selectOption('off');
  assert.equal(await page.locator('html').getAttribute('data-motion'),'off');
  await page.setViewportSize({width:390,height:844});
  for(const key of ['framed','split','command','bento','dock']){
   await page.locator('[data-layout="'+key+'"]').click();
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'mobile overflow: '+key);
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log('UI kit: five layouts, light mode, controls, mobile widths, no external requests passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
