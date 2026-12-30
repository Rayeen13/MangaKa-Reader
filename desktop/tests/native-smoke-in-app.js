// Included only in a dedicated QA build. Never runs against a normal library.
window.addEventListener("load", async()=>{
 const delay=ms=>new Promise(r=>setTimeout(r,ms));
 async function until(test,label,ms=30000){
  const start=Date.now();while(Date.now()-start<ms){if(await test())return;await delay(100)}
  throw Error("Timeout: "+label+"; toast="+document.querySelector("#toast")?.textContent+"; headings="+[...document.querySelectorAll("h1")].map(e=>e.textContent.trim()).join("|")+"; dialogOpen="+Boolean(document.querySelector("dialog[open]"))+"; site="+(await window.MangaKaDesktop?.currentURL?.()));
 }
 const q=s=>document.querySelector(s),visible=e=>e&&e.getClientRects().length>0;
 const button=a=>[...document.querySelectorAll('[data-action="'+a+'"]')].find(visible);
 const click=a=>{const b=button(a);if(!b)throw Error("Missing action "+a);b.click()};
 const key=key=>window.dispatchEvent(new KeyboardEvent("keydown",{key,bubbles:true,cancelable:true}));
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
  await until(()=>q("dialog[open] #mk-onboarding"),"first launch welcome");
  check(document.documentElement.dataset.theme==="dark","Graphite Dark must be default");
  check(q("#mk-onboarding").textContent.includes("does not collect"),"Privacy notice missing");
  q("#mk-tour-skip").click();
  await until(async()=>!(q("dialog[open]"))&&(await library.stateGet("preferences"))?.desktopOnboarded===true,"persisted welcome dismissal");
  check(!button("install"),"Install button visible in desktop");
  const frame=q("#app"),chrome=q("#app>.workspace-header"),pane=q("#app>.mk-workspace-scroll");
  check(frame&&chrome&&pane&&!pane.contains(chrome),"Inset header must be outside the scroll region");
  check(Math.abs(chrome.getBoundingClientRect().top-frame.getBoundingClientRect().top)<=2,"Inset header must start flush with the frame");
  check(getComputedStyle(pane).overscrollBehaviorY==="none","Workspace must disable elastic overscroll");
  click("settings");
  await until(()=>{const d=q("dialog[open]");if(!d)return false;const a=frame.getBoundingClientRect(),b=d.getBoundingClientRect();return Math.abs((a.left+a.right-b.left-b.right)/2)<2&&Math.abs((a.top+a.bottom-b.top-b.bottom)/2)<2},"native workspace-centered modal");
  click("close-dialog");
  results.push("Native modal centered within inset workspace");
  results.push("Native inset frame and header are independent of scrolling");
  results.push("Native window, real IPC, isolated disk library");
  const origin=window.__mangakaQaOrigin,series=origin+"/qa-fixture/title/mangaka-qa";
  const shelf=intent=>origin+"/qa-fixture/shelf?click="+intent;
  await window.MangaKaDesktop.saveVisualPolicy(origin,{mode:"allow",unknown:true,allowed:[]});
  // Real native child identity survives tab switching, filtering and closing
  // a different tab. Use only the isolated original QA fixture.
  const invoke=window.__TAURI__.core.invoke,filterMap={"127.0.0.1":{mode:"hide",unknown:true,allowed:[]}};
  const one=await invoke("guest_open",{url:origin+"/qa-fixture/shelf?tab=one",tabId:"qa-one",filters:filterMap});
  const two=await invoke("guest_open",{url:origin+"/qa-fixture/shelf?tab=two",tabId:"qa-two",filters:filterMap});
  check(one!==two,"Tabs must have distinct native webviews");
  const restored=await invoke("guest_open",{url:origin+"/qa-fixture/shelf?tab=one",tabId:"qa-one",filters:filterMap});
  check(restored===one,"Switching must preserve the first native WebView");
  await invoke("guest_filter",{filters:{"127.0.0.1":{mode:"blur",unknown:true,allowed:["suggestive"]}}});
  await invoke("guest_close_tab",{tabId:"qa-two"});
  check(await invoke("guest_open",{url:origin+"/qa-fixture/shelf?tab=one",tabId:"qa-one",filters:filterMap})===one,"Closing another tab must not destroy the active tab");
  await invoke("guest_close");
  results.push("Native tab identity retained across switches, filter changes and sibling close");
  let guestError="";
  await window.__TAURI__.event.listen("mangaka:qa-error",e=>guestError=String(e.payload));
  async function confirmGuest(label){
   await until(()=>{
    if(guestError)throw Error(guestError);
    const error=q(".online-error");if(error)throw Error(error.textContent);
    const toast=q("#toast:not(.hidden)");if(toast&&/failed|error|missing|unable|cannot|denied|not supported|invalid/i.test(toast.textContent))throw Error("Guest error: "+toast.textContent);
    // closeDialog() leaves the prior contents mounted. Only wait for an open dialog.
    return q("dialog[open] #guest-approve");
   },"website card "+label);
   const approve=q("dialog[open] #guest-approve");
   check(approve.textContent.trim()===label,"Wrong website action: expected "+label+", received "+approve.textContent.trim());
   check(q("dialog[open]").textContent.includes(series),"Wrong series address");
   approve.click();
   await until(()=>!q("dialog[open] #guest-approve"),"confirmation closed");
  }
  click("mode-online");click("online-catalog");
  q("#catalog-search").value="QA";q("#catalog-form button[type=submit]").click();
  await until(()=>q(".mk-catalog-art")?.naturalWidth>0,"real catalogue cover decoded");
  const coverRect=q("[data-mk-cover-url]").getBoundingClientRect();
  check(Math.abs(coverRect.width/coverRect.height-2/3)<.025,"catalogue cover aspect ratio");
  click("desktop-back");await until(()=>heading("Sources"),"application stack back from catalogue");
  results.push("Native catalogue cover, full-bleed portrait card and application stack");
  click("online-link");
  q("#online-url").value=shelf("save");click("browse-link");
  await confirmGuest("Add to library");
  await until(()=>heading("MangaKa QA Fixture"),"website Add to Library chapter list",90000);
  await until(async()=>{const saved=await library.stateGet("saved");return Array.isArray(saved)&&saved.length===1&&saved[0].url===series&&saved[0].coverUrl===origin+"/qa-fixture/cover.png"&&saved[0].coverData?.startsWith("data:image/jpeg;base64,")},"saved series on native disk");
  check((await library.status()).chapters===0,"Saving reference must not download chapters");
  results.push("Real guest WebView2 injected Add to Library, confirmation and persisted source URL");
  click("online-series-back");
  await until(()=>q("#embedded-url")?.value===shelf("save"),"return to originating website");
  await until(async()=>await window.MangaKaDesktop.currentURL()===shelf("save"),"preserved native website");
  q("#embedded-url").value=shelf("download");click("embedded-go");
  await confirmGuest("Choose chapters");
  await until(()=>q("dialog[open] #batch-form"),"website Download button opens chapter chooser",90000);
  await until(()=>{const a=q("#app").getBoundingClientRect(),b=q("dialog[open]").getBoundingClientRect();return Math.abs((a.left+a.right-b.left-b.right)/2)<2&&Math.abs((a.top+a.bottom-b.top-b.bottom)/2)<2},"download chooser centered in online workspace");
  const first=[...q("#batch-form").querySelectorAll("input[name=batch-row]")].find(e=>e.closest("label").textContent.includes("Chapter 1 ·"));
  check(first,"Chapter 1 unavailable in chooser");first.click();
  q("#batch-form button[type=submit]").click();
  await until(()=>document.body.innerText.includes("1 chapter ready offline."),"website selected chapter download",90000);
  check((await library.status()).chapters===1,"Expected one cached chapter");
  select("#online-lang","en");
  check(q("#desktop-selection-count")?.textContent==="0 of 1 selected","Cached chapter must be excluded");
  q("#desktop-select-all").click();click("desktop-download-selected");
  await until(()=>document.body.innerText.includes("1 chapter ready offline.")&&q("#desktop-selection-count")?.textContent==="0 of 0 selected","download remaining chapter",90000);
  const downloaded=await library.all("chapters");
  check(downloaded.length===2&&downloaded.map(c=>c.key).sort().join(",")==="n:1,n:2.1","Wrong cached chapters");
  const titles=await library.all("series");
  check(titles.length===1&&titles[0].sourceUrl===series,"Wrong source identity");
  results.push("Real guest injected Download, individual and select-all chapters, locked filters, HTTP archive cache");
  click("online-series-back");
  await until(()=>q("#embedded-url")?.value===shelf("download"),"return after downloading");
  await until(async()=>await window.MangaKaDesktop.currentURL()===shelf("download"),"same native website after download");
  click("online-saved");
  await until(()=>heading("Saved series"),"saved online library");
  check([...document.querySelectorAll("h2")].some(e=>e.textContent==="MangaKa QA Fixture"),"Saved title missing from online library");
  await until(()=>q(".mk-saved-cover")?.naturalWidth>0,"decoded saved source artwork");
  check(titles[0].sourceCover?.startsWith("data:image/jpeg;base64,"),"Downloaded manga should retain source cover");
  results.push("Return to originating website, saved card with decoded cover art, and downloaded series cover");
  click("catalog-open");await until(()=>heading("MangaKa QA Fixture")&&q(".mk-new-tag"),"new remote chapter discovered",90000);
  check((await library.status()).chapters===2,"Refresh must not download new chapters by default");
  const newRow=q(".mk-new-tag").closest(".online-chapter");
  check(newRow.textContent.includes("Chapter 5"),"Wrong chapter marked new");
  newRow.querySelector('[data-action="online-read"]').click();await decodedPage("online-only new chapter");
  check((await library.status()).chapters===2,"Online reading must not persist chapter pages");
  key("Escape");await until(()=>heading("MangaKa QA Fixture")&&!q(".mk-new-tag"),"New badge removed after reading");
  results.push("Online subscription refresh, New badge, online-only read without disk cache");
  const savedButton=()=>q('[data-action="online-save"]');
  click("online-save");
  await until(async()=>savedButton()?.dataset.saved==="false"&&!savedButton().disabled&&!(await library.stateGet("saved")).some(x=>x.url===series),"remove saved reference from series detail");
  check(!button("series-updates"),"Updates button must disappear after unsaving");
  check((await library.status()).chapters===2,"Unsaving must preserve downloaded chapters");
  click("online-save");
  await until(async()=>savedButton()?.dataset.saved==="true"&&!savedButton().disabled&&(await library.stateGet("saved")).some(x=>x.url===series),"re-save reference from series detail");
  check((await library.status()).chapters===2,"Re-saving must not duplicate offline chapters");
  results.push("Native reversible save toggle, persisted removal and offline chapters preserved");
  click("mode-offline");
  await until(()=>[...document.querySelectorAll("[data-series]")].some(visible),"offline series card");
  [...document.querySelectorAll("[data-series]")].find(visible).click();
  await until(()=>heading("MangaKa QA Fixture"),"series detail");
  click("bookmark-series");
  [...document.querySelectorAll("button")].find(e=>visible(e)&&e.textContent.includes("Start reading")).click();
  // The reader creates placeholder <img> elements before native IPC returns.
  // Wait for an actual decoded page, not just DOM insertion.
  async function decodedPage(label,{edition,chapterId,rgb}={}){
   await until(async()=>{
    // Actions are async and replace the entire reader DOM. Never decode a
    // stale image from the previous chapter/edition or dereference it twice.
    if(edition&&q('.reader-chrome [data-action="reader-edition"][aria-pressed="true"]')?.dataset.edition!==edition)return false;
    if(chapterId&&q("#reader-chapter")?.value!==chapterId)return false;
    const error=q("#page-surface .page-error");
    if(error)throw Error(label+": "+error.textContent);
    const img=q("#page-surface img[src]");
    if(!img?.complete||!img.naturalWidth)return false;
    const src=img.src;
    try{await img.decode()}catch(e){if(!img.isConnected||img.src!==src)return false;throw e}
    if(!img.isConnected||img.src!==src||q("#page-surface img[src]")!==img)return false;
    if(rgb){
     const probe=document.createElement("canvas");probe.width=probe.height=1;
     const ctx=probe.getContext("2d");ctx.drawImage(img,0,0,1,1);
     const pixel=ctx.getImageData(0,0,1,1).data;
     check(rgb.every((v,i)=>Math.abs(v-pixel[i])<=1),label+": wrong edition image "+Array.from(pixel));
    }
    return true;
   },label);
  }
  await decodedPage("first native page");
  results.push("Native download, disk persistence and first image decoding");
  click("next-page");await until(()=>q("#page-seek")?.value==="2","page navigation");await decodedPage("second native page");
  click("bookmark-page");click("reader-settings");await until(()=>q("#menu-mode"),"reader menu");select("#menu-mode","webtoon");
  await until(()=>q("#reader-mode")?.value==="webtoon","reader mode");
  // The document click handler awaits onlineAction before closing a dialog.
  // A synthetic click on the reader behind the modal in the same JS turn
  // can therefore be interpreted as closing the dialog, not popping history.
  // Match real interaction: dismiss the modal, wait for it to close, then Back.
  if(q("dialog[open]")){
   click("close-dialog");
   await until(()=>!q("dialog[open]"),"reader settings fully dismissed");
  }
  check(q("#reader-mode")?.value==="webtoon","Reader must remain open after dismissing settings");
  click("desktop-back");await until(()=>heading("MangaKa QA Fixture"),"back to series");click("bookmarks");await until(()=>heading("Bookmarks"),"bookmarks");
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
  click("import-series");await until(()=>q("#import-form"),"add colored edition");
  // A distinct, deterministic colored image verifies the reader loads the
  // selected edition's actual bytes, not merely the correct label.
  ctx.fillStyle="#d45d37";ctx.fillRect(0,0,200,300);
  const colorPng=Uint8Array.from(atob(canvas.toDataURL("image/png").split(",")[1]),c=>c.charCodeAt(0));
  const colorZip=new JSZip();colorZip.file("001.png",colorPng);colorZip.file("002.png",colorPng);
  const colorBytes=await colorZip.generateAsync({type:"uint8array"});
  const colored=new DataTransfer();colored.items.add(new File([colorBytes],"QA Local Import [Color] - Chapter 2.cbz"));
  q("#files").files=colored.files;q("#files").dispatchEvent(new Event("change",{bubbles:true}));q("#import-submit").click();
  await until(async()=>!q("dialog[open]")&&(await library.all("chapters")).some(c=>c.key==="n:2"&&c.editions.color===2&&c.editions.original===2),"merged editions",90000);
  check((await library.status()).chapters===4,"Edition import must not duplicate chapters");
  const merged=(await library.all("chapters")).find(c=>c.key==="n:2"&&c.editions.color===2&&c.editions.original===2);
  const chapterId=merged.id;
  q('.mk-edition-tag[data-edition="color"]').click();await decodedPage("colored page",{edition:"color",chapterId,rgb:[212,93,55]});
  q('.reader-chrome [data-action="reader-edition"][data-edition="original"]').click();await decodedPage("original page preserved",{edition:"original",chapterId,rgb:[105,141,119]});
  const direction=dir=>q('.reader-chrome [data-action="reader-direction"][data-dir="'+dir+'"]');
  const chosen=dir=>direction(dir)?.getAttribute("aria-pressed")==="true";
  direction("rtl").click();await until(()=>chosen("rtl"),"RTL pill");
  direction("ltr").click();await until(()=>chosen("ltr"),"LTR pill");
  check(button("fullscreen").innerHTML!==button("immersive").innerHTML,"Distinct fullscreen and hide controls icons");
  click("immersive");await until(()=>visible(q('.restore-ui [data-dir="rtl"]')),"Direction available in immersive mode");
  q('.restore-ui [data-action="immersive"]').click();await until(()=>visible(direction("ltr")),"Reader controls restored");
  click("reader-settings");await until(()=>q("dialog[open] #mk-next-policy"),"next chapter policy");
  check(q("#mk-next-policy").value==="ask","New comic type must ask by default");
  click("reader-shortcuts");await until(()=>q("dialog[open] #mk-shortcuts"),"keyboard reference modal");
  check(q("#mk-shortcuts").textContent.includes("Shift + Space"),"Shortcut reference contains reverse scroll");
  check(button("shortcut-print"),"Print shortcut reference available");
  click("shortcut-back");await until(()=>q("dialog[open] #mk-next-policy"),"return to reader menu");

  select("#menu-mode","single");await until(()=>q("#reader-mode")?.value==="single","single page mode");
  click("close-dialog");await until(()=>!q("dialog[open]"),"reader settings closed");
  check(button("prev-chapter").disabled&&!button("next-chapter").disabled,"Chapter navigation at first chapter");
  click("next-page");await until(()=>q("#page-seek")?.value==="2","last page");
  click("next-page");await until(()=>q("dialog[open] #mk-next-remember"),"next chapter prompt");
  check(q("#mk-next-remember").checked,"Remember defaults checked");
  q("#mk-next-remember").click();q("#mk-next-no").click();await until(()=>!q("dialog[open]"),"one-time No");
  check(q("#reader-chapter").selectedOptions[0].textContent==="Chapter 2","No must stay on chapter");
  click("next-page");await until(()=>q("dialog[open] #mk-next-yes"),"ask again after one-time No");
  q("#mk-next-yes").click();await until(()=>q("#reader-chapter")?.selectedOptions[0]?.textContent==="Chapter 10","confirmed next chapter");
  check(button("next-chapter").disabled&&!button("prev-chapter").disabled,"Chapter navigation at final chapter");
  await until(async()=>(await library.stateGet("preferences"))?.nextChapterByType?.manga==="always","per-type policy persisted");
  await decodedPage("next chapter decoded",{edition:"original",rgb:[105,141,119]});
  key("Escape");await until(()=>heading("QA Local Import"),"Escape closes local reader after auto advance");
  results.push("Native colored CBZ merge, original preservation, reader edition and direction pills, immersive controls and auto next chapter");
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
