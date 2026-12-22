const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"../desktop-ui.js"),"utf8");
const code=src.slice(src.indexOf("function desktopReleaseId("));
const test=new Function("assert",`
 let settings={},savedSources=[],onlineBusy=false,reader=null,workspaceMode="offline",embedOpen=false,onlineListing=null,selectedType="manga",selectedLanguage="all",onlineTab="saved",dialog={open:false};
 const window={MangaKaDesktop:{connector:{}}},saveOnline=()=>{},saveSettings=()=>{},updateReaderStatus=()=>{},say=()=>{};
 let requests=0,downloads=[],listing;
 const api=async (name,data)=>{assert.equal(name,"list");requests++;return listing};
 const desktopCacheOnlineChapterRaw=async (r,l,t)=>downloads.push([r.number,t]);
 ${code}
 return (async()=>{
  const url="https://example.org/title/one",row=(number,language="en",extra={})=>({number:String(number),language,...extra});
  listing={url,chapters:[row(1),row(2),row(5,"ja")]};
  savedSources=[{url,title:"One",type:"manhua"},{url:"https://example.org/title/two",title:"Two",type:"manga"}];
  await desktopCheckUpdates(url);assert.deepEqual(savedSources[0].updates.fresh,[]);assert.equal(downloads.length,0);
  listing={url,chapters:[...listing.chapters,row(3),row(6,"ja"),row(4,"en",{locked:true})]};
  await desktopCheckUpdates(url);
  assert.equal(downloads.length,0);assert.deepEqual(savedSources[0].updates.fresh,[desktopReleaseId(row(3)),desktopReleaseId(row(6,"ja"))]);
  assert.match(desktopNewBadge(row(3),listing),/New/);desktopMarkOnlineRead(row(3),listing);assert.equal(desktopNewBadge(row(3),listing),"");
  savedSources[0].autoDownload=true;savedSources[0].updateLanguage="en";
  listing.chapters.push(row(4));await desktopCheckUpdates(url);
  assert.deepEqual(downloads,[["3","manhua"],["4","manhua"]]);assert.ok(savedSources[0].updates.pending.includes(desktopReleaseId(row(6,"ja"))));
  assert.equal(savedSources[1].updates,undefined);assert.equal(desktopNextPolicy("manga"),"ask");desktopSaveNextPolicy("manhua","always");assert.equal(desktopNextPolicy("manga"),"ask");assert.equal(desktopNextPolicy("manhua"),"always");
  console.log("PASS: baseline, metadata-only refresh, New badges, read clearing, per-series opt-in language downloads and per-type next chapter policy");
 })()
`);
test(assert).catch(e=>{console.error(e);process.exitCode=1});
