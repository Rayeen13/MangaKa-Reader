// Local-first classification and daily reader activity. No remote analysis or telemetry.
const mkDashFormats={manga:"Manga",webtoon:"Webtoon",manhwa:"Manhwa",manhua:"Manhua",comic:"Comics",other:"Other"};
const mkDashStatuses={completed:"Completed",ongoing:"Ongoing",halted:"Halted",dropped:"Dropped",unknown:"Unknown"};
const mkGenreAliases={"sci fi":"Science Fiction","sci-fi":"Science Fiction","scifi":"Science Fiction","science fiction":"Science Fiction","slice of life":"Slice of Life","martial arts":"Martial Arts","action adventure":"Action,Adventure","action-adventure":"Action,Adventure","action and adventure":"Action,Adventure","super hero":"Superhero","psychological":"Psychological"};
function mkGenres(raw){
 const values=Array.isArray(raw)?raw:[raw],out=new Map();
 for(const x of values){
  const label=typeof x==="string"?x:x?.attributes?.name?.en||x?.name?.en||x?.name||x?.label;
  if(typeof label!=="string")continue;
  for(const part of label.split(/[,;|/&]+/)){
   const clean=part.trim().replace(/\s+/g," ");if(!clean||clean.length>64||!/[\p{L}\p{N}]/u.test(clean)||/[<>\r\n]/.test(clean))continue;
   const alias=mkGenreAliases[clean.toLowerCase()]||clean.replace(/\b\p{L}/gu,c=>c.toUpperCase());
   for(const v of alias.split(",")){const k=v.toLowerCase();if(!out.has(k)&&out.size<32)out.set(k,v)}
  }
 }
 return [...out.values()];
}
function mkPublicationStatus(raw){
 const s=String(raw||"").trim().toLowerCase().replace(/[_-]+/g," ");
 if(["completed","complete","finished","ended"].includes(s))return "completed";
 if(["ongoing","publishing","serializing","in progress"].includes(s))return "ongoing";
 if(["halted","hiatus","on hiatus","paused","suspended"].includes(s))return "halted";
 if(["dropped","cancelled","canceled","discontinued","abandoned"].includes(s))return "dropped";
 return "unknown";
}
function mkSourceMetadata(...sources){
 const genres=mkGenres(sources.flatMap(s=>[...([s?.genres,s?.categories,s?.tags].flat().filter(Boolean))]));
 const publicationStatus=sources.map(s=>mkPublicationStatus(s?.publicationStatus||s?.status)).find(s=>s!=="unknown")||"unknown";
 return {genres,publicationStatus};
}
function mkSourceFormat(s){const raw=String(s?.type||s?.format||s?.contentType||"").toLowerCase().trim();return Object.hasOwn(mkDashFormats,raw)?raw:null}
function mkDashFormat(s){return Object.hasOwn(mkDashFormats,s.type)?s.type:"other"}
function mkReadProgress(s,chapters){const cc=chapters.filter(c=>c.seriesId===s.id);return cc.length&&cc.every(c=>c.finished||c.completedOnce)?"read":cc.some(c=>c.finished||c.completedOnce||c.lastRead||c.progress>0)?"reading":"unread"}
const mkProgressLabels={all:"Total comics",read:"Read",reading:"Reading",unread:"Not started"};
function mkDashFilter(s,f,chapters=[]){
 if(!f)return true;
 if(f.kind==="progress")return f.value==="all"||mkReadProgress(s,chapters)===f.value;
 if(f.kind==="format")return mkDashFormat(s)===f.value;
 if(f.kind==="status")return mkPublicationStatus(s.publicationStatus||s.status)===f.value;
 if(f.kind==="genre"){const tags=mkGenres(s.genres);return f.value===""?tags.length===0:tags.some(x=>x.toLowerCase()===f.value.toLowerCase())&&(!f.exact||tags.length===1)}
 return true;
}
function mkDashSummary(items){
 const formats=Object.fromEntries(Object.keys(mkDashFormats).map(x=>[x,0])),statuses=Object.fromEntries(Object.keys(mkDashStatuses).map(x=>[x,0])),genres=new Map();let uncategorized=0;
 for(const s of items){formats[mkDashFormat(s)]++;statuses[mkPublicationStatus(s.publicationStatus||s.status)]++;const tags=mkGenres(s.genres);if(!tags.length)uncategorized++;for(const tag of tags){const key=tag.toLowerCase(),v=genres.get(key)||{name:tag,count:0,exact:0};v.count++;if(tags.length===1)v.exact++;genres.set(key,v)}}
 return {formats,statuses,genres:[...genres.values()].sort((a,b)=>a.name.localeCompare(b.name)),uncategorized};
}
function mkLocalDay(t=Date.now()){const d=new Date(t);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function mkStatDays(now=Date.now(),n=7){const d=new Date(now);d.setHours(12,0,0,0);return Array.from({length:n},(_,i)=>{const x=new Date(d);x.setDate(x.getDate()-n+1+i);return mkLocalDay(x)})}
function mkStatNormalize(raw,now=Date.now()){
 const days={},cutoff=mkStatDays(now,365)[0];if(!raw||typeof raw!=="object")return days;
 for(const [day,v] of Object.entries(raw)){if(!/^\d{4}-\d{2}-\d{2}$/.test(day)||day<cutoff||day>mkLocalDay(now)||!v||typeof v!=="object")continue;days[day]={seconds:Math.max(0,Math.min(86400,Math.floor(Number(v.seconds)||0))),completed:Array.isArray(v.completed)?[...new Set(v.completed.filter(x=>typeof x==="string"&&x.length<=128))].slice(0,500):[]}}
 return days;
}
if(typeof module==="object"&&module.exports)module.exports={mkSourceFormat,mkGenres,mkPublicationStatus,mkSourceMetadata,mkDashFilter,mkReadProgress,mkDashSummary,mkLocalDay,mkStatDays,mkStatNormalize};

// MangaKa adapter. Safe source metadata only; existing local/saved entries are never backfilled.
let mkLibraryFilter=null,mkDashRange=7,mkDashScope="local";
function mkDashItems(){return mkDashScope==="saved"&&typeof desktopSavedView==="function"?savedSources:seriesList}
function mkDashScopeControl(){return typeof desktopSavedView!=="function"?"":'<div class="rui-segment" aria-label="Dashboard collection"><button data-action="dash-scope" data-value="local" aria-pressed="'+(mkDashScope==="local")+'">Local library</button><button data-action="dash-scope" data-value="saved" aria-pressed="'+(mkDashScope==="saved")+'">Saved online ('+savedSources.length+')</button></div>'}
function mkNewSourceMetadata(listing,...hints){
 const catalog=typeof catalogData!=="undefined"?catalogData?.items?.find(x=>x.url===listing?.url):null;
 const saved=typeof savedSources!=="undefined"?savedSources.find(x=>x.url===listing?.url):null;
 const type=[saved,listing,catalog,...hints].map(mkSourceFormat).find(Boolean);return {...mkSourceMetadata(saved,listing,catalog,...hints),...(type?{type}:{})};
}
function mkDashFilterTitle(f){return !f?"Library":f.kind==="progress"?mkProgressLabels[f.value]:f.kind==="format"?mkDashFormats[f.value]||"Other":f.kind==="status"?mkDashStatuses[f.value]||"Unknown":f.value||"Uncategorized"}
function mkDashTile(label,n,kind,value,ico){
 return '<button class="rui-card card mk-dash-tile" data-action="dash-filter" data-kind="'+esc(kind)+'" data-value="'+esc(value)+'">'+icon(ico||"book")+'<strong>'+n+'</strong><span>'+esc(label)+'</span></button>';
}
function mkDashEnter(kind){
 if(typeof desktopNavEnter==="function")desktopNavEnter({key:kind+(kind==="saved-filter"?":"+JSON.stringify(mkLibraryFilter):""),kind,scope:mkDashScope,filter:mkLibraryFilter&&{...mkLibraryFilter}});
 if(reader)flushProgress();disconnectReader();reader=null;currentSeries=null;clearReaderUrls();clearCoverUrls();closeEmbedded();workspaceMode="offline";libraryTab=kind;app.ondrop=null;app.ondragover=null;app.ondragleave=null;mkWorkspaceScrollTo(0);
}
function mkDashboard(){
 mkDashEnter("dashboard");document.title="MangaKa — Dashboard";mkLibraryFilter=null;
 const items=mkDashItems(),m=mkDashSummary(items),progress={all:seriesList.length,read:0,reading:0,unread:0};for(const s of seriesList)progress[mkReadProgress(s,chapterList)]++;
 app.innerHTML=header()+'<main class="mk-dash-main"><div class="mk-dash-heading"><div><h1>Dashboard</h1><p>'+(mkDashScope==="saved"?items.length+" saved online series":seriesList.length+" series · "+chapterList.length+" chapters in your local library")+'</p></div>'+mkDashScopeControl()+'</div>'+(mkDashScope==="local"?'<section><h2>Reading progress</h2><div class="mk-dash-tiles mk-dash-progress">'+Object.entries(mkProgressLabels).map(([k,v])=>mkDashTile(v,progress[k],"progress",k,k==="read"?"check":"book")).join("")+'</div><p class="mk-progress-note">Read means all downloaded chapters are finished, not necessarily the entire published series.</p></section>':"")+'<section><h2>Formats</h2><div class="mk-dash-tiles">'+Object.entries(mkDashFormats).map(([k,v])=>mkDashTile(v,m.formats[k],"format",k,"book")).join("")+'</div></section><section><h2>Categories &amp; publication status</h2><div class="mk-dash-tiles"><button class="rui-card card mk-dash-tile" data-action="dash-categories">'+icon("grid")+'<strong>'+m.genres.length+'</strong><span>Categories</span></button>'+Object.entries(mkDashStatuses).map(([k,v])=>mkDashTile(v,m.statuses[k],"status",k,k==="completed"?"check":"clock")).join("")+'</div></section><section class="rui-card card mk-dash-activity"><div class="mk-dash-heading"><div><h2>Daily reading activity</h2><p>Completed chapters and active reading time on this device.</p></div><div class="rui-segment" aria-label="Activity range"><button data-action="dash-range" data-value="7" aria-pressed="'+(mkDashRange===7)+'">7 days</button><button data-action="dash-range" data-value="30" aria-pressed="'+(mkDashRange===30)+'">30 days</button></div></div><div id="mk-stats-graph">'+mkStatsGraph()+'</div></section></main>';
}
function mkCategories(){
 mkDashEnter("categories");document.title="MangaKa — Categories";mkLibraryFilter=null;const m=mkDashSummary(mkDashItems());
 app.innerHTML=header()+'<main class="mk-dash-main">'+btn("arrow","Dashboard","dashboard","btn btn-quiet")+'<div class="mk-dash-heading"><div><h1>Categories</h1><p>Each series can appear in multiple categories.</p></div>'+mkDashScopeControl()+'</div><div class="mk-category-grid">'+m.genres.map(g=>'<button class="rui-card card mk-category-item" data-action="dash-filter" data-kind="genre" data-value="'+esc(g.name)+'"><div><strong>'+esc(g.name)+'</strong><small>'+g.exact+' only this category</small></div><span>'+g.count+' '+(g.count===1?"comic":"comics")+'</span>'+icon("right")+'</button>').join("")+'<button class="rui-card card mk-category-item" data-action="dash-filter" data-kind="genre" data-value=""><div><strong>Uncategorized</strong><small>No assigned genres</small></div><span>'+m.uncategorized+' comics</span>'+icon("right")+'</button></div></main>';
}
function mkDashSelect(el){const k=el.dataset.kind,v=el.dataset.value||"";if(!["format","status","genre","progress"].includes(k))return;mkLibraryFilter={kind:k,value:v,exact:false};if(mkDashScope==="saved")mkDashSavedResults();else{settings.search="";settings.lang="all";libraryView()}}
function mkDashFilterBar(){
 const f=mkLibraryFilter;if(!f)return "";
 return '<div class="mk-dash-filter">'+btn("arrow",f.kind==="genre"?"Categories":"Dashboard",f.kind==="genre"?"dash-categories":"dashboard","btn btn-quiet")+'<strong>'+esc(mkDashFilterTitle(f))+'</strong>'+(f.kind==="genre"&&f.value?'<label class="rui-switch">Only this genre<input id="mk-dash-exact" type="checkbox" '+(f.exact?"checked":"")+'></label>':"")+btn("close","Clear filter","dash-clear","btn")+'</div>';
}
function mkDashBindFilter(){const e=$("#mk-dash-exact");if(e)e.onchange=()=>{mkLibraryFilter.exact=e.checked;if(mkDashScope==="saved")mkDashSavedResults();else libraryView()}}
function mkDashSavedResults(){
 if(typeof desktopSavedView!=="function")return mkDashboard();
 const filter=mkLibraryFilter&&{...mkLibraryFilter};mkDashEnter("saved-filter");mkLibraryFilter=filter;
 const items=savedSources.filter(s=>mkDashFilter(s,filter));
 app.innerHTML=header()+'<main class="mk-dash-main">'+mkDashFilterBar()+'<div class="mk-dash-heading"><div><h1>'+esc(mkDashFilterTitle(filter))+'</h1><p>'+items.length+' saved online series</p></div></div>'+desktopSavedView(items,false)+'</main>';mkDashBindFilter();
}
function mkDashEdit(s){return '<div><label class="label" for="mk-edit-genres">Categories (comma separated)</label><input class="field" id="mk-edit-genres" value="'+esc(mkGenres(s.genres).join(", "))+'" placeholder="Action, Adventure"></div><div><label class="label" for="mk-edit-publication">Publication status</label><select class="field" id="mk-edit-publication">'+Object.entries(mkDashStatuses).map(([k,v])=>option(k,v,mkPublicationStatus(s.publicationStatus||s.status))).join("")+'</select></div>'}
function mkDashSeriesMetadata(s){const tags=mkGenres(s.genres),status=mkPublicationStatus(s.publicationStatus||s.status);return '<div class="mk-dash-series-meta">'+(status!=="unknown"?'<span class="rui-status">'+esc(mkDashStatuses[status])+'</span>':"")+tags.map(tag=>'<span class="mk-dash-genre">'+esc(tag)+'</span>').join("")+'</div>'}
function mkDashApplyEdit(s){s.genres=mkGenres($("#mk-edit-genres").value);s.publicationStatus=$("#mk-edit-publication").value}

const mkStatsKey="mangaka-daily-activity";
let mkStatsData=null,mkStatsSession=null,mkStatsLast=0,mkStatsActivity=0,mkStatsTimer=null;
function mkStatsLoad(){if(!mkStatsData){try{mkStatsData=mkStatNormalize(JSON.parse(safeLS.get(mkStatsKey)||"{}"))}catch{mkStatsData={}}}return mkStatsData}
function mkStatsSave(){mkStatsData=mkStatNormalize(mkStatsLoad());safeLS.set(mkStatsKey,JSON.stringify(mkStatsData))}
function mkStatsDay(now){const d=mkLocalDay(now),data=mkStatsLoad();return data[d]||(data[d]={seconds:0,completed:[]})}
function mkStatsEnabled(){return settings.readingStatistics===true}
function mkStatsCanRead(){return mkStatsEnabled()&&reader&&document.visibilityState==="visible"&&document.hasFocus()&&!dialog.open&&!!document.querySelector(".reader-shell")}
function mkStatsIdentity(){const input=JSON.stringify([reader.s.sourceUrl||reader.online?.listing?.url||reader.s.id,reader.chapter.key||reader.chapter.id,reader.chapter.language]);let a=2166136261,b=5381;for(let i=0;i<input.length;i++){a=Math.imul(a^input.charCodeAt(i),16777619);b=Math.imul(b^input.charCodeAt(i),2246822519)}return (a>>>0).toString(16).padStart(8,"0")+(b>>>0).toString(16).padStart(8,"0")}
function mkStatsTick(now=Date.now()){
 if(!mkStatsEnabled()){mkStatsLast=0;return}
 // Only count previously visible, focused, active reader seconds. Clamp sleep/background gaps.
 if(mkStatsCanRead()&&mkStatsSession&&mkStatsLast&&now-mkStatsActivity<=120000){const sec=Math.floor(Math.min(15000,Math.max(0,now-mkStatsLast))/1000);if(sec){mkStatsDay(now).seconds+=sec;mkStatsSession.seconds+=sec;if(readCount()<=spreadLength()&&mkStatsSession.seconds>=10&&!mkStatsDay(now).completed.includes(mkStatsSession.key)&&mkStatsDay(now).completed.length<500)mkStatsDay(now).completed.push(mkStatsSession.key);mkStatsSave()}}
 mkStatsLast=now;
}
function mkStatsObserve(){
 if(!mkStatsEnabled()||!reader)return;
 const key=mkStatsIdentity(),end=reader.page+spreadLength()>=readCount(),now=Date.now();
 if(!mkStatsSession||mkStatsSession.key!==key){mkStatsSession={key,end,seconds:0,seenStart:!end};mkStatsActivity=now;mkStatsLast=now}
 else {mkStatsSession.seenStart||=!end;if(end&&!mkStatsSession.end&&mkStatsSession.seenStart&&mkStatsCanRead()){const day=mkStatsDay(now);if(!day.completed.includes(key)&&day.completed.length<500){day.completed.push(key);mkStatsSave()}}mkStatsSession.end=end}
 if(!mkStatsTimer)mkStatsTimer=setInterval(()=>{mkStatsTick();if(!reader||!document.querySelector(".reader-shell"))mkStatsStop()},10000);
}
function mkStatsStop(){mkStatsTick();clearInterval(mkStatsTimer);mkStatsTimer=null;mkStatsSession=null;mkStatsLast=0}
function mkStatsActivityEvent(e){if(e.isTrusted&&mkStatsCanRead()){const now=Date.now();if(now-mkStatsActivity>120000)mkStatsLast=now;mkStatsActivity=now}}
if(typeof document!=="undefined"){
for(const e of ["pointerdown","keydown","wheel","touchstart","scroll"])document.addEventListener(e,mkStatsActivityEvent,{passive:true,capture:true});
window.addEventListener("pagehide",mkStatsStop);
document.addEventListener("visibilitychange",()=>{mkStatsLast=Date.now();if(document.visibilityState==="visible")mkStatsActivity=Date.now()});
window.addEventListener("blur",()=>{mkStatsLast=0});
window.addEventListener("focus",()=>{mkStatsLast=Date.now();mkStatsActivity=Date.now()});
}
function mkStatsGraph(){
 if(!mkStatsEnabled())return '<div class="mk-dash-empty"><p>Reading statistics are off. Enable them to collect daily activity locally.</p>'+btn("settings","Enable in settings","settings","btn")+'</div>';
 const days=mkStatDays(Date.now(),mkDashRange),data=mkStatsLoad(),rows=days.map(d=>({d,chapters:data[d]?.completed?.length||0,seconds:data[d]?.seconds||0})),maxC=Math.max(1,...rows.map(r=>r.chapters)),maxT=Math.max(60,...rows.map(r=>r.seconds));
 const chart=(key,max,label,format)=>'<div class="mk-chart"><h3>'+label+'</h3><div class="mk-chart-bars">'+rows.map(r=>'<div class="mk-chart-col" title="'+esc(r.d+": "+format(r[key]))+'"><div class="mk-chart-track"><i style="height:'+Math.round(r[key]/max*100)+'%"></i></div><span>'+esc(r.d.slice(5))+'</span><small>'+esc(format(r[key]))+'</small></div>').join("")+'</div></div>';
 const elapsed=s=>s<60?s+"s":s<3600?Math.floor(s/60)+"m":Math.floor(s/3600)+"h "+Math.floor(s%3600/60)+"m";
 return '<div class="mk-dash-metrics"><div><strong>'+rows.reduce((n,r)=>n+r.chapters,0)+'</strong><span>Chapters completed</span></div><div><strong>'+elapsed(rows.reduce((n,r)=>n+r.seconds,0))+'</strong><span>Active reading</span></div></div>'+chart("chapters",maxC,"Chapters per day",n=>String(n))+chart("seconds",maxT,"Reading time per day",elapsed);
}
function mkStatsPicker(){return '<fieldset class="mk-stats-settings"><legend class="label">Privacy &amp; reading statistics</legend><label class="rui-switch">Collect daily reading statistics<input id="mk-stats-enabled" type="checkbox" '+(mkStatsEnabled()?"checked":"")+'></label><p class="text-xs text-muted">Optional. Stored on this device for up to 365 days; no uploads. Turning off stops new statistics. Normal reading progress still works.</p>'+btn("trash","Clear reading statistics","stats-clear","btn")+'</fieldset>'}
function mkStatsRefreshGraph(){const graph=$("#mk-stats-graph");if(graph)graph.innerHTML=mkStatsGraph()}
function mkStatsBind(){const box=$("#mk-stats-enabled");if(box)box.onchange=()=>{if(!box.checked)mkStatsStop();settings.readingStatistics=box.checked;saveSettings();if(box.checked&&reader)mkStatsObserve();mkStatsRefreshGraph()}}
function mkStatsClear(){if(!confirm("Clear all daily reading statistics? Your library and reading progress will not be changed."))return;mkStatsData={};mkStatsSession=null;mkStatsLast=0;safeLS.set(mkStatsKey,"{}");if(typeof $==="function")mkStatsRefreshGraph();say("Daily reading statistics cleared.")}
