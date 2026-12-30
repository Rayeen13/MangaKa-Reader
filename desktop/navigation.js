// Screen history is independent of rendering, browser history and reader pages.
function createNavigationStack(limit=80){
 let current=null,stack=[];
 return {
  enter(route,scroll=0){
   if(current&&current.key===route.key){current={...current,...route};return false}
   if(current){stack.push({...current,scroll});if(stack.length>limit)stack.shift()}
   current={...route,scroll:0};return true;
  },
  update(route){if(current)current={...current,...route}},
  pop(){if(!stack.length)return null;current=stack.pop();return {...current}},
  canBack(){return stack.length>0},
  current(){return current&&{...current}}
 };
}
const desktopNavigation=createNavigationStack();
let desktopNavRestoring=false;
function desktopNavEnter(route){
 if(route.kind!=="reader"&&typeof desktopTransientPages!=="undefined")desktopTransientPages.clear();
 if(desktopNavRestoring){desktopNavigation.update(route);return}
 if(desktopNavigation.current()?.kind==="reader"&&reader)desktopNavigation.update({id:reader.chapter.id,opts:{mode:reader.mode,dir:reader.dir,edition:reader.edition,page:reader.page}});
 if(desktopNavigation.enter(route,mkWorkspaceScrollTop()))mkWorkspaceScrollTo(0);
}
function desktopNavOnline(){
 desktopNavEnter({key:"online:"+onlineTab+(onlineTab==="series"?":"+onlineURL:""),kind:"online",tab:onlineTab,
  catalogData,catalogPage,catalogQuery,desktopSearchScope,sourcePage,sourceQuery,sourceScope,onlineListing,onlineURL,selectedLanguage,selectedGroup,selectedType,onlineError});
}
function desktopBackButton(){
 return btn("arrow","Back","desktop-back","btn btn-quiet",'aria-label="Go back one screen" title="Go back (Backspace or Alt+Left)" '+(desktopNavigation.canBack()?"":"disabled"));
}
function desktopBack(){
 if(dialog.open){if(!$("#import-submit")?.disabled){if(typeof mkDialogHistory!=="undefined"&&mkDialogHistory.length)mkDialogBack();else closeDialog()}return true}
 if(onlineBusy){say("Wait for the current operation to finish.");return true}
 const target=desktopNavigation.pop();if(!target)return false;
 desktopNavRestoring=true;
 try{
  if(target.kind==="browser"){
   if(reader)flushProgress();disconnectReader();reader=null;currentSeries=null;clearReaderUrls();clearCoverUrls();
   onlineTab=target.tab;
   const canResume=desktopBrowserPaused&&embeddedURL===target.url;
   browseSite(target.url,canResume,desktopTabs.find(t=>t.id===target.tabId)?.id||desktopTabs.find(t=>t.url===target.url)?.id||null);
  }else if(target.kind==="online"){
   if(reader)flushProgress();disconnectReader();reader=null;currentSeries=null;clearReaderUrls();clearCoverUrls();
   if(embedOpen)closeEmbedded();
   workspaceMode="online";onlineTab=target.tab;onlineListing=target.onlineListing;onlineURL=target.onlineURL;
   catalogData=target.catalogData;catalogPage=target.catalogPage;catalogQuery=target.catalogQuery;desktopSearchScope=target.desktopSearchScope??"mangadex.org";sourcePage=target.sourcePage;sourceQuery=target.sourceQuery;sourceScope=target.sourceScope;
   selectedLanguage=target.selectedLanguage;selectedGroup=target.selectedGroup;selectedType=target.selectedType;onlineError=target.onlineError||"";onlineStage="";
   onlineView();
  }else if(target.kind==="series")seriesView(target.id,target.lang);
  else if(target.kind==="activity")activityView(target.tab);
  else if(target.kind==="reader")openReader(target.id,target.opts);
  else if(target.kind==="dashboard"){mkDashScope=target.scope||"local";mkDashboard()}
  else if(target.kind==="categories"){mkDashScope=target.scope||"local";mkCategories()}
  else if(target.kind==="saved-filter"){mkDashScope="saved";mkLibraryFilter=target.filter;mkDashSavedResults()}
  else if(target.kind==="filtered-library"){mkDashScope="local";mkLibraryFilter=target.filter;libraryView()}
  else {mkDashScope="local";mkLibraryFilter=null;libraryView()}
 }finally{desktopNavRestoring=false}
 requestAnimationFrame(()=>mkWorkspaceScrollTo(target.scroll||0));return true;
}
// Only explicitly paired themes are toggled; never replace a custom
// palette with an unrelated color scheme.
const desktopThemePairs=Object.fromEntries([
 ["dark","light"],["onyx","onyx-light"],["midnight","midnight-light"],["jade","jade-light"],["burgundy","burgundy-light"],["lavender","lavender-light"],["mocha","mocha-light"],["ocean","ocean-light"],["sepia","sepia-dark"],["sakura","sakura-dark"],["nord","nord-dark"],["liquid-glass","liquid-glass-light"]
].flatMap(([a,b])=>[[a,b],[b,a]]));
function desktopToggleTheme(){
 const next=desktopThemePairs[settings.theme];
 if(!next){const opposite=getComputedStyle(document.documentElement).colorScheme==="light"?"dark":"light";say("Current theme doesn’t have a "+opposite+" variation.");return false}
 settings.theme=next;saveSettings();return true;
}
// Desktop reader shortcuts share the same logical actions as the existing
// arrow / Home / End controls. Keep form fields and native dropdowns usable.
function desktopReaderKey(e){
 if(!reader||dialog.open||e.ctrlKey||e.metaKey||e.altKey)return false;
 if(e.key===" "||e.key==="Spacebar"){
  // Preserve Space activation for keyboard-focused buttons.
  if(document.activeElement?.matches?.('button:focus-visible,[role="button"]:focus-visible'))return false;
  window.scrollBy({top:(e.shiftKey?-1:1)*Math.max(40,window.innerHeight*.9),behavior:"auto"});return true;
 }
 if(e.shiftKey)return false;
 const key=e.key.toLowerCase(),long=["scroll","webtoon"].includes(reader.mode);
 if(key==="escape"){
  if(e.repeat)return true;
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  desktopBack();return true;
 }
 if(key==="j"||key==="l"){const delta=key==="j"?-1:1;if(!e.repeat&&desktopHasChapter(delta))switchChapter(delta);return true}
 if(key==="t"||key==="b"){goPage(key==="t"?0:readCount()-1);return true}
 if(!["w","a","s","d"].includes(key))return false;
 if(long&&(key==="s"||key==="d"))return false;
 if(key==="a"||key==="d"){stepPage((reader.dir==="rtl"?key==="a":key==="d")?1:-1)}
 else window.scrollBy({top:key==="w"?-40:40,behavior:"auto"});
 return true;
}
window.addEventListener("keydown",e=>{
 if(e.defaultPrevented||e.isComposing||e.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))return;
 if(!dialog.open&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&e.key.toLowerCase()==="u"){if(!e.repeat)desktopToggleTheme();e.preventDefault();e.stopImmediatePropagation();return}
 if(desktopReaderKey(e)){e.preventDefault();e.stopImmediatePropagation();return}
 if(e.repeat)return;
 if(e.key==="Backspace"||(e.altKey&&e.key==="ArrowLeft")||e.key==="BrowserBack"){
  e.preventDefault();e.stopImmediatePropagation();desktopBack();
 }
},true);
