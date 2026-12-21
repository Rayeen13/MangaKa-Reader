// Online workspace. All downloads are imported into the same IndexedDB library.
const bridge={checked:false,token:null,ready:false,connected:false};
let onlineListing=null,onlineBusy=false,onlineStage="",onlineError="",sourceQuery="",sourcePage=0,catalogQuery="",catalogPage=0,catalogData=null, selectedLanguage="all",selectedGroup="all",selectedType="manga", onlineURL="",embedOpen=false,embeddedURL="",batchStop=false;
let savedSources=[];try{savedSources=JSON.parse(safeLS.get("mangaka-online-saved")||"[]");if(!Array.isArray(savedSources))savedSources=[]}catch{}
let enabledSources=[],customSources=[],sourceScope="enabled";
try{enabledSources=JSON.parse(safeLS.get("mangaka-enabled-sources")||'["mangadex.org","arenascan.com"]');customSources=JSON.parse(safeLS.get("mangaka-custom-sources")||"[]")}catch{}
if(!Array.isArray(enabledSources))enabledSources=[];if(!Array.isArray(customSources))customSources=[];
const allSources=()=>[...customSources,...SOURCE_DIRECTORY.filter(s=>!customSources.some(c=>c.domain===s.domain))];
function persistSources(){safeLS.set("mangaka-enabled-sources",JSON.stringify(enabledSources));safeLS.set("mangaka-custom-sources",JSON.stringify(customSources))}
function sourceConfigDialog(existing=null){
 showDialog(dialogTitle(existing?"Edit custom source":"Add custom source","Use a supported website address, or a custom link to browse.")+'<form id="source-config" class="space-y-4 p-5"><label class="label">Display name</label><input id="source-name" class="field" value="'+esc(existing?.domain||"")+'" required><label class="label">Website address</label><input type="url" id="source-address" class="field" value="'+esc(existing?.url||"")+'" placeholder="https://…" required><div class="flex gap-2">'+(existing?btn("trash","Remove","source-remove","btn",'data-domain="'+esc(existing.domain)+'" type="button"'):"")+'<button type="submit" class="btn btn-primary flex-1">Save source</button></div></form>');
 $("#source-config").onsubmit=e=>{e.preventDefault();let url=safeWebUrl($("#source-address").value),domain=$("#source-name").value.trim();if(!url||!domain){say("Enter a valid source.");return}if(existing){customSources=customSources.filter(c=>c.domain!==existing.domain);enabledSources=enabledSources.filter(c=>c!==existing.domain)}customSources.unshift({domain,url,languages:[],custom:true});enabledSources=[...new Set([domain,...enabledSources])];persistSources();closeDialog();sourceScope="enabled";sourcePage=0;onlineView()};
}
const desktopAvailable=()=>!!window.MangaKaDesktop;
function bridgeLabel(){return !bridge.checked?"Checking connector…":bridge.ready?"Connector ready":bridge.connected?"CLI needed":"Connector offline"}
const sourceDomain=url=>{try{return new URL(url).hostname.replace(/^www\./,"")}catch{return ""}};
function safeWebUrl(input){try{const u=new URL(input);return ["https:","http:"].includes(u.protocol)&&!u.username&&!u.password?u.href:null}catch{return null}}
function saveOnline(){safeLS.set("mangaka-online-saved",JSON.stringify(savedSources))}
function saveSeriesReference(item){if(!safeWebUrl(item.url))return;const i=savedSources.findIndex(x=>x.url===item.url);const entry={url:item.url,title:item.title||sourceDomain(item.url),source:item.grabber||sourceDomain(item.url),savedAt:Date.now()};if(i<0)savedSources.unshift(entry);else savedSources[i]=entry;saveOnline();say("Saved to your online library. Download chapters for offline reading.")}
function isSaved(url){return savedSources.some(s=>s.url===url)}
async function checkBridge(){
 bridge.checked=true;bridge.connected=false;bridge.ready=false;bridge.token=null;
 if(location.protocol==="http:"&&["localhost","127.0.0.1"].includes(location.hostname)){
  try{const r=await fetch("/api/status",{cache:"no-store",signal:AbortSignal.timeout(5000)});if(r.ok){const d=await r.json();if(d.version==="2.0"){bridge.connected=true;bridge.ready=!!d.ready;bridge.token=d.token}}}catch{}
 }
 if(workspaceMode==="online"&&!reader&&!embedOpen)onlineView();else if($("#connection-pill"))$("#connection-pill").textContent=bridgeLabel();
}
async function api(name,data,raw=false){
 if(!bridge.token){await checkBridge();if(!bridge.token)throw Error("Start MangaKa through its local server first.")}
 const res=await fetch("/api/"+name,{method:"POST",headers:{"Content-Type":"application/json","X-MangaKa-Token":bridge.token},body:JSON.stringify(data)});
 if(!res.ok){let d;try{d=await res.json()}catch{}throw Error(d?.error||"Connector request failed.")}
 return raw?res.arrayBuffer():res.json()
}
function onlineIntro(title,description){return '<div class="mb-6 flex flex-wrap items-center justify-between gap-4"><div><div class="mb-2">'+modeBadge()+'</div><h1 class="text-3xl font-semibold tracking-tight sm:text-4xl">'+esc(title)+'</h1><p class="mt-2 text-sm text-muted">'+esc(description)+'</p></div></div>'}
function onlineStatus(){return '<div class="online-status"><div class="flex min-w-0 items-start gap-3">'+icon("globe")+'<div><strong>'+esc(bridgeLabel())+'</strong><p>'+(!bridge.connected?'Start the bundled local server for live catalogues and downloads. '+(desktopAvailable()?"":"The desktop app provides an embedded site browser.") : !bridge.ready?"Place the manga-downloader CLI next to the launcher or add it to PATH.":"Downloaded chapters are stored on this device. They remain available in Offline mode.")+'</p></div></div>'+btn("refresh","Check","online-check","btn")+'</div>'}
function onlineView(){
 if(workspaceMode!=="online")return;
 if(embedOpen)return;
 app.ondrop=null;app.ondragover=null;app.ondragleave=null;document.title="MangaKa — Online";
 const status=onlineError?'<div role="alert" class="online-error">'+esc(onlineError)+'</div>':"";
 let section=(onlineTab==="catalog"||onlineTab==="popular")?catalogView():onlineTab==="recent"?recentSitesView():onlineTab==="saved"?savedView():onlineTab==="link"?linkView():onlineTab==="series"?onlineSeriesView():sourcesView();
 app.innerHTML=header()+'<main class="online-main">'+onlineStatus()+status+section+'</main>';
 bindOnline();
}
function sourceCard(s){let enabled=enabledSources.includes(s.domain);return '<div class="source-card"><button class="flex min-w-0 flex-1 items-center gap-3 text-left" data-source-url="'+esc(s.url)+'"><span class="source-icon">'+esc(s.domain.replace(/^www\./,"").slice(0,2).toUpperCase())+'</span><span class="min-w-0 flex-1"><span class="block truncate text-sm font-semibold">'+esc(s.domain)+'</span><span class="mt-1 block truncate text-xs text-muted">'+esc(s.languages.join(" · ")||"Visit source")+'</span></span></button>'+btn(enabled?"check":"plus","","source-toggle","icon-btn "+(enabled?"source-enabled":"btn-quiet"),'data-domain="'+esc(s.domain)+'" title="'+(enabled?"Disable source":"Enable source")+'" aria-label="'+(enabled?"Disable ":"Enable ")+esc(s.domain)+'"')+(s.custom?btn("settings","","source-edit","icon-btn btn-quiet",'data-domain="'+esc(s.domain)+'" aria-label="Edit source"'):"")+'</div>'}
function sourcesView(){
 let q=sourceQuery.trim().toLowerCase(), matches=allSources().filter(s=>(sourceScope==="all"||enabledSources.includes(s.domain))&&(!q||[s.domain,s.url,...s.languages].join(" ").toLowerCase().includes(q)||s.domain.replace(/s?\.[^.]+$/,"").includes(q.replace(/s$/,""))));let pages=Math.max(1,Math.ceil(matches.length/36));sourcePage=clamp(sourcePage,0,pages-1);
 return onlineIntro("Sources","Enable the websites you want. Only the site you open is loaded.")+'<div class="mb-4 flex flex-wrap gap-2">'+btn("check","Enabled ("+enabledSources.length+")","source-enabled","btn "+(sourceScope==="enabled"?"btn-primary":""))+btn("globe","All sources","source-all","btn "+(sourceScope==="all"?"btn-primary":""))+btn("plus","Add source","source-add","btn")+'</div><div class="mb-4 flex flex-wrap items-center gap-2"><input id="source-search" class="field min-w-0 flex-1" placeholder="Find a source by website name or language" value="'+esc(sourceQuery)+'">'+btn("link","Open URL","online-link","btn")+'</div><div class="mb-4 flex items-center justify-between text-xs text-muted"><span>'+matches.length+' source'+(matches.length===1?"":"s")+' · v29.0.0 directory</span><span>Page '+(sourcePage+1)+' / '+pages+'</span></div><div class="source-grid">'+matches.slice(sourcePage*36,(sourcePage+1)*36).map(sourceCard).join("")+'</div>'+(!matches.length?'<p class="empty-state">No matching source. Try its domain, or use Open URL.</p>':'')+'<div class="mt-5 flex justify-center gap-2">'+btn("arrow","Previous","source-prev","btn",sourcePage===0?"disabled":"")+btn("arrow","Next","source-next","btn",sourcePage+1>=pages?"disabled":"")+'</div>';
}
function linkView(){return onlineIntro("Open a website or series","Paste a supported website, series or chapter link.")+'<form id="url-form" class="card space-y-4 p-5"><label class="label" for="online-url">Website / series URL</label><input class="field" id="online-url" type="url" required placeholder="https://…" value="'+esc(onlineURL)+'"><div class="flex flex-wrap gap-2"><button class="btn btn-primary" type="submit">'+icon("book")+'List chapters</button>'+btn("globe","Browse website","browse-link","btn",'type="button"')+'</div><p class="text-xs text-muted">Website homepages open in the browser. Series or chapter links can be sent to the downloader.</p></form>'}
function catalogView(){const d=catalogData;
 return onlineIntro(onlineTab==="popular"?"Popular titles":"Find titles",onlineTab==="popular"?"Popular MangaDex titles ranked by public follow counts.":"Search MangaDex’s public catalogue, or search the web from the embedded browser.")+'<form id="catalog-form" class="mb-5 flex flex-wrap gap-2"><input id="catalog-search" class="field flex-1" value="'+esc(catalogQuery)+'" placeholder="Manga, manhwa, comic title…"><button class="btn btn-primary" type="submit" '+(onlineBusy?"disabled":"")+'>'+icon("search")+'Search MangaDex</button>'+btn("globe","Search web","web-search","btn",'type="button"')+'<select class="field w-auto" id="search-provider" aria-label="Scope web search"><option value="">Any website</option>'+allSources().filter(s=>enabledSources.includes(s.domain)).map(s=>option(sourceDomain(s.url),s.domain,"")).join("")+'</select>'+'</form>'+(onlineBusy?'<p class="empty-state">Searching catalogue…</p>':d?'<div class="mb-3 text-xs text-muted">'+d.total+' catalogue results (up to API limit)</div><div class="grid gap-3 sm:grid-cols-2">'+d.items.map(x=>'<article class="card p-4"><div class="mb-2 text-xs text-muted">'+esc(["MangaDex",x.year,x.status].filter(Boolean).join(" · "))+'</div><h2 class="font-semibold">'+esc(x.title)+'</h2><p class="mt-2 line-clamp-3 text-xs text-muted">'+esc(x.description)+'</p><div class="mt-4 flex flex-wrap gap-2">'+btn("book","Chapters","catalog-open","btn btn-primary",'data-url="'+esc(x.url)+'"')+btn("plus",isSaved(x.url)?"Saved":"Add to library","catalog-save","btn",'data-url="'+esc(x.url)+'" data-title="'+esc(x.title)+'"')+btn("globe","Browse","browse-link","btn",'data-url="'+esc(x.url)+'"')+'</div></article>').join("")+'</div><div class="mt-5 flex justify-center gap-2">'+btn("arrow","Previous","catalog-prev","btn",catalogPage<=0?"disabled":"")+btn("arrow","Next","catalog-next","btn",(d.offset+d.limit>=d.total)?"disabled":"")+'</div>':'<div class="empty-state">'+icon("search","h-8 w-8")+'<p>Search a title to load its catalogue results.</p></div>');
}
function savedView(){return onlineIntro("Saved series","Saved links — download chapters to make them available offline.")+(savedSources.length?'<div class="grid gap-3 sm:grid-cols-2">'+savedSources.map(s=>'<article class="card p-4"><p class="text-xs text-muted">'+esc(s.source)+'</p><h2 class="mt-1 font-semibold">'+esc(s.title)+'</h2><div class="mt-4 flex flex-wrap gap-2">'+btn("book","Chapters","catalog-open","btn btn-primary",'data-url="'+esc(s.url)+'"')+btn("globe","Browse","browse-link","btn",'data-url="'+esc(s.url)+'"')+btn("trash","Remove","online-unsave","btn",'data-url="'+esc(s.url)+'"')+'</div></article>').join("")+'</div>':'<div class="empty-state">No saved series yet. Add a series from a catalogue or website.</div>')}
function visibleOnlineChapters(){return (onlineListing?.chapters||[]).filter(c=>(selectedLanguage==="all"||(c.language||"und")===selectedLanguage)&&(selectedGroup==="all"||(c.groups||[]).includes(selectedGroup)||c.group===selectedGroup))}
function sourceSeries(listing){let host=sourceDomain(listing.url);return seriesList.find(x=>x.sourceUrl===listing.url)||seriesList.find(x=>x.sourceUrl&&sourceDomain(x.sourceUrl)===host&&x.title.toLowerCase()===listing.title.toLowerCase())}
function onlineLocalChapter(row){let lang=row.language||"und",key="n:"+Number(row.number);let s=sourceSeries(onlineListing);return s&&chapterList.find(c=>c.seriesId===s.id&&c.key===key&&c.language===lang)}
function onlineSeriesView(){
 const s=onlineListing;if(!s)return onlineIntro("Series","Loading chapters…")+'<p class="empty-state">'+esc(onlineStage||"Paste a series URL to begin.")+'</p>';
 let langs=[...new Set(s.chapters.map(c=>c.language||"und"))],groups=[...new Set(s.chapters.flatMap(c=>c.groups?.length?c.groups:c.group?[c.group]:[]))],rows=visibleOnlineChapters(),langData=s.languages;
 return '<div class="mb-5">'+btn("arrow","Back to sources","online-sources","btn btn-quiet")+'</div><section class="card mb-6 p-5 sm:p-7"><div class="mb-2 flex flex-wrap items-center gap-2">'+modeBadge()+'<span class="pill">'+esc(s.grabber)+'</span></div><h1 class="text-3xl font-semibold tracking-tight">'+esc(s.title)+'</h1><p class="mt-2 text-sm text-muted">'+s.chapters.length+' listed releases · '+esc(sourceDomain(s.url))+'</p><div class="mt-4 flex flex-wrap gap-2">'+btn("plus",isSaved(s.url)?"Saved to library":"Add to library","online-save","btn")+btn("download","Download ▾","online-batch","btn btn-primary",onlineBusy?"disabled":"")+btn("globe","Browse site","browse-link","btn",'data-url="'+esc(s.url)+'"')+'</div></section><div class="mb-4 flex flex-wrap items-end gap-3"><div><label class="label">Language</label><select class="field" id="online-lang">'+option("all","All listed languages",selectedLanguage)+langs.map(l=>option(l,l==="und"?"Not specified":langLabel(l),selectedLanguage)).join("")+'</select></div><div><label class="label">Group</label><select class="field" id="online-group">'+option("all","All groups",selectedGroup)+groups.map(g=>option(g,g,selectedGroup)).join("")+'</select></div><div><label class="label">Reading format</label><select class="field" id="online-type">'+presetOptions(selectedType)+'</select></div>'+(langData?.values?.length?'<div><label class="label">Load source language</label><select id="source-lang" class="field">'+option("","Choose…","")+(langData.all?option("all","All available",""):"")+langData.values.map(l=>option(l,langLabel(l),"")).join("")+'</select></div>':'')+'</div>'+(onlineStage?'<div class="online-status" role="status">'+esc(onlineStage)+(onlineBusy?btn("close","Stop after chapter","online-stop","btn"):"")+'</div>':'')+'<h2 class="mb-3 text-lg font-semibold">Chapters <span class="text-sm font-normal text-muted">('+rows.length+')</span></h2><div class="chapter-list">'+rows.map(c=>{let local=onlineLocalChapter(c),disabled=c.locked||c.unnumbered||onlineBusy;return '<div class="online-chapter"><div class="min-w-0 flex-1"><div class="truncate text-sm font-semibold">'+esc(c.number!==null?"Chapter "+c.number:"Unnumbered")+(c.title?' <span class="text-muted font-normal">— '+esc(c.title)+'</span>':'')+'</div><div class="mt-1 text-xs text-muted">'+esc([langLabel(c.language||"und"),c.group,c.volume?"Vol. "+c.volume:""].filter(Boolean).join(" · "))+(c.locked?' · Locked':c.unnumbered?' · No chapter number':local?' · Cached':'')+'</div></div><button class="btn" data-action="online-read" data-key="'+esc(c.key)+'" '+(disabled&&!local?"disabled":"")+'>'+icon("book")+'Read</button><button class="icon-btn" data-action="online-download" data-key="'+esc(c.key)+'" title="Download chapter" aria-label="Download chapter" '+(disabled||local?"disabled":"")+'>'+icon("download")+'</button></div>'}).join("")+'</div>'+(!rows.length?'<p class="empty-state">No releases match these filters.</p>':'');
}
async function loadOnlineSeries(raw,language="",intent=""){
 const url=safeWebUrl(raw);if(!url){say("Choose a valid HTTP(S) series URL.");return}
 if(onlineBusy){say("A connector operation is already running.");return}
 closeEmbedded();workspaceMode="online";onlineTab="series";onlineListing=null;onlineBusy=true;onlineStage="Loading chapter list…";onlineError="";onlineURL=url;onlineView();
 try{onlineListing=await api("list",{url,language});selectedLanguage="all";selectedGroup="all";if(intent==="save")saveSeriesReference(onlineListing);onlineStage="";if(intent==="read"){let available=onlineListing.chapters.filter(c=>!c.locked&&!c.unnumbered);if(available.length===1)setTimeout(()=>{if(workspaceMode==="online"&&onlineTab==="series")downloadRows(available,true)},0)}if(intent==="download")setTimeout(()=>{if(workspaceMode==="online"&&onlineTab==="series")batchDialog()},0)}
 catch(e){onlineError=e.message;onlineTab="link"}finally{onlineBusy=false;if(workspaceMode==="online")onlineView()}
}
async function loadCatalog(offset=0){if(onlineBusy)return;onlineBusy=true;onlineError="";if(onlineTab!=="popular")onlineTab="catalog";onlineView();try{catalogData=await api("catalog",{source:"mangadex",query:catalogQuery,offset});catalogPage=offset}catch(e){onlineError=e.message;catalogData=null}finally{onlineBusy=false;if(workspaceMode==="online")onlineView()}}
function bindOnline(){
 if($("#source-search"))$("#source-search").oninput=e=>{sourceQuery=e.target.value;sourcePage=0;let pos=e.target.selectionStart;onlineView();$("#source-search")?.focus();$("#source-search")?.setSelectionRange(pos,pos)};
 if($("#url-form"))$("#url-form").onsubmit=e=>{e.preventDefault();loadOnlineSeries($("#online-url").value)};
 if($("#catalog-form"))$("#catalog-form").onsubmit=e=>{e.preventDefault();catalogQuery=$("#catalog-search").value;loadCatalog(0)};
 if($("#online-lang"))$("#online-lang").onchange=e=>{selectedLanguage=e.target.value;onlineView()};
 if($("#online-group"))$("#online-group").onchange=e=>{selectedGroup=e.target.value;onlineView()};
 if($("#online-type"))$("#online-type").onchange=e=>{selectedType=e.target.value};
 if($("#source-lang"))$("#source-lang").onchange=e=>{if(e.target.value)loadOnlineSeries(onlineListing.url,e.target.value)};
}
async function cacheOnlineChapter(row,listing){
 const existing=onlineLocalChapter(row);if(existing)return existing;
 const content=await api("download",{session:listing.session,chapter:row.key},true);
 const z=await JSZip.loadAsync(content), images=Object.values(z.files).filter(f=>!f.dir&&IMG.test(f.name)&&!f.name.startsWith("__MACOSX/")).sort((a,b)=>sortByName(a.name,b.name));
 if(!images.length||images.length>2000)throw Error("Downloaded archive has no supported pages or contains too many.");
 let size=images.reduce((n,f)=>n+estimateEntry(f),0);if(size>500*1024**2)throw Error("Chapter exceeds the decompression limit.");
 let s=sourceSeries(listing)||{id:uid(),title:listing.title,type:selectedType,created:Date.now()};
 s={...s,sourceUrl:s.sourceUrl||listing.url,sourceDomain:sourceDomain(listing.url),updated:Date.now()};if(!s.sourceIcon){try{s.sourceIcon=(await api("favicon",{session:listing.session})).icon}catch{}}let c={id:uid(),seriesId:s.id,key:"n:"+Number(row.number),label:"Chapter "+row.number,language:row.language||"und",editions:{original:images.length},dimensions:{original:[]},bytes:0,progress:0,lastRead:0,finished:false,created:Date.now(),sourceGroup:row.group,volume:row.volume};
 try{for(let i=0;i<images.length;i++){if(estimateEntry(images[i])>MAX_PAGE)throw Error("Page exceeds 100 MB.");const bytes=await images[i].async("uint8array");if(bytes.length>MAX_PAGE)throw Error("Page exceeds 100 MB.");const blob=new Blob([bytes],{type:mime(images[i].name)});c.dimensions.original.push(await imageDimensions(blob));c.bytes+=blob.size;await writes([["pages",{id:c.id+"|original|"+i,chapterId:c.id,blob}]]);}await writes([["series",s],["chapters",c]]);await refresh();return c}
 catch(e){await delChapter(c.id).catch(()=>{});throw e}
}
async function downloadRows(rows,read=false){
 if(onlineBusy)return;if(!rows.length){say("Choose at least one available chapter.");return}
 if(rows.length>100){say("Choose no more than 100 chapters per batch.");return}
 const listing=onlineListing;let completed=0,last=null;onlineBusy=true;batchStop=false;onlineError="";closeDialog();if(navigator.storage?.persist)navigator.storage.persist().catch(()=>{});
 try{for(const row of rows){if(batchStop)break;onlineStage="Downloading "+row.number+" ("+(completed+1)+"/"+rows.length+")…";if(workspaceMode==="online")onlineView();last=await cacheOnlineChapter(row,listing);completed++}onlineStage=completed+" chapter"+(completed===1?"":"s")+" ready offline.";say(onlineStage);if(read&&last){workspaceMode="offline";closeEmbedded();openReader(last.id)}}
 catch(e){onlineError=e.message;onlineStage=completed+" of "+rows.length+" saved.";if(workspaceMode!=="online")say(e.message,7000)}
 finally{onlineBusy=false;if(workspaceMode==="online"&&!reader)onlineView()}
}
function batchDialog(){
 if(!onlineListing||onlineBusy)return;const rows=visibleOnlineChapters().filter(c=>!c.locked&&!c.unnumbered&&!onlineLocalChapter(c));const volumes=[...new Set(rows.map(c=>c.volume).filter(Boolean))];
 showDialog(dialogTitle("Download chapters","Save selected releases to your offline library.")+'<form id="batch-form" class="space-y-4 p-5"><label class="label">Download selection</label><select class="field" id="batch-kind">'+option("chapters","Chapter-wise","chapters")+option("range","Chapter range","")+option("volume","By volume","")+option("all","All filtered releases","")+'</select><div id="batch-options"></div><p class="text-xs text-muted">Current language and group filters apply. Locked, unnumbered and cached releases are skipped; maximum 100 per batch. Volume selection stores individual chapters in the reader.</p><button class="btn btn-primary w-full" type="submit">Download selection</button></form>');
 const render=()=>{const k=$("#batch-kind").value;$("#batch-options").innerHTML=k==="range"?'<div class="grid grid-cols-2 gap-3"><div><label class="label">From</label><input type="number" step="any" min="0" id="batch-from" class="field" required></div><div><label class="label">To</label><input type="number" step="any" min="0" id="batch-to" class="field" required></div></div>':k==="volume"?'<select id="batch-volume" class="field" required>'+volumes.map(v=>option(v,"Volume "+v,"")).join("")+'</select>'+(!volumes.length?'<p class="mt-2 text-xs text-muted">The source does not provide volume metadata.</p>':''):k==="all"?'<p class="text-sm">'+rows.length+' matching releases</p>':'<div class="max-h-64 space-y-2 overflow-auto rounded-xl border border-stroke p-3">'+rows.map(c=>'<label class="flex items-center gap-2 text-sm"><input type="checkbox" name="batch-row" value="'+esc(c.key)+'"><span>'+esc("Chapter "+c.number+" · "+langLabel(c.language||"und")+(c.group?" · "+c.group:""))+'</span></label>').join("")+'</div>'};$("#batch-kind").onchange=render;render();
 $("#batch-form").onsubmit=e=>{e.preventDefault();let k=$("#batch-kind").value,chosen;if(k==="range"){let a=Number($("#batch-from").value),b=Number($("#batch-to").value);chosen=rows.filter(c=>Number(c.number)>=a&&Number(c.number)<=b)}else if(k==="volume")chosen=rows.filter(c=>c.volume===$("#batch-volume").value);else if(k==="all")chosen=rows;else{let keys=new Set([...dialog.querySelectorAll("input[name=batch-row]:checked")].map(x=>x.value));chosen=rows.filter(c=>keys.has(c.key))}downloadRows(chosen)}
}
function browseSite(raw){
 const url=safeWebUrl(raw);if(!url){say("Enter a valid website address.");return}
 noteSite(url);if(!desktopAvailable()){window.open(url,"_blank","noopener,noreferrer");say("Website opened in browser. Copy the series URL back here to list chapters.");return}
 closeDialog();workspaceMode="online";embedOpen=true;embeddedURL=url;app.innerHTML=header()+'<div class="embedded-shell"><div class="embedded-toolbar">'+btn("arrow","Back","embedded-back","btn")+btn("refresh","Reload","embedded-refresh","icon-btn",'title="Reload site"')+'<input id="embedded-url" class="field flex-1" aria-label="Website address" value="'+esc(url)+'">'+btn("globe","Go","embedded-go","btn")+btn("plus","Add to library","embedded-save","btn")+btn("download","Download ▾","embedded-download","btn btn-primary")+btn("close","","embedded-close","icon-btn",'aria-label="Close embedded browser"')+'</div><div id="embedded-slot" class="embedded-slot"></div></div>';
 const bounds=()=>{let e=$("#embedded-slot");if(!e||!embedOpen)return;let r=e.getBoundingClientRect();window.MangaKaDesktop.setBounds({x:Math.round(r.x),y:Math.round(r.y),width:Math.round(r.width),height:Math.round(r.height)})};
 window.MangaKaDesktop.openSite(url);bounds();let ro=new ResizeObserver(()=>{if(!embedOpen){ro.disconnect();return}bounds()});ro.observe($("#embedded-slot"));$("#embedded-url").onkeydown=e=>{if(e.key==="Enter"){const next=safeWebUrl(e.target.value);if(next)window.MangaKaDesktop.navigate(next)}};
}
if(desktopAvailable()){
 window.MangaKaDesktop.onURL(url=>{embeddedURL=url;if($("#embedded-url"))$("#embedded-url").value=url});
 window.MangaKaDesktop.onAction(({url,intent})=>{if(embedOpen)loadOnlineSeries(url,"",intent)});
}
async function onlineAction(a,el){
 switch(a){
 case"mode-offline":enterOffline();return true;
 case"mode-online":enterOnline();return true;
 case"continue":{let c=chapterList.filter(c=>c.lastRead).sort((a,b)=>b.lastRead-a.lastRead)[0];if(c)openReader(c.id);else say("Read a chapter to start your history.");return true}
 case"online-sources":onlineError="";enterOnline("sources");return true;
 case"online-catalog":onlineError="";enterOnline("catalog");return true;
 case"online-recent":onlineError="";enterOnline("recent");return true;
 case"online-popular":onlineError="";catalogQuery="";enterOnline("popular");loadCatalog(0);return true;
 case"online-saved":onlineError="";enterOnline("saved");return true;
 case"online-link":onlineError="";enterOnline("link");return true;
 case"online-check":checkBridge();return true;
 case"source-enabled":sourceScope="enabled";sourcePage=0;sourceQuery="";onlineView();return true;
 case"source-all":sourceScope="all";sourcePage=0;sourceQuery="";onlineView();return true;
 case"source-toggle":{let d=el.dataset.domain;enabledSources=enabledSources.includes(d)?enabledSources.filter(x=>x!==d):[...enabledSources,d];persistSources();onlineView();return true}
 case"source-add":sourceConfigDialog();return true;
 case"source-edit":sourceConfigDialog(customSources.find(s=>s.domain===el.dataset.domain));return true;
 case"source-remove":{let d=el.dataset.domain;if(confirm("Remove this custom source? Cached manga will remain in your offline library.")){customSources=customSources.filter(s=>s.domain!==d);enabledSources=enabledSources.filter(s=>s!==d);persistSources();closeDialog();onlineView()}return true}
 case"source-prev":sourcePage--;onlineView();return true;
 case"source-next":sourcePage++;onlineView();return true;
 case"catalog-prev":loadCatalog(Math.max(0,catalogPage-24));return true;
 case"catalog-next":loadCatalog(catalogPage+24);return true;
 case"web-search":{let q=$("#catalog-search")?.value.trim()||catalogQuery;if(q){let host=$("#search-provider")?.value; browseSite("https://www.google.com/search?q="+encodeURIComponent(q+" manga"+(host?" site:"+host:"")))}else say("Enter a title.");return true}
 case"browse-link":browseSite(el.dataset.url||$("#online-url")?.value);return true;
 case"catalog-open":loadOnlineSeries(el.dataset.url);return true;
 case"catalog-save":saveSeriesReference({url:el.dataset.url,title:el.dataset.title});onlineView();return true;
 case"online-unsave":savedSources=savedSources.filter(s=>s.url!==el.dataset.url);saveOnline();onlineView();return true;
 case"online-save":saveSeriesReference(onlineListing);onlineView();return true;
 case"online-batch":batchDialog();return true;
 case"online-stop":batchStop=true;say("The current chapter will finish, then the batch stops.");return true;
 case"online-read":case"online-download":{const row=onlineListing?.chapters.find(c=>c.key===el.dataset.key);if(row){let c=onlineLocalChapter(row);if(c&&a==="online-read"){workspaceMode="offline";openReader(c.id)}else downloadRows([row],a==="online-read")}return true}
 case"embedded-close":closeEmbedded();onlineTab="sources";onlineView();return true;
 case"embedded-back":window.MangaKaDesktop?.back();return true;
 case"embedded-refresh":window.MangaKaDesktop?.reload();return true;
 case"embedded-go":{let url=safeWebUrl($("#embedded-url").value);if(url)window.MangaKaDesktop?.navigate(url);return true}
 case"embedded-save":loadOnlineSeries(embeddedURL,"","save");return true;
 case"embedded-download":loadOnlineSeries(embeddedURL,"","download");return true;
 default:return false;
 }
}
