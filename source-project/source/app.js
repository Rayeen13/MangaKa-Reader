"use strict";
(() => {
const $=s=>document.querySelector(s), app=$("#app"), dialog=$("#dialog");
const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
const collator=new Intl.Collator(undefined,{numeric:true,sensitivity:"base"});
const sortByName=(a,b)=>collator.compare(a,b);
const LANGS={en:"English",ja:"Japanese",ko:"Korean",zh:"Chinese (Simplified)", "zh-TW":"Chinese (Traditional)",hi:"Hindi",ur:"Urdu",ar:"Arabic",es:"Spanish",fr:"French",de:"German",pt:"Portuguese",ru:"Russian",it:"Italian",id:"Indonesian",vi:"Vietnamese",th:"Thai",tr:"Turkish",pl:"Polish",ms:"Malay",fil:"Filipino",bn:"Bengali",ta:"Tamil",te:"Telugu",other:"Other"};
const PRESETS={manga:{label:"Manga",mode:"single",dir:"rtl"},manhwa:{label:"Manhwa",mode:"webtoon",dir:"ltr"},manhua:{label:"Manhua",mode:"webtoon",dir:"ltr"},comic:{label:"Comic",mode:"single",dir:"ltr"},webtoon:{label:"Webtoon",mode:"webtoon",dir:"ltr"}};
const paths={book:"M3 5c4 0 6 1 9 3 3-2 5-3 9-3v14c-4 0-6 1-9 3-3-2-5-3-9-3z M12 8v14",plus:"M12 5v14 M5 12h14",search:"M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16z M17 17l4 4",settings:"M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M4.9 4.9l2.1 2.1 M17 17l2.1 2.1 M19.1 4.9L17 7 M7 17l-2.1 2.1",arrow:"M19 12H5 M12 5l-7 7 7 7",left:"M15 18l-6-6 6-6",right:"M9 18l6-6-6-6",download:"M12 3v12 M7 10l5 5 5-5 M4 19h16",upload:"M12 16V4 M7 9l5-5 5 5 M4 20h16",close:"M6 6l12 12 M18 6L6 18",folder:"M3 7h7l2 2h9v10H3z M3 7V5h7l2 2",grid:"M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",list:"M8 6h13 M8 12h13 M8 18h13 M3 6h1 M3 12h1 M3 18h1",trash:"M4 7h16 M9 7V4h6v3 M6 7l1 14h10l1-14 M10 10v7 M14 10v7",expand:"M4 10V4h6 M14 4h6v6 M20 14v6h-6 M10 20H4v-6",globe:"M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M2 12h20 M12 2c5 6 5 14 0 20 M12 2c-5 6-5 14 0 20",eye:"M2 12s4-7 10-7 10 7 10 7-4 7-10 7-10-7-10-7z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",check:"M5 12l4 4 10-10",clock:"M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 6v6l4 2",moon:"M20 15a9 9 0 0 1-11-11 9 9 0 1 0 11 11z",archive:"M3 4h18v5H3z M5 9v11h14V9 M10 13h4",menu:"M4 6h16 M4 12h16 M4 18h16",heart:"M12 21l-8-8a5 5 0 0 1 8-6 5 5 0 0 1 8 6z"};
Object.assign(paths,{link:"M10 13a4 4 0 0 0 6 0l4-4a4 4 0 0 0-6-6l-2 2 M14 11a4 4 0 0 0-6 0l-4 4a4 4 0 0 0 6 6l2-2",refresh:"M20 7v5h-5 M4 17v-5h5 M5 7a8 8 0 0 1 14-2l1 2 M19 17a8 8 0 0 1-14 2l-1-2",play:"M8 5l12 7-12 7z",chart:"M3 20h18 M6 16v-5 M12 16V7 M18 16V3"});
const icon=(name,cls="k-icon")=>'<svg aria-hidden="true" class="'+cls+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+(paths[name]||paths.book)+'"/></svg>';
const btn=(name,label,action,style="btn",extra="")=>'<button class="'+style+'" data-action="'+action+'" '+extra+'>'+icon(name)+(label?'<span>'+esc(label)+'</span>':'')+'</button>';
const selected=(v,cur)=>v===cur?" selected":"";
const option=(v,label,cur)=>'<option value="'+esc(v)+'"'+selected(v,cur)+'>'+esc(label)+'</option>';
const langLabel=l=>LANGS[l]||(l?.startsWith("custom:")?l.slice(7):l)||"Other";
const langOptions=(cur,keys=Object.keys(LANGS))=>keys.map(k=>option(k,langLabel(k),cur)).join("");
const presetOptions=p=>Object.entries(PRESETS).map(([k,v])=>option(k,v.label,p)).join("");
const humanSize=n=>!Number.isFinite(n)?"Unknown":n<1024*1024?(n/1024).toFixed(0)+" KB":n<1024**3?(n/1024**2).toFixed(1)+" MB":(n/1024**3).toFixed(2)+" GB";
const safeLS={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
function installedDisplayMode(){return !!(globalThis.navigator?.standalone||["standalone","fullscreen","minimal-ui","window-controls-overlay"].some(mode=>window.matchMedia?.("(display-mode: "+mode+")").matches))}
function canInstallApp(){return !window.MangaKaDesktop&&!installedDisplayMode()&&(installPrompt||safeLS.get("mangaka-installed")!=="1")}
function markAppInstalled(){safeLS.set("mangaka-installed","1");document.querySelectorAll('[data-action="install"]').forEach(el=>el.remove())}
const defaults={theme:"dark",view:"grid",search:"",lang:"all",sort:"recent",mode:null,dir:null,fit:"height",width:940,brightness:100,gap:5,coverFirst:true};
let settings={...defaults};try{settings={...settings,...JSON.parse(safeLS.get("koma-settings")||"{}")}}catch{}
let seriesList=[], chapterList=[], currentSeries=null, reader=null, installPrompt=null, dialogFiles=[], storagePersistent=false, toastTimer, coverUrls=[], readerUrls=new Set(), observer, readerScrollHandler, pendingIO=0;
let storageMode="local", db=null;
const temp={series:new Map(),chapters:new Map(),pages:new Map()};
const storeNames=["series","chapters","pages"];
const req=r=>new Promise((resolve,reject)=>{r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
function openDB(){
 return new Promise((resolve,reject)=>{
  if(!globalThis.indexedDB)return reject(new Error("IndexedDB unavailable"));
  const r=indexedDB.open("koma-private-library-v1",1);
  r.onupgradeneeded=()=>{let d=r.result;d.createObjectStore("series",{keyPath:"id"});let c=d.createObjectStore("chapters",{keyPath:"id"});c.createIndex("seriesId","seriesId");let p=d.createObjectStore("pages",{keyPath:"id"});p.createIndex("chapterId","chapterId");};
  r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(new Error("Another tab is blocking the library"));
 });
}
async function all(store){return db?req(db.transaction(store,"readonly").objectStore(store).getAll()):[...temp[store].values()]}
async function get(store,id){return db?req(db.transaction(store,"readonly").objectStore(store).get(id)):temp[store].get(id)}
async function writes(entries){
 if(!db){for(const [s,value] of entries)temp[s].set(value.id,value);return;}
 await new Promise((resolve,reject)=>{let t=db.transaction([...new Set(entries.map(x=>x[0]))],"readwrite");t.oncomplete=resolve;t.onabort=()=>reject(t.error||new Error("Storage write aborted"));t.onerror=()=>reject(t.error);for(const [s,value] of entries)t.objectStore(s).put(value)});
}
async function delChapter(id){
 if(!db){temp.chapters.delete(id);for(const [k,p] of temp.pages)if(p.chapterId===id)temp.pages.delete(k);return;}
 await new Promise((resolve,reject)=>{const t=db.transaction(["chapters","pages"],"readwrite"),p=t.objectStore("pages");t.objectStore("chapters").delete(id);const c=p.index("chapterId").openKeyCursor(IDBKeyRange.only(id));c.onsuccess=()=>{let v=c.result;if(v){p.delete(v.primaryKey);v.continue()}};t.oncomplete=resolve;t.onabort=()=>reject(t.error);t.onerror=()=>reject(t.error)});
}
async function delSeries(id){await progressWrites;const s=seriesList.find(x=>x.id===id),ids=chapterList.filter(c=>c.seriesId===id).map(c=>c.id);bookmarks.series=bookmarks.series.filter(x=>x!==id);bookmarks.pages=bookmarks.pages.filter(x=>!ids.includes(x.id));persistBookmarks();for(const cid of ids)delete readings[cid];safeLS.set("mangaka-readings",JSON.stringify(readings));if(s?.sourceUrl){savedSources=savedSources.filter(x=>x.url!==s.sourceUrl&&!(sourceDomain(x.url)===sourceDomain(s.sourceUrl)&&x.title===s.title));saveOnline()}for(const c of chapterList.filter(c=>c.seriesId===id))await delChapter(c.id);if(db){await req(db.transaction("series","readwrite").objectStore("series").delete(id))}else temp.series.delete(id)}
async function refresh(){seriesList=await all("series");chapterList=await all("chapters")}
function say(msg,ms=4200){const t=$("#toast");t.textContent=msg;t.classList.remove("hidden");t.classList.add("toast-enter");clearTimeout(toastTimer);toastTimer=setTimeout(()=>{t.classList.add("hidden");t.classList.remove("toast-enter")},ms)}
function saveSettings(){safeLS.set("koma-settings",JSON.stringify(settings));document.documentElement.dataset.theme=settings.theme;document.documentElement.style.setProperty("--reader-width",settings.width+"px");document.documentElement.style.setProperty("--reader-bright",settings.brightness/100);document.documentElement.style.setProperty("--reader-gap",settings.gap+"px");const m=document.querySelector('meta[name=theme-color]');if(m)m.content=settings.theme==="dark"?"#121315":"#f4f3f0"}
function showDialog(html){dialog.innerHTML=html;if(!dialog.open)dialog.showModal();}
function dialogTitle(title,sub=""){return '<div class="flex items-start justify-between gap-5 border-b border-stroke p-5"><div><h2 class="text-lg font-semibold">'+esc(title)+'</h2>'+(sub?'<p class="mt-1 text-sm text-muted">'+esc(sub)+'</p>':'')+'</div>'+btn("close","","close-dialog","icon-btn btn-quiet",'aria-label="Close"')+'</div>'}
function closeDialog(){if(dialog.open)dialog.close()}
function clearCoverUrls(){for(const u of coverUrls)URL.revokeObjectURL(u);coverUrls=[]}
function clearReaderUrls(){for(const u of readerUrls)URL.revokeObjectURL(u);readerUrls.clear()}
/*WORKSPACE*/
function seriesChapters(id){return chapterList.filter(c=>c.seriesId===id).sort((a,b)=>sortByName(a.key,b.key)||sortByName(a.label,b.label)||sortByName(a.language,b.language))}
function getLanguages(id){return [...new Set(seriesChapters(id).map(c=>c.language))].sort((a,b)=>sortByName(langLabel(a),langLabel(b)))}
function latestChapter(id){return seriesChapters(id).filter(c=>c.lastRead).sort((a,b)=>b.lastRead-a.lastRead)[0]}
function firstChapter(id){return seriesChapters(id)[0]}
function coverPlaceholder(){return '<div class="absolute inset-0 flex items-center justify-center text-muted/50">'+icon("book","h-10 w-10")+'</div>'}
function sourceBadge(s){if(!s.sourceUrl)return "";let host=s.sourceDomain||sourceDomain(s.sourceUrl),img=typeof s.sourceIcon==="string"&&/^data:image\/(?:x-icon|png|gif|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(s.sourceIcon);return '<span class="source-badge" title="'+esc(host)+'">'+(img?'<img src="'+esc(s.sourceIcon)+'" alt="">':'<span class="source-initial">'+esc(host.slice(0,1).toUpperCase())+'</span>')+'<span>'+esc(host)+'</span></span>'}
function cardCover(s){return '<div class="cover relative w-full overflow-hidden rounded-xl" data-cover-id="'+esc(s.id)+'">'+coverPlaceholder()+sourceBadge(s)+'</div>'}
async function populateCovers(){
 const generation=++pendingIO;
 for(const e of document.querySelectorAll("[data-cover-id]")){
  const c=firstChapter(e.dataset.coverId);if(!c)continue;
  try{let edition=c.editions.color?"color":Object.keys(c.editions)[0],p=await get("pages",c.id+"|"+edition+"|0");if(!p||!e.isConnected||generation!==pendingIO)continue;
  let u=URL.createObjectURL(p.blob);coverUrls.push(u);let img=new Image();img.src=u;img.alt="";img.className="absolute inset-0 h-full w-full object-cover";img.loading="lazy";e.append(img)}catch{}
 }
}
function storageBanner(){if(storageMode!=="local")return '<div class="mb-5 rounded-xl border border-accent/40 bg-accent/5 p-3 text-sm text-ink">This browser is currently using session-only storage. Imported manga may disappear when you close the tab. Open through localhost or an HTTPS-hosted copy for reliable offline storage.</div>';return ""}
function libraryView(){
 workspaceMode="offline";libraryTab="library";closeEmbedded();
 if(reader)flushProgress();disconnectReader();reader=null;currentSeries=null;clearReaderUrls();clearCoverUrls();window.scrollTo(0,0);document.title="MangaKa — Your collection";
 let filtered=seriesList.filter(s=>(!settings.search||s.title.toLowerCase().includes(settings.search.toLowerCase()))&&(settings.lang==="all"||getLanguages(s.id).includes(settings.lang)));
 filtered.sort((a,b)=>settings.sort==="name"?sortByName(a.title,b.title):settings.sort==="chapters"?seriesChapters(b.id).length-seriesChapters(a.id).length:Math.max(b.updated||0,latestChapter(b.id)?.lastRead||0)-Math.max(a.updated||0,latestChapter(a.id)?.lastRead||0));
 const allLang=[...new Set(chapterList.map(c=>c.language))].sort((a,b)=>sortByName(langLabel(a),langLabel(b)));
 const last=chapterList.filter(c=>c.lastRead).sort((a,b)=>b.lastRead-a.lastRead)[0], ls=last&&seriesList.find(s=>s.id===last.seriesId);
 app.innerHTML=header()+'<main class="mx-auto max-w-7xl px-4 pb-16 pt-9 sm:px-7 sm:pt-11">'+storageBanner()+'<div class="mb-8 flex flex-wrap items-end justify-between gap-4"><div><h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">Library</h1><p class="mt-2 text-sm text-muted">'+seriesList.length+' series · '+chapterList.length+' chapters'+(storageMode==="local"?" · Stored on this device":"")+'</p></div></div>'+
 (ls?'<section class="mb-9"><h2 class="mb-3 text-sm font-medium text-muted">Continue reading</h2><button class="group flex w-full items-center gap-4 rounded-2xl border border-stroke bg-surface p-4 text-left transition hover:border-accent/50 sm:max-w-xl" data-read="'+esc(last.id)+'"><div class="w-14 shrink-0">'+cardCover(ls)+'</div><div class="min-w-0 flex-1"><div class="clip-one font-semibold">'+esc(ls.title)+'</div><p class="mt-1 text-xs text-muted">'+esc(last.label)+' · '+esc(langLabel(last.language))+' · Page '+((last.progress||0)+1)+'</p><div class="mt-3 h-1 w-full overflow-hidden rounded bg-stroke"><div class="h-full rounded bg-accent" style="width:'+Math.min(100,((last.progress||0)+1)/(last.editions[last.progressEdition]||last.editions[Object.keys(last.editions)[0]]||1)*100)+'%"></div></div></div>'+icon("right")+'</button></section>':"")+
 '<div class="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 class="text-lg font-semibold">Your collection</h2><div class="flex flex-wrap items-center gap-2"><div class="relative min-w-[145px] flex-1 sm:flex-none"><span class="absolute left-3 top-3 text-muted">'+icon("search","h-4 w-4")+'</span><input id="search" class="field h-10 min-h-10 pl-9 pr-3 sm:w-56" placeholder="Search library" value="'+esc(settings.search)+'"></div><select id="library-lang" class="field h-10 min-h-10 w-auto" aria-label="Library language">'+option("all","All languages",settings.lang)+langOptions(settings.lang,allLang)+'</select><select id="library-sort" class="field h-10 min-h-10 w-auto" aria-label="Sort library">'+option("recent","Recent",settings.sort)+option("name","Title",settings.sort)+option("chapters","Chapters",settings.sort)+'</select><button data-action="view" class="icon-btn" aria-label="Toggle library view" title="Toggle library view">'+icon(settings.view==="grid"?"list":"grid")+'</button></div></div>'+
 (!seriesList.length?'<div id="dropzone" class="flex min-h-[310px] flex-col items-center justify-center rounded-2xl border border-dashed border-stroke bg-surface/70 px-6 py-12 text-center"><div class="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-stroke bg-raised text-accent">'+icon("archive","h-8 w-8")+'</div><h3 class="text-xl font-semibold tracking-tight">Your shelf is empty</h3><p class="mt-2 max-w-sm text-sm leading-relaxed text-muted">Import comic archives, PDF, EPUB or a folder of manga pages. Read it offline, in the format and language you prefer.</p><div class="mt-6 flex flex-wrap justify-center gap-2">'+btn("plus","Import archive","import","btn btn-primary")+btn("folder","Import folder","folder","btn")+'</div><span class="mt-4 text-xs text-muted">Or drop your files here.</span></div>':!filtered.length?'<div class="rounded-2xl border border-stroke bg-surface p-10 text-center text-muted">No matching titles.</div>':
 (settings.view==="list"?'<div class="divide-y divide-stroke overflow-hidden rounded-2xl border border-stroke bg-surface">':'<div class="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 xl:grid-cols-5">')+filtered.map(s=>{
 const cc=seriesChapters(s.id),langs=getLanguages(s.id),lt=latestChapter(s.id);return settings.view==="list"?'<button data-series="'+esc(s.id)+'" class="flex w-full items-center gap-4 px-4 py-3 text-left hover:bg-raised"><div class="w-12 shrink-0">'+cardCover(s)+'</div><div class="min-w-0 flex-1"><div class="clip-one font-semibold">'+esc(s.title)+'</div><div class="mt-1 text-xs text-muted">'+cc.length+' chapters · '+langs.map(langLabel).map(esc).join(", ")+'</div></div>'+icon("right")+'</button>':'<button data-series="'+esc(s.id)+'" class="group min-w-0 text-left"><div class="relative overflow-hidden rounded-xl ring-1 ring-stroke transition group-hover:ring-accent/70">'+cardCover(s)+'<div class="absolute bottom-2 left-2 rounded-md bg-black/75 px-2 py-1 text-[10px] font-medium text-white">'+esc(PRESETS[s.type]?.label||"Comic")+'</div></div><h3 class="mt-2.5 break-words text-sm font-semibold leading-snug">'+esc(s.title)+'</h3><div class="mt-1 text-xs text-muted">'+cc.length+' chapters · '+langs.length+' language'+(langs.length===1?"":"s")+'</div>'+(lt?'<div class="mt-1 text-xs text-accent">'+esc(lt.label)+'</div>':"")+'</button>'}).join("")+'</div>')+
 '<footer class="mt-10 flex flex-wrap items-center justify-between gap-2 border-t border-stroke pt-4 text-xs text-muted"><span>Private library · Your imported pages stay on this device</span><button class="hover:text-ink" data-action="storage">Storage & offline status</button></footer></main>';
 attachDrop();populateCovers();
 $("#search").oninput=e=>{settings.search=e.target.value;saveSettings();const pos=e.target.selectionStart;libraryView();$("#search").focus();$("#search").setSelectionRange(pos,pos)};
 $("#library-lang").onchange=e=>{settings.lang=e.target.value;saveSettings();libraryView()};
 $("#library-sort").onchange=e=>{settings.sort=e.target.value;saveSettings();libraryView()};
}
function seriesView(id,preferredLang){
 workspaceMode="offline";closeEmbedded();
 if(reader)flushProgress();disconnectReader();app.ondrop=null;app.ondragover=null;app.ondragleave=null;clearReaderUrls();clearCoverUrls();reader=null;currentSeries=id;window.scrollTo(0,0);
 const s=seriesList.find(x=>x.id===id);if(!s){libraryView();return}const langs=getLanguages(id),lang=langs.includes(preferredLang)?preferredLang:(langs.includes("en")?"en":langs[0]);const chapters=seriesChapters(id), visible=chapters.filter(c=>c.language===lang), last=latestChapter(id);
 document.title=s.title+" — MangaKa";
 app.innerHTML=header()+'<main class="mx-auto max-w-5xl px-4 pb-14 pt-5 sm:px-7">'+btn("arrow","Library","library","btn btn-quiet mb-5")+
 '<section class="mb-9 flex flex-wrap items-start gap-6 rounded-2xl border border-stroke bg-surface p-5 sm:flex-nowrap sm:p-7"><div class="w-32 shrink-0 sm:w-44">'+cardCover(s)+'</div><div class="min-w-0 flex-1"><div class="mb-2 text-xs font-medium uppercase tracking-wider text-accent">'+esc(PRESETS[s.type]?.label||"Comic")+'</div><h1 class="break-words text-2xl font-semibold tracking-tight sm:text-3xl">'+esc(s.title)+'</h1>'+(s.sourceUrl?'<p class="mt-1 text-xs text-muted">Source · '+esc(s.sourceDomain||sourceDomain(s.sourceUrl))+'</p>':'')+'<p class="mt-2 text-sm text-muted">'+chapters.length+' local chapters · '+langs.map(langLabel).map(esc).join(" · ")+'</p><div class="mt-5 flex flex-wrap gap-2">'+(last?'<button class="btn btn-primary" data-read="'+esc(last.id)+'">'+icon("book")+'Continue reading</button>':visible.length?'<button class="btn btn-primary" data-read="'+esc(visible[0].id)+'">'+icon("book")+'Start reading</button>':"")+btn("plus","Add chapters","import-series","btn")+btn("heart",bookmarks.series.includes(s.id)?"Bookmarked":"Bookmark","bookmark-series","btn")+btn("settings","Series","edit-series","btn")+'</div></div></section>'+
 '<div class="mb-4 flex flex-wrap items-center justify-between gap-3"><div><h2 class="text-lg font-semibold">Chapters</h2><p class="mt-1 text-xs text-muted">'+visible.length+' in '+esc(langLabel(lang))+'</p></div><div class="flex items-center gap-2 text-muted">'+icon("globe")+'<select id="series-lang" class="field min-h-10 w-auto" aria-label="Chapter language">'+langOptions(lang,langs)+'</select></div></div>'+
 '<div class="overflow-hidden rounded-2xl border border-stroke bg-surface divide-y divide-stroke">'+visible.map(c=>'<div class="flex items-center gap-2 p-2.5 sm:px-4"><button class="flex flex-1 items-center gap-3 rounded-lg px-2 py-2 text-left hover:bg-raised" data-read="'+esc(c.id)+'"><div class="rounded-lg border border-stroke bg-raised p-2 text-accent">'+icon(c.finished?"check":"book")+'</div><div class="min-w-0 flex-1"><div class="font-medium">'+esc(c.label)+'</div><div class="mt-1 text-xs text-muted">'+Math.max(...Object.values(c.editions))+' pages'+(Object.keys(c.editions).length>1?" · Color & original":"")+(c.lastRead?" · Page "+((c.progress||0)+1):"")+'</div></div>'+icon("right")+'</button><button data-delete-chapter="'+esc(c.id)+'" class="icon-btn btn-quiet" title="Remove chapter" aria-label="Remove chapter">'+icon("trash")+'</button></div>').join("")+'</div></main>';
 $("#series-lang").onchange=e=>seriesView(id,e.target.value);populateCovers();
}
const IMG=/\.(png|jpe?g|webp|gif|avif|bmp)$/i, ARCH=/\.(zip|cbz|cbr|rar|cb7|7z|cbt|tar|tar\.gz|tgz|epub|pdf)$/i;
const OTHER_ARCH=/\.(cbr|rar|cb7|7z|cbt|tar|tar\.gz|tgz)$/i;
const cleanName=n=>String(n).replace(/\\/g,"/").split("/").filter(Boolean).filter(x=>x!=="."&&x!=="..").join("/");
const base=n=>cleanName(n).split("/").pop()||"";
const stem=n=>base(n).replace(/\.(?:tar\.gz|zip|cbz|cbr|rar|cb7|7z|cbt|tar|tgz|epub|pdf|png|jpe?g|webp|gif|avif|bmp|html?)$/i,"");
const skipPath=n=>cleanName(n).split("/").some(p=>p.startsWith(".")||p==="__MACOSX");
const aliases={};
for(const [l,name] of Object.entries(LANGS)){aliases[l.toLowerCase()]=l;aliases[name.toLowerCase()]=l}
Object.assign(aliases,{"eng":"en","jpn":"ja","japanese":"ja","kor":"ko","chs":"zh","cht":"zh-TW","zh-cn":"zh","zh-hans":"zh","zh-hant":"zh-TW","chinese":"zh","english":"en","español":"es","português":"pt","हिन्दी":"hi","हिंदी":"hi","اردو":"ur","العربية":"ar","日本語":"ja","한국어":"ko","中文":"zh","简体中文":"zh","繁體中文":"zh-TW"});
const editionName=p=>/^(color|colou?r(?:ed|ized|ised)?|彩色)$/i.test(p)?"color":/^(original|raw|bw|b&w|black.?white|monochrome)$/i.test(p)?"original":null;
function cleanTitle(n){return stem(n).replace(/(?:[\s_.-]+|^)(?:chapter|chap|ch|c)\s*[-_. ]*\d+(?:\.\d+)?(?:\s.*)?$/i,"").replace(/\s*\[.*?\]\s*$/,"").replace(/[_.]+/g," ").trim()||"Untitled collection"}
function chapterInfo(n,defaultNum=1){
 const s=stem(n).trim().replace(/_/g," ");
 let m=s.match(/(?:^|[\s.\-\[(])(?:chapter|chap|ch|c|episode|ep)\s*[.\- ]*(\d+(?:\.\d+)?)/i)||s.match(/^\s*(\d+(?:\.\d+)?)(?:\s|$)/);
 if(m){let num=Number(m[1]);return {key:"n:"+num,label:"Chapter "+m[1].replace(/^0+(?=\d)/,"")}}
 if(!s||/^(images|pages|chapter|manga|comic|webtoon)$/i.test(s))return {key:"n:"+defaultNum,label:"Chapter "+defaultNum};
 return {key:"s:"+s.toLowerCase().trim(),label:s};
}
function langFrom(parts,fallback){for(const p of parts){const k=p.toLowerCase().trim().replace(/^\[|\]$/g,"");if(aliases[k])return aliases[k]}return fallback}
function inferType(title){return /webtoon/i.test(title)?"webtoon":"manga"}
function mime(n){let ext=n.toLowerCase().split(".").pop();return ext==="jpg"||ext==="jpeg"?"image/jpeg":"image/"+ext}
function estimateEntry(f){return f._data?.uncompressedSize||0}
const MAX_ENTRIES=40000, MAX_UNPACK=3*1024**3, MAX_PAGE=100*1024**2;
function normalizeEntry(name,defaultLang,archiveName,seriesTitle){
 const parts=cleanName(name).split("/"),file=parts.pop();
 const language=langFrom(parts,defaultLang);
 const edition=parts.map(editionName).find(Boolean)||"original";
 const cleaned=parts.filter(x=>!aliases[x.toLowerCase().trim()]&&!editionName(x)&&!/^(?:pages|images|manga|comic|webtoon)$/i.test(x)&&x.toLowerCase()!==seriesTitle.toLowerCase());
 let cname=cleaned.slice().reverse().find(p=>/(?:chapter|chap|ch\.?|episode|ep\.?)[\s_.-]*\d/i.test(p)||/^\d+(?:\.\d+)?$/.test(p))||cleaned.at(-1)||archiveName;
 return {...chapterInfo(cname),language,edition,file};
}
function guessTitle(files){const f=files[0];if(!f)return "";if(f.webkitRelativePath)return f.webkitRelativePath.split("/")[0];return cleanTitle(f.name)}
function importDialog(files=[],sId=currentSeries){
 const s=seriesList.find(x=>x.id===sId);dialogFiles=Array.from(files);
 showDialog(dialogTitle("Import manga","Files stay entirely on this device.")+'<form id="import-form" class="space-y-5 p-5"><div class="rounded-xl border border-dashed border-stroke bg-canvas p-4"><div class="flex flex-wrap gap-2">'+btn("archive","Choose files","pick-files","btn") +btn("folder","Choose folder","pick-folder","btn")+'</div><div id="file-summary" class="mt-3 text-sm text-muted">'+(dialogFiles.length?dialogFiles.length+" selected · "+humanSize(dialogFiles.reduce((a,f)=>a+f.size,0)):"No files selected")+'</div></div>'+
 '<div><label class="label" for="import-target">Collection</label><select id="import-target" class="field">'+option("new","New collection",sId?"existing":"new")+seriesList.map(v=>option(v.id,v.title,sId||"new")).join("")+'</select></div>'+
 '<div id="new-title"><label class="label" for="import-title">Series title</label><input class="field" id="import-title" placeholder="Manga title" value="'+esc(s?.title||guessTitle(dialogFiles))+'"></div>'+
 '<div class="grid grid-cols-1 gap-4 sm:grid-cols-2"><div><label class="label" for="import-language">Default language</label><select id="import-language" class="field">'+langOptions("en")+'</select><input id="custom-language" class="field mt-2 hidden" placeholder="Language name"></div><div><label class="label" for="import-type">Reading format</label><select id="import-type" class="field">'+presetOptions(s?.type||inferType(guessTitle(dialogFiles)))+'</select></div></div>'+
 '<p class="text-xs leading-relaxed text-muted">ZIP, CBZ, CBR, CB7, CBT, PDF, image-based EPUB and folders. Chapter folders and nested archives are organized automatically. Language folders such as English, Japanese, ar or hi override the default language.</p><label class="flex items-center gap-2 text-sm text-muted"><input type="checkbox" id="replace-existing" class="accent-accent"> Replace matching chapters in the same language</label>'+
 '<div id="import-progress" class="hidden rounded-xl border border-stroke bg-canvas p-3"><div id="import-message" class="text-sm text-ink">Preparing…</div><progress id="import-bar" class="mt-3 h-2 w-full accent-accent" value="0" max="100"></progress></div><div class="flex justify-end gap-2"><button type="button" class="btn" data-action="close-dialog">Cancel</button><button type="submit" class="btn btn-primary" id="import-submit">'+icon("upload")+'Import to library</button></div></form>');
 const target=$("#import-target");if(s)target.value=s.id;const toggle=()=>$("#new-title").classList.toggle("hidden",target.value!=="new");target.onchange=toggle;toggle();
 for(const a of dialog.querySelectorAll("button[data-action]"))a.type="button";
 $("#import-language").onchange=e=>$("#custom-language").classList.toggle("hidden",e.target.value!=="other");$("#import-form").onsubmit=e=>{e.preventDefault();runImport()};
}
function updateFilePicker(files){dialogFiles=Array.from(files);if(!$("#import-form")){importDialog(dialogFiles);return}$("#file-summary").textContent=dialogFiles.length+" selected · "+humanSize(dialogFiles.reduce((a,f)=>a+f.size,0));if(!$("#import-title").value)$("#import-title").value=guessTitle(dialogFiles)}
function progress(msg,pct){let m=$("#import-message"),b=$("#import-bar");if(m)m.textContent=msg;if(b)b.value=pct}
function groupKey(g){return g.language+"|"+g.key}
function getGroup(groups,g){const k=groupKey(g);if(!groups.has(k))groups.set(k,{key:g.key,label:g.label,language:g.language,editions:{}});return groups.get(k)}
function pushPage(groups,g,entry){let a=getGroup(groups,g);(a.editions[g.edition]??=[]).push(entry)}
async function embeddedReader(z,groups,lang){
 const f=Object.values(z.files).find(x=>!x.dir&&base(x.name)==="index.html");
 if(!f||estimateEntry(f)>400*1024**2)return false;
 const html=await f.async("string"), match=html.match(/window\.CHAPTER_PAGES\s*=\s*(\[[\s\S]*?\]);\s*window\.CHAPTER_NOTICES\s*=/);
 if(!match)return false;let rows;try{rows=JSON.parse(match[1])}catch{return false}
 if(!Array.isArray(rows)||!rows.length||rows.some(x=>!x.original?.startsWith("data:image/")))return false;
 let c=chapterInfo((html.match(/Chapter\s+\d+(?:\.\d+)?/i)||["Chapter 1"])[0]);
 for(let i=0;i<rows.length;i++){const row=rows[i];for(const [prop,edition] of [["original","original"],["color","color"]]){const v=row[prop];if(typeof v!=="string"||!/^data:image\/(png|jpeg|webp|gif|avif|bmp);base64,/i.test(v))continue;pushPage(groups,{...c,language:lang,edition},{name:String(i+1).padStart(6,"0"),size:Math.ceil(v.length*.75),blob:async()=>{const [head,data]=v.split(",");let a=atob(data),b=new Uint8Array(a.length);for(let j=0;j<a.length;j++)b[j]=a.charCodeAt(j);return new Blob([b],{type:head.slice(5,head.indexOf(";"))})}})}}
 return true;
}
async function unpack(file,name,groups,opts,depth=0,contextLang=opts.language){
 if(depth>2)throw Error("Nested archive depth exceeds the limit (3 levels).");
 let z;try{z=await JSZip.loadAsync(file)}catch{throw Error("Cannot open "+base(name)+". Only standard, unencrypted ZIP/CBZ files are supported.")}
 const entries=Object.values(z.files).filter(f=>!f.dir&&!skipPath(f.name));
 opts.entries+=entries.length;if(opts.entries>MAX_ENTRIES)throw Error("Too many archive entries. Split your import into smaller batches.");
 const raw=entries.reduce((a,f)=>a+estimateEntry(f),0);opts.bytes+=raw;if(opts.bytes>MAX_UNPACK)throw Error("Expanded archive data exceeds 3 GB. Split your import.");
 const archive=stem(name),images=entries.filter(f=>IMG.test(f.name)),nested=entries.filter(f=>ARCH.test(f.name));
 const lang=langFrom(cleanName(name).split("/").slice(0,-1),contextLang);
 if(!images.length&&!nested.length&&await embeddedReader(z,groups,lang))return;
 const forced=chapterInfo(archive);
 for(const f of images){
  let g=normalizeEntry(f.name,lang,archive,opts.title);
  if(/\.cbz$/i.test(name)&&!/(?:chapter|chap|ch\.?|episode|ep\.?)[\s_.-]*\d/i.test(cleanName(f.name).split("/").slice(0,-1).join("/"))){g.key=forced.key;g.label=forced.label;}
  if(estimateEntry(f)>MAX_PAGE)throw Error("A page exceeds 100 MB: "+base(f.name));
  pushPage(groups,g,{name:cleanName(f.name),size:estimateEntry(f),blob:()=>f.async("uint8array").then(a=>new Blob([a],{type:mime(f.name)}))});
 }
 for(const f of nested.sort((a,b)=>sortByName(a.name,b.name))){progress("Opening "+base(f.name)+"…",3);await loadDocument(await f.async("uint8array"),f.name,groups,opts,depth+1,lang)}
}
let archiveModulePromise,pdfModulePromise;
function moduleFromString(s){const u=URL.createObjectURL(new Blob([s],{type:"text/javascript"}));return import(u).finally(()=>URL.revokeObjectURL(u))}
function bounded(p,ms,message){let t;return Promise.race([p,new Promise((_,reject)=>{t=setTimeout(()=>reject(Error(message)),ms)})]).finally(()=>clearTimeout(t))}
async function archiveModule(){if(!archiveModulePromise)archiveModulePromise=moduleFromString(window.KomaExtras.archive);return archiveModulePromise}
async function otherArchive(data,name,groups,opts,depth,lang){
 const {Archive}=await archiveModule();let worker;
 const workerUrl=URL.createObjectURL(new Blob([window.KomaExtras.archiveWorker],{type:"text/javascript"}));
 Archive.init({getWorker:()=>worker=new Worker(workerUrl)});
 let a;try{a=await bounded(Archive.open(new File([data],base(name))),35000,"Archive engine could not open "+base(name));}
 catch(e){worker?.terminate();URL.revokeObjectURL(workerUrl);throw e}
 URL.revokeObjectURL(workerUrl);opts.cleanup.push(()=>a.close());
 if(await bounded(a.hasEncryptedData(),20000,"Unable to inspect archive"))throw Error("Password-protected archives are not supported.");
 const listed=await bounded(a.getFilesArray(),60000,"Archive listing timed out");
 let entries=listed.map(x=>({entry:x.file,name:cleanName(x.path+x.file.name),size:x.file.size||0})).filter(x=>!skipPath(x.name));
 opts.entries+=entries.length;opts.bytes+=entries.reduce((n,x)=>n+x.size,0);
 if(opts.entries>MAX_ENTRIES||opts.bytes>MAX_UNPACK)throw Error("The archive exceeds import safety limits.");
 const archive=stem(name),force=chapterInfo(archive),language=langFrom(cleanName(name).split("/").slice(0,-1),lang);
 const nested=entries.filter(f=>ARCH.test(f.name));const imgs=entries.filter(f=>IMG.test(f.name));
 // For moderate archives, one pass avoids repeatedly scanning solid RAR/7z files.
 if(entries.reduce((n,x)=>n+x.size,0)<=280*1024**2){
   await bounded(a.extractFiles(),180000,"Archive extraction timed out");
   const extracted=await a.getFilesArray();
   const byName=new Map(extracted.map(x=>[cleanName(x.path+x.file.name),x.file]));
   for(const f of entries)f.extracted=byName.get(f.name);
 }
 async function getBlob(f){const file=f.extracted||await bounded(f.entry.extract(),90000,"Page extraction timed out");return file instanceof Blob?file:new Blob([file])}
 for(const f of imgs){
  if(f.size>MAX_PAGE)throw Error("Page exceeds 100 MB: "+base(f.name));
  const g=normalizeEntry(f.name,language,archive,opts.title);
  if(/\.(cbr|cb7|cbt)$/i.test(name)&&!/(?:chapter|chap|ch\.?|episode|ep\.?)[\s_.-]*\d/i.test(cleanName(f.name).split("/").slice(0,-1).join("/"))){g.key=force.key;g.label=force.label;}
  pushPage(groups,g,{name:f.name,size:f.size,blob:async()=>new Blob([await getBlob(f)],{type:mime(f.name)})});
 }
 for(const f of nested)await loadDocument(await (await getBlob(f)).arrayBuffer(),f.name,groups,opts,depth+1,language);
}
function localEpubPath(basePath,relative){
 try{const root=new URL("https://koma.invalid/"+basePath),u=new URL(relative,root);return u.origin===root.origin?decodeURIComponent(u.pathname.replace(/^\//,"")):null}catch{return null}
}
async function readEpub(data,name,groups,opts,lang){
 const z=await JSZip.loadAsync(data),paths=Object.keys(z.files),parser=new DOMParser(),readXML=async p=>parser.parseFromString(await z.file(p).async("string"),"application/xml");
 if(paths.length>MAX_ENTRIES)throw Error("EPUB has too many entries.");
 let order=[];
 try{
  const container=await readXML("META-INF/container.xml"),opf=container.getElementsByTagNameNS("*","rootfile")[0]?.getAttribute("full-path");
  if(!opf)throw Error("Missing package document");
  const doc=await readXML(opf),items=new Map([...doc.getElementsByTagNameNS("*","item")].map(x=>[x.getAttribute("id"),{path:localEpubPath(opf,x.getAttribute("href")),type:x.getAttribute("media-type")}]));
  for(const x of doc.getElementsByTagNameNS("*","itemref")){
   const item=items.get(x.getAttribute("idref"));if(!item?.path||!z.file(item.path))continue;
   if(IMG.test(item.path)){order.push(item.path);continue;}
   if(!/html|xml|svg/.test(item.type||""))continue;
   let raw=await z.file(item.path).async("string"),markup=parser.parseFromString(raw,"application/xhtml+xml");
   if(markup.querySelector("parsererror"))markup=parser.parseFromString(raw,"text/html");
   for(const e of markup.querySelectorAll("img,image")){let href=e.getAttribute("src")||e.getAttribute("href")||e.getAttribute("xlink:href");if(!href)continue;let p=localEpubPath(item.path,href);if(p&&IMG.test(p)&&z.file(p))order.push(p)}
  }
 }catch{}
 // Fallback is alphabetical image assets; text-only books are outside the comic reader scope.
 if(!order.length)order=paths.filter(p=>IMG.test(p)&&!skipPath(p)).sort(sortByName);
 if(!order.length)throw Error("No embedded image pages found in this EPUB.");
 const g={...chapterInfo(stem(name)),language:langFrom(cleanName(name).split("/").slice(0,-1),lang),edition:"original"};
 for(let i=0;i<order.length;i++){const p=order[i],f=z.file(p),size=estimateEntry(f);opts.bytes+=size;opts.entries++;if(size>MAX_PAGE||opts.bytes>MAX_UNPACK||opts.entries>MAX_ENTRIES)throw Error("EPUB exceeds import limits.");pushPage(groups,g,{name:String(i).padStart(6,"0"),size,blob:()=>f.async("uint8array").then(a=>new Blob([a],{type:mime(p)}))})}
}
async function pdfModule(){if(!pdfModulePromise)pdfModulePromise=moduleFromString(window.KomaExtras.pdfWorker).then(w=>{globalThis.pdfjsWorker=w;return moduleFromString(window.KomaExtras.pdf)});return pdfModulePromise}
async function readPdf(data,name,groups,opts,lang){
 const pdfjs=await pdfModule(),loading=pdfjs.getDocument({data:new Uint8Array(data),isEvalSupported:false,useSystemFonts:true,disableAutoFetch:true,verbosity:0});opts.cleanup.push(()=>loading.destroy());
 const pdf=await bounded(loading.promise,60000,"PDF could not be opened (password-protected PDFs are not supported).");
 if(pdf.numPages>3000)throw Error("PDF has too many pages. Split it first.");
 const g={...chapterInfo(stem(name)),language:langFrom(cleanName(name).split("/").slice(0,-1),lang),edition:"original"};
 opts.entries+=pdf.numPages;if(opts.entries>MAX_ENTRIES)throw Error("Too many pages.");
 for(let i=1;i<=pdf.numPages;i++){pushPage(groups,g,{name:String(i).padStart(6,"0"),size:Math.ceil(data.byteLength/pdf.numPages),blob:async()=>{
  const page=await pdf.getPage(i),one=page.getViewport({scale:1}),scale=Math.min(2.5,2000/one.width,4000/one.height),viewport=page.getViewport({scale}),canvas=document.createElement("canvas");canvas.width=Math.ceil(viewport.width);canvas.height=Math.ceil(viewport.height);
  await page.render({canvasContext:canvas.getContext("2d",{alpha:false}),viewport,background:"#ffffff"}).promise;
  const png=await new Promise((resolve,reject)=>canvas.toBlob(x=>x?resolve(x):reject(Error("PDF page rendering failed")),"image/png"));canvas.width=1;canvas.height=1;page.cleanup();return png;
 }})}
}
async function loadDocument(data,name,groups,opts,depth=0,lang=opts.language){
 if(depth>2)throw Error("Nested archive depth exceeds the limit (3 levels).");
 if(/\.pdf$/i.test(name))return readPdf(data,name,groups,opts,lang);
 if(/\.epub$/i.test(name))return readEpub(data,name,groups,opts,lang);
 if(OTHER_ARCH.test(name))return otherArchive(data,name,groups,opts,depth,lang);
 return unpack(data,name,groups,opts,depth,lang);
}

async function imageDimensions(blob){
 try{let u=new Uint8Array(await blob.slice(0,65536).arrayBuffer()),v=new DataView(u.buffer);
 if(u[0]===137&&u[1]===80&&u.length>=24)return [v.getUint32(16),v.getUint32(20)];
 if(u[0]===71&&u[1]===73&&u.length>=10)return [v.getUint16(6,true),v.getUint16(8,true)];
 if(u[0]===255&&u[1]===216){let i=2;while(i+4<u.length){if(u[i]!==255){i++;continue}let marker=u[i+1];if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)&&i+9<u.length)return [v.getUint16(i+7),v.getUint16(i+5)];let len=v.getUint16(i+2);if(len<2)break;i+=2+len}}
 if(u.length>=30&&String.fromCharCode(...u.slice(0,4))==="RIFF"&&String.fromCharCode(...u.slice(8,12))==="WEBP"){let k=String.fromCharCode(...u.slice(12,16));if(k==="VP8X")return [1+u[24]+(u[25]<<8)+(u[26]<<16),1+u[27]+(u[28]<<8)+(u[29]<<16)];}
 if(globalThis.createImageBitmap){let im=await createImageBitmap(blob);let x=[im.width,im.height];im.close();return x}
 }catch{}return [800,1138];
}
async function runImport(){
 if(!dialogFiles.length){say("Choose at least one archive or folder.");return}
 const tgt=$("#import-target").value,existing=seriesList.find(s=>s.id===tgt),title=(existing?.title||$("#import-title").value).trim();if(!title){say("Enter a series title.");return}
 const type=existing?.type||$("#import-type").value,language=$("#import-language").value==="other"?("custom:"+($("#custom-language").value.trim()||"Other")):$("#import-language").value,replace=$("#replace-existing").checked;
 const matching=existing||seriesList.find(s=>!s.sourceUrl&&s.title.toLowerCase()===title.toLowerCase()),s=matching||{id:uid(),title,type,created:Date.now()};
 const groups=new Map(),opts={entries:0,bytes:0,language,title,cleanup:[]};
 let completed=0,skipped=0,activeId=null;
 $("#import-progress").classList.remove("hidden");$("#import-submit").disabled=true;dialog.querySelectorAll("input,select,button").forEach(e=>e.disabled=true);
 try{
  if(navigator.storage?.persist)try{storagePersistent=await navigator.storage.persist()}catch{}
  for(const file of dialogFiles){progress("Reading "+file.name+"…",2);let name=file.webkitRelativePath||file.name;
   if(ARCH.test(name))await loadDocument(await file.arrayBuffer(),name,groups,opts);
   else if(IMG.test(name)){const g=normalizeEntry(name,language,"Chapter 1",title);pushPage(groups,g,{name,size:file.size,blob:async()=>file})}
  }
  if(!groups.size)throw Error("No supported image pages in the selected files.");
  let total=[...groups.values()].reduce((n,g)=>n+Object.values(g.editions).reduce((a,x)=>a+x.length,0),0),done=0;
  const estimate=await navigator.storage?.estimate?.().catch(()=>null);
  const size=[...groups.values()].reduce((n,g)=>n+Object.values(g.editions).flat().reduce((a,x)=>a+(x.size||0),0),0);
  if(estimate?.quota&&estimate.quota-estimate.usage<size*1.08)throw Error("Not enough browser storage. Import fewer chapters or free up space.");
  const sorted=[...groups.values()].sort((a,b)=>sortByName(a.key,b.key));
  const staged=[];
  for(const g of sorted){
   let old=chapterList.find(c=>c.seriesId===s.id&&c.language===g.language&&c.key===g.key);
   if(old&&!replace){skipped++;done+=Object.values(g.editions).flat().length;continue;}
   const c={id:uid(),seriesId:s.id,key:g.key,label:g.label,language:g.language,editions:{},dimensions:{},bytes:0,progress:old?.progress||0,lastRead:old?.lastRead||0,finished:old?.finished||false,progressEdition:old?.progressEdition,created:Date.now()};activeId=c.id;
   for(const [ed,items] of Object.entries(g.editions)){
    items.sort((a,b)=>sortByName(a.name,b.name));c.editions[ed]=items.length;c.dimensions[ed]=[];
    for(let i=0;i<items.length;i++){const blob=await items[i].blob();if(blob.size>MAX_PAGE)throw Error("A page exceeds 100 MB.");const [w,h]=await imageDimensions(blob);c.dimensions[ed].push([w||800,h||1138]);c.bytes+=blob.size;await writes([["pages",{id:c.id+"|"+ed+"|"+i,chapterId:c.id,blob}]]);done++;progress("Saving "+g.label+" · "+langLabel(g.language)+" ("+done+"/"+total+")",Math.max(3,done/total*100))}
   }
   s.updated=Date.now();await writes([["series",s],["chapters",c]]);activeId=null;
   if(old)await delChapter(old.id);completed++;
  }
  await refresh();closeDialog();say(completed+" chapter"+(completed===1?"":"s")+" imported"+(skipped?" · "+skipped+" already in library":"")+".");if(seriesList.some(x=>x.id===s.id))seriesView(s.id,language);else libraryView();
 }catch(e){if(activeId)try{await delChapter(activeId)}catch{};await refresh();say((e.message||"Import failed")+(completed?" — "+completed+" chapters were already saved.":""),8500);progress("Import stopped. "+(e.message||"Try a smaller batch."),0);dialog.querySelectorAll("input,select,button").forEach(e=>e.disabled=false)}finally{for(const close of opts.cleanup)try{await close()}catch{}}
}
function attachDrop(){let target=$("#dropzone")||app;target.ondragover=e=>{e.preventDefault();if($("#dropzone"))$("#dropzone").classList.add("drop-active")};target.ondragleave=()=>$("#dropzone")?.classList.remove("drop-active");target.ondrop=e=>{e.preventDefault();$("#dropzone")?.classList.remove("drop-active");if(e.dataTransfer.files.length)importDialog(e.dataTransfer.files)}}
function readCount(){return reader.chapter.editions[reader.edition]||1}
function chapterPeers(){return seriesChapters(reader.s.id).filter(c=>c.language===reader.chapter.language)}
function spreadStart(p){if(reader.mode!=="spread")return p;if(settings.coverFirst)return p===0?0:1+Math.floor((p-1)/2)*2;return Math.floor(p/2)*2}
function spreadLength(){return reader.mode==="spread"&&!(settings.coverFirst&&reader.page===0)?2:1}
function availableEdition(c,prefer){return c.editions[prefer]?prefer:c.editions.color?"color":Object.keys(c.editions)[0]}
let saveTimer, progressWrites=Promise.resolve();
function persistProgress(){
 if(!reader)return;const c=reader.chapter;c.progress=reader.page;c.progressEdition=reader.edition;c.lastRead=Date.now();c.finished=reader.page>=readCount()-1||reader.page+spreadLength()>=readCount();
 clearTimeout(saveTimer);const snapshot=structuredClone(c);saveTimer=setTimeout(()=>{progressWrites=progressWrites.then(()=>writes([["chapters",snapshot]])).catch(()=>{})},300);
}
function flushProgress(){if(!reader)return;clearTimeout(saveTimer);const c=structuredClone(reader.chapter);progressWrites=progressWrites.then(()=>writes([["chapters",c]])).catch(()=>{})}
function readerHeader(){
 const c=reader.chapter,s=reader.s,langs=getLanguages(s.id),peers=chapterPeers();
 return '<header class="reader-chrome border-b border-stroke"><div class="mx-auto flex max-w-7xl flex-wrap items-center gap-2 px-3 py-2.5 sm:flex-nowrap sm:px-6">'+btn("arrow","","back-series","icon-btn btn-quiet",'aria-label="Back to series" title="Back to series"')+'<div class="min-w-0 flex-1"><div class="clip-one font-semibold text-sm sm:text-base">'+esc(s.title)+'</div><div class="clip-one text-xs text-muted">'+esc(c.label)+'</div></div><div class="flex items-center gap-1 sm:gap-2"><label class="sr-only" for="reader-lang">Language</label><select id="reader-lang" class="field min-h-10 w-auto max-w-32 px-2 text-xs sm:max-w-44 sm:text-sm">'+langOptions(c.language,langs)+'</select>'+btn("heart","","bookmark-page","icon-btn",'aria-label="Bookmark current page" title="Bookmark current page"')+btn("settings","","reader-settings","icon-btn",'aria-label="Reading settings" title="Reading settings"')+btn("expand","","immersive","icon-btn",'aria-label="Hide controls" title="Hide controls"')+'</div></div><div class="mx-auto flex max-w-7xl items-center gap-2 px-3 pb-2 sm:px-6"><label class="sr-only" for="reader-chapter">Chapter</label><select id="reader-chapter" class="field min-h-9 flex-1 px-2 py-1 text-xs sm:max-w-64 sm:text-sm">'+peers.map(x=>option(x.id,x.label,c.id)).join("")+'</select><label class="sr-only" for="reader-mode">Reading mode</label><select id="reader-mode" class="field min-h-9 w-auto px-2 py-1 text-xs sm:text-sm">'+option("single","Single page",reader.mode)+option("spread","Double page",reader.mode)+option("scroll","Vertical",reader.mode)+option("webtoon","Webtoon",reader.mode)+'</select>'+
 (Object.keys(c.editions).length>1?'<select class="field min-h-9 w-auto px-2 py-1 text-xs sm:text-sm" id="reader-edition" aria-label="Image edition">'+Object.keys(c.editions).map(x=>option(x,x==="color"?"Color":"Original",reader.edition)).join("")+'</select>':"")+'</div><div class="progress-track"><div id="reader-progress" class="progress-fill"></div></div></header>';
}
function readerFooter(){
 let rtl=reader.dir==="rtl";return '<footer class="reader-bottom border-t border-stroke"><div class="mx-auto flex max-w-4xl items-center gap-2 px-3 py-2 sm:px-5">'+(rtl?btn("left","","next-page","icon-btn",'aria-label="Next page" title="Next page"'):btn("left","","prev-page","icon-btn",'aria-label="Previous page" title="Previous page"'))+'<div class="min-w-0 flex-1"><div class="flex items-center justify-between gap-3 text-xs text-muted"><span id="page-label"></span><span id="reader-percent"></span></div><input aria-label="Jump to page" id="page-seek" type="range" min="1" max="'+readCount()+'" value="'+(reader.page+1)+'" class="mt-1 w-full"'+(rtl?' dir="rtl"':'')+'></div>'+(rtl?btn("right","","prev-page","icon-btn",'aria-label="Previous page" title="Previous page"'):btn("right","","next-page","icon-btn",'aria-label="Next page" title="Next page"'))+'<div class="hidden items-center gap-1 sm:flex">'+btn("left","Chapter","prev-chapter","btn btn-quiet",'title="Previous chapter"')+btn("right","Chapter","next-chapter","btn btn-quiet",'title="Next chapter"')+'</div></div></footer>';
}
function updateReaderStatus(){
 if(!reader)return;const n=readCount(),p=clamp(reader.page,0,n-1);reader.page=p;
 $("#page-label").textContent=(p+1)+(reader.mode==="spread"&&spreadLength()>1&&p+1<n?"–"+(p+2):"")+" / "+n;
 $("#reader-percent").textContent=Math.round((p+1)/n*100)+"%";$("#page-seek").value=String(p+1);$("#reader-progress").style.width=(p+1)/n*100+"%";
 document.querySelectorAll('[data-action="prev-page"]').forEach(b=>b.disabled=p===0);
 document.querySelectorAll('[data-action="next-page"]').forEach(b=>b.disabled=p+spreadLength()>=n);
 persistProgress();
}
function disconnectReader(){if(observer)observer.disconnect();observer=null;if(readerScrollHandler)window.removeEventListener("scroll",readerScrollHandler);readerScrollHandler=null;clearReaderUrls()}
function frameFor(i){
 let frame=document.createElement("figure"),dim=reader.chapter.dimensions[reader.edition]?.[i]||[800,1138];frame.className="page-frame loading";frame.dataset.page=i;frame.dataset.ratio=dim[0]+"/"+dim[1];frame.style.aspectRatio=dim[0]+"/"+dim[1];
 const img=document.createElement("img");img.alt="Page "+(i+1);img.width=dim[0];img.height=dim[1];img.decoding="async";frame.append(img);return frame;
}
async function loadFrame(frame,chapterId,edition){
 if(!frame.isConnected||frame.dataset.loaded||frame.dataset.loading)return;frame.dataset.loading="1";
 try{const p=await get("pages",chapterId+"|"+edition+"|"+frame.dataset.page);if(!p||!frame.isConnected)throw Error("Missing page");let u=URL.createObjectURL(p.blob);readerUrls.add(u);frame.dataset.url=u;const img=frame.querySelector("img");img.onload=()=>{frame.classList.remove("loading");if(reader?.mode==="single"||reader?.mode==="spread")frame.style.aspectRatio="auto"};img.onerror=()=>{frame.innerHTML='<div class="page-error">This image cannot be displayed by your browser.</div>'};img.src=u;frame.dataset.loaded="1";}
 catch{if(frame.isConnected)frame.innerHTML='<div class="page-error">Page unavailable.</div>'}finally{delete frame.dataset.loading}
}
function hideFrame(frame){if(frame.dataset.url){const u=frame.dataset.url;URL.revokeObjectURL(u);readerUrls.delete(u);delete frame.dataset.url;delete frame.dataset.loaded;const img=frame.querySelector("img");if(img)img.removeAttribute("src");frame.classList.add("loading");}}
function isPaged(){return reader.mode==="single"||reader.mode==="spread"}
function renderPages({scroll=true}={}){
 disconnectReader();const surface=$("#page-surface");surface.innerHTML="";const paged=isPaged(),mode=reader.mode,chapterId=reader.chapter.id,edition=reader.edition;
 surface.className="page-surface "+(paged?"paged "+(mode==="spread"?"spread ":"")+(reader.dir==="rtl"?"rtl ":"")+"fit-"+settings.fit:mode==="webtoon"?"webtoon":"");
 if(paged){reader.page=spreadStart(reader.page);for(let i=reader.page;i<Math.min(readCount(),reader.page+spreadLength());i++){let f=frameFor(i);surface.append(f);loadFrame(f,chapterId,edition)}if(scroll)window.scrollTo({top:0,behavior:"instant"});}
 else{
  let fr=[];for(let i=0;i<readCount();i++){let f=frameFor(i);surface.append(f);fr.push(f)}
  if("IntersectionObserver" in window){observer=new IntersectionObserver(es=>{for(const e of es){if(e.isIntersecting)loadFrame(e.target,chapterId,edition);else if(Math.abs(Number(e.target.dataset.page)-reader.page)>5)hideFrame(e.target)}},{rootMargin:"1200px 0px",threshold:0});fr.forEach(f=>observer.observe(f))}else fr.forEach(f=>loadFrame(f,chapterId,edition));
  let ticking=false;readerScrollHandler=()=>{if(ticking||!reader)return;ticking=true;requestAnimationFrame(()=>{ticking=false;if(!reader||Date.now()<reader.ignoreUntil)return;let point=Math.max(100,innerHeight*.42);let best=fr.find(f=>{let r=f.getBoundingClientRect();return r.top<=point&&r.bottom>=point});if(!best){best=fr.reduce((a,b)=>Math.abs(b.getBoundingClientRect().top-point)<Math.abs(a.getBoundingClientRect().top-point)?b:a,fr[0])}let p=Number(best?.dataset.page||0);if(p!==reader.page){reader.page=p;updateReaderStatus()}})};window.addEventListener("scroll",readerScrollHandler,{passive:true});
  if(scroll)requestAnimationFrame(()=>{if(reader){reader.ignoreUntil=Date.now()+750;const f=fr[reader.page];const h=$(".reader-chrome")?.offsetHeight||0;if(f)window.scrollTo({top:Math.max(0,window.scrollY+f.getBoundingClientRect().top-h),behavior:"instant"})}});
 }
 updateReaderStatus();
}
function bindReaderSelectors(){
 $("#reader-lang").onchange=e=>switchLanguage(e.target.value);
 $("#reader-chapter").onchange=e=>openReader(e.target.value,{mode:reader.mode,dir:reader.dir});
 $("#reader-mode").onchange=e=>{reader.mode=e.target.value;reader.s.mode=reader.mode;writes([["series",reader.s]]).catch(()=>{});saveSettings();renderReader()};
 if($("#reader-edition"))$("#reader-edition").onchange=e=>{let pct=reader.page/Math.max(1,readCount()-1);reader.edition=e.target.value;reader.page=Math.round(pct*Math.max(0,readCount()-1));renderReader()};
 $("#page-seek").oninput=e=>goPage(Number(e.target.value)-1);
 const surface=$("#page-surface");
 let start=null;
 surface.addEventListener("touchstart",e=>{if(e.touches.length===1)start=[e.touches[0].clientX,e.touches[0].clientY]},{passive:true});
 surface.addEventListener("touchend",e=>{if(!isPaged()||!start)return;let dx=e.changedTouches[0].clientX-start[0],dy=e.changedTouches[0].clientY-start[1];if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.3){reader.ignoreClick=Date.now()+350;stepPage((reader.dir==="rtl"?dx>0:dx<0)?1:-1)}start=null},{passive:true});
 surface.onclick=e=>{if(!reader||Date.now()<(reader.ignoreClick||0))return;let selectedText=window.getSelection?.()?.toString();if(selectedText)return;let x=e.clientX/innerWidth;if(x>.34&&x<.66){toggleImmersive();return}if(isPaged())stepPage((reader.dir==="rtl"?x<.34:x>.66)?1:-1)};
}
function renderReader(){
 clearCoverUrls();disconnectReader();currentSeries=reader.s.id;document.title=reader.chapter.label+" — "+reader.s.title;
 app.innerHTML='<div class="reader-shell'+(reader.immersive?" immersive":"")+'">'+readerHeader()+'<div class="restore-ui">'+btn("menu","","immersive","icon-btn",'aria-label="Show reader controls"')+'</div><main id="page-surface" aria-label="Comic pages"></main>'+readerFooter()+'</div>';
 bindReaderSelectors();renderPages();
}
function openReader(id,opts={}){
 workspaceMode="offline";closeEmbedded();
 const c=chapterList.find(x=>x.id===id),s=c&&seriesList.find(x=>x.id===c.seriesId);if(!c||!s){say("Chapter not found.");return}
 if(reader)flushProgress();disconnectReader();
 const preset=PRESETS[s.type]||PRESETS.manga;
 const edition=availableEdition(c,opts.edition||c.progressEdition||"color");
 noteRead(c);reader={s,chapter:c,mode:opts.mode||s.mode||preset.mode,dir:opts.dir||s.dir||preset.dir,edition,page:clamp(opts.page??c.progress??0,0,(c.editions[edition]||1)-1),immersive:false,ignoreUntil:0,ignoreClick:0};
 renderReader();
}
function goPage(p){if(!reader)return;reader.page=clamp(p,0,readCount()-1);
 if(isPaged()){reader.page=spreadStart(reader.page);renderPages()}
 else{let f=document.querySelector('[data-page="'+reader.page+'"]');if(f){reader.ignoreUntil=Date.now()+650;let h=$(".reader-chrome")?.offsetHeight||0;window.scrollTo({top:Math.max(0,window.scrollY+f.getBoundingClientRect().top-h),behavior:"instant"})}updateReaderStatus()}
}
function stepPage(step){if(!reader)return;if(step>0)goPage(reader.page+spreadLength());else if(reader.mode==="spread"){goPage(reader.page-(settings.coverFirst&&reader.page===1?1:2))}else goPage(reader.page-1)}
function switchChapter(step){let peers=chapterPeers(),i=peers.findIndex(x=>x.id===reader.chapter.id)+step;if(i>=0&&i<peers.length)openReader(peers[i].id,{mode:reader.mode,dir:reader.dir,page:0,edition:reader.edition});else say("No "+(step>0?"next":"previous")+" chapter in this language.")}
function switchLanguage(lang){
 if(!reader||lang===reader.chapter.language)return;
 let peers=seriesChapters(reader.s.id).filter(c=>c.language===lang),target=peers.find(c=>c.key===reader.chapter.key);if(!target){$("#reader-lang").value=reader.chapter.language;say("This chapter is not available in "+langLabel(lang)+". Choose a different chapter from the series.");return}
 let pct=reader.page/Math.max(1,readCount()-1),ed=availableEdition(target,reader.edition),p=Math.round(pct*Math.max(0,target.editions[ed]-1));openReader(target.id,{mode:reader.mode,dir:reader.dir,edition:ed,page:p});say("Switched to "+langLabel(lang));
}
function toggleImmersive(){if(!reader)return;reader.immersive=!reader.immersive;$(".reader-shell").classList.toggle("immersive",reader.immersive)}
function preferences(readerOnly=false){
 const r=reader;
 showDialog(dialogTitle(readerOnly?"Reading settings":"Appearance & settings",readerOnly?"Applies to the current series.":"Private, local preferences.")+
 '<div class="space-y-5 p-5">'+(!readerOnly?'<div><label class="label" for="theme">Theme</label><select id="theme" class="field">'+Object.entries(THEMES).map(([k,v])=>option(k,v,settings.theme)).join("")+'</select></div>':"")+
 (readerOnly?'<div class="grid grid-cols-2 gap-4"><div><label class="label">Direction</label><select id="direction" class="field">'+option("rtl","Right to left",r.dir)+option("ltr","Left to right",r.dir)+'</select></div><div><label class="label">Page fit</label><select id="fit" class="field">'+option("height","Fit height",settings.fit)+option("width","Fit width",settings.fit)+'</select></div></div>':"")+
 '<div><label class="label">Maximum page width <span id="width-value" class="float-right">'+settings.width+' px</span></label><input id="width" class="w-full" type="range" min="480" max="1600" step="20" value="'+settings.width+'"></div>'+
 '<div><label class="label">Page brightness <span id="brightness-value" class="float-right">'+settings.brightness+'%</span></label><input id="brightness" class="w-full" type="range" min="50" max="130" value="'+settings.brightness+'"></div>'+
 '<div><label class="label">Page spacing <span id="gap-value" class="float-right">'+settings.gap+' px</span></label><input id="gap" class="w-full" type="range" min="0" max="24" value="'+settings.gap+'"></div>'+
 '<label class="flex items-center gap-3 text-sm"><input type="checkbox" id="cover-first" '+(settings.coverFirst?"checked":"")+' class="accent-accent"> First page stands alone in double-page mode</label>'+
 '<div class="flex flex-wrap gap-2 border-t border-stroke pt-4">'+btn("expand","Fullscreen","fullscreen","btn")+btn("archive","Storage","storage","btn")+(canInstallApp()?btn("download","Install app","install","btn"):"")+'</div><button class="btn btn-primary w-full" data-action="close-dialog">Done</button></div>');
 if($("#theme"))$("#theme").onchange=e=>{settings.theme=e.target.value;saveSettings()};
 if($("#direction"))$("#direction").onchange=e=>{reader.dir=e.target.value;reader.s.dir=reader.dir;writes([["series",reader.s]]).catch(()=>{});renderReader()};
 if($("#fit"))$("#fit").onchange=e=>{settings.fit=e.target.value;saveSettings();renderReader()};
 for(const k of ["width","brightness","gap"])$("#"+k).oninput=e=>{settings[k]=Number(e.target.value);$("#"+k+"-value").textContent=settings[k]+(k==="brightness"?"%":" px");saveSettings()};
 $("#cover-first").onchange=e=>{settings.coverFirst=e.target.checked;saveSettings();if(reader?.mode==="spread")renderReader()};
}
function editSeries(){const s=seriesList.find(x=>x.id===currentSeries);if(!s)return;showDialog(dialogTitle("Edit series")+'<form id="series-edit" class="space-y-4 p-5"><div><label class="label">Title</label><input id="edit-title" class="field" value="'+esc(s.title)+'" required></div><div><label class="label">Format</label><select class="field" id="edit-type">'+presetOptions(s.type)+'</select></div><div class="flex justify-between gap-2"><button class="btn text-red-400" type="button" data-action="delete-series">'+icon("trash")+'Remove series</button><button class="btn btn-primary" type="submit">Save</button></div></form>');$("#series-edit").onsubmit=async e=>{e.preventDefault();s.title=$("#edit-title").value.trim()||s.title;let newType=$("#edit-type").value;if(newType!==s.type){s.type=newType;delete s.mode;delete s.dir}await writes([["series",s]]);await refresh();closeDialog();seriesView(s.id)};}
async function storageDialog(){
 let est;try{est=await navigator.storage?.estimate?.();storagePersistent=await navigator.storage?.persisted?.()||false}catch{}
 const bytes=chapterList.reduce((n,c)=>n+(c.bytes||0),0);
 showDialog(dialogTitle("Storage & offline","Your cached manga stays on this device.")+'<div class="space-y-4 p-5"><div class="rounded-xl border border-stroke bg-canvas p-4"><div class="text-xs text-muted">Manga stored</div><div class="mt-1 text-2xl font-semibold">'+humanSize(bytes)+'</div><div class="mt-1 text-xs text-muted">'+seriesList.length+' series · '+chapterList.length+' chapters</div></div><div class="space-y-2 text-sm"><p>Library storage: <strong>'+esc(storageMode==="local"?"IndexedDB":"Temporary session")+'</strong></p><p>Storage protected from automatic eviction: <strong>'+esc(storagePersistent?"Yes":"Not granted")+'</strong></p>'+(est?.quota?'<p>Browser quota estimate: <strong>'+humanSize(est.usage)+' / '+humanSize(est.quota)+'</strong></p>':"")+'<p class="text-muted">Keep the original ZIPs as backups. Browser data can still be cleared manually. A direct file URL may not provide persistent storage on all browsers.</p></div>'+btn("check","Request persistent storage","persist","btn btn-primary w-full")+(canInstallApp()?btn("download","Install offline app","install","btn w-full"):"")+'</div>');
}
async function installApp(){if(!canInstallApp())return;if(installPrompt){await installPrompt.prompt();const result=await installPrompt.userChoice;installPrompt=null;if(result?.outcome==="accepted")markAppInstalled();return}
 showDialog(dialogTitle("Install MangaKa","A real PWA requires a secure web origin.")+'<div class="space-y-4 p-5 text-sm leading-relaxed text-muted"><p><strong class="text-ink">Android:</strong> Open the HTTPS-hosted MangaKa index in Chrome, then choose <strong class="text-ink">Install app</strong> or <strong class="text-ink">Add to Home screen</strong> from the browser menu.</p><p><strong class="text-ink">Desktop:</strong> Open the hosted app or the included localhost server, then use your browser’s install icon/menu.</p><p><strong class="text-ink">Direct file mode:</strong> The index works offline, but file:// URLs cannot register a service worker or guarantee PWA installation. This is a browser limitation.</p><button class="btn btn-primary w-full" data-action="close-dialog">Understood</button></div>')}
async function fullscreen(){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{say("This browser does not support fullscreen.")}}
/*ONLINE*/
/*COLLECTIONS*/
async function handleAction(a,el){
 if(collectionAction(a,el)||await onlineAction(a,el))return;
 if(embedOpen&&["settings","install","storage"].includes(a)){closeEmbedded();onlineView()}
 switch(a){
 case"library":if(reader)flushProgress();disconnectReader();libraryView();break;
 case"back-series":{let id=reader.s.id,lang=reader.chapter.language;flushProgress();disconnectReader();seriesView(id,lang);break}
 case"import":importDialog();break;
 case"import-series":importDialog([],currentSeries);break;
 case"folder":$("#folder").click();break;
 case"pick-files":$("#files").click();break;
 case"pick-folder":$("#folder").click();break;
 case"close-dialog":closeDialog();break;
 case"settings":preferences(false);break;
 case"reader-settings":preferences(true);break;
 case"fullscreen":fullscreen();break;
 case"immersive":toggleImmersive();break;
 case"view":settings.view=settings.view==="grid"?"list":"grid";saveSettings();libraryView();break;
 case"storage":storageDialog();break;
 case"persist":try{storagePersistent=await navigator.storage.persist();say(storagePersistent?"Persistent storage granted.":"Browser did not grant persistent storage.");storageDialog()}catch{say("Persistent storage is not available.")}break;
 case"install":installApp();break;
 case"edit-series":editSeries();break;
 case"delete-series":{let s=seriesList.find(x=>x.id===currentSeries);if(s&&confirm("Permanently remove "+s.title+(s.sourceUrl?" ("+sourceDomain(s.sourceUrl)+")":"")+" from this device, including all cached chapters, bookmarks, reading history and its saved source link?")){await delSeries(s.id);await refresh();closeDialog();libraryView();say("Series removed.")}break}
 case"next-page":stepPage(1);break;
 case"prev-page":stepPage(-1);break;
 case"next-chapter":switchChapter(1);break;
 case"prev-chapter":switchChapter(-1);break;
 }
}
document.addEventListener("click",async e=>{
 const el=e.target.closest("button");if(!el)return;
 if(el.dataset.action){e.preventDefault();await handleAction(el.dataset.action,el)}
 else if(el.dataset.sourceUrl){browseSite(el.dataset.sourceUrl)}
 else if(el.dataset.series){seriesView(el.dataset.series)}
 else if(el.dataset.read){openReader(el.dataset.read)}
 else if(el.dataset.deleteChapter){let c=chapterList.find(x=>x.id===el.dataset.deleteChapter);if(c&&confirm("Remove "+c.label+" ("+langLabel(c.language)+") from this device?")){await delChapter(c.id);await refresh();seriesView(c.seriesId,c.language);say("Chapter removed.")}}
});
$("#files").onchange=e=>{updateFilePicker(e.target.files);e.target.value=""};
$("#folder").onchange=e=>{updateFilePicker(e.target.files);e.target.value=""};
dialog.addEventListener("cancel",e=>{if($("#import-submit")?.disabled)e.preventDefault()});
window.addEventListener("keydown",e=>{
 if(!reader||dialog.open||["SELECT","INPUT","TEXTAREA","BUTTON"].includes(document.activeElement.tagName))return;
 if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();stepPage((reader.dir==="rtl"?e.key==="ArrowLeft":e.key==="ArrowRight")?1:-1)}
 if(e.key==="Escape"&&reader.immersive)toggleImmersive();if(e.key.toLowerCase()==="f")fullscreen();if(e.key==="Home"){e.preventDefault();goPage(0)}if(e.key==="End"){e.preventDefault();goPage(readCount()-1)}
});
window.addEventListener("pagehide",()=>{if(reader)flushProgress()});
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();if(window.MangaKaDesktop||installedDisplayMode())return;safeLS.set("mangaka-installed","0");installPrompt=e;if(!reader&&!currentSeries&&workspaceMode==="offline")libraryView()});
window.addEventListener("appinstalled",()=>{installPrompt=null;markAppInstalled();say("MangaKa installed.")});
(async function init(){if(!window.MangaKaDesktop&&installedDisplayMode())markAppInstalled();saveSettings();try{db=await openDB();await refresh()}catch{db=null;storageMode="session"}libraryView();if("serviceWorker" in navigator&&["https:","http:"].includes(location.protocol)&&(location.protocol==="https:"||["localhost","127.0.0.1","[::1]"].includes(location.hostname)))navigator.serviceWorker.register("./sw.js").catch(()=>{});})();
window.KomaTest={chapterInfo,normalizeEntry,cleanTitle,langFrom,unpack};
})();
