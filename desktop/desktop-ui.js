// Desktop collection components. Reusable independently of the native transport.
function desktopLayoutOptions(value){return [["cards","Cards"],["list","List"],["grid","Grid"],["fluid","Fluid"]].map(([v,l])=>option(v,l,value)).join("")}
function desktopLayoutClass(layout){return "mk-collection mk-"+(["cards","list","grid","fluid"].includes(layout)?layout:"grid")}
function desktopLanguageBadges(langs){const unique=[...new Set(langs||[])];return '<span class="mk-language-row">'+unique.slice(0,6).map(l=>'<span class="mk-language" title="'+esc(langLabel(l))+'">'+esc(langLabel(l))+'</span>').join("")+(unique.length>6?'<span class="mk-language" title="'+esc(unique.slice(6).map(langLabel).join(", "))+'">+'+(unique.length-6)+'</span>':"")+'</span>'}
function desktopLayoutPicker(id,value){return '<select class="field w-auto" id="'+id+'" aria-label="Collection layout">'+desktopLayoutOptions(value)+'</select>'}
function desktopCatalogCard(x){
 const coverUrl=desktopCoverUrl(x.cover);
 const badge='<span class="source-badge"><span class="source-initial">M</span><span>MangaDex</span></span>';
 return '<article class="mk-title card"><button class="mk-cover cover" data-mk-cover-url="'+esc(coverUrl||"")+'" data-action="catalog-open" data-url="'+esc(x.url)+'" aria-label="Open '+esc(x.title)+'">'+coverPlaceholder()+badge+'</button><div class="mk-title-data"><h2 class="mk-card-name font-semibold leading-snug">'+esc(x.title)+'</h2><p class="mt-1 text-xs text-muted">'+esc([x.year,x.status].filter(Boolean).join(" · "))+'</p>'+desktopLanguageBadges(x.languages)+'<p class="mk-description mt-2 line-clamp-3 text-xs text-muted">'+esc(x.description)+'</p><div class="mk-actions">'+btn("book","Chapters","catalog-open","btn btn-primary",'data-url="'+esc(x.url)+'"')+btn("plus",isSaved(x.url)?"Saved":"Save","catalog-save","btn",'data-url="'+esc(x.url)+'" data-title="'+esc(x.title)+'"')+btn("globe","","browse-link","icon-btn",'aria-label="Browse source" title="Browse source" data-url="'+esc(x.url)+'"')+'</div></div></article>';
}
function desktopCatalogResults(d){
 const lang=settings.catalogLanguage||"all", layout=settings.catalogLayout||"cards", languages=[...new Set(d.items.flatMap(x=>x.languages||[]))].sort((a,b)=>sortByName(langLabel(a),langLabel(b))), rows=d.items.filter(x=>lang==="all"||(x.languages||[]).includes(lang));
 return '<div class="mk-collection-toolbar"><span class="text-xs text-muted">'+d.total+' catalogue results · '+rows.length+' shown</span><div class="flex flex-wrap gap-2"><select class="field w-auto" id="desktop-catalog-language" aria-label="Filter this page by translation language">'+option("all","All languages",lang)+langOptions(lang,[...new Set([...languages,...(lang==="all"?[]:[lang])])])+'</select>'+desktopLayoutPicker("desktop-catalog-layout",layout)+'</div></div><div class="'+desktopLayoutClass(layout)+'">'+rows.map(desktopCatalogCard).join("")+'</div>'+(!rows.length?'<p class="empty-state">No titles in this result page match the selected language.</p>':"");
}
function desktopBookmarkBody(){
 const layout=settings.bookmarkLayout||"cards", q=(settings.bookmarkQuery||"").toLowerCase(), lang=settings.bookmarkLanguage||"all";
 const ss=bookmarks.series.map(id=>seriesList.find(s=>s.id===id)).filter(Boolean).filter(s=>s.title.toLowerCase().includes(q)&&(lang==="all"||getLanguages(s.id).includes(lang)));
 const ps=bookmarks.pages.map(p=>({...p,c:chapterList.find(c=>c.id===p.id)})).filter(p=>p.c).map(p=>({...p,s:seriesList.find(s=>s.id===p.c.seriesId)})).filter(p=>p.s&&p.s.title.toLowerCase().includes(q)&&(lang==="all"||p.c.language===lang));
 const langs=[...new Set(chapterList.map(c=>c.language))].sort((a,b)=>sortByName(langLabel(a),langLabel(b)));
 return '<div class="mk-collection-toolbar"><input id="bookmark-search" class="field w-auto" aria-label="Search bookmarks" placeholder="Search bookmarks" value="'+esc(settings.bookmarkQuery||"")+'"><div class="flex flex-wrap gap-2"><select id="bookmark-language" class="field w-auto" aria-label="Bookmark language">'+option("all","All languages",lang)+langOptions(lang,langs)+'</select>'+desktopLayoutPicker("bookmark-layout",layout)+'</div></div><h2 class="mb-3 text-lg font-semibold">Series <span class="text-sm text-muted">('+ss.length+')</span></h2><div class="'+desktopLayoutClass(layout)+'">'+ss.map(s=>'<article class="mk-title card"><button class="mk-cover" data-series="'+esc(s.id)+'" aria-label="Open '+esc(s.title)+'">'+cardCover(s)+'</button><div class="mk-title-data"><button class="mk-card-name block text-left font-semibold" data-series="'+esc(s.id)+'">'+esc(s.title)+'</button><p class="text-xs text-muted">'+seriesChapters(s.id).length+' chapters</p>'+desktopLanguageBadges(getLanguages(s.id))+'</div></article>').join("")+'</div>'+(!ss.length?'<p class="text-sm text-muted">No series bookmarks match.</p>':"")+'<h2 class="mb-3 mt-7 text-lg font-semibold">Saved pages <span class="text-sm text-muted">('+ps.length+')</span></h2><div class="'+desktopLayoutClass(layout)+'">'+ps.map(p=>{const attr='data-id="'+esc(p.id)+'" data-page="'+p.page+'" data-edition="'+esc(p.edition)+'"';return '<article class="mk-title card"><button data-action="bookmark-open" '+attr+' class="mk-cover" aria-label="Open bookmarked page">'+cardCover(p.s)+'</button><div class="mk-title-data"><button class="mk-card-name block text-left font-semibold" data-action="bookmark-open" '+attr+'>'+esc(p.s.title)+'</button><p class="mt-1 text-xs text-muted">'+esc(p.c.label)+' · Page '+(p.page+1)+' · '+esc(p.edition==="color"?"Color":"Original")+'</p>'+desktopLanguageBadges([p.c.language])+'<div class="mk-actions">'+btn("book","Read","bookmark-open","btn btn-primary",attr)+btn("trash","","bookmark-delete","icon-btn",attr+' aria-label="Remove bookmark"')+'</div></div></article>'}).join("")+'</div>'+(!ps.length?'<p class="text-sm text-muted">No matching saved pages.</p>':"");
}
function bindDesktopBookmarks(){
 if(!$("#bookmark-layout"))return;
 $("#bookmark-layout").onchange=e=>{settings.bookmarkLayout=e.target.value;saveSettings();activityView("bookmarks")};
 $("#bookmark-language").onchange=e=>{settings.bookmarkLanguage=e.target.value;saveSettings();activityView("bookmarks")};
 $("#bookmark-search").oninput=e=>{const pos=e.target.selectionStart;settings.bookmarkQuery=e.target.value;saveSettings();activityView("bookmarks");$("#bookmark-search").focus();$("#bookmark-search").setSelectionRange(pos,pos)};
}
function desktopStorageDialog(){
 const bytes=chapterList.reduce((n,c)=>n+(c.bytes||0),0);
 showDialog(dialogTitle("Storage & offline","Native desktop library")+'<div class="space-y-4 p-5"><div class="card p-4"><div class="text-xs text-muted">Manga stored</div><div class="text-2xl font-semibold">'+humanSize(bytes)+'</div><div class="text-xs text-muted">'+seriesList.length+' series · '+chapterList.length+' chapters</div></div><div class="text-sm"><p>Library folder</p><p class="mt-1 break-all text-muted">'+esc(nativeLibraryPath||"Unavailable")+'</p></div><p class="text-xs text-muted">Pages are stored directly on disk. Back up the whole mangas folder before moving or reinstalling.</p>'+btn("folder","Open mangas folder","native-reveal","btn btn-primary w-full")+'</div>');
}
function desktopReaderMenu(r){
 return '<div class="grid grid-cols-2 gap-3"><div><label class="label" for="menu-language">Language</label><select id="menu-language" class="field">'+langOptions(r.chapter.language,getLanguages(r.s.id))+'</select></div><div><label class="label" for="menu-mode">Reading mode</label><select id="menu-mode" class="field">'+option("single","Single page",r.mode)+option("spread","Double page",r.mode)+option("scroll","Vertical",r.mode)+option("webtoon","Webtoon",r.mode)+'</select><p id="menu-mode-hint" class="mt-1 text-xs text-muted">'+esc(desktopModeHint(r.mode))+'</p></div><div><label class="label" for="menu-chapter">Chapter</label><select id="menu-chapter" class="field">'+chapterPeers().map(c=>option(c.id,c.label,r.chapter.id)).join("")+'</select></div><div><label class="label" for="menu-edition">Edition</label><select id="menu-edition" class="field">'+Object.keys(r.chapter.editions).map(e=>option(e,e==="color"?"Color":"Original",r.edition)).join("")+'</select></div><div><label class="label" for="menu-page">Go to page</label><input class="field" id="menu-page" type="number" min="1" max="'+readCount()+'" value="'+(r.page+1)+'"></div></div>';
}
function bindDesktopReaderMenu(){
 $("#menu-language").onchange=e=>{closeDialog();switchLanguage(e.target.value)};
 $("#menu-mode").onchange=e=>{reader.mode=e.target.value;$("#menu-mode-hint").textContent=desktopModeHint(reader.mode);reader.s.mode=reader.mode;writes([["series",reader.s]]).catch(e=>say(e.message));renderReader()};
 $("#menu-chapter").onchange=e=>{closeDialog();openReader(e.target.value,{mode:reader.mode,dir:reader.dir,edition:reader.edition})};
 $("#menu-edition").onchange=e=>{const pct=reader.page/Math.max(1,readCount()-1);reader.edition=e.target.value;reader.page=Math.round(pct*Math.max(0,readCount()-1));renderReader()};
 $("#menu-page").onchange=e=>{closeDialog();goPage(clamp(Number(e.target.value)||1,1,readCount())-1)};
}
// Local application dialog, never a website/localhost browser-native alert.
function desktopConfirmGuestAction({url,intent,sameOrigin,cover}){
 if(!embedOpen)return Promise.resolve();
 if(intent==="app-back"){desktopBack();return Promise.resolve()}
 if(intent==="open-tab"&&sameOrigin){desktopOpenTab(url);return Promise.resolve()}
 const verb={read:"Read in MangaKa",save:"Add to library",download:"Choose chapters","open-tab":"Open new tab","open-tab-script":"Open new tab"}[intent]||"Continue";
 return new Promise(resolve=>{
  let accepted=false;
  const done=()=>{dialog.removeEventListener("close",done);if(accepted&&embedOpen){if(intent.startsWith("open-tab"))desktopOpenTab(url);else loadOnlineSeries(url,"",intent,cover)}resolve()};
  dialog.addEventListener("close",done,{once:true});
  showDialog(dialogTitle(verb,"Confirm this manga source")+'<div class="space-y-4 p-5"><p class="break-all text-sm text-muted">'+esc(url)+'</p><div class="flex justify-end gap-2"><button type="button" id="guest-cancel" class="btn">Cancel</button><button type="button" id="guest-approve" class="btn btn-primary">'+esc(verb)+'</button></div></div>');
  $("#guest-cancel").onclick=()=>closeDialog();
  $("#guest-approve").onclick=()=>{accepted=true;closeDialog()};
 });
}

// Browser tabs retain URLs; only one WebView2 child is live to limit RAM.
let desktopTabs=[],desktopActiveTab=null;
let desktopBrowserPaused=false,desktopBrowserOriginTab="sources";
function desktopPauseBrowser(){
 desktopBrowserOriginTab=onlineTab;
 desktopBrowserPaused=true;
 embedOpen=false;
 window.MangaKaDesktop.pauseSite();
}
function desktopReturnToBrowser(){
 if(!desktopBrowserPaused)return false;
 onlineTab=desktopBrowserOriginTab;
 onlineError="";
 browseSite(embeddedURL,true);
 return true;
}
function desktopTrackTab(url){
 let tab=desktopTabs.find(t=>t.id===desktopActiveTab);
 if(!tab){tab={id:uid(),url};desktopTabs.push(tab);desktopActiveTab=tab.id}
 tab.url=url;
}
function desktopTabTitle(url){
 try{let u=new URL(url),part=u.pathname.split("/").filter(Boolean).at(-1);return part&&part.length<45&&!/^[0-9a-f-]{30,}$/i.test(part)?decodeURIComponent(part).replace(/-/g," "):u.hostname}catch{return "Website"}
}
function desktopTabMarkup(){
 return '<div class="mk-webtabs" id="desktop-tabs">'+desktopTabs.map(t=>'<div class="mk-webtab '+(t.id===desktopActiveTab?"is-active":"")+'"><button class="mk-webtab-title" data-action="webtab-switch" data-tab="'+esc(t.id)+'" title="'+esc(t.url)+'">'+esc(desktopTabTitle(t.url))+'</button><button class="mk-webtab-close" data-action="webtab-close" data-tab="'+esc(t.id)+'" aria-label="Close tab">×</button></div>').join("")+btn("plus","","webtab-new","icon-btn",'aria-label="Duplicate current tab" title="Duplicate current tab"')+'</div>';
}
function desktopTabsRefresh(){const el=$("#desktop-tabs");if(el)el.outerHTML=desktopTabMarkup()}
function desktopTabNavigated(url){if(embedOpen)desktopNavigation.update({url});const tab=desktopTabs.find(t=>t.id===desktopActiveTab);if(tab){tab.url=url;desktopTabsRefresh()}}
function desktopOpenTab(url){
 if(desktopTabs.length>=12){say("Close a browser tab first (12 tabs maximum).");return}
 const tab={id:uid(),url};desktopTabs.push(tab);desktopActiveTab=tab.id;browseSite(url);
}
function desktopSwitchTab(id){
 const tab=desktopTabs.find(t=>t.id===id);if(!tab||id===desktopActiveTab)return;
 desktopActiveTab=id;browseSite(tab.url);
}
function desktopCloseTab(id){
 const wasActive=desktopActiveTab===id,index=desktopTabs.findIndex(t=>t.id===id);
 if(index<0)return;
 desktopTabs.splice(index,1);
 if(wasActive){desktopActiveTab=null;const next=desktopTabs[Math.min(index,desktopTabs.length-1)];if(next){desktopActiveTab=next.id;browseSite(next.url)}else{closeEmbedded();onlineTab="sources";onlineView()}}else desktopTabsRefresh();
}

// Saved covers are small raster thumbnails, persisted with the source reference.
function desktopCoverUrl(value){return typeof value==="string"&&value.length<=1800?safeWebUrl(value):null}
function desktopCoverThumbnail(url){return desktopThumbnailCache(url)}
function desktopCoverData(value){return typeof value==="string"&&value.length<=65536&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(value)?value:""}
async function desktopFetchCoverThumbnail(url){
 if(!url)return "";
 try{
  const {cover}=await api("cover",{url});
  if(typeof cover!=="string"||cover.length>2800000||!/^data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(cover))return "";
  const image=new Image();image.src=cover;await image.decode();
  if(!image.naturalWidth||!image.naturalHeight||image.naturalWidth*image.naturalHeight>25000000)return "";
  const scale=Math.min(1,240/image.naturalWidth,360/image.naturalHeight);
  const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
  const ctx=canvas.getContext("2d");ctx.fillStyle="#242424";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
  return desktopCoverData(canvas.toDataURL("image/jpeg",0.72))||desktopCoverData(canvas.toDataURL("image/jpeg",0.45));
 }catch{return ""}
}
async function desktopSaveSeriesReference(item){
 if(!item||!safeWebUrl(item.url))return;
 const previous=savedSources.find(s=>s.url===item.url);
 const coverUrl=desktopCoverUrl(item.cover)||desktopCoverUrl(previous?.coverUrl);
 const coverData=(coverUrl===previous?.coverUrl?desktopCoverData(previous?.coverData):"")||await desktopCoverThumbnail(coverUrl)||desktopCoverData(previous?.coverData);
 const index=savedSources.findIndex(s=>s.url===item.url);
 const entry={...savedSources[index],url:item.url,title:item.title||previous?.title||sourceDomain(item.url),source:item.grabber||previous?.source||sourceDomain(item.url),savedAt:Date.now(),coverUrl,coverData};
 if(index<0)savedSources.unshift(entry);else savedSources[index]=entry;
 saveOnline();if(coverData&&typeof seriesList!=="undefined"){const local=seriesList.find(s=>s.sourceUrl===item.url);if(local&&local.sourceCover!==coverData){local.sourceCover=coverData;await writes([["series",local]]).catch(()=>{})}}say("Saved to your online library. Download chapters for offline reading.");
}
function desktopSavedView(){
 return onlineIntro("Saved series","Saved links — download chapters to make them available offline.")+(savedSources.length?'<div class="'+desktopLayoutClass("cards")+'">'+savedSources.map(s=>{
 const data=desktopCoverData(s.coverData),attr='data-url="'+esc(s.url)+'"';
 return '<article class="mk-title card"><button class="mk-cover cover" data-action="catalog-open" '+attr+' aria-label="Open '+esc(s.title)+'">'+coverPlaceholder()+(data?'<img class="mk-saved-cover" src="'+esc(data)+'" alt="" loading="lazy" decoding="async">':"")+'</button><div class="mk-title-data"><p class="text-xs text-muted">'+esc(s.source)+'</p><h2 class="mk-card-name mt-1 font-semibold">'+esc(s.title)+'</h2><div class="mk-actions">'+btn("book","Chapters","catalog-open","btn btn-primary",attr)+btn("globe","Browse","browse-link","btn",attr)+btn("trash","Remove","online-unsave","btn",attr)+'</div></div></article>';
 }).join("")+'</div>':'<div class="empty-state">No saved series yet. Add a series from a catalogue or website.</div>');
}

// Shared reader primitives; use theme tokens and the same control sizing.
const desktopReaderModes={single:"One page at a time.",spread:"Two facing pages, like an open book.",scroll:"Scroll down through separate pages.",webtoon:"Continuous vertical strip without gaps."};
function desktopModeHint(mode){return desktopReaderModes[mode]||""}
function desktopDirectionPill(){
 return '<div class="mk-reader-segment" role="group" aria-label="Reading direction">'+["ltr","rtl"].map(dir=>'<button type="button" data-action="reader-direction" data-dir="'+dir+'" aria-pressed="'+(reader.dir===dir)+'" title="'+(dir==="ltr"?"Left to right":"Right to left")+'">'+dir.toUpperCase()+'</button>').join("")+'</div>';
}
function desktopSetDirection(dir){if(!reader||!["ltr","rtl"].includes(dir)||reader.dir===dir)return;reader.dir=dir;reader.s.dir=dir;writes([["series",reader.s]]).catch(e=>say(e.message));renderReader()}
function desktopChapterEditions(c){
 return '<div class="mk-edition-row">'+["original","color"].filter(ed=>c.editions[ed]).map(ed=>'<button class="mk-edition-tag '+(ed==="color"?"is-color":"")+'" data-read="'+esc(c.id)+'" data-edition="'+ed+'" title="Read '+(ed==="color"?"colored":"original")+' edition">'+(ed==="color"?"Color":"Original")+'</button>').join("")+'</div>';
}
function desktopEditionPill(c){
 return '<div class="mk-reader-segment" role="group" aria-label="Image edition">'+["original","color"].filter(ed=>c.editions[ed]).map(ed=>'<button type="button" data-action="reader-edition" data-edition="'+ed+'" aria-pressed="'+(reader.edition===ed)+'">'+(ed==="color"?"Color":"Original")+'</button>').join("")+'</div>';
}
function desktopSetEdition(ed){if(!reader||!reader.chapter.editions[ed]||reader.edition===ed)return;const pct=reader.page/Math.max(1,readCount()-1);reader.edition=ed;reader.page=Math.round(pct*Math.max(0,readCount()-1));renderReader()}
function desktopCanAdvance(){const peers=chapterPeers();return !!settings.autoNextChapter&&peers.findIndex(c=>c.id===reader.chapter.id)<peers.length-1}
function desktopAdvance(){if(!desktopCanAdvance())return false;const immersive=reader.immersive;switchChapter(1);if(immersive&&reader&&!reader.immersive)toggleImmersive();return true}
function desktopAtEnd(){return window.scrollY+innerHeight>=document.documentElement.scrollHeight-4}
function desktopBindEndGesture(surface){
 let touchY=null,atBottom=false;
 const advance=()=>{if(reader&&!isPaged()&&Date.now()>=reader.ignoreUntil&&desktopAtEnd()){goPage(readCount()-1);desktopAdvance()}};
 surface.addEventListener("wheel",e=>{if(e.deltaY>0&&desktopCanAdvance()&&desktopAtEnd()&&Date.now()>=reader.ignoreUntil){e.preventDefault();advance()}},{passive:false});
 surface.addEventListener("touchstart",e=>{touchY=e.touches[0]?.clientY;atBottom=desktopAtEnd()},{passive:true});
 surface.addEventListener("touchend",e=>{if(atBottom&&touchY!==null&&touchY-e.changedTouches[0]?.clientY>60&&desktopCanAdvance())advance();touchY=null},{passive:true});
}
function desktopSeriesEditionBadges(chapters){
 const eds=new Set(chapters.flatMap(c=>Object.keys(c.editions||{})));
 if(!eds.has("color"))return "";
 return '<span class="mk-language-row">'+(eds.has("original")?'<span class="mk-language">Original</span>':"")+'<span class="mk-language mk-color-badge">Color</span></span>';
}
