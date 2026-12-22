// Desktop import: use complete archive filenames, never picker selection order.
function desktopShortAlias(name){
 return /^[a-z0-9_]{1,6}~\d{1,6}(?:\.[a-z0-9]{1,3})?$/i.test(base(name))&&stem(name).length<=8;
}
function desktopExplicitChapter(raw){
 // Last explicit marker wins, since the series title itself can contain "Chapter".
 const matches=[...raw.replace(/_/g," ").matchAll(/(?:^|[\s.\-–—(\[])(?:chapter|chap|ch|c|episode|ep)\s*[.\- ]*(\d+(?:\.\d+)?)(?!\d)/gi)];
 return matches.at(-1)||null;
}
function desktopTrailingChapter(raw){
 return raw.match(/(?:\s|[-–—])\s*(\d+(?:\.\d+)?)\s*(?:v\d+)?$/i);
}
function desktopChapterInfo(name,defaultNum=1){
 const raw=stem(name).normalize("NFKC").trim(), s=raw.replace(/_/g," ").replace(/\[[^\]]*\]/g," ").trim();
 const explicit=desktopExplicitChapter(raw);
 const leading=s.match(/^\s*(\d+(?:\.\d+)?)(?=\s|[-–—.:)]|$)/);
 const trailing=desktopTrailingChapter(s);
 const m=explicit||leading||trailing;
 if(m){
   const num=Number(m[1]);
   if(Number.isFinite(num))return {key:"n:"+num,label:"Chapter "+m[1].replace(/^0+(?=\d)/,"")};
 }
 if(!s||/^(images|pages|chapter|manga|comic|webtoon)$/i.test(s))return {key:"n:"+defaultNum,label:"Chapter "+defaultNum};
 return {key:"s:"+raw.toLowerCase(),label:raw||"Chapter "+defaultNum};
}
function desktopSeriesTitleFromName(name){
 if(desktopShortAlias(name))return "";
 const raw=desktopCanonicalTitle(stem(name)).normalize("NFKC").trim(), text=raw.replace(/_/g," ");
 const explicit=desktopExplicitChapter(raw);
 // manga-downloader: "Series 3.1 - Chapter 3.1.cbz". Remove the explicit
 // chapter suffix and the preceding repeated number, but preserve genuine
 // numbers in the series title when they differ from the chapter number.
 const trimEnd=s=>s.replace(/[\s_.\-–—(\[]+$/g,"").trim();
 if(explicit){
  let prefix=trimEnd(text.slice(0,explicit.index));
  const repeated=desktopTrailingChapter(prefix);
  if(repeated&&Number(repeated[1])===Number(explicit[1]))prefix=trimEnd(prefix.slice(0,repeated.index));
  return prefix;
 }
 const withoutTags=text.replace(/\s*\[[^\]]*\]\s*$/g,"").trim();
 if(/^\d+(?:\.\d+)?(?:\s*[-–—.]|\s|$)/.test(withoutTags))return "";
 const trailing=desktopTrailingChapter(withoutTags);
 if(trailing)return trimEnd(withoutTags.slice(0,trailing.index));
 return /^(?:images|pages|chapter|manga|comic|webtoon)$/i.test(withoutTags)?"":withoutTags;
}
function desktopGuessTitle(files){
 if(!files.length||files.some(f=>desktopShortAlias(f.name)))return "";
 // Explicit folder import groupings take precedence over individual chapter names.
 const roots=files.map(f=>f.webkitRelativePath?.split("/").length>1?f.webkitRelativePath.split("/")[0]:"");
 if(roots[0]&&roots.every(root=>root===roots[0])&&!desktopShortAlias(roots[0]))return desktopCanonicalTitle(roots[0]);
 const archiveFiles=files.filter(f=>ARCH.test(f.name));
 const candidates=archiveFiles.map(f=>desktopSeriesTitleFromName(f.name)).filter(Boolean);
 const distinct=new Set(candidates.map(x=>x.toLocaleLowerCase()));
 if(distinct.size===1)return candidates[0];
 // Mixed series stay blank rather than silently guessing an incorrect title.
 if(distinct.size>1)return "";
 const parents=files.map(f=>f.parentName||"");
 if(parents[0]&&parents.every(parent=>parent===parents[0])&&!desktopShortAlias(parents[0]))return desktopCanonicalTitle(parents[0]);
 return files.length===1?desktopSeriesTitleFromName(files[0].name):"";
}
function desktopChapterOrder(a,b){
 const toNumber=c=>{if(typeof c.key==="string"&&c.key.startsWith("n:"))return Number(c.key.slice(2));const inferred=desktopChapterInfo(c.label||c.key||"Unknown");return inferred.key.startsWith("n:")?Number(inferred.key.slice(2)):NaN};
 const x=toNumber(a),y=toNumber(b);
 if(Number.isFinite(x)&&Number.isFinite(y)&&x!==y)return x-y;
 if(Number.isFinite(x)!==Number.isFinite(y))return Number.isFinite(x)?-1:1;
 return sortByName(a.key,b.key)||sortByName(a.label||"",b.label||"")||sortByName(a.language||"",b.language||"")||String(a.id||"").localeCompare(String(b.id||""));
}
function desktopImportFileOrder(a,b){
 const an=a.webkitRelativePath||a.name,bn=b.webkitRelativePath||b.name;
 return desktopChapterOrder(desktopChapterInfo(an),desktopChapterInfo(bn))||sortByName(an,bn)||String(an).localeCompare(String(bn));
}
let nativePicking=false;
async function desktopPickFiles(folder){
 if(nativePicking)return;
 nativePicking=true;
 try{
  const files=await window.MangaKaDesktop.picker.choose(folder);
  if(files===null)return;
  if(files.some(f=>desktopShortAlias(f.name)))throw Error("Windows returned shortened filenames. Choose the containing folder to recover the original chapter names.");
  const previousGuess=guessTitle(dialogFiles),field=$("#import-title");
  const refreshTitle=field&&(!field.value||field.value===previousGuess);
  updateFilePicker(files.sort(desktopImportFileOrder));
  if(refreshTitle&&$("#import-title"))$("#import-title").value=guessTitle(dialogFiles);
 }catch(error){say(error.message||"Could not read the selected folder.",8500)}
 finally{nativePicking=false}
}

// Only explicit edition markers are removed from the title. Ordinary words such
// as "Color of Magic" are not an edition marker.
function desktopEditionMarker(path){
 const parts=String(path||"").replace(/\\/g,"/").split("/");
 for(const part of parts.reverse()){
  const marker=part.match(/\[(color|colou?red|original|b&w|monochrome)\]/i);
  const ed=marker?editionName(marker[1]):editionName(part);
  if(ed)return ed;
 }
 return null;
}
function desktopCanonicalTitle(title){return String(title||"").replace(/\s*\[(?:color|colou?red|original|b&w|monochrome)\]/gi,"").trim()}
function desktopMergePlan(incoming,old,replace){
 const fresh=Object.keys(incoming).filter(ed=>replace||!old?.[ed]);
 return {fresh,keep:fresh.length?Object.keys(old||{}).filter(ed=>!fresh.includes(ed)):[]};
}
let desktopImportEdition=null;
