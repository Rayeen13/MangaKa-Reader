// The web build stays byte-for-byte unchanged. These adapters are desktop only.
const fs=require('node:fs'),path=require('node:path');
module.exports=function apply(html,replaceOne){
 const rep=replaceOne;
 rep('const safeLS={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};',
 'let nativeReady=false,nativeLibraryPath="";const nativeKeys={"koma-settings":"preferences","mangaka-bookmarks":"bookmarks","mangaka-readings":"readings","mangaka-online-saved":"saved","mangaka-site-visits":"sites","mangaka-enabled-sources":"enabled","mangaka-custom-sources":"custom"};const safeLS={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}if(nativeReady&&nativeKeys[k])window.MangaKaDesktop.library.statePut(nativeKeys[k],JSON.parse(v)).catch(()=>{})}};');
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
 rep('function libraryView(){',fs.readFileSync(path.join(__dirname,'desktop-ui.js'),'utf8')+'\nfunction libraryView(){');
 rep('storageMode==="local"?" · Stored on this device":""','storageMode==="native"?" · Stored in mangas":storageMode==="local"?" · Stored on this device":""');
 rep('<button data-action="view" class="icon-btn" aria-label="Toggle library view" title="Toggle library view">\'+icon(settings.view==="grid"?"list":"grid")+\'</button>',"'+desktopLayoutPicker(\"library-desktop-layout\",settings.view)+'");
 rep("'<div class=\"grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 xl:grid-cols-5\">'","'<div class=\"'+desktopLayoutClass(settings.view)+'\">'");
 rep("cc.length+' chapters · '+langs.map(langLabel).map(esc).join(\", \")+'","cc.length+' chapters'+desktopLanguageBadges(langs)+'");
 rep("cc.length+' chapters · '+langs.length+' language'+(langs.length===1?\"\":\"s\")+'","cc.length+' chapters'+desktopLanguageBadges(langs)+'");
 rep('$("#library-sort").onchange=e=>{settings.sort=e.target.value;saveSettings();libraryView()};','$("#library-sort").onchange=e=>{settings.sort=e.target.value;saveSettings();libraryView()};$("#library-desktop-layout").onchange=e=>{settings.view=e.target.value;saveSettings();libraryView()};');
 rep('btn("settings","Series","edit-series","btn")','btn("settings","Series","edit-series","btn")+btn("trash","Delete manga","delete-series","btn text-red-400")');
 rep('<label class="sr-only" for="reader-lang">Language</label>','<label class="hidden text-xs text-muted md:block" for="reader-lang">Language</label>');
 rep('btn("settings","","reader-settings","icon-btn",\'aria-label="Reading settings" title="Reading settings"\')','btn("settings","Menu","reader-settings","btn",\'aria-label="Reading settings" title="Reading settings"\')+btn("expand","","fullscreen","icon-btn",\'aria-label="Toggle fullscreen" title="Fullscreen"\')');
 // A complete desktop reader menu: existing fit/direction/spacing settings,
 // plus jump to page, reading language, mode and edition from the same dialog.
 rep("(readerOnly?'<div class=\"grid grid-cols-2 gap-4\">", "(readerOnly?desktopReaderMenu(r)+'<div class=\"grid grid-cols-2 gap-4\">");
 rep('if($("#theme"))$("#theme").onchange=', 'if(readerOnly)bindDesktopReaderMenu();if($("#theme"))$("#theme").onchange=');
 rep('+btn("download","Install app","install","btn")','');
 // Replace the catalogue result block without touching source browsing/search form.
 const start=html.indexOf("d?'<div class=\"mb-3 text-xs text-muted\">'+d.total+' catalogue results");
 // Match the block using known delimiters rather than hand-rewriting the column.
 if(start<0)throw Error("Catalogue result block missing");
 const pager=html.indexOf('<div class="mt-5 flex justify-center gap-2">\'+btn("arrow","Previous","catalog-prev"',start);
 if(pager<0)throw Error("Catalogue pager missing");
 rep(html.slice(start,pager),"d?desktopCatalogResults(d)+'");
 rep('function bindOnline(){','function bindOnline(){if($("#desktop-catalog-layout"))$("#desktop-catalog-layout").onchange=e=>{settings.catalogLayout=e.target.value;saveSettings();onlineView()};if($("#desktop-catalog-language"))$("#desktop-catalog-language").onchange=e=>{settings.catalogLanguage=e.target.value;saveSettings();onlineView()};');
 // Add the desktop bookmark renderer, keeping history and most-read unchanged.
 const from=html.indexOf(' if(tab==="bookmarks"){\n  let ss=bookmarks.series');
 const to=html.indexOf(' }else{\n  let rows=chapterList.filter',from);
 if(from<0||to<0)throw Error('Bookmark block missing');
 rep(html.slice(from,to),' if(tab==="bookmarks"){\n  body=desktopBookmarkBody();\n');
 rep(' populateCovers();\n}\nfunction recentSitesView',' populateCovers();bindDesktopBookmarks();\n}\nfunction recentSitesView');
};
