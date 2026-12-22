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
 desktopNavigation.enter(route,window.scrollY||0);
}
function desktopNavOnline(){
 desktopNavEnter({key:"online:"+onlineTab+(onlineTab==="series"?":"+onlineURL:""),kind:"online",tab:onlineTab,
  catalogData,catalogPage,catalogQuery,sourcePage,sourceQuery,sourceScope,onlineListing,onlineURL,selectedLanguage,selectedGroup,selectedType,onlineError});
}
function desktopBackButton(){
 return btn("arrow","Back","desktop-back","btn btn-quiet",'aria-label="Go back one screen" title="Go back (Backspace or Alt+Left)" '+(desktopNavigation.canBack()?"":"disabled"));
}
function desktopBack(){
 if(dialog.open){if(!$("#import-submit")?.disabled)closeDialog();return true}
 if(onlineBusy){say("Wait for the current operation to finish.");return true}
 const target=desktopNavigation.pop();if(!target)return false;
 desktopNavRestoring=true;
 try{
  if(target.kind==="browser"){
   if(reader)flushProgress();disconnectReader();reader=null;currentSeries=null;clearReaderUrls();clearCoverUrls();
   onlineTab=target.tab;
   const canResume=desktopBrowserPaused&&embeddedURL===target.url;
   browseSite(target.url,canResume);
  }else if(target.kind==="online"){
   if(reader)flushProgress();disconnectReader();reader=null;currentSeries=null;clearReaderUrls();clearCoverUrls();
   if(embedOpen)closeEmbedded();
   workspaceMode="online";onlineTab=target.tab;onlineListing=target.onlineListing;onlineURL=target.onlineURL;
   catalogData=target.catalogData;catalogPage=target.catalogPage;catalogQuery=target.catalogQuery;sourcePage=target.sourcePage;sourceQuery=target.sourceQuery;sourceScope=target.sourceScope;
   selectedLanguage=target.selectedLanguage;selectedGroup=target.selectedGroup;selectedType=target.selectedType;onlineError=target.onlineError||"";onlineStage="";
   onlineView();
  }else if(target.kind==="series")seriesView(target.id,target.lang);
  else if(target.kind==="activity")activityView(target.tab);
  else if(target.kind==="reader")openReader(target.id,target.opts);
  else libraryView();
 }finally{desktopNavRestoring=false}
 requestAnimationFrame(()=>window.scrollTo({top:target.scroll||0,behavior:"instant"}));return true;
}
window.addEventListener("keydown",e=>{
 if(e.defaultPrevented||e.isComposing||e.repeat||e.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))return;
 if(e.key==="Backspace"||(e.altKey&&e.key==="ArrowLeft")||e.key==="BrowserBack"){
  e.preventDefault();e.stopImmediatePropagation();desktopBack();
 }
},true);
