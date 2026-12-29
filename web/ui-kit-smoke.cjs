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
  await page.locator('#split-demo [role=separator]').focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator('#split-demo [role=separator]').getAttribute('aria-valuenow'),'52');
  await page.keyboard.press('End');
  assert.equal(await page.locator('#split-demo [role=separator]').getAttribute('aria-valuenow'),'80');
  await page.locator('#reset-split').click();
  assert.equal(await page.locator('#split-demo [role=separator]').getAttribute('aria-valuenow'),'50');
  await page.getByRole('button',{name:'Name',exact:true}).click();
  assert.equal(await page.locator('#data-grid tbody tr').first().getAttribute('data-id'),'1');
  await page.getByRole('button',{name:'Name',exact:true}).click();
  assert.equal(await page.locator('#data-grid tbody tr').first().getAttribute('data-id'),'3');
  await page.locator('[data-rui-grid-search]').fill('images');
  assert.equal(await page.locator('#data-grid tbody tr[data-id]').count(),1);
  await page.locator('#data-grid [data-rui-grid-all]').check();
  assert.match(await page.locator('#data-grid output').innerText(),/1 selected/);
  await page.getByRole('button',{name:'Details for Illustrations'}).click();
  assert.match(await page.locator('[data-detail-row]').innerText(),/Original artwork/);
  await page.getByRole('textbox',{name:'Status for Illustrations'}).fill('Ready');
  await page.getByRole('textbox',{name:'Status for Illustrations'}).press('Tab');
  assert.match(await page.locator('#grid-feedback').innerText(),/Updated status/);
  await page.getByRole('button',{name:'Forest',exact:true}).click();
  await page.locator('[data-theme-color=accent]').fill('#121234');
  await page.locator('#theme-font').selectOption('mono');
  await page.locator('#theme-export').click();
  const theme=JSON.parse(await page.locator('#theme-json').inputValue());
  assert.equal(theme.palette.accent,'#121234');assert.equal(theme.font,'mono');
  await page.getByRole('button',{name:'Sakura',exact:true}).click();
  await page.locator('#theme-json').fill(JSON.stringify(theme));
  await page.locator('#theme-import').click();
  assert.equal(await page.locator('[data-theme-color=accent]').inputValue(),'#121234');
  await page.locator('#theme-json').fill(JSON.stringify({...theme,geometry:{...theme.geometry,curve:999}}));
  await page.locator('#theme-import').click();
  assert.match(await page.locator('#theme-feedback').innerText(),/Theme not applied/);
  assert.equal(await page.locator('[data-theme-color=accent]').inputValue(),'#121234');
  await page.locator('#theme-font').selectOption('system');
  await page.setViewportSize({width:390,height:844});
  for(const key of ['framed','split','command','bento','dock']){
   await page.locator('[data-layout="'+key+'"]').click();
   const overflow=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,wide:[...document.querySelectorAll('.rui-workspace>*,.rui-card,.rui-rail')].filter(el=>el.getBoundingClientRect().right>innerWidth+1).map(el=>[el.id||el.className,Math.round(el.getBoundingClientRect().right)])}));
   assert.ok(overflow.scroll<=overflow.width+1,'mobile overflow: '+key+' '+JSON.stringify(overflow));
  }
  assert.deepEqual(errors,[]);assert.deepEqual(external,[]);console.log('UI kit: five layouts, light mode, controls, mobile widths, no external requests passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
