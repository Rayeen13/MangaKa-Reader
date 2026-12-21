// Real Windows WebView2 smoke test; no live comic website or personal library.
// Run on a disposable Windows CI runner with Rust, Node, Playwright and JSZip.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawn,execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
const {chromium}=require(path.join(root,'source-project/node_modules/playwright'));
const JSZip=require(path.join(root,'source-project/node_modules/jszip'));
const delay=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 if(process.platform!=='win32')throw Error('A real Windows/WebView2 environment is required.');
 const exe=path.resolve(process.argv[2]||path.join(root,'desktop/src-tauri/target/release/mangaka-reader.exe'));
 assert.ok(fs.existsSync(exe),'Build the Windows executable first.');
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'mangaka-native-qa-'));
 const fixture=path.join(temp,'manga-downloader.exe'),archive=path.join(temp,'Fixture.cbz');
 const zip=new JSZip();
 const png=fs.readFileSync(path.join(root,'source-project/tests/Folder Example/Arabic/Chapter 1/001.png'));
 zip.file('001.png',png);zip.file('002.png',png);
 fs.writeFileSync(archive,await zip.generateAsync({type:'nodebuffer'}));
 execFileSync('rustc',[path.join(__dirname,'native-fixture-cli.rs'),'-o',fixture],{stdio:'inherit'});
 const port=9227, endpoint='http://127.0.0.1:'+port;
 const env={...process.env,MANGAKA_ROOT:temp,MANGA_DOWNLOADER_EXE:fixture,MANGAKA_TEST_CBZ:archive,WEBVIEW2_USER_DATA_FOLDER:path.join(temp,'webview-profile'),WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS:'--remote-debugging-port='+port+' --remote-debugging-address=127.0.0.1'};
 const proc=spawn(exe,[],{env,cwd:temp,stdio:'ignore'});let browser;
 try{
  for(let i=0;i<100;i++){
   if(proc.exitCode!==null)throw Error('Native executable exited: '+proc.exitCode);
   try{const r=await fetch(endpoint+'/json/version');if(r.ok)break}catch{}
   await delay(300);
  }
  browser=await chromium.connectOverCDP(endpoint,{timeout:30000});
  let page;
  for(let i=0;i<50;i++){page=browser.contexts().flatMap(c=>c.pages()).find(p=>p.url().includes('tauri.localhost')||p.url().startsWith('tauri://'));if(page)break;await delay(200)}
  assert.ok(page,'Local Tauri WebView not found');
  page.setDefaultTimeout(30000);let errors=[];
  page.on('pageerror',e=>{errors.push(String(e));console.error('PAGEERROR:',e.message)});
  page.on('dialog',d=>d.accept());
  await page.getByRole('heading',{name:'Library',exact:true}).waitFor();
  assert.equal(await page.locator('[data-action="install"]:visible').count(),0);
  const native=()=>page.evaluate(()=>window.MangaKaDesktop.library.status());
  const click=action=>page.locator('[data-action="'+action+'"]:visible').first().click();
  assert.equal((await native()).chapters,0);
  console.log('PASS: real native window, trusted IPC, isolated disk library, desktop install control hidden');

  // Native connector uses the compiled synthetic CLI, not a mocked IPC.
  await click('mode-online');await click('online-link');
  await page.locator('#online-url').fill('https://example.org/title/mangaka-qa');
  await page.locator('#url-form button[type=submit]').click();
  await page.getByRole('heading',{name:'MangaKa QA Fixture',exact:true}).waitFor();
  await page.locator('#online-lang').selectOption('en');
  assert.equal(await page.locator('#desktop-selection-count').textContent(),'0 of 2 selected');
  await page.locator('#desktop-select-all').check();
  await click('desktop-download-selected');
  await page.waitForFunction(()=>document.body.innerText.includes('2 chapters ready offline.'),null,{timeout:90000});
  assert.equal((await native()).chapters,2);
  await click('online-save');await click('mode-offline');
  await page.getByText('MangaKa QA Fixture',{exact:true}).first().waitFor();
  await page.locator('[data-series]:visible').first().click();
  await page.getByRole('heading',{name:'MangaKa QA Fixture',exact:true}).waitFor();
  await click('bookmark-series');
  await page.getByRole('button',{name:'Start reading',exact:true}).click();
  await page.locator('#page-surface img').first().waitFor();
  await page.locator('#page-surface img').first().evaluate(img=>img.decode());
  await click('next-page');await page.waitForFunction(()=>document.querySelector('#page-seek')?.value==='2');
  await click('bookmark-page');await click('reader-settings');
  await page.locator('#menu-mode').selectOption('webtoon');
  await page.locator('#reader-mode').waitFor();
  assert.equal(await page.locator('#reader-mode').inputValue(),'webtoon');
  await click('back-series');await click('bookmarks');
  await page.getByRole('heading',{name:'Bookmarks',exact:true}).waitFor();
  await page.locator('#bookmark-layout').selectOption('list');
  await page.locator('[data-action="bookmark-open"]:visible').first().waitFor();
  console.log('PASS: real native list, selected download, CBZ extraction to disk, reader navigation, page/series bookmark, layout switching');

  // Browser input sends a real ZIP into the desktop archive importer and Rust
  // disk store. Native OS picker interaction is a separate manual check.
  await click('library');await click('import');
  await page.locator('#files').setInputFiles(path.join(root,'source-project/tests/test-library.zip'));
  await page.locator('#import-title').fill('QA Local Import');
  await page.locator('#import-submit').click();
  await page.getByRole('heading',{name:'QA Local Import',exact:true}).waitFor({timeout:90000});
  assert.ok((await native()).chapters>2);
  await click('edit-series');await page.locator('#edit-title').fill('QA Renamed');
  await page.locator('#series-edit button[type=submit]').click();
  await page.getByRole('heading',{name:'QA Renamed',exact:true}).waitFor();
  await click('delete-series');await page.getByRole('heading',{name:'Library',exact:true}).waitFor();
  assert.equal((await native()).chapters,2);
  assert.deepEqual(errors,[]);
  console.log('PASS: ZIP import, rename, complete deletion that preserves the other series, zero uncaught JS errors');
 }finally{
  if(browser)await browser.close().catch(()=>{});
  proc.kill();await delay(500);
  fs.rmSync(temp,{recursive:true,force:true,maxRetries:10,retryDelay:300});
 }
})().catch(e=>{console.error(e);process.exitCode=1});
