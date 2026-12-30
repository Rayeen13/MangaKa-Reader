// Generate the packaged desktop frontend from the exact existing browser build.
// No npm install, Tailwind rebuild, or edit to the original browser index needed.
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const root = path.resolve(__dirname,'..');
const dist = path.join(__dirname,'frontend');
const browserIndex=path.join(root,'index.html');
// Git for Windows can check text out as CRLF (core.autocrlf=true). Patch
// anchors use LF, so normalize only our in-memory build inputs. Never rewrite
// the source browser HTML or its original line endings.
const normalizeText = text => text.replace(/\r\n/g, '\n');
const readText = filename => normalizeText(fs.readFileSync(filename, 'utf8'));
const original = fs.readFileSync(browserIndex,'utf8');
let html = normalizeText(original);
function replaceOne(before,after){
  const index=html.indexOf(before);
  if(index<0 || html.indexOf(before,index+before.length)>=0)throw new Error('Desktop adapter does not match the browser build: '+before.slice(0,100));
  html=html.slice(0,index)+after+html.slice(index+before.length);
}
replaceOne('</head>', '<script src="./host-bridge.js" defer></script>\n</head>');
// Inline initialization runs before deferred scripts; put the adapter at body
// start without defer. Tauri's global API is injected before DOM parsing.
replaceOne('<script src="./host-bridge.js" defer></script>','<script src="./host-bridge.js"></script>');
replaceOne('if(location.protocol==="http:"&&["localhost","127.0.0.1"].includes(location.hostname)){',
  'if(window.MangaKaDesktop?.connector){try{const d=await window.MangaKaDesktop.connector.status();if(d.version==="2.0"){bridge.connected=true;bridge.ready=!!d.ready;}}catch{}}else if(location.protocol==="http:"&&["localhost","127.0.0.1"].includes(location.hostname)){');
// The status is checked automatically. Only offer a retry after a failure;
// do not render an unnecessary Check button once the connector is ready.
replaceOne('bridge.checked=true;bridge.connected=false;bridge.ready=false;bridge.token=null;',
  'if(bridge.checking)return;bridge.checking=true;bridge.checked=false;bridge.connected=false;bridge.ready=false;bridge.token=null;\n if(workspaceMode==="online"&&!reader&&!embedOpen)onlineView();');
replaceOne('if(workspaceMode==="online"&&!reader&&!embedOpen)onlineView();else if($("#connection-pill"))$("#connection-pill").textContent=bridgeLabel();',
  'bridge.checking=false;bridge.checked=true;\n if(workspaceMode==="online"&&!reader&&!embedOpen)onlineView();else if($("#connection-pill"))$("#connection-pill").textContent=bridgeLabel();');
replaceOne("(!bridge.connected?'Start the bundled local server for live catalogues and downloads.", "(!bridge.checked?'Checking the local connector…':!bridge.connected?'Start the bundled local server for live catalogues and downloads.");
replaceOne('+btn("refresh","Check","online-check","btn")', '+(bridge.checked&&!bridge.ready?btn("refresh","Retry","online-check","btn"):"")');
replaceOne('function enterOnline(tab="sources"){if(reader)', 'function enterOnline(tab="sources"){const entering=workspaceMode!=="online";if(reader)');
replaceOne('if(!bridge.checked)checkBridge()', 'if(entering||!bridge.checked)checkBridge()');
replaceOne('async function api(name,data,raw=false){',
  'async function api(name,data,raw=false){\n if(window.MangaKaDesktop?.connector)return window.MangaKaDesktop.connector.request(name,data,raw);');
replaceOne('Start the bundled local server for live catalogues and downloads.',
  'Native connector is not responding. Restart MangaKa and check the CLI.');
replaceOne('Place the manga-downloader CLI next to the launcher or add it to PATH.',
  'Place manga-downloader.exe beside MangaKa-Reader.exe or the launcher, or add it to PATH.');
// Keep the shared confirmation + deletion behavior unchanged. Desktop source
// controls now read the actual current guest URL (including SPA navigation).
replaceOne('case"embedded-save":loadOnlineSeries(embeddedURL,"","save");return true;',
  'case"embedded-save":window.MangaKaDesktop.tool("save");return true;');
replaceOne('case"embedded-download":loadOnlineSeries(embeddedURL,"","download");return true;',
  'case"embedded-download":window.MangaKaDesktop.tool("download");return true;');
require("./desktop-patches.cjs")(html,replaceOne,readText);
require("../shared/dashboard-patches.cjs")(replaceOne,p=>readText(path.join(root,p)),true);
html=require("../shared/inset-shell-patches.cjs")(html);
replaceOne("</head>",'<link rel="stylesheet" href="./desktop-ui.css">\n</head>');
replaceOne("</body>",'<script>'+readText(path.join(root,"shared/reading-controls.js"))+'\n'+readText(path.join(root,"shared/workspace-overlays.js"))+'\nwindow.MangaKaWorkspaceOverlays=RuiWorkspaceOverlays.attach("#app:has(>.workspace-header)");</script>\n</body>');
fs.mkdirSync(dist,{recursive:true});
// Avoid touching unchanged assets, otherwise Cargo may unnecessarily rebuild.
function writeIfDifferent(target, bytes) {
  const buffer=Buffer.isBuffer(bytes)?bytes:Buffer.from(bytes);
  if (!fs.existsSync(target) || !fs.readFileSync(target).equals(buffer)) fs.writeFileSync(target,buffer);
}
writeIfDifferent(path.join(dist,'index.html'),html);
writeIfDifferent(path.join(dist,'host-bridge.js'),readText(path.join(__dirname,'content-filter.js'))+'\n'+readText(path.join(__dirname,'host-bridge.js')));
writeIfDifferent(path.join(dist,'desktop-ui.css'),readText(path.join(__dirname,'desktop-ui.css'))+'\n'+readText(path.join(__dirname,'theme-variants.css'))+'\n'+readText(path.join(__dirname,'profile.css'))+'\n'+readText(path.join(__dirname,'theme-art.css'))+'\n'+readText(path.join(root,'shared/reading-controls.css'))+'\n'+readText(path.join(root,'shared/liquid-glass.css'))+'\n'+readText(path.join(root,'shared/motion.css'))+'\n'+readText(path.join(root,'shared/collection-layout.css'))+'\n'+readText(path.join(root,'shared/modal-layout.css'))+'\n'+readText(path.join(root,'shared/inset-shell.css'))+'\n'+readText(path.join(root,'shared/library-dashboard.css')));
fs.mkdirSync(path.join(dist,'theme-art'),{recursive:true});
for(const name of fs.readdirSync(path.join(__dirname,'theme-art')))writeIfDifferent(path.join(dist,'theme-art',name),readText(path.join(__dirname,'theme-art',name)));
for (const file of ['manifest.webmanifest','sw.js']) writeIfDifferent(path.join(dist,file),readText(path.join(root,file)));
fs.mkdirSync(path.join(dist,'icons'),{recursive:true});
for(const name of fs.readdirSync(path.join(root,'icons')))writeIfDifferent(path.join(dist,'icons',name),fs.readFileSync(path.join(root,'icons',name)));
if(fs.readFileSync(browserIndex,'utf8')!==original)throw new Error('Browser index unexpectedly changed');
console.log('Desktop frontend prepared. Browser index SHA-256:',crypto.createHash('sha256').update(original).digest('hex'));
