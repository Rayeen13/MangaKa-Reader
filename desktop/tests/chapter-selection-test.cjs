// Run after desktop/prepare.cjs. Tests actual generated functions with mock DOM
// controls and a synthetic sequential downloader (no native CLI/network).
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../frontend/index.html'),'utf8');
function block(start,end){
 const from=src.indexOf(start),to=src.indexOf(end,from+start.length);
 assert.ok(from>=0&&to>from,start);return src.slice(from,to);
}
const code=[
 block('let desktopSelectionListing=null;','function libraryView(){'),
 block('function visibleOnlineChapters(){','function sourceSeries('),
 block('async function downloadRows(','function batchDialog(){')
].join('\n');
const run=new Function('assert',`
 let onlineListing=null,selectedLanguage="all",selectedGroup="all",onlineBusy=false,workspaceMode="online",reader=null,batchStop=false,onlineStage="",onlineError="";
 const cached=new Set(),calls=[],controls=new Map(),say=()=>{},closeDialog=()=>{},onlineView=()=>{},navigator={};
 const onlineLocalChapter=c=>cached.has(c.key);
 const cacheOnlineChapter=async row=>{calls.push(row.key);cached.add(row.key);return row};
 const langLabel=x=>x,esc=x=>String(x),btn=(icon,label,action,cls,extra)=>'<button data-action="'+action+'" '+extra+'>'+label+'</button>';
 const $=key=>controls.get(key);
 const app={querySelectorAll:()=>boxes,querySelector:()=>download};
 let boxes=[],download={disabled:true};
 const control=(key,opts={})=>{const obj={checked:false,disabled:false,...opts};controls.set(key,obj);return obj};
 ${code}
 function render(){
  const rows=visibleOnlineChapters(),html=desktopChapterSelectionToolbar(rows);
  assert.match(html,/Select all available/);
  boxes=rows.map(c=>{
   const markup=desktopChapterCheckbox(c,onlineLocalChapter(c));
   assert.match(markup,/type="checkbox"/);
   return {value:String(c.key),checked:markup.includes("checked "),disabled:markup.includes("disabled")};
  });
  const master=control("#desktop-select-all"),count=control("#desktop-selection-count");
  desktopBindChapterSelection();
  return {master,count};
 }
 function check(box,checked){box.checked=checked;box.onchange()}
 const row=key=>boxes.find(b=>b.value===key);
 return (async()=>{
  const small=[
   {key:"en-1",number:1,language:"en",group:"A"},
   {key:"en-2",number:2,language:"en",group:"A"},
   {key:"en-3",number:3,language:"en",group:"B",locked:true},
   {key:"en-4",number:4,language:"en",group:"A"},
   {key:"ja-1",number:1,language:"ja",group:"B"},
   {key:"extra",number:null,language:"en",group:"A",unnumbered:true}
  ];
  cached.add("en-4");onlineListing={chapters:small};
  let {master,count}=render();
  assert.equal(count.textContent,"0 of 3 selected");
  for(const key of ["en-3","en-4","extra"])assert.equal(row(key).disabled,true,key);
  check(row("en-2"),true);assert.equal(count.textContent,"1 of 3 selected");assert.equal(master.indeterminate,true);assert.equal(download.disabled,false);
  check(master,true);assert.equal(count.textContent,"3 of 3 selected");assert.equal(master.checked,true);
  check(master,false);assert.equal(count.textContent,"0 of 3 selected");assert.equal(download.disabled,true);
  selectedLanguage="en";({master,count}=render());check(master,true);
  assert.equal(count.textContent,"2 of 2 selected");
  selectedGroup="B";({master,count}=render());assert.equal(count.textContent,"0 of 0 selected");assert.equal(master.disabled,true);
  selectedLanguage="ja";selectedGroup="all";({master,count}=render());check(row("ja-1"),true);
  await desktopDownloadSelected();assert.deepEqual(calls,["ja-1"]);({master,count}=render());assert.equal(count.textContent,"0 of 0 selected");
  // Chapter-wise modal uses a separate selection, including indeterminate state.
  const modalBoxes=[{checked:false},{checked:false}],modalMaster=control("#desktop-batch-all"),modalCount=control("#desktop-batch-count");
  control("#batch-options",{querySelectorAll:()=>modalBoxes});desktopBindBatchSelection();
  check(modalMaster,true);assert.equal(modalCount.textContent,"2 selected");
  check(modalBoxes[0],false);assert.equal(modalMaster.indeterminate,true);
  check(modalMaster,false);assert.equal(modalCount.textContent,"0 selected");
  // Every explicitly selected release downloads sequentially, beyond 100.
  selectedLanguage="all";onlineListing={chapters:Array.from({length:103},(_,i)=>({key:"large-"+(i+1),number:i+1,language:"en",group:"A"}))};
  ({master,count}=render());assert.equal(count.textContent,"0 of 103 selected");
  check(master,true);assert.equal(count.textContent,"103 of 103 selected");
  await desktopDownloadSelected();assert.deepEqual(calls.slice(1),onlineListing.chapters.map(c=>c.key));assert.equal(onlineBusy,false);
  ({master,count}=render());assert.equal(count.textContent,"0 of 0 selected");
 })();
`);
run(assert).then(()=>console.log('PASS: individual/master selection, cached/locked exclusions, language/group/series reset, modal selection, all 103 releases dispatched sequentially')).catch(e=>{console.error(e);process.exitCode=1});
