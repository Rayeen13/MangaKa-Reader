// The web build stays byte-for-byte unchanged. These adapters are desktop only.
const path=require('node:path');
module.exports=function apply(html,replaceOne,readText){
 const rep=replaceOne;
 rep(`closeDialog();workspaceMode="online";embedOpen=true;embeddedURL=url;app.innerHTML=header()+'<div class="embedded-shell"><div class="embedded-toolbar">'`,`closeDialog();workspaceMode="online";embedOpen=true;embeddedURL=url;desktopTrackTab(url);app.innerHTML=header()+'<div class="embedded-shell">'+desktopTabMarkup()+'<div class="embedded-toolbar">'`);
 rep('embeddedURL=url;if($("#embedded-url"))$("#embedded-url").value=url','embeddedURL=url;desktopTabNavigated(url);if($("#embedded-url"))$("#embedded-url").value=url');
 rep('case"embedded-close":closeEmbedded();onlineTab="sources";onlineView();return true;','case"webtab-new":desktopOpenTab(embeddedURL);return true;case"webtab-switch":desktopSwitchTab(el.dataset.tab);return true;case"webtab-close":desktopCloseTab(el.dataset.tab);return true;case"embedded-close":desktopTabs=[];desktopActiveTab=null;closeEmbedded();onlineTab="sources";onlineView();return true;');

 rep('window.MangaKaDesktop.onAction(({url,intent})=>{if(embedOpen)loadOnlineSeries(url,"",intent)});','window.MangaKaDesktop.onAction(desktopConfirmGuestAction);');
 // Keep the originating WebView alive while the desktop chapter list is open.
 rep('function closeEmbedded(){window.MangaKaDesktop?.closeSite?.();embedOpen=false;}','function closeEmbedded(){desktopBrowserPaused=false;window.MangaKaDesktop?.closeSite?.();embedOpen=false;}');
 rep('closeEmbedded();workspaceMode="online";onlineTab="series";','if(embedOpen)desktopPauseBrowser();else if(!desktopBrowserPaused)closeEmbedded();workspaceMode="online";onlineTab="series";');
 rep('btn("arrow","Back to sources","online-sources","btn btn-quiet")','btn("arrow",desktopBrowserPaused?"Back to browser":"Back to sources","online-series-back","btn btn-quiet")');
 rep('app.innerHTML=header()+\'<main class="online-main">\'+onlineStatus()+status+section+\'</main>\';','app.innerHTML=header()+\'<main class="online-main">\'+(desktopBrowserPaused&&(onlineTab==="link"||(onlineTab==="series"&&!onlineListing))?\'<div class="mb-5">\'+btn("arrow","Back to browser","online-series-back","btn btn-quiet")+\'</div>\':"")+onlineStatus()+status+section+\'</main>\';');
 rep('case"online-sources":onlineError="";enterOnline("sources");return true;','case"online-series-back":if(desktopReturnToBrowser())return true;onlineError="";enterOnline("sources");return true;case"online-sources":onlineError="";enterOnline("sources");return true;');
 rep('function browseSite(raw){','function browseSite(raw,resume=false){');
 rep('noteSite(url);if(!desktopAvailable())','if(!resume)noteSite(url);if(!desktopAvailable())');
 rep('closeDialog();workspaceMode="online";embedOpen=true;embeddedURL=url;desktopTrackTab(url);','closeDialog();desktopBrowserPaused=false;workspaceMode="online";embedOpen=true;embeddedURL=url;desktopTrackTab(url);');
 rep('window.MangaKaDesktop.openSite(url);bounds();','if(resume){bounds();window.MangaKaDesktop.resumeSite()}else{window.MangaKaDesktop.openSite(url);bounds()}');
 rep('let ro=new ResizeObserver(()=>{if(!embedOpen){ro.disconnect();return}bounds()});ro.observe($("#embedded-slot"));','const slot=$("#embedded-slot");let ro=new ResizeObserver(()=>{if(!embedOpen||$("#embedded-slot")!==slot){ro.disconnect();return}bounds()});ro.observe(slot);');
 rep('if(workspaceMode==="online"&&onlineTab==="series")downloadRows(available,true)','if(workspaceMode==="online"&&onlineTab==="series"&&!embedOpen)downloadRows(available,true)');
 rep('if(workspaceMode==="online"&&onlineTab==="series")batchDialog()','if(workspaceMode==="online"&&onlineTab==="series"&&!embedOpen)batchDialog()');
 // Desktop inline chapter selection plus the chapter-wise dialog master checkbox.
 rep('<h2 class="mb-3 text-lg font-semibold">Chapters <span class="text-sm font-normal text-muted">(\'+rows.length+\')</span></h2><div class="chapter-list">','<h2 class="mb-3 text-lg font-semibold">Chapters <span class="text-sm font-normal text-muted">(\'+rows.length+\')</span></h2>\'+desktopChapterSelectionToolbar(rows)+\'<div class="chapter-list">');
 rep('return \'<div class="online-chapter"><div class="min-w-0 flex-1">','return \'<div class="online-chapter">\'+desktopChapterCheckbox(c,local)+\'<div class="min-w-0 flex-1">');
 rep('case"online-batch":batchDialog();return true;','case"desktop-download-selected":await desktopDownloadSelected();return true;case"online-batch":batchDialog();return true;');
 rep('if(rows.length>100){say("Choose no more than 100 chapters per batch.");return}','// Desktop downloads remain sequential; all explicitly selected releases are allowed.');
 rep('maximum 100 per batch.','Downloads run sequentially.');
 rep('<div class="max-h-64 space-y-2 overflow-auto rounded-xl border border-stroke p-3">\'+rows.map(c=>','<div class="mk-chapter-selection mb-2"><label class="mk-chapter-check-label"><input id="desktop-batch-all" type="checkbox" class="mk-chapter-checkbox"><span>Select all</span></label><span id="desktop-batch-count" class="text-xs text-muted" role="status"></span></div><div class="max-h-64 space-y-2 overflow-auto rounded-xl border border-stroke p-3">\'+rows.map(c=>');
 rep('$("#batch-kind").onchange=render;render();','$("#batch-kind").onchange=()=>{render();desktopBindBatchSelection()};render();desktopBindBatchSelection();');
 // Native folder and file selection + consistent numeric chapter ordering.
 const chapterStart=html.indexOf("function chapterInfo(n,defaultNum=1){");
 const chapterEnd=html.indexOf("function langFrom(",chapterStart);
 if(chapterStart<0||chapterEnd<0)throw Error("Chapter parser missing");
 rep(html.slice(chapterStart,chapterEnd),readText(path.join(__dirname,"import-order.js"))+"\nfunction chapterInfo(n,defaultNum=1){return desktopChapterInfo(n,defaultNum)}\n");
 rep('function guessTitle(files){const f=files[0];if(!f)return "";if(f.webkitRelativePath)return f.webkitRelativePath.split("/")[0];return cleanTitle(f.name)}','function guessTitle(files){return desktopGuessTitle(files)}');
 rep('if(!dialogFiles.length){say("Choose at least one archive or folder.");return}','if(!dialogFiles.length){say("Choose at least one archive or folder.");return}if(dialogFiles.some(f=>desktopShortAlias(f.name))){say("Windows shortened the selected filenames. Choose their containing folder and try again.",8500);return}');
 rep('sort((a,b)=>sortByName(a.key,b.key)||sortByName(a.label,b.label)||sortByName(a.language,b.language))','sort(desktopChapterOrder)');
 rep('const sorted=[...groups.values()].sort((a,b)=>sortByName(a.key,b.key));','const sorted=[...groups.values()].sort(desktopChapterOrder);');
 rep('for(const file of dialogFiles){progress','for(const file of [...dialogFiles].sort(desktopImportFileOrder)){progress');
 rep('blob:async()=>file})}','blob:async()=>typeof file.blob==="function"?file.blob():file})}');
 rep('case"pick-files":$("#files").click();break;','case"pick-files":await desktopPickFiles(false);break;');
 rep('case"pick-folder":$("#folder").click();break;','case"pick-folder":await desktopPickFiles(true);break;');
 rep('case"folder":$("#folder").click();break;','case"folder":await desktopPickFiles(true);break;');
 // CBZ is a single chapter. Its own filename overrides accidental chapter-like
 // subfolders generated by downloaders. ComicInfo.xml is a fallback.
 rep('const forced=chapterInfo(archive);','let forced=chapterInfo(archive);if(/\\.cbz$/i.test(name)&&!forced.key.startsWith("n:")){const info=entries.find(f=>base(f.name).toLowerCase()==="comicinfo.xml"&&estimateEntry(f)<1024*1024);if(info)try{const xml=new DOMParser().parseFromString(await info.async("string"),"application/xml");const n=xml.querySelector("Number")?.textContent?.trim();if(/^\\d+(?:\\.\\d+)?$/.test(n||""))forced=chapterInfo("Chapter "+n)}catch{}}');
 const cbzStart=html.indexOf('  if(/\\.cbz$/i.test(name)&&!');
 const cbzEnd=html.indexOf('\n',cbzStart);
 if(cbzStart<0||cbzEnd<0)throw Error("CBZ chapter selection missing");
 rep(html.slice(cbzStart,cbzEnd),'  if(/\\.cbz$/i.test(name)){g.key=forced.key;g.label=forced.label;}');

 rep('const safeLS={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};',
 'let nativeReady=false,nativeLibraryPath="";const nativeKeys={"koma-settings":"preferences","mangaka-bookmarks":"bookmarks","mangaka-readings":"readings","mangaka-online-saved":"saved","mangaka-site-visits":"sites","mangaka-enabled-sources":"enabled","mangaka-custom-sources":"custom"};const safeLS={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}if(nativeReady&&nativeKeys[k]){const task=window.MangaKaDesktop.library.statePut(nativeKeys[k],JSON.parse(v));task.catch(()=>{});return task}}};');
 rep('async function all(store){return db?', 'async function all(store){if(window.MangaKaDesktop?.library)return window.MangaKaDesktop.library.all(store);return db?');
 rep('async function get(store,id){return db?', 'async function get(store,id){if(window.MangaKaDesktop?.library)return window.MangaKaDesktop.library.get(store,id);return db?');
 rep('async function writes(entries){','async function writes(entries){if(window.MangaKaDesktop?.library)return window.MangaKaDesktop.library.writes(entries);');
 rep('async function delChapter(id){','async function delChapter(id){if(window.MangaKaDesktop?.library)return window.MangaKaDesktop.library.deleteChapter(id);');
 rep('async function delSeries(id){await progressWrites;', 'async function delSeries(id){await progressWrites;if(window.MangaKaDesktop?.library)await window.MangaKaDesktop.library.deleteSeries(id);');
 rep('for(const c of chapterList.filter(c=>c.seriesId===id))await delChapter(c.id);if(db)', 'if(window.MangaKaDesktop?.library)return;for(const c of chapterList.filter(c=>c.seriesId===id))await delChapter(c.id);if(db)');
 rep('function storageBanner(){if(storageMode!=="local")','function storageBanner(){if(storageMode==="native")return "";if(storageMode==="native-error")return \'<div class="card mb-4 p-4 text-sm">Desktop library unavailable. Check the mangas folder and close any other MangaKa window before restarting.</div>\';if(storageMode!=="local")');
 rep('const estimate=await navigator.storage?.estimate?.().catch(()=>null);','const estimate=null;');
 rep('async function storageDialog(){','async function storageDialog(){if(window.MangaKaDesktop?.library){desktopStorageDialog();return}');
 rep('case"storage":storageDialog();break;','case"storage":storageDialog();break;case"native-reveal":await window.MangaKaDesktop.library.reveal();break;');
 rep('try{db=await openDB();await refresh()}catch{db=null;storageMode="session"}','try{if(window.MangaKaDesktop?.library){const l=window.MangaKaDesktop.library;nativeLibraryPath=(await l.status()).root;await refresh();const [b,r,s,p,sites,enabled,custom]=await Promise.all(["bookmarks","readings","saved","preferences","sites","enabled","custom"].map(k=>l.stateGet(k)));if(b&&Array.isArray(b.series)&&Array.isArray(b.pages))bookmarks=b;if(r&&typeof r==="object")readings=r;if(Array.isArray(s))savedSources=s;if(p&&typeof p==="object")settings={...defaults,...p};if(Array.isArray(sites))siteVisits=sites;if(Array.isArray(enabled))enabledSources=enabled;if(Array.isArray(custom))customSources=custom;storageMode="native";storagePersistent=true;nativeReady=true;saveSettings()}else{db=await openDB();await refresh()}}catch(e){db=null;storageMode="native-error";say("Cannot open desktop library: "+e.message,9000)}');
 rep('function libraryView(){',readText(path.join(__dirname,'source-policy.js'))+'\n'+readText(path.join(__dirname,'desktop-ui.js'))+'\n'+readText(path.join(__dirname,'../shared/bookmark-state.js'))+'\n'+readText(path.join(__dirname,'cover-loader.js'))+'\n'+readText(path.join(__dirname,'tooltips.js'))+'\n'+readText(path.join(__dirname,'navigation.js'))+'\n'+readText(path.join(__dirname,'chapter-selection.js'))+'\n'+readText(path.join(__dirname,'onboarding.js'))+'\n'+readText(path.join(__dirname,'theme-art.js'))+'\n'+readText(path.join(__dirname,'../shared/motion-settings.js'))+'\n'+readText(path.join(__dirname,'../shared/card-preferences.js'))+'\n'+readText(path.join(__dirname,'../shared/glass-material.js'))+'\n'+readText(path.join(__dirname,'../shared/modal-layout.js'))+'\n'+readText(path.join(__dirname,'../shared/inset-shell.js'))+'\nfunction libraryView(){');
 rep('storageMode==="local"?" · Stored on this device":""','storageMode==="native"?" · Stored in mangas":storageMode==="local"?" · Stored on this device":""');
 rep('<button data-action="view" class="icon-btn" aria-label="Toggle library view" title="Toggle library view">\'+icon(settings.view==="grid"?"list":"grid")+\'</button>',"'+desktopLayoutPicker(\"library-desktop-layout\",settings.view)+'");
 rep("'<div class=\"grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 xl:grid-cols-5\">'","'<div class=\"'+desktopLayoutClass(settings.view)+'\">'");
 rep("cc.length+' chapters · '+langs.map(langLabel).map(esc).join(\", \")+'","cc.length+' chapters'+desktopLanguageBadges(langs)+desktopSeriesEditionBadges(cc)+'");
 rep("cc.length+' chapters · '+langs.length+' language'+(langs.length===1?\"\":\"s\")+'","cc.length+' chapters'+desktopLanguageBadges(langs)+desktopSeriesEditionBadges(cc)+'");
 rep('$("#library-sort").onchange=e=>{settings.sort=e.target.value;saveSettings();libraryView()};','$("#library-sort").onchange=e=>{settings.sort=e.target.value;saveSettings();libraryView()};$("#library-desktop-layout").onchange=e=>{settings.view=e.target.value;saveSettings();libraryView()};');
 // Top-aligned offline cards and the shared three-line title primitive.
 rep('class="group min-w-0 text-left"><div class="relative overflow-hidden rounded-xl ring-1 ring-stroke transition group-hover:ring-accent/70">','class="mk-offline-card group min-w-0 text-left"><div class="relative overflow-hidden rounded-xl ring-1 ring-stroke transition group-hover:ring-accent/70">');
 rep('class="mt-2.5 break-words text-sm font-semibold leading-snug">','class="mk-card-name mt-2.5 break-words text-sm font-semibold leading-snug">');
 rep('class="flex w-full items-center gap-4 px-4 py-3 text-left hover:bg-raised"><div class="w-12 shrink-0">','class="mk-offline-list-card flex w-full items-start gap-4 px-4 py-3 text-left hover:bg-raised"><div class="w-12 shrink-0">');
 rep('<div class="clip-one font-semibold">\'+esc(s.title)+\'</div>','<div class="mk-card-name font-semibold">\'+esc(s.title)+\'</div>');
 rep('btn("settings","Series","edit-series","btn")','btn("settings","Series","edit-series","btn")+btn("trash","Delete manga","delete-series","btn text-red-400")');
 rep('<label class="sr-only" for="reader-lang">Language</label>','<label class="hidden text-xs text-muted md:block" for="reader-lang">Language</label>');
 rep('btn("settings","","reader-settings","icon-btn",\'aria-label="Reading settings" title="Reading settings"\')','btn("settings","Menu","reader-settings","btn",\'aria-label="Reading settings" title="Reading settings"\')+btn("expand","","fullscreen","icon-btn",\'aria-label="Toggle fullscreen" title="Fullscreen"\')');
 // A complete desktop reader menu: existing fit/direction/spacing settings,
 // plus jump to page, reading language, mode and edition from the same dialog.
 rep("(readerOnly?'<div class=\"grid grid-cols-2 gap-4\">", "(readerOnly?desktopReaderMenu(r)+'<div class=\"grid grid-cols-2 gap-4\">");
 rep('if($("#theme"))$("#theme").onchange=', 'if(readerOnly)bindDesktopReaderMenu();if($("#theme"))$("#theme").onchange=');
 // Replace the catalogue result block without touching source browsing/search form.
 const start=html.indexOf("d?'<div class=\"mb-3 text-xs text-muted\">'+d.total+' catalogue results");
 // Match the block using known delimiters rather than hand-rewriting the column.
 if(start<0)throw Error("Catalogue result block missing");
 const pager=html.indexOf('<div class="mt-5 flex justify-center gap-2">\'+btn("arrow","Previous","catalog-prev"',start);
 if(pager<0)throw Error("Catalogue pager missing");
 rep(html.slice(start,pager),"d?desktopCatalogResults(d)+'");
 // Browser-only readers are supplementary to the connector directory, not native catalogue adapters.
 rep('const SOURCE_DIRECTORY=[','const SOURCE_DIRECTORY=[...desktopBrowserSources,');
 rep('esc(s.languages.join(" · ")||"Visit source")','esc(desktopBrowserOnly(s.url)?"Browser reading · "+s.languages.join(" · "):s.languages.join(" · ")||"Visit source")');
 rep(' · v29.0.0 directory',' · Source directory');
 rep('const url=safeWebUrl(raw);if(!url){say("Choose a valid HTTP(S) series URL.");return}','const url=safeWebUrl(raw);if(!url){say("Choose a valid HTTP(S) series URL.");return}if(desktopBrowserOnly(url)){if(embedOpen){say("Read on this website. Native chapter access is not available.");return}browseSite(url);return}');
 rep('function catalogView(){const d=catalogData;','function catalogView(){const options=desktopSearchOptions(),d=desktopSearchScope==="mangadex.org"?catalogData:null;');
 rep('"Search MangaDex’s public catalogue, or search the web from the embedded browser."','desktopSearchDescription()');
 rep("+icon(\"search\")+'Search MangaDex</button>'+btn(\"globe\",\"Search web\",\"web-search\",\"btn\",'type=\"button\"')+'<select class=\"field w-auto\" id=\"search-provider\" aria-label=\"Scope web search\"><option value=\"\">Any website</option>'+allSources().filter(s=>enabledSources.includes(s.domain)).map(s=>option(sourceDomain(s.url),s.domain,\"\")).join(\"\")+'</select>'","+icon(\"search\")+esc(desktopSearchLabel())+'</button><select class=\"field w-auto\" id=\"search-provider\" aria-label=\"Search source\">'+options+'</select>'");
 rep("Search a title to load its catalogue results.","'+esc(desktopSearchScope===\"mangadex.org\"?\"Search a title to load its catalogue results.\":\"Search a title to open results in the embedded browser.\")+'");
 rep('case"web-search":{let q=$("#catalog-search")?.value.trim()||catalogQuery;if(q){let host=$("#search-provider")?.value; browseSite("https://www.google.com/search?q="+encodeURIComponent(q+" manga"+(host?" site:"+host:"")))}else say("Enter a title.");return true}','case"web-search":desktopSubmitSearch();return true');
 rep('if($("#catalog-form"))$("#catalog-form").onsubmit=e=>{e.preventDefault();catalogQuery=$("#catalog-search").value;loadCatalog(0)};','desktopBindSearch();');
 rep('async function loadCatalog(offset=0){if(onlineBusy)return;','async function loadCatalog(offset=0){if(onlineBusy||desktopSearchScope!=="mangadex.org")return;');
 rep('case"online-popular":onlineError="";catalogQuery="";enterOnline("popular");loadCatalog(0);return true;','case"online-popular":desktopSearchScope="mangadex.org";onlineError="";catalogQuery="";enterOnline("popular");loadCatalog(0);return true;');

 rep('function bindOnline(){','function bindOnline(){desktopBindChapterSelection();if($("#desktop-catalog-layout"))$("#desktop-catalog-layout").onchange=e=>{settings.catalogLayout=e.target.value;saveSettings();onlineView()};if($("#desktop-catalog-language"))$("#desktop-catalog-language").onchange=e=>{settings.catalogLanguage=e.target.value;saveSettings();onlineView()};');
 rep('function saveOnline(){safeLS.set("mangaka-online-saved",JSON.stringify(savedSources))}','function saveOnline(){return safeLS.set("mangaka-online-saved",JSON.stringify(savedSources))}');
 // Retain actual source covers in native saved references.
 const saveStart=html.indexOf('function saveSeriesReference(item){');
 const saveEnd=html.indexOf('function isSaved(',saveStart);
 if(saveStart<0||saveEnd<0)throw Error("Saved reference block missing");
 rep(html.slice(saveStart,saveEnd),'async function saveSeriesReference(item){return desktopSaveSeriesReference(item)}\n');
 const savedStart=html.indexOf('function savedView(){');
 const savedEnd=html.indexOf('function visibleOnlineChapters(',savedStart);
 if(savedStart<0||savedEnd<0)throw Error("Saved view block missing");
 rep(html.slice(savedStart,savedEnd),'function savedView(){return desktopSavedView()}\n');
 rep('async function loadOnlineSeries(raw,language="",intent=""){','async function loadOnlineSeries(raw,language="",intent="",coverHint=""){');
 rep('onlineListing=await api("list",{url,language});','onlineListing=await api("list",{url,language});onlineListing.cover=desktopCoverUrl(coverHint)||desktopCoverUrl(catalogData?.items?.find(x=>x.url===url)?.cover)||desktopCoverUrl(savedSources.find(x=>x.url===url)?.coverUrl);');
 rep('if(intent==="save")saveSeriesReference(onlineListing);','if(intent==="save")await saveSeriesReference(onlineListing);');
 rep('case"catalog-save":saveSeriesReference({url:el.dataset.url,title:el.dataset.title});onlineView();return true;','case"catalog-save":await desktopToggleSavedReference({url:el.dataset.url,title:el.dataset.title,cover:catalogData?.items?.find(x=>x.url===el.dataset.url)?.cover});return true;');
 rep('case"online-save":saveSeriesReference(onlineListing);onlineView();return true;','case"online-save":await desktopToggleSavedReference(onlineListing);return true;');
 rep('case"online-unsave":savedSources=savedSources.filter(s=>s.url!==el.dataset.url);saveOnline();onlineView();return true;','case"online-unsave":await desktopRemoveSavedReference(el.dataset.url);return true;');
 // Downloaded series use the same saved cover instead of a chapter page when available.
 rep('function cardCover(s){return', 'function cardCover(s){const artwork=desktopCoverData(s.sourceCover);if(artwork)return \'<div class="cover relative w-full overflow-hidden rounded-xl">\'+coverPlaceholder()+\'<img class="absolute inset-0 h-full w-full object-cover" src="\'+esc(artwork)+\'" alt="" loading="lazy">\'+sourceBadge(s)+\'</div>\';return');
 rep('s={...s,sourceUrl:s.sourceUrl||listing.url,sourceDomain:sourceDomain(listing.url),updated:Date.now()};','s={...s,sourceUrl:s.sourceUrl||listing.url,sourceDomain:sourceDomain(listing.url),updated:Date.now()};if(!desktopCoverData(s.sourceCover))s.sourceCover=desktopCoverData(savedSources.find(x=>x.url===listing.url)?.coverData)||await desktopCoverThumbnail(desktopCoverUrl(listing.cover));');
 // Route transitions push once; ordinary rerenders update the current snapshot.
 rep('clearReaderUrls();clearCoverUrls();window.scrollTo(0,0);document.title="MangaKa — Your collection";','clearReaderUrls();clearCoverUrls();mkWorkspaceScrollTo(0);document.title="MangaKa — Your collection";');
 rep('reader=null;currentSeries=id;window.scrollTo(0,0);','reader=null;currentSeries=id;mkWorkspaceScrollTo(0);');
 rep('function libraryView(){','function libraryView(){desktopNavEnter({key:"library",kind:"library"});');
 rep('function seriesView(id,preferredLang){','function seriesView(id,preferredLang){desktopNavEnter({key:"series:"+id,kind:"series",id,lang:preferredLang});');
 rep('function activityView(tab){','function activityView(tab){desktopNavEnter({key:"activity:"+tab,kind:"activity",tab});');
 rep('function renderReader(){','function renderReader(){desktopNavEnter({key:"reader",kind:"reader",id:reader.chapter.id,opts:{mode:reader.mode,dir:reader.dir,edition:reader.edition,page:reader.page}});');
 rep('if(embedOpen)return;\n app.ondrop=null;', 'if(embedOpen)return;\n desktopNavOnline();app.ondrop=null;');
 rep('closeDialog();desktopBrowserPaused=false;workspaceMode="online";embedOpen=true;embeddedURL=url;desktopTrackTab(url);','desktopNavEnter({key:"browser",kind:"browser",url,tab:onlineTab});closeDialog();desktopBrowserPaused=false;workspaceMode="online";embedOpen=true;embeddedURL=url;desktopTrackTab(url);');
 rep('<div class="desktop-context"><span class="text-sm font-semibold">','<div class="desktop-context">\'+desktopBackButton()+\'<span class="text-sm font-semibold">');
 rep('<div class="mobile-brand">\'+brand()+\'</div>','<div class="mobile-brand mk-mobile-back">\'+desktopBackButton()+brand()+\'</div>');
 rep('btn("arrow","Library","library","btn btn-quiet mb-5")','btn("arrow","Back","desktop-back","btn btn-quiet mb-5")');
 rep('btn("arrow","","back-series","icon-btn btn-quiet",\'aria-label="Back to series" title="Back to series"\')','btn("arrow","","desktop-back","icon-btn btn-quiet",\'aria-label="Go back one screen" title="Go back"\')');
 rep('case"online-series-back":if(desktopReturnToBrowser())','case"desktop-back":desktopBack();return true;case"online-series-back":if(desktopBack())return true;if(desktopReturnToBrowser())');
 rep('case"embedded-close":desktopTabs=[];','case"embedded-close":if(desktopBack())return true;desktopTabs=[];');
 rep('function bindOnline(){desktopBindChapterSelection();','function bindOnline(){desktopLoadCatalogueCovers();desktopBindChapterSelection();');
 // Inset workspace shell adapter; current navigation and native browser remain intact.
 rep(`<div class="rail-brand">'+brand()+'</div><div class="workspace-switch"`,`<div class="mk-shell-brand-row"><div class="rail-brand">'+brand()+'</div>'+mkShellToggleMarkup()+'</div><div class="workspace-switch"`);
 rep(`function navItem(name,label,action,active=false){return btn(name,label,action,"workspace-nav-item"+(active?" is-active":""))}`,`function navItem(name,label,action,active=false){return btn(name,label,action,"workspace-nav-item"+(active?" is-active":""),'aria-label="'+esc(label)+'" title="'+esc(label)+'"')}`);
 rep(`data-action="mode-offline">Offline</button><button class="'+(online?"active":"")+'" data-action="mode-online">Online</button></div><div class="rail-label">`,`data-action="mode-offline" data-short="Off" aria-label="Offline workspace" title="Offline workspace">Offline</button><button class="'+(online?"active":"")+'" data-action="mode-online" data-short="On" aria-label="Online workspace" title="Online workspace">Online</button></div><div class="rail-label">`);
 rep('case"settings":preferences(false);break;','case"shell-rail":mkToggleShellRail();break;case"settings":preferences(false);break;');
 // Keep all opened native tabs parked when navigating outside the browser.
 rep('function closeEmbedded(){desktopBrowserPaused=false;window.MangaKaDesktop?.closeSite?.();embedOpen=false;}','function closeEmbedded(){if(embedOpen)window.MangaKaDesktop?.pauseSite?.();desktopBrowserPaused=false;embedOpen=false;}');
 rep('function browseSite(raw,resume=false){','function browseSite(raw,resume=false,tabId=null){');
 rep('desktopNavEnter({key:"browser",kind:"browser",url,tab:onlineTab});closeDialog();','if(!resume&&!tabId&&!embedOpen){if(desktopTabs.length>=12){say("Close a browser tab first (12 tabs maximum).");return}desktopActiveTab=null}desktopNavEnter({key:"browser",kind:"browser",url,tab:onlineTab});closeDialog();');
 rep('desktopTrackTab(url);app.innerHTML','desktopTrackTab(url,tabId);desktopNavigation.update({tabId:desktopActiveTab});app.innerHTML');
 rep('window.MangaKaDesktop.openSite(url);bounds()','window.MangaKaDesktop.openSite(url,desktopActiveTab);bounds()');
 rep('if(desktopBack())return true;desktopTabs=[];desktopActiveTab=null;closeEmbedded();','if(desktopBack())return true;closeEmbedded();');
 rep('case"webtab-new":desktopOpenTab(embeddedURL);','case"browser-show":desktopShowBrowser();return true;case"webtab-new":desktopOpenTab(embeddedURL);');
 rep('+btn("settings","","settings","icon-btn mobile-settings",','+btn("globe","Browser","browser-show","btn",\'title="Open or return to browser tabs"\')+btn("settings","","settings","icon-btn mobile-settings",');
 // The filter settings expand in trusted chrome, not over the native guest.
 rep(`+'</div><div id="embedded-slot" class="embedded-slot"></div></div>'`,`+'</div>'+desktopVisualMarkup(url)+'<div id="embedded-slot" class="embedded-slot"></div></div>'`);
 rep('const bounds=()=>{let e=$("#embedded-slot");','desktopVisualBind();desktopRefreshBrowserActions(url);const bounds=()=>{let e=$("#embedded-slot");');
 rep('case"embedded-back":window.MangaKaDesktop?.back();return true;','case"visual-mode":desktopVisualSet(el.dataset.mode);return true;case"visual-reset":desktopVisualSet("reset");return true;case"embedded-back":window.MangaKaDesktop?.back();return true;');
 // Browser chrome: separate site history from application history; cosmetic controls.
 rep('btn("arrow","Back","embedded-back","btn")','btn("arrow","","embedded-back","icon-btn",\'aria-label="Previous website page" title="Previous website page"\')+btn("right","","embedded-forward","icon-btn",\'aria-label="Next website page" title="Next website page"\')');
 rep('btn("close","","embedded-close","icon-btn",\'aria-label="Close embedded browser"\')','btn("close","","embedded-close","icon-btn",\'aria-label="Close embedded browser"\')+\'<span class="mk-protection-label" title="Bundled network blocker: uBlock Origin Lite">uBlock Lite</span>\'+btn("settings","Hide element","embedded-pick","btn",\'title="Pick an element to hide on this site"\')+btn("arrow","Undo hide","embedded-undo","btn")+btn("refresh","Reset hides","embedded-reset","btn")');
 rep('case"embedded-back":window.MangaKaDesktop?.back();return true;','case"embedded-forward":window.MangaKaDesktop.tool("forward");return true;case"embedded-pick":window.MangaKaDesktop.tool("pick");say("Click an element to hide it. Press Escape to cancel.");return true;case"embedded-undo":window.MangaKaDesktop.tool("undo");return true;case"embedded-reset":window.MangaKaDesktop.tool("reset");return true;case"embedded-back":window.MangaKaDesktop?.back();return true;');
 // Add the desktop bookmark renderer, keeping history and most-read unchanged.
 const from=html.indexOf(' if(tab==="bookmarks"){\n  let ss=bookmarks.series');
 const to=html.indexOf(' }else{\n  let rows=chapterList.filter',from);
 if(from<0||to<0)throw Error('Bookmark block missing');
 rep(html.slice(from,to),' if(tab==="bookmarks"){\n  body=desktopBookmarkBody();\n');
 rep(' populateCovers();\n}\nfunction recentSitesView',' populateCovers();bindDesktopBookmarks();\n}\nfunction recentSitesView');
 // Reader controls and non-destructive edition imports.
 rep("coverFirst:true};","coverFirst:true,nextChapterByType:{}};");
 rep("const icon=(name,cls=\"k-icon\")","paths.immersive=\"M3 5h18v14H3z M3 9h18 M7 13h10 M7 16h6\";paths.restore=\"M3 5h18v14H3z M3 9h18 M8 13h8\";\nconst icon=(name,cls=\"k-icon\")");
 rep("btn(\"expand\",\"\",\"immersive\",\"icon-btn\",'aria-label=\"Hide controls\" title=\"Hide controls\"')","btn(\"immersive\",\"\",\"immersive\",\"icon-btn\",'aria-label=\"Hide reader controls\" title=\"Hide reader controls\"')");
 rep("btn(\"menu\",\"\",\"immersive\",\"icon-btn\",'aria-label=\"Show reader controls\"')","desktopDirectionPill()+btn(\"restore\",\"\",\"immersive\",\"icon-btn\",'aria-label=\"Show reader controls\" title=\"Show reader controls\"')");
 rep("px-3 pb-2 sm:px-6","px-3 pb-2 sm:px-6 mk-reader-options");
 rep("option(\"webtoon\",\"Webtoon\",reader.mode)+'</select>'+","option(\"webtoon\",\"Webtoon\",reader.mode)+'</select>'+desktopDirectionPill()+'<span class=\"mk-mode-hint\">'+esc(desktopModeHint(reader.mode))+'</span>'+");
 rep("(Object.keys(c.editions).length>1?'<select class=\"field min-h-9 w-auto px-2 py-1 text-xs sm:text-sm\" id=\"reader-edition\" aria-label=\"Image edition\">'+Object.keys(c.editions).map(x=>option(x,x===\"color\"?\"Color\":\"Original\",reader.edition)).join(\"\")+'</select>':\"\")","desktopEditionPill(c)");
 rep("case\"immersive\":toggleImmersive();break;","case\"reader-direction\":desktopSetDirection(el.dataset.dir);break;case\"reader-edition\":desktopSetEdition(el.dataset.edition);break;case\"immersive\":toggleImmersive();break;");
 rep("if(step>0)goPage(reader.page+spreadLength());","if(step>0){if(reader.page+spreadLength()>=readCount()&&desktopAdvance())return;goPage(reader.page+spreadLength())}");
 rep("b.disabled=p+spreadLength()>=n","b.disabled=p+spreadLength()>=n&&!desktopCanAdvance()");
 rep("const surface=$(\"#page-surface\");\n let start=null;","const surface=$(\"#page-surface\");desktopBindEndGesture(surface);\n let start=null;");
 rep(" $(\"#cover-first\").onchange="," if($(\"#mk-next-policy\"))$(\"#mk-next-policy\").onchange=e=>desktopSaveNextPolicy(reader?.s.type||\"manga\",e.target.value);\n $(\"#cover-first\").onchange=");
 rep("First page stands alone in double-page mode</label>'+","First page stands alone in double-page mode</label>'+desktopNextSetting()+");
 rep("openReader(e.target.value,{mode:reader.mode,dir:reader.dir});","openReader(e.target.value,{mode:reader.mode,dir:reader.dir,edition:reader.edition});");
 rep("else if(el.dataset.read){openReader(el.dataset.read)}","else if(el.dataset.read){const c=chapterList.find(c=>c.id===el.dataset.read),ed=el.dataset.edition;const opts=ed?{edition:ed}:{};if(ed&&c?.progressEdition&&c.progressEdition!==ed)opts.page=Math.round((c.progress||0)/Math.max(1,(c.editions[c.progressEdition]||1)-1)*Math.max(0,(c.editions[ed]||1)-1));openReader(el.dataset.read,opts)}");
 rep("icon(\"right\")+'</button><button data-delete-chapter=","icon(\"right\")+'</button>'+desktopChapterEditions(c)+'<button data-delete-chapter=");
 rep(" \u00b7 Color & original"," \u00b7 Multiple editions");
 rep("Replace matching chapters in the same language","Replace matching editions in the same language");
 rep("<p class=\"text-xs leading-relaxed text-muted\">ZIP, CBZ","<div><label class=\"label\" for=\"import-edition\">Default image edition</label><select id=\"import-edition\" class=\"field\"><option value=\"auto\">Auto (filename / folder)</option><option value=\"original\">Original / no color</option><option value=\"color\">Color</option></select><p class=\"mt-1 text-xs text-muted\">Use [Color] or [Original] in filenames or folders. Matching chapters keep both editions.</p></div><p class=\"text-xs leading-relaxed text-muted\">ZIP, CBZ");
 rep("title=(existing?.title||$(\"#import-title\").value).trim()","title=desktopCanonicalTitle(existing?.title||$(\"#import-title\").value)");
 rep("const matching=existing||seriesList.find(s=>!s.sourceUrl&&s.title.toLowerCase()===title.toLowerCase()),s=matching||","const matches=seriesList.filter(s=>!s.sourceUrl&&s.title.toLowerCase()===title.toLowerCase());if(!existing&&matches.length>1){say(\"Choose the existing collection explicitly.\");return}const matching=existing||matches[0],s=matching||");
 rep("const edition=parts.map(editionName).find(Boolean)||\"original\";","const edition=desktopEditionMarker(parts.join(\"/\"))||desktopEditionMarker(archiveName)||desktopImportEdition||\"original\";");
 rep("x.toLowerCase()!==seriesTitle.toLowerCase()","desktopCanonicalTitle(x).toLowerCase()!==seriesTitle.toLowerCase()");
 rep("async function loadDocument(data,name,groups,opts,depth=0,lang=opts.language){","async function loadDocument(data,name,groups,opts,depth=0,lang=opts.language){const prior=desktopImportEdition;desktopImportEdition=desktopEditionMarker(name)||prior;try{");
 rep("return unpack(data,name,groups,opts,depth,lang);\n}","return await unpack(data,name,groups,opts,depth,lang);\n}finally{desktopImportEdition=prior}}");
 rep("return readPdf(data,name,groups,opts,lang);","return await readPdf(data,name,groups,opts,lang);");
 rep("return readEpub(data,name,groups,opts,lang);","return await readEpub(data,name,groups,opts,lang);");
 rep("return otherArchive(data,name,groups,opts,depth,lang);","return await otherArchive(data,name,groups,opts,depth,lang);");
 rep("edition:\"original\"};\n for(let i=0;i<order.length","edition:desktopImportEdition||\"original\"};\n for(let i=0;i<order.length");
 rep("edition:\"original\"};\n opts.entries+=pdf.numPages","edition:desktopImportEdition||\"original\"};\n opts.entries+=pdf.numPages");
 rep("let completed=0,skipped=0,activeId=null;","let completed=0,skipped=0,activeId=null;desktopImportEdition=$(\"#import-edition\").value===\"auto\"?null:$(\"#import-edition\").value;");
 rep("finally{for(const close of opts.cleanup)","finally{desktopImportEdition=null;for(const close of opts.cleanup)");
 rep("if(old&&!replace){skipped++;done+=Object.values(g.editions).flat().length;continue;}","const plan=desktopMergePlan(g.editions,old?.editions,replace);if(!plan.fresh.length){skipped++;done+=Object.values(g.editions).flat().length;continue;}for(const ed of Object.keys(g.editions)){if(!plan.fresh.includes(ed)){done+=g.editions[ed].length;delete g.editions[ed]}}for(const ed of plan.keep){const count=old.editions[ed];g.editions[ed]=Array.from({length:count},(_,i)=>({name:String(i).padStart(6,\"0\"),blob:async()=>{const p=await get(\"pages\",old.id+\"|\"+ed+\"|\"+i);if(!p?.blob)throw Error(\"Existing edition page missing; original chapter kept.\");return p.blob}}));total+=count}");
 rep("if(old)await delChapter(old.id);completed++;","if(old){await delChapter(old.id);bookmarks.pages=bookmarks.pages.map(p=>p.id===old.id?{...p,id:c.id,page:Math.min(p.page,(c.editions[p.edition]||1)-1)}:p);persistBookmarks();if(readings[old.id]){readings[c.id]=readings[old.id];delete readings[old.id];safeLS.set(\"mangaka-readings\",JSON.stringify(readings))}}completed++;");

 rep("s.updated=Date.now();await writes([[\"series\",s],[\"chapters\",c]]);activeId=null;","c.progress=Math.min(c.progress||0,Math.max(0,(c.editions[c.progressEdition]||Object.values(c.editions)[0]||1)-1));s.updated=Date.now();await writes([[\"series\",s],[\"chapters\",c]]);activeId=null;");
 rep("function chapterPeers(){return seriesChapters(reader.s.id)","function chapterPeers(){if(reader.online)return desktopReaderPeers();return seriesChapters(reader.s.id)");
 rep("langs=getLanguages(s.id),peers=chapterPeers();","langs=reader.online?desktopReaderLanguages():getLanguages(s.id),peers=chapterPeers();");
 rep("function persistProgress(){\n if(!reader)return;","function persistProgress(){\n if(!reader||reader.online?.transient)return;");
 rep("function flushProgress(){if(!reader)return;","function flushProgress(){if(!reader||reader.online?.transient)return;");
 rep("async function get(store,id){if(window.MangaKaDesktop?.library)","async function get(store,id){if(store===\"pages\"&&desktopTransientPages.has(id))return desktopTransientPages.get(id);if(window.MangaKaDesktop?.library)");
 rep("function openReader(id,opts={}){","function openReader(id,opts={}){desktopTransientPages.clear();");
 rep("function switchChapter(step){let peers=chapterPeers()","function switchChapter(step){if(reader?.online){const peers=chapterPeers(),i=peers.findIndex(x=>x.id===reader.chapter.id)+step;if(peers[i])return desktopOnlineSelect(peers[i].id);return}let peers=chapterPeers()");
 rep("function switchLanguage(lang){\n if(!reader||lang===reader.chapter.language)return;","function switchLanguage(lang){\n if(!reader||lang===reader.chapter.language)return;if(reader.online)return desktopOnlineLanguage(lang);");
 rep("$(\"#reader-chapter\").onchange=e=>openReader(e.target.value,{mode:reader.mode,dir:reader.dir,edition:reader.edition});","$(\"#reader-chapter\").onchange=e=>reader.online?desktopOnlineSelect(e.target.value):openReader(e.target.value,{mode:reader.mode,dir:reader.dir,edition:reader.edition});");
 rep("reader.s.mode=reader.mode;writes([[\"series\",reader.s]]).catch(()=>{});","reader.s.mode=reader.mode;desktopReaderSeriesWrite().catch(()=>{});");
 rep("reader.s.dir=reader.dir;writes([[\"series\",reader.s]]).catch(()=>{});","reader.s.dir=reader.dir;desktopReaderSeriesWrite().catch(()=>{});");
 rep("class=\"mx-auto flex max-w-4xl items-center gap-2 px-3 py-2 sm:px-5\"","class=\"mx-auto flex max-w-6xl items-center gap-2 px-3 py-2 sm:px-5 mk-reader-footer\"");
 rep("btn(\"left\",\"Chapter\",\"prev-chapter\",\"btn btn-quiet\",'title=\"Previous chapter\"')+btn(\"right\",\"Chapter\",\"next-chapter\",\"btn btn-quiet\",'title=\"Next chapter\"')","desktopChapterControls()");
 rep("class=\"hidden items-center gap-1 sm:flex\"","class=\"mk-chapter-nav-wrap\"");
 rep("b.disabled=p+spreadLength()>=n&&!desktopCanAdvance());","b.disabled=p+spreadLength()>=n&&!desktopCanAdvance());\n document.querySelectorAll('[data-action=\"prev-chapter\"]').forEach(b=>b.disabled=!desktopHasChapter(-1));document.querySelectorAll('[data-action=\"next-chapter\"]').forEach(b=>b.disabled=!desktopHasChapter(1));");
 rep("function readerBookmark(){if(!reader)return;","function readerBookmark(){if(!reader)return;if(reader.online?.transient){say(\"Download this chapter to save offline page bookmarks.\");return}");
 rep("function onlineLocalChapter(row){let lang=","function onlineLocalChapter(row,listing=onlineListing){let lang=");
 rep("let s=sourceSeries(onlineListing);return s&&chapterList","let s=sourceSeries(listing);return s&&chapterList");
 rep("return seriesList.find(x=>x.sourceUrl===listing.url)||seriesList.find(x=>x.sourceUrl&&sourceDomain(x.sourceUrl)===host&&x.title.toLowerCase()===listing.title.toLowerCase())","return seriesList.find(x=>x.sourceUrl===listing.url)");
 rep("async function cacheOnlineChapter(row,listing){\n const existing=onlineLocalChapter(row);","async function desktopCacheOnlineChapterRaw(row,listing,type=selectedType){\n const existing=onlineLocalChapter(row,listing);");
 rep("title:listing.title,type:selectedType,created:Date.now()","title:listing.title,type,created:Date.now()");
 rep("case\"online-read\":case\"online-download\":{const row=onlineListing?.chapters.find(c=>c.key===el.dataset.key);if(row){let c=onlineLocalChapter(row);if(c&&a===\"online-read\"){workspaceMode=\"offline\";openReader(c.id)}else downloadRows([row],a===\"online-read\")}return true}","case\"series-updates\":desktopSubscriptionDialog(el.dataset.url||onlineListing?.url);return true;case\"online-read\":case\"online-download\":{const row=onlineListing?.chapters.find(c=>c.key===el.dataset.key);if(row){if(a===\"online-read\")await desktopReadOnline(row,onlineListing);else downloadRows([row])}return true}");
 rep("downloadRows(available,true)","desktopReadOnline(available[0],onlineListing)");
 rep("selectedLanguage=\"all\";selectedGroup=\"all\";if(intent===\"save\")","selectedLanguage=\"all\";selectedGroup=\"all\";selectedType=desktopSavedEntry(onlineListing.url)?.type||selectedType;desktopRememberListing(onlineListing);if(intent===\"save\")");
 rep("btn(\"plus\",isSaved(s.url)?\"Saved to library\":\"Add to library\",\"online-save\",\"btn\")+","desktopSaveButton(s.url,true,s.title)+(isSaved(s.url)?btn(\"settings\",\"Updates\",\"series-updates\",\"btn\",'data-url=\"'+esc(s.url)+'\"'):\"\")+");
 rep("esc(c.number!==null?\"Chapter \"+c.number:\"Unnumbered\")+(c.title?","esc(c.number!==null?\"Chapter \"+c.number:\"Unnumbered\")+desktopNewBadge(c,s)+(c.title?");
 rep("selectedType=e.target.value};","selectedType=e.target.value;const saved=desktopSavedEntry(onlineListing?.url);if(saved){saved.type=selectedType;saveOnline()}};");
 rep("libraryView();if(\"serviceWorker\" in navigator","libraryView();desktopStartUpdates();desktopMaybeWelcome();if(\"serviceWorker\" in navigator");
 rep("return window.MangaKaDesktop.connector.request(name,data,raw);","return desktopConnectorRequest(name,data,raw);");
 rep("noteRead(c);reader={s,chapter:c,","if(s.sourceUrl&&c.key.startsWith(\"n:\"))desktopMarkOnlineRead({language:c.language,number:Number(c.key.slice(2))},{url:s.sourceUrl});noteRead(c);reader={s,chapter:c,");
 rep("btn(\"settings\",\"Series\",\"edit-series\",\"btn\")","btn(\"settings\",\"Series\",\"edit-series\",\"btn\")+(s.sourceUrl&&desktopSavedEntry(s.sourceUrl)?btn(\"refresh\",\"Updates\",\"series-updates\",\"btn\",'data-url=\"'+esc(s.sourceUrl)+'\"'):\"\")");
 rep('btn("heart",bookmarks.series.includes(s.id)?"Bookmarked":"Bookmark","bookmark-series","btn")','btn("heart",bookmarks.series.includes(s.id)?"Bookmarked":"Bookmark","bookmark-series","btn",\'aria-pressed="\'+bookmarks.series.includes(s.id)+\'"\')');
 rep('case"bookmark-page":readerBookmark();return true;','case"bookmark-page":readerBookmark();refreshPageBookmark();return true;');
 rep('reader.page=p;\n $("#page-label")','reader.page=p;refreshPageBookmark();\n $("#page-label")');
 rep("+'</div>'+(onlineStage?'<div class=\"online-status\"","+'</div>'+desktopCoverageWarning(s)+(onlineStage?'<div class=\"online-status\"");
 rep('case"series-updates":desktopSubscriptionDialog(el.dataset.url||onlineListing?.url);return true;','case"coverage-alternatives":desktopAlternativeDialog();return true;case"coverage-open":closeDialog();loadOnlineSeries(el.dataset.url);return true;case"coverage-search":{const {title,language,domain}=el.dataset;closeDialog();browseSite(desktopWebSearchURL(title+" "+(language?langLabel(language)+" ":"")+(domain?"site:"+domain:"official licensed manga")));return true;}case"series-updates":desktopSubscriptionDialog(el.dataset.url||onlineListing?.url);return true;');
 rep('btn(enabled?"check":"plus","","source-toggle","icon-btn "+(enabled?"source-enabled":"btn-quiet")','btn(enabled?"check":"plus","","source-toggle","icon-btn "+(enabled?"source-enabled mk-state-active":"btn-quiet")');
 rep('btn("plus","Add to library","embedded-save","btn")+btn("download","Download ▾","embedded-download","btn btn-primary")','btn("plus","Add to library","embedded-save","btn",\'title="Open a series first if its card has no MangaKa buttons"\')+btn("download","Download ▾","embedded-download","btn btn-primary",\'title="Open a series first if its card has no MangaKa buttons. Requires a compatible downloader source."\')');
 rep('case"reader-settings":preferences(true);break;','case"reader-shortcuts":desktopShowShortcuts();break;case"shortcut-back":preferences(!!reader);break;case"shortcut-print":if(dialog.open&&$("#mk-shortcuts"))window.print();break;case"reader-settings":preferences(true);break;');
 rep('const THEMES={dark:"Graphite",light:"Porcelain",sepia:"Paper",onyx:"Onyx",midnight:"Midnight Blue",jade:"Jade",burgundy:"Burgundy",lavender:"Lavender",mocha:"Mocha",ocean:"Ocean",sakura:"Sakura",nord:"Frost"};', 'const THEMES={dark:"Graphite · Dark",light:"Porcelain · Light",sepia:"Paper · Light","sepia-dark":"Paper · Dark",onyx:"Onyx · Dark","onyx-light":"Onyx · Light",midnight:"Midnight Blue · Dark","midnight-light":"Midnight Blue · Light",jade:"Jade · Dark","jade-light":"Jade · Light",burgundy:"Burgundy · Dark","burgundy-light":"Burgundy · Light",lavender:"Lavender · Dark","lavender-light":"Lavender · Light",mocha:"Mocha · Dark","mocha-light":"Mocha · Light",ocean:"Ocean · Dark","ocean-light":"Ocean · Light",sakura:"Sakura · Light","sakura-dark":"Sakura · Dark",nord:"Frost · Light","nord-dark":"Frost · Dark","liquid-glass":"Liquid Glass · Dark","liquid-glass-light":"Liquid Glass · Light"};');
 rep('if(m)m.content=settings.theme==="dark"?"#121315":"#f4f3f0"','if(m)m.content="rgb("+getComputedStyle(document.documentElement).getPropertyValue("--canvas").trim().split(/\\s+/).join(",")+")"');
 rep('(!readerOnly?\'<div><label class="label" for="theme">Theme</label><select id="theme" class="field">\'+Object.entries(THEMES).map(([k,v])=>option(k,v,settings.theme)).join("")+\'</select></div>\':"")','(\'<div><label class="label" for="theme">App theme</label><select id="theme" class="field">\'+Object.entries(THEMES).map(([k,v])=>option(k,v,settings.theme)).join("")+\'</select></div>\')');
 rep('btn("expand","Fullscreen","fullscreen","btn")+btn("archive","Storage","storage","btn")','(!readerOnly?btn("list","Keyboard shortcuts","reader-shortcuts","btn"):"")+btn("expand","Fullscreen","fullscreen","btn")+btn("archive","Storage","storage","btn")');
 rep('navItem("settings","Settings","settings")','desktopProfileButton()+navItem("settings","Settings","settings")');
 rep('case"reader-shortcuts":desktopShowShortcuts();break;','case"local-profile":desktopOpenProfile();break;case"welcome-tour":desktopWelcome();break;case"reader-shortcuts":desktopShowShortcuts();break;');
 rep('(!readerOnly?btn("list","Keyboard shortcuts","reader-shortcuts","btn"):"")','(!readerOnly?btn("list","Keyboard shortcuts","reader-shortcuts","btn")+btn("book","Welcome tour","welcome-tour","btn")+btn("settings","Local profile","local-profile","btn"):"")');

 rep('function showDialog(html){dialog.innerHTML=html;if(!dialog.open)dialog.showModal();}','function showDialog(html){mkDialogShow(html)}');
 rep('dialog.addEventListener("cancel",e=>{if($("#import-submit")?.disabled)e.preventDefault()});','dialog.addEventListener("cancel",e=>{if($("#import-submit")?.disabled)e.preventDefault();if(dialog.open&&$("#mk-onboarding")){settings.desktopOnboarded=true;saveSettings()}});');

 rep('document.documentElement.dataset.theme=settings.theme;','document.documentElement.dataset.theme=settings.theme;desktopApplyArt();mkApplyMotion();mkApplyGlass();mkApplyCardPreferences();mkApplyShell();');
 rep(`Object.entries(THEMES).map(([k,v])=>option(k,v,settings.theme)).join("")+'</select></div>')`,`Object.entries(THEMES).map(([k,v])=>option(k,v,settings.theme)).join("")+'</select></div>'+desktopArtPicker("mk-settings-art",settings.theme,settings.themeArt)+mkGlassPicker()+mkCardPreferencesPicker()+mkMotionPicker()+mkShellPicker())`);
 rep('if($("#theme"))$("#theme").onchange=e=>{settings.theme=e.target.value;saveSettings()};','const bindArt=()=>desktopBindArt("mk-settings-art",settings.theme,mode=>{settings.themeArt=mode;saveSettings()});bindArt();mkBindGlass();mkBindMotion();mkBindCardPreferences();mkBindShell();if($("#theme"))$("#theme").onchange=e=>{settings.theme=e.target.value;saveSettings();bindArt();mkBindGlass()};');

 rep('const humanSize=n=>!Number.isFinite(n)?"Unknown":n<1024*1024?(n/1024).toFixed(0)+" KB":n<1024**3?(n/1024**2).toFixed(1)+" MB":(n/1024**3).toFixed(2)+" GB";',readText(path.join(__dirname,'../web/file-size.js')).trim());
 rep('dialogFiles.length?dialogFiles.length+" selected · "+humanSize(dialogFiles.reduce((a,f)=>a+f.size,0)):"No files selected"','fileSelectionSummary(dialogFiles)');
 rep('textContent=dialogFiles.length+" selected · "+humanSize(dialogFiles.reduce((a,f)=>a+f.size,0))','textContent=fileSelectionSummary(dialogFiles)');

};
