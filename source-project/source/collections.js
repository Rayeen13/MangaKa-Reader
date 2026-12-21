// Local activity and bookmark model. Stable IDs point to the shared library.
let libraryTab="library";
function readLocal(key,fallback){try{return JSON.parse(safeLS.get(key)||JSON.stringify(fallback))}catch{return fallback}}
let bookmarks=readLocal("mangaka-bookmarks",{series:[],pages:[]}), readings=readLocal("mangaka-readings",{}),siteVisits=readLocal("mangaka-site-visits",[]);
if(!Array.isArray(bookmarks.series)||!Array.isArray(bookmarks.pages))bookmarks={series:[],pages:[]};
function persistBookmarks(){safeLS.set("mangaka-bookmarks",JSON.stringify(bookmarks))}
function noteRead(c){let r=readings[c.id]||{count:0};readings[c.id]={count:r.count+1,last:Date.now()};safeLS.set("mangaka-readings",JSON.stringify(readings))}
function noteSite(url){let domain=sourceDomain(url);if(!domain)return;let prev=siteVisits.find(x=>x.domain===domain);siteVisits=[{domain,url,when:Date.now(),count:(prev?.count||0)+1},...siteVisits.filter(x=>x.domain!==domain)].slice(0,100);safeLS.set("mangaka-site-visits",JSON.stringify(siteVisits))}
function bookmarkToggleSeries(s){const id=s.id;bookmarks.series=bookmarks.series.includes(id)?bookmarks.series.filter(x=>x!==id):[id,...bookmarks.series];persistBookmarks();say(bookmarks.series.includes(id)?"Series bookmarked":"Bookmark removed");seriesView(id)}
function readerBookmark(){if(!reader)return;const {chapter,edition,page}=reader;let p=bookmarks.pages.find(p=>p.id===chapter.id&&p.edition===edition&&p.page===page);if(p){bookmarks.pages=bookmarks.pages.filter(x=>x!==p);say("Page bookmark removed")}else{bookmarks.pages.unshift({id:chapter.id,edition,page,saved:Date.now()});say("Page bookmarked")}persistBookmarks()}
function activityView(tab){
 if(reader)flushProgress();disconnectReader();reader=null;currentSeries=null;clearReaderUrls();clearCoverUrls();closeEmbedded();workspaceMode="offline";libraryTab=tab;app.ondrop=null;app.ondragover=null;app.ondragleave=null;
 let body="",title=tab==="bookmarks"?"Bookmarks":tab==="history"?"Recently read":"Most read";
 if(tab==="bookmarks"){
  let ss=bookmarks.series.map(id=>seriesList.find(x=>x.id===id)).filter(Boolean);
  let ps=bookmarks.pages.map(p=>({...p,c:chapterList.find(c=>c.id===p.id)})).filter(p=>p.c);
  body='<h2 class="mb-3 text-lg font-semibold">Series</h2><div class="grid gap-3 sm:grid-cols-2">'+ss.map(s=>'<button class="activity-card" data-series="'+esc(s.id)+'"><div class="w-12 shrink-0">'+cardCover(s)+'</div><span class="min-w-0"><strong class="block truncate">'+esc(s.title)+'</strong><small class="text-muted">'+seriesChapters(s.id).length+' chapters</small></span></button>').join("")+'</div>'+(!ss.length?'<p class="mb-6 text-sm text-muted">Bookmark a series from its detail page.</p>':'')+'<h2 class="mb-3 mt-7 text-lg font-semibold">Saved pages</h2><div class="space-y-2">'+ps.map(p=>{let s=seriesList.find(x=>x.id===p.c.seriesId);return '<div class="activity-card"><button class="min-w-0 flex-1 text-left" data-action="bookmark-open" data-id="'+esc(p.id)+'" data-page="'+p.page+'" data-edition="'+esc(p.edition)+'"><strong>'+esc(s?.title||"Series")+'</strong><p class="text-xs text-muted">'+esc(p.c.label)+' · Page '+(p.page+1)+' · '+esc(langLabel(p.c.language))+'</p></button>'+btn("trash","","bookmark-delete","icon-btn btn-quiet",'aria-label="Remove page bookmark" data-id="'+esc(p.id)+'" data-page="'+p.page+'" data-edition="'+esc(p.edition)+'"')+'</div>'}).join("")+'</div>'+(!ps.length?'<p class="text-sm text-muted">Use the bookmark control while reading to save a page.</p>':'');
 }else{
  let rows=chapterList.filter(c=>c.lastRead||readings[c.id]).map(c=>({c,s:seriesList.find(s=>s.id===c.seriesId),count:readings[c.id]?.count||1,last:Math.max(c.lastRead||0,readings[c.id]?.last||0)})).filter(x=>x.s);
  if(tab==="most"){let map=new Map;for(let r of rows){let old=map.get(r.s.id);if(old){old.count+=r.count;if(r.last>old.last){old.last=r.last;old.c=r.c}}else map.set(r.s.id,{...r})}rows=[...map.values()].sort((a,b)=>b.count-a.count||b.last-a.last)}
  else rows.sort((a,b)=>b.last-a.last);
  body=rows.length?'<div class="space-y-3">'+rows.map(r=>'<button class="activity-card w-full" data-read="'+esc(r.c.id)+'"><div class="w-12 shrink-0">'+cardCover(r.s)+'</div><span class="min-w-0 flex-1 text-left"><strong class="block truncate">'+esc(r.s.title)+'</strong><span class="text-xs text-muted">'+esc(r.c.label)+' · Page '+((r.c.progress||0)+1)+' · '+esc(langLabel(r.c.language))+'</span></span><span class="text-xs text-muted">'+(tab==="most"?r.count+" opens":esc(new Date(r.last).toLocaleDateString()))+'</span>'+icon("right")+'</button>').join("")+'</div>':'<p class="empty-state">Your reading activity will appear here.</p>';
 }
 app.innerHTML=header()+'<main class="online-main"><h1 class="mb-2 text-3xl font-semibold tracking-tight">'+title+'</h1><p class="mb-6 text-sm text-muted">'+(tab==="most"?"Ranked by your own chapter opens.":tab==="history"?"Resume any recently opened chapter.":"Your saved series and individual pages.")+'</p>'+body+'</main>';
 populateCovers();
}
function recentSitesView(){return onlineIntro("Recent websites","Continue browsing the sites you opened in MangaKa.")+(siteVisits.length?'<div class="source-grid">'+siteVisits.map(s=>'<button class="source-card" data-source-url="'+esc(s.url)+'"><span class="source-icon">'+esc(s.domain.slice(0,2).toUpperCase())+'</span><span class="min-w-0 flex-1"><strong class="block truncate text-sm">'+esc(s.domain)+'</strong><span class="text-xs text-muted">'+s.count+' visit'+(s.count!==1?"s":"")+' · '+esc(new Date(s.when).toLocaleDateString())+'</span></span>'+icon("right")+'</button>').join("")+'</div>':'<p class="empty-state">No visited websites yet.</p>')}
function collectionAction(a,el){
 switch(a){
 case"bookmarks":activityView("bookmarks");return true;
 case"history":activityView("history");return true;
 case"most-read":activityView("most");return true;
 case"bookmark-series":{let s=seriesList.find(s=>s.id===currentSeries);if(s)bookmarkToggleSeries(s);return true}
 case"bookmark-page":readerBookmark();return true;
 case"bookmark-open":openReader(el.dataset.id,{page:Number(el.dataset.page),edition:el.dataset.edition});return true;
 case"bookmark-delete":bookmarks.pages=bookmarks.pages.filter(p=>!(p.id===el.dataset.id&&p.page===Number(el.dataset.page)&&p.edition===el.dataset.edition));persistBookmarks();activityView("bookmarks");return true;
 default:return false;
 }
}
