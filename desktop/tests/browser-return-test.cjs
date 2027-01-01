// Exercises actual generated desktop navigation functions with a mock WebView.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const source=fs.readFileSync(path.join(__dirname,'../frontend/index.html'),'utf8');
function block(start,end){
 const from=source.indexOf(start),to=source.indexOf(end,from+start.length);
 assert.ok(from>=0&&to>from,start);
 return source.slice(from,to);
}
const code=[
 fs.readFileSync(path.join(__dirname,'../source-policy.js'),'utf8'),
 block('function desktopRefreshBrowserActions(url){','function desktopTabNavigated('),
 block('function closeEmbedded(){','\n'),
 block('let desktopTabs=[],desktopActiveTab=null;','function desktopTrackTab('),
 block('function mkNewSourceMetadata(','function mkDashFilterTitle('),
 block('async function loadOnlineSeries(','async function loadCatalog('),
 block('function browseSite(raw,resume=false,tabId=null){','\nif(desktopAvailable()){'),
 block('async function onlineAction(a,el){','\n}')+'\n}'
].join('\n');
const exercise=new Function('assert','requestedUrl','mkSourceMetadata','mkSourceFormat',`
 let workspaceMode="online",onlineTab="catalog",embedOpen=true,embeddedURL="https://example.org/search?q=series";
 let onlineListing=null,onlineBusy=false,onlineStage="",onlineError="",onlineURL="",selectedLanguage,selectedGroup,selectedType="manga";
 let events=[],opened=[],apiError=false,modalCount=0,catalogData=null,savedSources=[];
 const desktopSavedEntry=()=>null,desktopRememberListing=()=>{};const desktopCoverUrl=x=>x||null;const desktopBack=()=>false,desktopNavEnter=()=>{},desktopNavigation={update(){}},desktopVisualBind=()=>{},desktopVisualMarkup=()=>"";
 const window={MangaKaDesktop:{
  pauseSite(){events.push("pause")},resumeSite(){events.push("resume")},
  closeSite(){events.push("close")},openSite(url){opened.push(url)},setBounds(){},currentURL:async()=>embeddedURL
 }};
 const app={innerHTML:""},slot={getBoundingClientRect:()=>({x:0,y:0,width:800,height:600})};
 const document={querySelector:()=>null};
 const $=()=>slot, ResizeObserver=class{observe(){} disconnect(){}};
 const safeWebUrl=x=>x, say=()=>{},desktopAvailable=()=>true, noteSite=()=>{};
 const closeDialog=()=>{},header=()=>"",btn=()=>"",esc=x=>x,desktopTrackTab=()=>{},desktopTabMarkup=()=>"",onlineView=()=>{};
 const enterOnline=tab=>{closeEmbedded();onlineTab=tab;events.push("dashboard")};
 const api=async(name,data)=>{assert.equal(name,"list");assert.equal(data.url,requestedUrl);if(apiError)throw Error("Source unavailable");return {chapters:[]}};
 const batchDialog=()=>modalCount++;
 const setTimeout=fn=>{queued.push(fn)},queued=[];
 ${code}
 return (async()=>{
  await loadOnlineSeries("https://comicatch.com/manga/demo","","download");
  assert.equal(embedOpen,true,"Browser-only reader should stay open");assert.deepEqual(events,[]);
  await loadOnlineSeries(requestedUrl,"", "download");
  assert.equal(onlineTab,"series");assert.equal(embedOpen,false);assert.deepEqual(events,["pause"]);
  assert.equal(desktopBrowserPaused,true);
  await onlineAction("online-series-back",{});
  assert.equal(onlineTab,"catalog");assert.equal(embedOpen,true);
  assert.equal(embeddedURL,"https://example.org/search?q=series");
  assert.deepEqual(events,["pause","resume"]);assert.deepEqual(opened,[]);
  queued.splice(0).forEach(fn=>fn());assert.equal(modalCount,0,"Back must not reopen the batch dialog");
  apiError=true;
  await loadOnlineSeries(requestedUrl);
  assert.equal(onlineTab,"link");assert.equal(desktopBrowserPaused,true);
  await onlineAction("online-series-back",{});
  assert.equal(embedOpen,true);assert.equal(onlineError,"");
  assert.deepEqual(events,["pause","resume","pause","resume"]);
  await onlineAction("online-sources",{});
  assert.equal(embedOpen,false);assert.equal(desktopBrowserPaused,false);
  await onlineAction("online-series-back",{});
  assert.equal(onlineTab,"sources");assert.equal(events.at(-1),"dashboard");
 })();
`);
exercise(assert,process.env.MANGAKA_TEST_URL||"https://example.org/title",require("../../shared/library-dashboard.js").mkSourceMetadata,require("../../shared/library-dashboard.js").mkSourceFormat).then(()=>console.log('PASS: browser-origin chapter list, error return, no reload, and normal Sources navigation')).catch(e=>{console.error(e);process.exitCode=1});
