// Real Windows WebView2 smoke test; no live comic website or personal library.
// Run on a disposable Windows CI runner with Rust, Node, Playwright and JSZip.
const assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawn,execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'../..');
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
 const env={...process.env,MANGAKA_ROOT:temp,MANGA_DOWNLOADER_EXE:fixture,MANGAKA_TEST_CBZ:archive,MANGAKA_QA:'1',WEBVIEW2_USER_DATA_FOLDER:path.join(temp,'webview-profile')};
 const proc=spawn(exe,[],{env,cwd:temp,stdio:'ignore'});
 try{
  const report=path.join(temp,'mangas','library','preferences.json');
  let result;
  for(let i=0;i<600;i++){
   if(proc.exitCode!==null)throw Error('Native executable exited: '+proc.exitCode);
   try{result=JSON.parse(fs.readFileSync(report,'utf8')).qaReport}catch{}
   if(result)break;
   await delay(500);
  }
  assert.ok(result,'No in-app QA report; check WebView2 startup and build with --features qa');
  for(const test of result.results||[])console.log('PASS: '+test);
  assert.ok(result.ok,result.error||JSON.stringify(result.errors));
 }finally{
  proc.kill();await delay(500);
  fs.rmSync(temp,{recursive:true,force:true,maxRetries:10,retryDelay:300});
 }
})().catch(e=>{console.error(e);process.exitCode=1});
