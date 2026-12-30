// Desktop collection components. Reusable independently of the native transport.
// One selected search scope controls the label, submit action and result type.
let desktopSearchScope="mangadex.org";
function desktopSearchChoices(){
 const choices=new Map([["mangadex.org","MangaDex · catalogue"],["","Any website · web"]]);
 for(const source of allSources().filter(s=>!desktopBrowserOnly(s.url)&&enabledSources.includes(s.domain))){
  const host=sourceDomain(source.url);
  if(host&&!choices.has(host))choices.set(host,source.domain);
 }
 return choices;
}
function desktopSearchOptions(){
 const choices=desktopSearchChoices();
 if(!choices.has(desktopSearchScope))desktopSearchScope="mangadex.org";
 return [...choices].map(([value,label])=>option(value,label,desktopSearchScope)).join("");
}
function desktopSearchLabel(scope=desktopSearchScope){
 return scope==="mangadex.org"?"Search MangaDex":scope?"Search "+scope:"Search web";
}
function desktopSearchDescription(){
 return desktopSearchScope==="mangadex.org"?"Search MangaDex’s public catalogue, or select a website for a web search.":desktopSearchScope?"Search "+desktopSearchScope+" via DuckDuckGo in the embedded browser.":"Search across websites via DuckDuckGo in the embedded browser.";
}
function desktopWebSearchURL(query){return "https://duckduckgo.com/?q="+encodeURIComponent(query)}
function desktopSearchPlan(scope,query){
 const q=String(query||"").trim();
 if(scope==="mangadex.org")return {kind:"catalogue",query:q};
 if(!q)return {kind:"empty"};
 return {kind:"browser",url:desktopWebSearchURL(q+" manga"+(scope?" site:"+scope:""))};
}
function desktopBindSearch(){
 const scope=$("#search-provider"),form=$("#catalog-form");if(!scope||!form)return;
 scope.onchange=()=>{
  if(!desktopSearchChoices().has(scope.value))return;
  catalogQuery=$("#catalog-search").value;desktopSearchScope=scope.value;catalogData=null;catalogPage=0;onlineError="";
  if(onlineTab==="popular"&&desktopSearchScope!=="mangadex.org")onlineTab="catalog";
  onlineView();
 };
 form.onsubmit=e=>{e.preventDefault();desktopSubmitSearch()};
}
function desktopSubmitSearch(){
 const scope=$("#search-provider")?.value??desktopSearchScope;
 if(!desktopSearchChoices().has(scope)){say("Choose an enabled search source.");return}
 desktopSearchScope=scope;catalogQuery=$("#catalog-search")?.value.trim()||"";
 const plan=desktopSearchPlan(scope,catalogQuery);
 if(plan.kind==="empty"){say("Enter a title.");return}
 if(plan.kind==="catalogue"){loadCatalog(0);return}
 // Keep the selected provider and query in application navigation history.
 desktopNavOnline();browseSite(plan.url);
}
function desktopLayoutOptions(value){return [["cards","Cards"],["list","List"],["grid","Grid"],["fluid","Fluid"]].map(([v,l])=>option(v,l,value)).join("")}
function desktopLayoutClass(layout){return "mk-collection mk-"+(["cards","list","grid","fluid"].includes(layout)?layout:"grid")}
function desktopLanguageBadges(langs,limit=6){const unique=[...new Set(langs||[])];return '<span class="mk-language-row">'+unique.slice(0,limit).map(l=>'<span class="mk-language" title="'+esc(langLabel(l))+'">'+esc(langLabel(l))+'</span>').join("")+(unique.length>limit?'<span class="mk-language" title="'+esc(unique.slice(limit).map(langLabel).join(", "))+'">+'+(unique.length-limit)+'</span>':"")+'</span>'}
function desktopLayoutPicker(id,value){return '<select class="field w-auto" id="'+id+'" aria-label="Collection layout">'+desktopLayoutOptions(value)+'</select>'}
function desktopSaveButton(url,detail=false,title=""){
 const saved=isSaved(url),pending=desktopPendingSaves.has(url);
 const label=pending?(saved?"Saving…":"Removing…"):saved?"Saved · Remove":"Add to library";
 const actionLabel=pending?label:saved?"Remove from saved series":"Add to library";
 return btn(saved?"check":"plus",detail?label:"",detail?"online-save":"catalog-save",(detail?"btn":"icon-btn")+(saved?" mk-state-active":""),'data-url="'+esc(url)+'" data-title="'+esc(title)+'" data-saved="'+saved+'" aria-label="'+actionLabel+'" title="'+actionLabel+'" aria-pressed="'+saved+'"'+(pending?' aria-busy="true" disabled':''));
}
function desktopCatalogCard(x){
 const coverUrl=desktopCoverUrl(x.cover);
 const badge='<span class="source-badge"><span class="source-initial">M</span><span>MangaDex</span></span>';
 return '<article class="mk-title card"><button class="mk-cover cover" data-mk-cover-url="'+esc(coverUrl||"")+'" data-action="catalog-open" data-url="'+esc(x.url)+'" aria-label="Open '+esc(x.title)+'">'+coverPlaceholder()+badge+'</button><div class="mk-title-data"><h2 class="mk-card-name font-semibold leading-snug">'+esc(x.title)+'</h2><p class="mt-1 text-xs text-muted">'+esc([x.year,x.status].filter(Boolean).join(" · "))+'</p>'+desktopLanguageBadges(x.languages,2)+'<p class="mk-description mt-2 line-clamp-3 text-xs text-muted">'+esc(x.description)+'</p><div class="mk-actions mk-catalogue-actions">'+btn("book","Chapters","catalog-open","btn btn-primary",'aria-label="Chapters" title="Chapters" data-url="'+esc(x.url)+'"')+desktopSaveButton(x.url,false,x.title)+btn("globe","","browse-link","icon-btn",'aria-label="Browse source" title="Browse source" data-url="'+esc(x.url)+'"')+'</div></div></article>';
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
 return btn("list","Keyboard shortcuts","reader-shortcuts","btn w-full")+'<div class="grid grid-cols-2 gap-3"><div><label class="label" for="menu-language">Language</label><select id="menu-language" class="field">'+langOptions(r.chapter.language,r.online?desktopReaderLanguages():getLanguages(r.s.id))+'</select></div><div><label class="label" for="menu-mode">Reading mode</label><select id="menu-mode" class="field">'+option("single","Single page",r.mode)+option("spread","Double page",r.mode)+option("scroll","Vertical",r.mode)+option("webtoon","Webtoon",r.mode)+'</select><p id="menu-mode-hint" class="mt-1 text-xs text-muted">'+esc(desktopModeHint(r.mode))+'</p></div><div><label class="label" for="menu-chapter">Chapter</label><select id="menu-chapter" class="field">'+chapterPeers().map(c=>option(c.id,c.label,r.chapter.id)).join("")+'</select></div><div><label class="label" for="menu-edition">Edition</label><select id="menu-edition" class="field">'+Object.keys(r.chapter.editions).map(e=>option(e,e==="color"?"Color":"Original",r.edition)).join("")+'</select></div><div><label class="label" for="menu-page">Go to page</label><input class="field" id="menu-page" type="number" min="1" max="'+readCount()+'" value="'+(r.page+1)+'"></div></div>';
}
function desktopShortcutSheet(){
 const rows=[
  ["Escape","Close reader (an open dialog closes first)"],
  ["← / → · A / D","Page backward / forward according to LTR or RTL"],
  ["↑ / ↓ · W / S","Scroll up / down"],
  ["Space / Shift + Space","Scroll down / up one screen"],
  ["Home / T · End / B","First / last page"],
  ["J / L","Previous / next chapter"],
  ["F","Toggle fullscreen"],
  ["U","Toggle light / dark when the current theme has a paired variant"],
  ["Backspace / Alt + ←","Go back one screen"]
 ];
 return '<section id="mk-shortcuts" class="p-5"><h2 class="text-xl font-semibold">MangaKa Reader — Keyboard shortcuts</h2><p class="mt-2 mb-4 text-sm text-muted">Vertical and Webtoon modes accept W and A only from WASD. The original arrow keys remain available in every mode.</p><table class="mk-shortcut-table"><thead><tr><th scope="col">Key</th><th scope="col">Action</th></tr></thead><tbody>'+rows.map(([key,action])=>'<tr><th scope="row"><kbd>'+esc(key)+'</kbd></th><td>'+esc(action)+'</td></tr>').join("")+'</tbody></table><div class="mk-shortcut-actions flex flex-wrap gap-2 mt-5">'+btn("arrow","Back to menu","shortcut-back","btn")+btn("download","Print / Save as PDF","shortcut-print","btn btn-primary")+'</div></section>';
}
function desktopShowShortcuts(){showDialog(desktopShortcutSheet())}
function bindDesktopReaderMenu(){
 $("#menu-language").onchange=e=>{closeDialog();switchLanguage(e.target.value)};
 $("#menu-mode").onchange=e=>{reader.mode=e.target.value;$("#menu-mode-hint").textContent=desktopModeHint(reader.mode);reader.s.mode=reader.mode;desktopReaderSeriesWrite().catch(e=>say(e.message));renderReader()};
 $("#menu-chapter").onchange=e=>{closeDialog();if(reader.online)desktopOnlineSelect(e.target.value);else openReader(e.target.value,{mode:reader.mode,dir:reader.dir,edition:reader.edition})};
 $("#menu-edition").onchange=e=>{const pct=reader.page/Math.max(1,readCount()-1);reader.edition=e.target.value;reader.page=Math.round(pct*Math.max(0,readCount()-1));renderReader()};
 $("#menu-page").onchange=e=>{closeDialog();goPage(clamp(Number(e.target.value)||1,1,readCount())-1)};
}
// Local application dialog, never a website/localhost browser-native alert.
function desktopConfirmGuestAction({url,intent,sameOrigin,cover,metadata}){
 if(!embedOpen)return Promise.resolve();
 if(["read","save","download"].includes(intent)&&(desktopBrowserOnly(embeddedURL)||desktopBrowserOnly(url))){say("Read on this website. Native chapter access is not available.");return Promise.resolve()}
 if(intent==="app-back"){desktopBack();return Promise.resolve()}
 if(intent==="open-tab"&&sameOrigin){desktopOpenTab(url);return Promise.resolve()}
 const verb={read:"Read in MangaKa",save:"Add to library",download:"Choose chapters","open-tab":"Open new tab","open-tab-script":"Open new tab"}[intent]||"Continue";
 return new Promise(resolve=>{
  let accepted=false;
  const done=()=>{dialog.removeEventListener("close",done);if(accepted&&embedOpen){if(intent.startsWith("open-tab"))desktopOpenTab(url);else loadOnlineSeries(url,"",intent,cover,metadata)}resolve()};
  dialog.addEventListener("close",done,{once:true});
  showDialog(dialogTitle(verb,"Confirm this manga source")+'<div class="space-y-4 p-5"><p class="break-all text-sm text-muted">'+esc(url)+'</p><div class="flex justify-end gap-2"><button type="button" id="guest-cancel" class="btn">Cancel</button><button type="button" id="guest-approve" class="btn btn-primary">'+esc(verb)+'</button></div></div>');
  $("#guest-cancel").onclick=()=>closeDialog();
  $("#guest-approve").onclick=()=>{accepted=true;closeDialog()};
 });
}

// Always visible in trusted browser chrome, outside the native guest.
function desktopVisualMarkup(url,open=false){
 const bridge=window.MangaKaDesktop,p=bridge.visualPolicy(url),host=MangaKaContentFilter.host(url);
 return '<div class="mk-visual-bar" id="mk-visual-filter"><span class="mk-visual-site" title="'+esc(host)+'">'+esc(host)+'</span><div class="mk-visual-modes" role="group" aria-label="Website visual filter">'+[["enable","Enable"],["allow","Disable"]].map(([mode,label])=>'<button type="button" class="btn" data-action="visual-mode" data-mode="'+mode+'" aria-pressed="'+(mode==="allow"?p.mode==="allow":p.mode!=="allow")+'" title="'+(mode==="allow"?"Disable filter — allow adult content":"Enable website filter")+'">'+esc(label)+'</button>').join("")+'</div><div class="mk-visual-modes" role="group" aria-label="Enabled filter behavior">'+[["blur","Blur"],["hide","Hide"]].map(([mode,label])=>'<button type="button" class="btn" data-action="visual-mode" data-mode="'+mode+'" aria-pressed="'+(p.mode===mode)+'">'+label+'</button>').join("")+'</div><details class="mk-visual-settings"'+(open?" open":"")+'><summary class="btn">Filter settings</summary><div class="mk-visual-options"><p class="text-xs text-muted">Local preferences for this website. Tags are not verified image recognition. Unknown images are concealed by default. Allow bypasses the entire filter.</p><label class="mk-visual-option"><input type="checkbox" data-visual-unknown '+(p.unknown?"checked":"")+'><span>Conceal unclassified visual media</span></label><div class="mk-visual-tags">'+bridge.visualCategories.map(c=>'<div class="mk-visual-category"><label class="mk-visual-option"><input type="checkbox" data-visual-category="'+esc(c.id)+'" '+(!p.allowed.includes(c.id)?"checked":"")+'><span>'+esc(c.label)+'</span></label><details><summary>'+c.tags.length+' individual tags</summary><div class="mk-visual-aliases">'+c.tags.map(tag=>{const key=c.id+":"+tag;return '<label><input type="checkbox" data-visual-tag="'+esc(key)+'" '+(!p.allowed.includes(c.id)&&!p.allowedTags.includes(key)?"checked":"")+'> '+esc(tag)+'</label>'}).join("")+'</div></details></div>').join("")+'</div><button class="btn" data-action="visual-reset">Reset this website</button></div></details></div>';
}
function desktopVisualBind(){
 const el=$("#mk-visual-filter");if(!el)return;
 el.onchange=e=>{
  const p=window.MangaKaDesktop.visualPolicy(embeddedURL);
  if(e.target.matches("[data-visual-unknown]"))p.unknown=e.target.checked;
  else if(e.target.matches("[data-visual-category]")){
   const id=e.target.dataset.visualCategory;
   p.allowed=e.target.checked?p.allowed.filter(x=>x!==id):[...new Set([...p.allowed,id])];
   for(const tag of el.querySelectorAll("[data-visual-tag]"))if(tag.dataset.visualTag.startsWith(id+":"))tag.checked=e.target.checked&&!p.allowedTags.includes(tag.dataset.visualTag);
  }else if(e.target.matches("[data-visual-tag]")){
   const key=e.target.dataset.visualTag,id=key.split(":")[0];
   if(e.target.checked&&p.allowed.includes(id)){
    p.allowed=p.allowed.filter(x=>x!==id);
    const group=window.MangaKaDesktop.visualCategories.find(c=>c.id===id);
    p.allowedTags=[...new Set([...p.allowedTags,...group.tags.map(t=>id+":"+t)])];
    const groupInput=el.querySelector('[data-visual-category="'+id+'"]');if(groupInput)groupInput.checked=true;
   }
   p.allowedTags=e.target.checked?p.allowedTags.filter(x=>x!==key):[...new Set([...p.allowedTags,key])];
  }else return;
  window.MangaKaDesktop.saveVisualPolicy(embeddedURL,p);
 };
}
function desktopVisualRefresh(){
 const el=$("#mk-visual-filter");if(!el)return;
 const open=el.querySelector("details")?.open;
 el.outerHTML=desktopVisualMarkup(embeddedURL,open);desktopVisualBind();
}
function desktopVisualSet(mode){
 const previous=window.MangaKaDesktop.visualPolicy(embeddedURL);
 const p=mode==="reset"?MangaKaContentFilter.defaults():{...previous,mode:mode==="enable"?previous.lastMode:mode};
 window.MangaKaDesktop.saveVisualPolicy(embeddedURL,p);desktopVisualRefresh();
}

// Browser tabs stay alive until explicitly closed; only the selected child is visible.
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
function desktopTrackTab(url,tabId=null){
 let tab=desktopTabs.find(t=>t.id===(tabId||desktopActiveTab));
 if(!tab){tab={id:uid(),url};desktopTabs.push(tab);desktopActiveTab=tab.id}
 desktopActiveTab=tab.id;tab.url=url;
}
function desktopTabTitle(url){
 try{let u=new URL(url),part=u.pathname.split("/").filter(Boolean).at(-1);return part&&part.length<45&&!/^[0-9a-f-]{30,}$/i.test(part)?decodeURIComponent(part).replace(/-/g," "):u.hostname}catch{return "Website"}
}
function desktopTabMarkup(){
 return '<div class="mk-webtabs" id="desktop-tabs">'+desktopTabs.map(t=>'<div class="mk-webtab '+(t.id===desktopActiveTab?"is-active":"")+'"><button class="mk-webtab-title" data-action="webtab-switch" data-tab="'+esc(t.id)+'" title="'+esc(t.url)+'">'+esc(desktopTabTitle(t.url))+'</button><button class="mk-webtab-close" data-action="webtab-close" data-tab="'+esc(t.id)+'" aria-label="Close tab">×</button></div>').join("")+btn("plus","","webtab-new","icon-btn",'aria-label="Duplicate current tab" title="Duplicate current tab"')+'</div>';
}
function desktopTabsRefresh(){const el=$("#desktop-tabs");if(el)el.outerHTML=desktopTabMarkup()}
function desktopRefreshBrowserActions(url){
 const browserOnly=desktopBrowserOnly(url);
 for(const action of ["embedded-save","embedded-download"]){
  const button=document.querySelector('[data-action="'+action+'"]');
  if(button){button.hidden=browserOnly;button.disabled=browserOnly;button.style.display=browserOnly?"none":""}
 }
}
function desktopTabNavigated(url){if(embedOpen){desktopNavigation.update({url});desktopVisualRefresh();desktopRefreshBrowserActions(url)}const tab=desktopTabs.find(t=>t.id===desktopActiveTab);if(tab){tab.url=url;desktopTabsRefresh()}}
function desktopShowBrowser(){
 if(embedOpen)return;
 const tab=desktopTabs.find(t=>t.id===desktopActiveTab)||desktopTabs.at(-1);
 if(tab){if(reader)flushProgress();disconnectReader();reader=null;currentSeries=null;clearReaderUrls();clearCoverUrls();browseSite(tab.url,false,tab.id)}else enterOnline("link");
}
function desktopOpenTab(url){
 if(desktopTabs.length>=12){say("Close a browser tab first (12 tabs maximum).");return}
 const tab={id:uid(),url};desktopTabs.push(tab);desktopActiveTab=tab.id;browseSite(url,false,tab.id);
}
function desktopSwitchTab(id){
 const tab=desktopTabs.find(t=>t.id===id);if(!tab||id===desktopActiveTab)return;
 desktopActiveTab=id;browseSite(tab.url,false,id);
}
function desktopCloseTab(id){
 const wasActive=desktopActiveTab===id,index=desktopTabs.findIndex(t=>t.id===id);
 if(index<0)return;
 window.MangaKaDesktop.closeTab(id);desktopTabs.splice(index,1);
 if(wasActive){desktopActiveTab=null;const next=desktopTabs[Math.min(index,desktopTabs.length-1)];if(next){desktopActiveTab=next.id;browseSite(next.url,false,next.id)}else{closeEmbedded();onlineTab="sources";onlineView()}}else desktopTabsRefresh();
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
const desktopPendingSaves=new Set(),desktopSavedCoverTasks=new Map();
function desktopRefreshSaveControls(url){
 if(typeof document==="undefined")return;
 for(const button of document.querySelectorAll('[data-action="catalog-save"],[data-action="online-save"]')){
  if(button.dataset.url!==url)continue;
  const detail=button.dataset.action==="online-save",focused=document.activeElement===button;
  const template=document.createElement("template");template.innerHTML=desktopSaveButton(url,detail,button.dataset.title);
  const replacement=template.content.firstElementChild;button.replaceWith(replacement);
  if(focused&&!replacement.disabled)replacement.focus({preventScroll:true});
  const updates=detail&&replacement.parentElement.querySelector('[data-action="series-updates"]');
  if(updates&&!isSaved(url))updates.remove();
  if(detail&&isSaved(url)&&!desktopPendingSaves.has(url)&&!updates){
   replacement.insertAdjacentHTML("afterend",btn("settings","Updates","series-updates","btn",'data-url="'+esc(url)+'"'));
  }
 }
}
async function desktopEnrichSavedCover(entry){
 const data=await desktopCoverThumbnail(entry.coverUrl);
 if(!data||!savedSources.includes(entry))return;
 entry.coverData=data;
 try{await saveOnline()}catch{entry.coverData="";return}
 if(!savedSources.includes(entry)||typeof document==="undefined")return;
 for(const cover of document.querySelectorAll('.mk-title .mk-cover[data-action="catalog-open"]')){
  if(cover.dataset.url!==entry.url||!cover.closest(".mk-title").querySelector(".mk-saved-actions")||cover.querySelector(".mk-saved-cover"))continue;
  const img=document.createElement("img");img.className="mk-saved-cover";img.src=data;img.alt="";img.decoding="async";cover.insertBefore(img,cover.querySelector(".source-badge"));
 }
}
async function desktopSaveSeriesReference(item){
 if(!item||!safeWebUrl(item.url)||desktopPendingSaves.has(item.url))return false;
 if(savedSources.some(s=>s.url===item.url)){if(!desktopPendingSaves.has(item.url))say("Already saved to your online library.");return false}
 const metadata=typeof mkNewSourceMetadata==="function"?mkNewSourceMetadata(item):{};
 const entry={...metadata,type:metadata.type||"manga",url:item.url,title:item.title||sourceDomain(item.url),source:item.grabber||sourceDomain(item.url),savedAt:Date.now(),coverUrl:desktopCoverUrl(item.cover),coverData:""};
 if(item.chapters){entry.type=typeof selectedType!=="undefined"?selectedType:entry.type;entry.updates=desktopUpdateState(entry.updates,item);entry.availableLanguages=[...new Set(desktopAvailableRows(item).map(r=>r.language||"und"))]}
 desktopPendingSaves.add(entry.url);savedSources.unshift(entry);desktopRefreshSaveControls(entry.url);
 try{await saveOnline()}catch{
  savedSources=savedSources.filter(s=>s!==entry);desktopPendingSaves.delete(entry.url);desktopRefreshSaveControls(entry.url);
  try{await saveOnline()}catch{}
  if(typeof workspaceMode!=="undefined"&&workspaceMode==="online"&&onlineTab==="saved")onlineView();
  say("Could not save this series. Please try again.");return false;
 }
 desktopPendingSaves.delete(entry.url);desktopRefreshSaveControls(entry.url);
 if(!savedSources.includes(entry))return false;
 say("Saved to your online library. Download chapters for offline reading.");
 if(entry.coverUrl){
  const task=desktopEnrichSavedCover(entry).catch(()=>{}).finally(()=>{if(desktopSavedCoverTasks.get(entry.url)===task)desktopSavedCoverTasks.delete(entry.url)});
  desktopSavedCoverTasks.set(entry.url,task);
 }
 return true;
}
// Removing a reference never deletes a local series, chapter or reading history.
// Keep the same view and scroll position, including dashboard-filtered lists.
function desktopRefreshSavedCollection(){
 if(typeof workspaceMode==="undefined")return;
 const savedView=workspaceMode==="online"&&onlineTab==="saved";
 const dashboardView=workspaceMode==="offline"&&typeof libraryTab!=="undefined"&&libraryTab==="saved-filter";
 if(!savedView&&!dashboardView)return;
 const top=mkWorkspaceScrollTop();
 if(savedView)onlineView();else mkDashSavedResults();
 mkWorkspaceScrollTo(top);
}
async function desktopRemoveSavedReference(url){
 if(!url||desktopPendingSaves.has(url))return false;
 const index=savedSources.findIndex(s=>s.url===url);
 if(index<0)return false;
 const entry=savedSources[index],next=savedSources[index+1],previous=savedSources[index-1];
 desktopPendingSaves.add(url);savedSources.splice(index,1);
 desktopRefreshSaveControls(url);desktopRefreshSavedCollection();
 try{await saveOnline()}catch{
  const nextIndex=savedSources.indexOf(next),previousIndex=savedSources.indexOf(previous);
  savedSources.splice(nextIndex>=0?nextIndex:previousIndex>=0?previousIndex+1:Math.min(index,savedSources.length),0,entry);
  desktopPendingSaves.delete(url);desktopRefreshSaveControls(url);desktopRefreshSavedCollection();
  try{await saveOnline()}catch{}
  say("Could not remove this saved series. Please try again.");return false;
 }
 desktopPendingSaves.delete(url);desktopRefreshSaveControls(url);
 say("Removed from saved series. Downloaded chapters remain offline.");return true;
}
async function desktopToggleSavedReference(item){
 if(!item||!safeWebUrl(item.url)||desktopPendingSaves.has(item.url))return false;
 return savedSources.some(s=>s.url===item.url)?desktopRemoveSavedReference(item.url):desktopSaveSeriesReference(item);
}
function desktopSavedView(items=savedSources,showIntro=true){
 return (showIntro?onlineIntro("Saved series","Read online or download selected chapters for offline reading."):"")+(items.length?'<div class="'+desktopLayoutClass("cards")+'">'+items.map(s=>{
 const data=desktopCoverData(s.coverData),attr='data-url="'+esc(s.url)+'"';
 return '<article class="mk-title card"><button class="mk-cover cover" data-action="catalog-open" '+attr+' aria-label="Open '+esc(s.title)+'">'+coverPlaceholder()+(data?'<img class="mk-saved-cover" src="'+esc(data)+'" alt="" loading="lazy" decoding="async">':"")+'<span class="source-badge mk-card-source-badge">'+esc(s.source)+'</span></button><div class="mk-title-data"><p class="text-xs text-muted"><span class="mk-card-source-label">'+esc(s.source)+'</span>'+(s.updates?.fresh?.length?'<span class="mk-new-tag">'+s.updates.fresh.length+' new</span>':"")+'</p><h2 class="mk-card-name mt-1 font-semibold">'+esc(s.title)+'</h2><div class="mk-actions mk-saved-actions">'+btn("book","Chapters","catalog-open","btn btn-primary",attr+' aria-label="Chapters" title="Chapters"')+btn("globe","","browse-link","icon-btn",attr+' aria-label="Browse source" title="Browse source"')+btn("settings","","series-updates","icon-btn",attr+' aria-label="Updates" title="Updates"')+btn("trash","","online-unsave","icon-btn",attr+' aria-label="Remove saved series" title="Remove saved series"')+'</div></div></article>';
 }).join("")+'</div>':'<div class="empty-state">No saved series yet. Add a series from a catalogue or website.</div>');
}

// Shared reader primitives; use theme tokens and the same control sizing.
const desktopReaderModes={single:"One page at a time.",spread:"Two facing pages, like an open book.",scroll:"Scroll down through separate pages.",webtoon:"Continuous vertical strip without gaps."};
function desktopModeHint(mode){return desktopReaderModes[mode]||""}
function desktopDirectionPill(){
 return '<div class="mk-reader-segment" role="group" aria-label="Reading direction">'+["ltr","rtl"].map(dir=>'<button type="button" data-action="reader-direction" data-dir="'+dir+'" aria-pressed="'+(reader.dir===dir)+'" title="'+(dir==="ltr"?"Left to right":"Right to left")+'">'+dir.toUpperCase()+'</button>').join("")+'</div>';
}
function desktopSetDirection(dir){if(!reader||!["ltr","rtl"].includes(dir)||reader.dir===dir)return;reader.dir=dir;reader.s.dir=dir;desktopReaderSeriesWrite().catch(e=>say(e.message));renderReader()}
function desktopChapterEditions(c){
 return '<div class="mk-edition-row">'+["original","color"].filter(ed=>c.editions[ed]).map(ed=>'<button class="mk-edition-tag '+(ed==="color"?"is-color":"")+'" data-read="'+esc(c.id)+'" data-edition="'+ed+'" title="Read '+(ed==="color"?"colored":"original")+' edition">'+(ed==="color"?"Color":"Original")+'</button>').join("")+'</div>';
}
function desktopEditionPill(c){
 return '<div class="mk-reader-segment" role="group" aria-label="Image edition">'+["original","color"].filter(ed=>c.editions[ed]).map(ed=>'<button type="button" data-action="reader-edition" data-edition="'+ed+'" aria-pressed="'+(reader.edition===ed)+'">'+(ed==="color"?"Color":"Original")+'</button>').join("")+'</div>';
}
function desktopSetEdition(ed){if(!reader||!reader.chapter.editions[ed]||reader.edition===ed)return;const pct=reader.page/Math.max(1,readCount()-1);reader.edition=ed;reader.page=Math.round(pct*Math.max(0,readCount()-1));renderReader()}
function desktopCanAdvance(){return !onlineBusy&&desktopHasChapter(1)&&desktopNextPolicy(reader.s.type)!=="never"}
function desktopAdvance(){
 if(!desktopCanAdvance())return false;
 const advance=()=>{const immersive=reader.immersive;Promise.resolve(switchChapter(1)).then(()=>{if(immersive&&reader&&!reader.immersive)toggleImmersive()})};
 if(desktopNextPolicy(reader.s.type)==="always"){advance();return true}
 if(dialog.open)return true;
 const type=reader.s.type;
 showDialog(dialogTitle("Do you want to read the next chapter?")+'<div class="space-y-4 p-5"><label class="flex items-start gap-3 text-sm"><input id="mk-next-remember" type="checkbox" checked><span>Save this setting for '+esc(PRESETS[type]?.label||type)+'</span></label><div class="flex justify-end gap-2"><button id="mk-next-no" class="btn">No</button><button id="mk-next-yes" class="btn btn-primary">Yes</button></div></div>');
 const choose=yes=>{if($("#mk-next-remember").checked)desktopSaveNextPolicy(type,yes?"always":"never");closeDialog();if(yes)advance()};
 $("#mk-next-yes").onclick=()=>choose(true);$("#mk-next-no").onclick=()=>choose(false);return true;
}
function desktopAtEnd(){return window.scrollY+innerHeight>=document.documentElement.scrollHeight-4}
function desktopBindEndGesture(surface){
 let touchY=null,atBottom=false;
 const advance=()=>{if(reader&&!isPaged()&&Date.now()>=reader.ignoreUntil&&desktopAtEnd()){goPage(readCount()-1);desktopAdvance()}};
 surface.addEventListener("wheel",e=>{if(!isPaged()&&e.deltaY>0&&desktopCanAdvance()&&desktopAtEnd()&&Date.now()>=reader.ignoreUntil){e.preventDefault();advance()}},{passive:false});
 surface.addEventListener("touchstart",e=>{touchY=e.touches[0]?.clientY;atBottom=desktopAtEnd()},{passive:true});
 surface.addEventListener("touchend",e=>{if(atBottom&&touchY!==null&&touchY-e.changedTouches[0]?.clientY>60&&desktopCanAdvance())advance();touchY=null},{passive:true});
}
function desktopSeriesEditionBadges(chapters){
 const eds=new Set(chapters.flatMap(c=>Object.keys(c.editions||{})));
 if(!eds.has("color"))return "";
 return '<span class="mk-language-row">'+(eds.has("original")?'<span class="mk-language">Original</span>':"")+'<span class="mk-language mk-color-badge">Color</span></span>';
}

// Saved sources are subscriptions, not implicit downloads. Track the highest
// available chapter per language and keep unread newly discovered numbers.
function desktopReleaseId(row){return JSON.stringify([row.language||"und",Number(row.number)])}
function desktopAvailableRows(listing){return (listing?.chapters||[]).filter(r=>!r.locked&&!r.unnumbered&&r.number!==null&&r.number!==undefined&&Number.isFinite(Number(r.number)))}
function desktopUpdateState(previous,listing){
 const high=Object.assign(Object.create(null),previous?.high||{}),pending=new Set(previous?.pending||[]),fresh=new Set(previous?.fresh||[]);
 const baseline={...high};
 for(const row of desktopAvailableRows(listing)){
  const lang=row.language||"und",n=Number(row.number),id=desktopReleaseId(row);
  if(Object.hasOwn(baseline,lang)&&n>baseline[lang]){pending.add(id);fresh.add(id)}
  high[lang]=Math.max(Object.hasOwn(high,lang)?high[lang]:n,n);
 }
 return {high,pending:[...pending],fresh:[...fresh],checkedAt:Date.now()};
}
function desktopSavedEntry(url){return savedSources.find(s=>s.url===url)}
function desktopRememberListing(listing){
 const saved=desktopSavedEntry(listing?.url);if(!saved)return;
 saved.updates=desktopUpdateState(saved.updates,listing);saved.availableLanguages=[...new Set([...(saved.availableLanguages||[]),...desktopAvailableRows(listing).map(r=>r.language||"und")])];saveOnline();
}
function desktopNewBadge(row,listing){return desktopSavedEntry(listing.url)?.updates?.fresh?.includes(desktopReleaseId(row))?'<span class="mk-new-tag">New</span>':""}
function desktopMarkOnlineRead(row,listing){
 const s=desktopSavedEntry(listing.url);if(!s?.updates)return;
 const id=desktopReleaseId(row);s.updates.fresh=s.updates.fresh.filter(v=>v!==id);saveOnline();
}
function desktopSubscriptionDialog(url){
 const s=desktopSavedEntry(url);if(!s){say("Add this series to your library first.");return}
 const listing=onlineListing?.url===url?onlineListing:null,langs=[...new Set([...(s.availableLanguages||[]),...desktopAvailableRows(listing).map(r=>r.language||"und")])];
 if(s.updateLanguage&&!langs.includes(s.updateLanguage))langs.push(s.updateLanguage);
 showDialog(dialogTitle("Series updates",s.title)+'<form id="mk-update-form" class="space-y-4 p-5"><label class="flex items-start gap-3"><input type="checkbox" id="mk-auto-download" '+(s.autoDownload?"checked":"")+'><span>Automatically download new chapters<span class="block text-xs text-muted">Off: refresh the chapter list and mark new releases without saving their pages.</span></span></label><div><label class="label" for="mk-update-lang">Download language</label><select id="mk-update-lang" class="field">'+option("","Choose language",s.updateLanguage||"")+langs.map(l=>option(l,langLabel(l),s.updateLanguage||"")).join("")+'</select><p class="mt-1 text-xs text-muted">Only new chapters in this language are downloaded. Open the chapter list first to discover languages.</p></div><div class="text-xs text-muted">Checks while MangaKa is open. Existing chapters are not downloaded automatically.</div><div class="flex gap-2"><button type="button" class="btn" id="mk-update-now">Check now</button><button type="submit" class="btn btn-primary flex-1">Save</button></div></form>');
 const save=()=>{const value=$("#mk-update-lang").value;if($("#mk-auto-download").checked&&!value){say("Choose a download language first.");return false} s.autoDownload=$("#mk-auto-download").checked;s.updateLanguage=value;s.type=listing&&workspaceMode==="online"?selectedType:s.type||"manga";saveOnline();closeDialog();return true};
 $("#mk-update-form").onsubmit=e=>{e.preventDefault();if(save())desktopCheckUpdates(url)};
 $("#mk-update-now").onclick=()=>{if(save())desktopCheckUpdates(url)};
}
let desktopUpdateRunning=false,desktopUpdateCursor=0,desktopCacheQueue=Promise.resolve(),desktopConnectorQueue=Promise.resolve();
function desktopConnectorRequest(name,data,raw){
 const task=()=>window.MangaKaDesktop.connector.request(name,data,raw);
 if(!["list","download"].includes(name))return task();
 const result=desktopConnectorQueue.then(task,task);desktopConnectorQueue=result.catch(()=>{});return result;
}
function cacheOnlineChapter(row,listing,type=selectedType){const task=()=>desktopCacheOnlineChapterRaw(row,listing,type);const result=desktopCacheQueue.then(task,task);desktopCacheQueue=result.catch(()=>{});return result}
async function desktopCheckUpdates(onlyUrl=null){
 if(desktopUpdateRunning||onlineBusy||!window.MangaKaDesktop?.connector)return;
 const saved=onlyUrl?desktopSavedEntry(onlyUrl):savedSources[desktopUpdateCursor++%Math.max(1,savedSources.length)];if(!saved)return;
 desktopUpdateRunning=true;
 try{
  const listing=await api("list",{url:saved.url,language:saved.autoDownload?saved.updateLanguage||"":""});
  if(!desktopSavedEntry(saved.url))return;
  desktopRememberListing(listing);
  const s=desktopSavedEntry(saved.url);
  if(s.autoDownload&&s.updateLanguage){
   const rows=desktopAvailableRows(listing).filter(r=>r.language===s.updateLanguage);
   // A conflicting translation/group is left to the reader to choose.
   for(const row of rows.filter(r=>s.updates.pending.includes(desktopReleaseId(r)))){
    if(onlineBusy||!desktopSavedEntry(s.url)?.autoDownload)break;
    if(rows.filter(r=>desktopReleaseId(r)===desktopReleaseId(row)).length!==1)continue;
    try{await cacheOnlineChapter(row,listing,s.type||"manga");s.updates.pending=s.updates.pending.filter(v=>v!==desktopReleaseId(row));saveOnline()}catch(e){console.warn("Series update:",e.message);break}
   }
  }
  if(reader?.online?.listing.url===listing.url&&!onlineBusy&&desktopAvailableRows(listing).some(r=>(r.language||"und")===reader.chapter.language)){
   const context=reader.online,match=desktopAvailableRows(listing).find(r=>desktopReleaseId(r)===desktopReleaseId(context.row)&&r.group===context.row.group);if(match){context.row=match;context.listing=listing;const selector=$("#reader-chapter");if(selector)selector.innerHTML=chapterPeers().map(c=>option(c.id,c.label,reader.chapter.id)).join("");const pos=$(".mk-chapter-position");if(pos)pos.textContent=reader.chapter.label+" · "+desktopChapterPosition();updateReaderStatus()}
  }
  if(reader&&!reader.online&&reader.s.sourceUrl===listing.url&&$("#reader-chapter")){const peers=chapterPeers();$("#reader-chapter").innerHTML=peers.map(c=>option(c.id,c.label,reader.chapter.id)).join("");const pos=$(".mk-chapter-position");if(pos)pos.textContent=reader.chapter.label+" · "+desktopChapterPosition();updateReaderStatus()}
  if(workspaceMode==="online"&&!reader&&!embedOpen&&!dialog.open){
   if(onlineTab==="saved")onlineView();
   else if(onlineTab==="series"&&onlineListing?.url===listing.url&&!onlineBusy&&(!s.autoDownload||!s.updateLanguage||selectedLanguage===s.updateLanguage)){onlineListing=listing;onlineView()}
  }
  if(onlyUrl)say("Chapter updates checked.");
 }catch(e){if(onlyUrl)say("Update check failed: "+e.message,7000)}
 finally{desktopUpdateRunning=false}
}
function desktopStartUpdates(){
 if(window.__mangakaQaOrigin)return;
 // One source per tick, no polling outside the running desktop app.
 setTimeout(()=>desktopCheckUpdates(),15000);setInterval(()=>desktopCheckUpdates(),60000);
}

// Network reading holds only the current uncached chapter in memory. A cached
// chapter still uses the native library; reading never writes uncached pages.
let desktopTransientPages=new Map();
function desktopReaderPeers(){
 const ctx=reader.online, current=ctx.row;
 const rows=desktopAvailableRows(ctx.listing).filter(r=>(r.language||"und")===(current.language||"und"));
 const map=new Map();
 for(const r of rows.sort((a,b)=>Number(a.number)-Number(b.number))){
  const id=desktopReleaseId(r);if(!map.has(id)||r.key===current.key||(!current.group?false:r.group===current.group&&map.get(id).group!==current.group))map.set(id,r);
 }
 map.set(desktopReleaseId(current),current);
 return [...map.values()].sort((a,b)=>Number(a.number)-Number(b.number)).map(r=>({id:r.key===current.key?reader.chapter.id:r.key,label:"Chapter "+r.number,row:r}));
}
function desktopReaderLanguages(){return [...new Set(desktopAvailableRows(reader.online.listing).map(r=>r.language||"und"))]}
function desktopOnlineSelect(id){const ctx=reader.online,peer=desktopReaderPeers().find(p=>p.id===id);if(peer&&peer.row.key!==ctx.row.key)return desktopReadOnline(peer.row,ctx.listing,{type:reader.s.type,mode:reader.mode,dir:reader.dir,immersive:reader.immersive,page:0})}
function desktopOnlineLanguage(lang){const ctx=reader.online,row=desktopAvailableRows(ctx.listing).find(r=>(r.language||"und")===lang&&Number(r.number)===Number(ctx.row.number));if(row)return desktopReadOnline(row,ctx.listing,{type:reader.s.type,mode:reader.mode,dir:reader.dir,immersive:reader.immersive,page:0});say("This chapter is not available in that language.");$("#reader-lang").value=reader.chapter.language}
async function desktopReadOnline(row,listing=onlineListing,opts={}){
 if(!row||!listing||onlineBusy)return;
 const origin=reader,originRoute=desktopNavigation.current()?.key;onlineBusy=true;closeDialog();say("Opening chapter "+row.number+"…");
 try{
  let c=onlineLocalChapter(row,listing),s=c&&seriesList.find(v=>v.id===c.seriesId),pages=new Map();
  if(!c){
   let content;
   try{content=await api("download",{session:listing.session,chapter:row.key},true)}
   catch(e){
    if(!/session|expired|list.*again/i.test(e.message))throw e;
    const refreshed=await api("list",{url:listing.url,language:row.language||""});
    const matching=desktopAvailableRows(refreshed).filter(r=>desktopReleaseId(r)===desktopReleaseId(row)&&r.group===row.group);
    if(matching.length!==1)throw Error("Release changed. Reopen its chapter list.");listing=refreshed;row=matching[0];
    desktopRememberListing(listing);content=await api("download",{session:listing.session,chapter:row.key},true);
   }
   const zip=await JSZip.loadAsync(content),images=Object.values(zip.files).filter(f=>!f.dir&&IMG.test(f.name)&&!f.name.startsWith("__MACOSX/")).sort((a,b)=>sortByName(a.name,b.name));
   if(!images.length||images.length>2000||images.reduce((n,f)=>n+estimateEntry(f),0)>500*1024**2)throw Error("Chapter exceeds the supported image or decompression limit.");
   s={id:"online:"+listing.url,title:listing.title,type:opts.type||desktopSavedEntry(listing.url)?.type||selectedType};
   c={id:uid(),seriesId:s.id,key:"n:"+Number(row.number),label:"Chapter "+row.number,language:row.language||"und",editions:{original:images.length},dimensions:{original:[]},progress:0,bytes:0};
   for(let i=0;i<images.length;i++){if(estimateEntry(images[i])>MAX_PAGE)throw Error("Page exceeds 100 MB.");const bytes=await images[i].async("uint8array");if(bytes.length>MAX_PAGE||c.bytes+bytes.length>500*1024**2)throw Error("Chapter exceeds the decompression limit.");const blob=new Blob([bytes],{type:mime(images[i].name)});c.bytes+=blob.size;c.dimensions.original.push(await imageDimensions(blob));pages.set(c.id+"|original|"+i,{blob})}
  }
  if(reader!==origin||desktopNavigation.current()?.key!==originRoute)return; // navigation while a network request was running
  if(reader)flushProgress();disconnectReader();closeEmbedded();desktopTransientPages=pages;
  const preset=PRESETS[s.type]||PRESETS.manga,edition=availableEdition(c,opts.edition||c.progressEdition||"original");
  if(!pages.size)noteRead(c);
  reader={s,chapter:c,online:{row,listing,transient:!!pages.size},mode:opts.mode||s.mode||preset.mode,dir:opts.dir||s.dir||preset.dir,edition,page:clamp(opts.page??c.progress??0,0,c.editions[edition]-1),immersive:!!opts.immersive,ignoreUntil:0,ignoreClick:0};
  desktopMarkOnlineRead(row,listing);renderReader();
 }catch(e){say("Cannot open chapter: "+e.message,7000)}
 finally{onlineBusy=false;if(reader&&$("#page-seek"))updateReaderStatus()}
}
function desktopReaderSeriesWrite(){if(!reader?.online?.transient)return writes([["series",reader.s]]);return Promise.resolve()}
function desktopNextPolicy(type){const p=settings.nextChapterByType?.[type];return ["always","never"].includes(p)?p:"ask"}
function desktopHasChapter(step){const peers=chapterPeers(),i=peers.findIndex(c=>c.id===reader.chapter.id);return i>=0&&i+step>=0&&i+step<peers.length}
function desktopChapterPosition(){const peers=chapterPeers(),i=peers.findIndex(c=>c.id===reader.chapter.id);return (i+1)+" / "+peers.length}
function desktopChapterControls(){return '<div class="mk-chapter-nav">'+btn("left","","prev-chapter","icon-btn",'aria-label="Previous chapter" title="Previous chapter"')+'<span class="mk-chapter-position" title="'+esc(reader.chapter.label)+'">'+esc(reader.chapter.label+" · "+desktopChapterPosition())+'</span>'+btn("right","","next-chapter","icon-btn",'aria-label="Next chapter" title="Next chapter"')+'</div>'}
function desktopNextSetting(){const type=reader?.s.type||"manga";return '<div><label class="label" for="mk-next-policy">Next chapter · '+esc(PRESETS[type]?.label||type)+'</label><select id="mk-next-policy" class="field">'+option("ask","Ask when the last page ends",desktopNextPolicy(type))+option("always","Automatically open next chapter",desktopNextPolicy(type))+option("never","Stay on the last page",desktopNextPolicy(type))+'</select></div>'}
function desktopSaveNextPolicy(type,policy){settings.nextChapterByType={...(settings.nextChapterByType||{}),[type]:policy};saveSettings();if(reader)updateReaderStatus()}

// Report visible numbering gaps without assuming all numbered chapters exist.
// A source may intentionally use unusual numbering; this is advisory only.
function desktopChapterCoverage(listing,language="all"){
 const rows=desktopAvailableRows(listing);
 const langs=[...new Set(rows.map(r=>r.language||"und"))];
 const target=language!=="all"?language:langs.includes("en")?"en":langs.length===1?langs[0]:null;
 if(!target)return null;
 const nums=[...new Set(rows.filter(r=>(r.language||"und")===target).map(r=>Number(r.number)).filter(n=>Number.isSafeInteger(n)&&n>=1))].sort((a,b)=>a-b);
 if(!nums.length)return null;
 let missing=0;const gaps=[];let prev=0;
 for(const n of nums){if(n>prev+1){missing+=n-prev-1;gaps.push([prev+1,n-1])}prev=n}
 return {language:target,count:nums.length,highest:nums.at(-1),missing,gaps};
}
const desktopAlternativeChecks=new Map();
const desktopTitleKey=s=>String(s||"").normalize("NFKC").trim().toLowerCase();
function desktopCoverageKey(listing,coverage){return JSON.stringify([listing.url,coverage.language,coverage.highest,coverage.count])}
function desktopMatchingAlternatives(listing){return savedSources.filter(s=>s.url!==listing.url&&desktopTitleKey(s.title)===desktopTitleKey(listing.title)&&sourceDomain(s.url)!==sourceDomain(listing.url))}
function desktopQueueAlternativeCheck(listing,coverage){
 const key=desktopCoverageKey(listing,coverage);
 const cached=desktopAlternativeChecks.get(key);if(cached&&Date.now()-cached.at<600000)return cached;
 const state={at:Date.now(),checking:false,results:[]};
 desktopAlternativeChecks.set(key,state);
 if(desktopAlternativeChecks.size>50)desktopAlternativeChecks.delete(desktopAlternativeChecks.keys().next().value);
 const matches=desktopMatchingAlternatives(listing).filter(s=>enabledSources.includes(sourceDomain(s.url))).slice(0,3);
 if(!matches.length)return state;
 state.checking=true;
 setTimeout(async()=>{
  try{
   if(onlineBusy||workspaceMode!=="online"||onlineTab!=="series"||onlineListing?.url!==listing.url){desktopAlternativeChecks.delete(key);return}
   for(const item of matches){
    if(workspaceMode!=="online"||onlineTab!=="series"||onlineListing?.url!==listing.url||onlineBusy)break;
    try{
     const other=await api("list",{url:item.url,language:coverage.language});
     if(desktopTitleKey(other.title)!==desktopTitleKey(listing.title))continue;
     const found=desktopChapterCoverage(other,coverage.language);
     if(found&&found.count>coverage.count&&found.missing<coverage.missing&&found.highest>=coverage.highest)state.results.push({url:item.url,...found});
    }catch{}
   }
  }finally{state.checking=false;if(workspaceMode==="online"&&onlineTab==="series"&&onlineListing?.url===listing.url&&!onlineBusy&&!dialog.open)onlineView()}
 },0);
 return state;
}
function desktopCoverageWarning(listing){
 const c=desktopChapterCoverage(listing,selectedLanguage==="all"?(settings.catalogLanguage||"all"):selectedLanguage);
 if(!c||c.missing<3)return "";
 const check=desktopQueueAlternativeCheck(listing,c);
 const sample=c.gaps.slice(0,3).map(([a,b])=>a===b?String(a):a+"–"+b).join(", ");
 return '<section class="mk-coverage card mb-4 p-4" role="status"><div class="min-w-0 flex-1"><strong>Possible missing chapters · '+esc(langLabel(c.language))+'</strong><p class="mt-1 text-xs text-muted">'+c.count+' numbered chapters listed through Chapter '+c.highest+'. Gaps: '+esc(sample)+(c.gaps.length>3?"…":"")+'. The source may use unusual numbering or offer additional releases in its language-specific listing.</p>'+(check.checking?'<p class="mt-1 text-xs text-muted">Checking matching saved sources…</p>':"")+check.results.map(r=>'<div class="mt-2 flex flex-wrap items-center gap-2"><span class="text-sm">'+esc(sourceDomain(r.url))+' · '+r.count+' numbered chapters, '+r.missing+' gaps through Chapter '+r.highest+'</span>'+btn("book","Compare chapters","coverage-open","btn",'data-url="'+esc(r.url)+'"')+'</div>').join("")+'</div>'+btn("search","Find alternatives","coverage-alternatives","btn")+'</section>';
}
function desktopAlternativeDialog(){
 const listing=onlineListing;if(!listing)return;
 const c=desktopChapterCoverage(listing,selectedLanguage==="all"?(settings.catalogLanguage||"all"):selectedLanguage);
 const origin=sourceDomain(listing.url), title=listing.title;
 const saved=desktopMatchingAlternatives(listing);
 const sources=allSources().filter(s=>!desktopBrowserOnly(s.url)&&enabledSources.includes(s.domain)&&sourceDomain(s.url)!==origin).slice(0,30);
 showDialog(dialogTitle("Find alternative editions",title)+'<div class="space-y-4 p-5"><p class="text-sm text-muted">Search for another edition, then inspect its chapter list and availability before adding it. Your existing series and downloaded files stay unchanged.</p>'+(saved.length?'<div><h3 class="mb-2 font-semibold">Matching saved titles</h3>'+saved.map(s=>'<div class="flex items-center justify-between gap-2 py-2"><span>'+esc(sourceDomain(s.url))+'</span>'+btn("book","Compare chapters","coverage-open","btn",'data-url="'+esc(s.url)+'"')+'</div>').join("")+'</div>':"")+'<div><h3 class="mb-2 font-semibold">Search websites</h3><div class="flex flex-wrap gap-2">'+btn("globe","Official or authorized editions","coverage-search","btn btn-primary",'data-title="'+esc(title)+'" data-language="'+esc(c?.language||"")+'"')+sources.map(s=>btn("globe",s.domain,"coverage-search","btn",'data-title="'+esc(title)+'" data-language="'+esc(c?.language||"")+'" data-domain="'+esc(sourceDomain(s.url))+'"')).join("")+'</div><p class="mt-2 text-xs text-muted">Web search results are not verified chapter lists. No source is removed or downloaded automatically.</p></div></div>');
}
