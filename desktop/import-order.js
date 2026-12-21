// Desktop import behavior: identify chapters from archive names, not picker order.
function desktopChapterInfo(name,defaultNum=1){
 const raw=stem(name).normalize("NFKC").trim(), s=raw.replace(/_/g," ").replace(/\[[^\]]*\]/g," ").trim();
 const explicit=raw.replace(/_/g," ").match(/(?:^|[\s.\-(\[])(?:chapter|chap|ch|c|episode|ep)\s*[.\- ]*(\d+(?:\.\d+)?)/i);
 const leading=s.match(/^\s*(\d+(?:\.\d+)?)(?=\s|[-–—.:)]|$)/);
 // Release names often use "Series - 001" or "Series 001" without a chapter marker.
 const trailing=s.match(/(?:\s|[-–—])\s*(\d+(?:\.\d+)?)\s*(?:v\d+)?$/i);
 const m=explicit||leading||trailing;
 if(m){
   const num=Number(m[1]);
   if(Number.isFinite(num))return {key:"n:"+num,label:"Chapter "+m[1].replace(/^0+(?=\d)/,"")};
 }
 if(!s||/^(images|pages|chapter|manga|comic|webtoon)$/i.test(s))return {key:"n:"+defaultNum,label:"Chapter "+defaultNum};
 return {key:"s:"+raw.toLowerCase(),label:raw||"Chapter "+defaultNum};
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
  updateFilePicker(files.sort(desktopImportFileOrder));
 }catch(error){say(error.message||"Could not read the selected folder.",8500)}
 finally{nativePicking=false}
}
