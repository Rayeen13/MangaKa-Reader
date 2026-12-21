// Included only in a dedicated QA build. Never runs against a normal library.
window.addEventListener("load", async()=>{
 const delay=ms=>new Promise(r=>setTimeout(r,ms));
 async function until(test,label,ms=30000){
  const start=Date.now();while(Date.now()-start<ms){if(await test())return;await delay(100)}
  throw Error("Timeout: "+label);
 }
 const q=s=>document.querySelector(s),visible=e=>e&&e.getClientRects().length>0;
 const button=a=>[...document.querySelectorAll('[data-action="'+a+'"]')].find(visible);
 const click=a=>{const b=button(a);if(!b)throw Error("Missing action "+a);b.click()};
 const check=(condition,label)=>{if(!condition)throw Error(label)};
 const select=(id,value)=>{const el=q(id);check(el,"Missing select "+id);el.value=value;el.dispatchEvent(new Event("change",{bubbles:true}))};
 const heading=t=>[...document.querySelectorAll("h1")].some(e=>e.textContent.trim()===t);
 const results=[],errors=[];
 window.addEventListener("error",e=>errors.push(e.message));
 window.addEventListener("unhandledrejection",e=>errors.push(String(e.reason)));
 let library,allowed=false;
 try{
  await until(()=>window.MangaKaDesktop?.library,"host bridge");
  library=window.MangaKaDesktop.library;
  const status=await library.status();
  // Guard against accidental activation on personal storage.
  if(!/mangaka-native-qa-[^\\/]+[\\/]mangas$/i.test(status.root)||status.chapters||status.series)return;
  allowed=true;
  await until(()=>heading("Library"),"native startup");
  check(!button("install"),"Install button visible in desktop");
  results.push("Native window, real IPC, isolated disk library");
  click("mode-online");click("online-link");
  q("#online-url").value="https://example.org/title/mangaka-qa";
  q("#url-form button[type=submit]").click();
  await until(()=>heading("MangaKa QA Fixture"),"fixture chapter list",90000);
  select("#online-lang","en");
  check(q("#desktop-selection-count")?.textContent==="0 of 2 selected","Unexpected selection count");
  q("#desktop-select-all").click();click("desktop-download-selected");
  await until(()=>document.body.innerText.includes("2 chapters ready offline."),"download to disk",90000);
  check((await library.status()).chapters===2,"Expected two cached chapters");
  click("online-save");click("mode-offline");
  await until(()=>[...document.querySelectorAll("[data-series]")].some(visible),"offline series card");
  [...document.querySelectorAll("[data-series]")].find(visible).click();
  await until(()=>heading("MangaKa QA Fixture"),"series detail");
  click("bookmark-series");
  [...document.querySelectorAll("button")].find(e=>visible(e)&&e.textContent.includes("Start reading")).click();
  // The reader creates placeholder <img> elements before native IPC returns.
  // Wait for an actual decoded page, not just DOM insertion.
  async function decodedPage(label){
   await until(()=>{
    const error=q("#page-surface .page-error");
    if(error)throw Error(label+": "+error.textContent);
    const img=q("#page-surface img[src]");
    return img?.complete&&img.naturalWidth>0;
   },label);
   await q("#page-surface img[src]").decode();
  }
  await decodedPage("first native page");
  results.push("Native download, disk persistence and first image decoding");
  click("next-page");await until(()=>q("#page-seek")?.value==="2","page navigation");await decodedPage("second native page");
  click("bookmark-page");click("reader-settings");await until(()=>q("#menu-mode"),"reader menu");select("#menu-mode","webtoon");
  await until(()=>q("#reader-mode")?.value==="webtoon","reader mode");
  if(q("dialog[open]"))click("close-dialog");
  click("back-series");await until(()=>heading("MangaKa QA Fixture"),"back to series");click("bookmarks");await until(()=>heading("Bookmarks"),"bookmarks");
  select("#bookmark-layout","list");await until(()=>button("bookmark-open"),"Page bookmark missing");
  results.push("Native CLI fixture, chapter selection, CBZ disk cache, reader, bookmarks, layout");
  click("library");await until(()=>heading("Library"),"library navigation");click("import");await until(()=>q("#import-form"),"import dialog");
  // Actual archive pipeline with synthetic pages, not the OS file dialog.
  const zip=new JSZip(),canvas=document.createElement("canvas");canvas.width=200;canvas.height=300;const ctx=canvas.getContext("2d");ctx.fillStyle="#698d77";ctx.fillRect(0,0,200,300);const png=Uint8Array.from(atob(canvas.toDataURL("image/png").split(",")[1]),c=>c.charCodeAt(0));
  zip.file("001.png",png);zip.file("002.png",png);
  const bytes=await zip.generateAsync({type:"uint8array"}),dt=new DataTransfer();
  dt.items.add(new File([bytes],"QA Local Import 10 - Chapter 10.cbz"));dt.items.add(new File([bytes],"QA Local Import 2 - Chapter 2.cbz"));
  q("#files").files=dt.files;q("#files").dispatchEvent(new Event("change",{bubbles:true}));
  check(q("#import-title").value==="QA Local Import","Title inference");
  q("#import-submit").click();await until(()=>heading("QA Local Import"),"CBZ import",90000);
  check((await library.status()).chapters===4,"Expected four local chapters");
  const list=[...document.querySelectorAll("button[data-read] .font-medium")].map(e=>e.textContent.trim());
  check(list.join(",")==="Chapter 2,Chapter 10","Chapter order: "+list.join(","));
  click("edit-series");await until(()=>q("#edit-title"),"edit series dialog");q("#edit-title").value="QA Renamed";q("#series-edit button[type=submit]").click();
  await until(()=>heading("QA Renamed"),"rename");
  // The real deletion operation is run on the fixture only. Avoid blocking on
  // a native confirmation prompt in a non-interactive CI session.
  const items=await library.all("series"),item=items.find(e=>e.title==="QA Renamed");
  check(item,"Renamed series not persisted");
  await library.deleteSeries(item.id);
  check((await library.status()).chapters===2,"Cascade deleted the wrong series");
  results.push("Native archive import, filename inference, numerical ordering, rename and cascade deletion");
  check(!errors.length,"Uncaught JavaScript errors: "+errors.join("; "));
  await library.statePut("preferences",{qaReport:{ok:true,results,errors}});
 }catch(e){
  if(allowed&&library)await library.statePut("preferences",{qaReport:{ok:false,results,errors,error:String(e?.stack||e)}}).catch(()=>{});
 }
});
