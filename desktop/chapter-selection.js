// Desktop chapter selection: visible, downloadable releases only.
let desktopSelectionListing=null;
const desktopSelectionKeys=new Set();

function desktopSelectableChapters(rows=visibleOnlineChapters()){
 return rows.filter(c=>!c.locked&&!c.unnumbered&&!onlineLocalChapter(c));
}
function desktopSyncSelection(rows=visibleOnlineChapters()){
 if(desktopSelectionListing!==onlineListing){
  desktopSelectionListing=onlineListing;
  desktopSelectionKeys.clear();
 }
 const eligible=desktopSelectableChapters(rows),keys=new Set(eligible.map(c=>String(c.key)));
 for(const key of desktopSelectionKeys)if(!keys.has(key))desktopSelectionKeys.delete(key);
 return eligible;
}
function desktopChapterSelectionToolbar(rows){
 const eligible=desktopSyncSelection(rows);
 return '<div class="mk-chapter-selection card mb-3"><label class="mk-chapter-check-label"><input type="checkbox" id="desktop-select-all" class="mk-chapter-checkbox" '+(onlineBusy||!eligible.length?"disabled":"")+'><span>Select all available</span></label><span id="desktop-selection-count" class="text-xs text-muted" role="status" aria-live="polite">'+desktopSelectionKeys.size+' of '+eligible.length+' selected</span>'+btn("download","Download selected","desktop-download-selected","btn btn-primary",onlineBusy||!desktopSelectionKeys.size?"disabled":"")+'</div>';
}
function desktopChapterCheckbox(c,local){
 const label=(c.number===null?"Unnumbered":"Chapter "+c.number)+" · "+langLabel(c.language||"und")+(c.group?" · "+c.group:"");
 return '<input type="checkbox" class="mk-chapter-checkbox" name="mk-chapter-row" value="'+esc(c.key)+'" aria-label="'+esc("Select "+label)+'" '+(desktopSelectionKeys.has(String(c.key))?"checked ":"")+(onlineBusy||local||c.locked||c.unnumbered?"disabled":"")+'>';
}
function desktopBindChapterSelection(){
 const all=$("#desktop-select-all");if(!all)return;
 const boxes=[...app.querySelectorAll('input[name="mk-chapter-row"]')];
 const update=()=>{
  const eligible=desktopSyncSelection(),count=desktopSelectionKeys.size;
  for(const box of boxes)box.checked=desktopSelectionKeys.has(box.value);
  all.checked=eligible.length>0&&count===eligible.length;
  all.indeterminate=count>0&&count<eligible.length;
  all.disabled=onlineBusy||!eligible.length;
  $("#desktop-selection-count").textContent=count+" of "+eligible.length+" selected";
  app.querySelector('[data-action="desktop-download-selected"]').disabled=onlineBusy||!count;
 };
 all.onchange=()=>{
  desktopSelectionKeys.clear();
  if(all.checked)for(const c of desktopSyncSelection())desktopSelectionKeys.add(String(c.key));
  update();
 };
 for(const box of boxes)box.onchange=()=>{
  if(box.checked&&!box.disabled)desktopSelectionKeys.add(box.value);
  else desktopSelectionKeys.delete(box.value);
  update();
 };
 update();
}
async function desktopDownloadSelected(){
 if(onlineBusy)return;
 const rows=desktopSyncSelection().filter(c=>desktopSelectionKeys.has(String(c.key)));
 if(!rows.length){say("Choose at least one available chapter.");return}
 await downloadRows(rows);
}

// The range/volume dialog retains its original controls, plus a master
// checkbox when chapter-wise selection is active.
function desktopBindBatchSelection(){
 const options=$("#batch-options"),all=$("#desktop-batch-all");
 if(!options||!all)return;
 const boxes=[...options.querySelectorAll('input[name="batch-row"]')];
 const update=()=>{
  const count=boxes.filter(box=>box.checked).length;
  all.checked=boxes.length>0&&count===boxes.length;
  all.indeterminate=count>0&&count<boxes.length;
  all.disabled=!boxes.length;
  $("#desktop-batch-count").textContent=count+" selected";
 };
 all.onchange=()=>{for(const box of boxes)box.checked=all.checked;update()};
 for(const box of boxes)box.onchange=update;
 update();
}
