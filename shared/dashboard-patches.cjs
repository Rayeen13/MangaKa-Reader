module.exports=function dashboardPatches(rep,read,desktop){
 const nav='navItem("book","Library","library",libraryTab==="library"&&!currentSeries)';
 for(const label of ["Continue reading","Resume"]){
  const anchor=nav+'+navItem("play","'+label+'","continue")';
  rep(anchor,'navItem("grid","Dashboard","dashboard",libraryTab==="dashboard")+'+anchor);
 }
 rep('function libraryView(){',read("shared/library-dashboard.js")+'\nfunction libraryView(){');
 if(desktop)rep('desktopNavEnter({key:"library",kind:"library"});','desktopNavEnter({key:mkLibraryFilter?"filter:"+JSON.stringify(mkLibraryFilter):"library",kind:mkLibraryFilter?"filtered-library":"library",filter:mkLibraryFilter&&{...mkLibraryFilter}});');
 rep('let filtered=seriesList.filter(s=>(!settings.search','let filtered=seriesList.filter(s=>mkDashFilter(s,mkLibraryFilter,chapterList)&&(!settings.search');
 rep('attachDrop();populateCovers();','attachDrop();populateCovers();mkDashBindFilter();');
 rep("'<div class=\"mb-5 flex flex-wrap items-center justify-between gap-3\"><h2 class=\"text-lg font-semibold\">Your collection</h2>", "mkDashFilterBar()+'<div class=\"mb-5 flex flex-wrap items-center justify-between gap-3\"><h2 class=\"text-lg font-semibold\">Your collection</h2>");
 rep('case"library":if(reader)flushProgress();','case"dashboard":mkDashboard();break;case"dash-categories":mkCategories();break;case"dash-filter":mkDashSelect(el);break;case"dash-clear":mkLibraryFilter=null;if(mkDashScope==="saved")mkDashboard();else libraryView();break;case"dash-scope":mkDashScope=el.dataset.value==="saved"&&typeof desktopSavedView==="function"?"saved":"local";if(libraryTab==="categories")mkCategories();else mkDashboard();break;case"dash-range":mkDashRange=el.dataset.value==="30"?30:7;mkDashboard();break;case"stats-clear":mkStatsClear();break;case"library":mkDashScope="local";mkLibraryFilter=null;if(reader)flushProgress();');
 rep('function enterOffline(){','function enterOffline(){mkDashScope="local";mkLibraryFilter=null;');
 rep('function flushProgress(){','function flushProgress(){mkStatsStop();');
 rep('c.finished=reader.page>=readCount()-1||reader.page+spreadLength()>=readCount();','if(c.finished)c.completedOnce=true;c.finished=reader.page>=readCount()-1||reader.page+spreadLength()>=readCount();if(c.finished)c.completedOnce=true;');
 rep(' persistProgress();\n}\nfunction disconnectReader',' persistProgress();mkStatsObserve();\n}\nfunction disconnectReader');
 rep('+mkShellPicker())','+mkShellPicker()+mkStatsPicker())');
 rep('mkBindShell();if($("#theme"))','mkBindShell();mkStatsBind();if($("#theme"))');
 rep("presetOptions(s.type)+'</select></div><div class=\"flex justify-between gap-2\">","presetOptions(s.type)+'</select></div>'+mkDashEdit(s)+'<div class=\"flex justify-between gap-2\">");
 rep('s.title=$("#edit-title").value.trim()||s.title;','s.title=$("#edit-title").value.trim()||s.title;mkDashApplyEdit(s);');
 rep("esc(s.title)+'</h1>'+(s.sourceUrl?","esc(s.title)+'</h1>'+mkDashSeriesMetadata(s)+(s.sourceUrl?");
 rep("esc(s?.title||guessTitle(dialogFiles))+'\"></div>'+", "esc(s?.title||guessTitle(dialogFiles))+'\"><div class=\"mt-3\">'+mkDashEdit({})+'</div></div>'+");
 rep('s=matching||{id:uid(),title,type,created:Date.now()};','s=matching||{id:uid(),title,type,created:Date.now()};if(!matching)mkDashApplyEdit(s);');
 if(desktop){
  rep("+'</select><p class=\"mt-1 text-xs text-muted\">Only new chapters in this language are downloaded. Open the chapter list first to discover languages.</p></div><div class=\"text-xs text-muted\">Checks while MangaKa is open.","+'</select><p class=\"mt-1 text-xs text-muted\">Only new chapters in this language are downloaded. Open the chapter list first to discover languages.</p></div>'+mkDashEdit(s)+'<div class=\"text-xs text-muted\">Checks while MangaKa is open.");
  rep('s.autoDownload=$("#mk-auto-download").checked;','mkDashApplyEdit(s);s.autoDownload=$("#mk-auto-download").checked;');
  rep('const previous=savedSources.find(s=>s.url===item.url);','const previous=savedSources.find(s=>s.url===item.url);if(previous){say("Already saved to your online library.");return}');
  rep('saveOnline();if(coverData&&typeof seriesList!=="undefined"){const local=seriesList.find(s=>s.sourceUrl===item.url);if(local&&local.sourceCover!==coverData){local.sourceCover=coverData;await writes([["series",local]]).catch(()=>{})}}say(', 'saveOnline();say(');
  rep('const entry={...savedSources[index],url:item.url,','if(index>=0)return;const entry={...mkNewSourceMetadata(item),type:mkNewSourceMetadata(item).type||"manga",url:item.url,');
  rep('let s=sourceSeries(listing)||{id:uid(),title:listing.title,type,created:Date.now()};','let s=sourceSeries(listing)||{...mkNewSourceMetadata(listing),id:uid(),title:listing.title,type,created:Date.now()};');
  rep('selectedType=desktopSavedEntry(onlineListing.url)?.type||selectedType;', 'selectedType=desktopSavedEntry(onlineListing.url)?.type||mkSourceFormat(onlineListing)||"manga";');
  rep('async function loadOnlineSeries(raw,language="",intent="",coverHint=""){','async function loadOnlineSeries(raw,language="",intent="",coverHint="",metadataHint=null){');
  rep('onlineListing=await api("list",{url,language});onlineListing.cover=','onlineListing=await api("list",{url,language});Object.assign(onlineListing,mkNewSourceMetadata(onlineListing,metadataHint));onlineListing.cover=');
  rep('"mangaka-readings":"readings","mangaka-online-saved"','"mangaka-readings":"readings","mangaka-daily-activity":"daily-activity","mangaka-online-saved"');
  rep('const [b,r,s,p,sites,enabled,custom]=await Promise.all(["bookmarks","readings","saved","preferences","sites","enabled","custom"].map(k=>l.stateGet(k)));','const [b,r,s,p,sites,enabled,custom,daily]=await Promise.all(["bookmarks","readings","saved","preferences","sites","enabled","custom","daily-activity"].map(k=>l.stateGet(k)));if(daily&&typeof daily==="object")mkStatsData=mkStatNormalize(daily);');
 }
};
