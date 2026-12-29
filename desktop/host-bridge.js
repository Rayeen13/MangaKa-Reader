// Native desktop transport for the unchanged MangaKa browser application.
// Only the local Tauri frontend loads this file. The guest has its own script.
(() => {
  'use strict';
  const tauri = window.__TAURI__;
  if (!tauri?.core?.invoke || !tauri?.event?.listen) return;
  const invoke = tauri.core.invoke;
  const F=MangaKaContentFilter,filterKey="mangaka-visual-filter-v1";
  const filters=Object.create(null);
  try{for(const [host,policy] of Object.entries(JSON.parse(localStorage.getItem(filterKey)||"{}"))){if(F.host("https://"+host)===host)filters[host]=F.clean(policy)}}catch{}
  function visualPolicy(url){return F.clean(filters[F.host(url)])}
  function saveVisualPolicy(url,value){
    const host=F.host(url);if(!host)return Promise.resolve();
    filters[host]=F.clean(value);
    try{localStorage.setItem(filterKey,JSON.stringify(filters))}catch{}
    return enqueue(async()=>{if(desired&&label)await invoke("guest_filter",{filters:{...filters}})});
  }
  const urlListeners = new Set(), actionListeners = new Set();
  let label = null, generation = 0, desired = false, lastURL = null;
  let chain = Promise.resolve(), poll = null, bounds = null, pendingBounds = false, confirming = false, suspended = false, parked = false;
  function showError(error) {
    const text = error instanceof Error ? error.message : String(error);
    const toast = document.querySelector('#toast');
    if (toast) {
      toast.textContent = text;
      toast.classList.remove('hidden');
      clearTimeout(showError.timer);
      showError.timer = setTimeout(() => toast.classList.add('hidden'), 6500);
    } else console.error('[MangaKa]',text);
  }
  function enqueue(task) {
    const result = chain.then(task);
    chain = result.catch(showError);
    return result.catch(() => undefined);
  }
  function announce(u) {
    if (!desired || !u || lastURL === u) return;
    lastURL = u;
    for (const cb of urlListeners) cb(u);
  }
  function stopPoll() { if (poll) clearInterval(poll); poll = null; }
  function startPoll() {
    stopPoll();
    // URL changes within a SPA may not trigger a navigation event.
    let checking = false;
    poll = setInterval(async () => {
      if (!desired || !label || checking) return;
      checking = true;
      try { announce(await invoke('guest_url')); } catch { /* A close or new site can race this check. */ }
      finally { checking = false; }
    }, 1200);
  }
  async function archiveBuffer(value) {
    if (value instanceof ArrayBuffer) return value;
    if (ArrayBuffer.isView(value)) return value.buffer.slice(value.byteOffset,value.byteOffset+value.byteLength);
    if (Array.isArray(value)) return Uint8Array.from(value).buffer;
    throw new Error('Native connector returned an unexpected archive format.');
  }
  const connector = Object.freeze({
    status: () => invoke('connector_status'),
    async request(name,data,raw=false) {
      try {
        switch (name) {
          case 'list': return await invoke('connector_list',{url:String(data.url||''),language:String(data.language||'')});
          case 'catalog': return await invoke('connector_catalog',{source:String(data.source||''),query:String(data.query||''),offset:Number(data.offset||0)});
          case 'cover': return await invoke('connector_cover',{url:String(data.url||'')});
          case 'favicon': return await invoke('connector_favicon',{session:String(data.session||'')});
          case 'download': {
            if (!raw) throw new Error('Chapter downloads require a binary response.');
            return await archiveBuffer(await invoke('connector_download',{session:String(data.session||''),chapter:String(data.chapter||'')}));
          }
          default: throw new Error('Unsupported connector operation.');
        }
      } catch(e) { throw new Error(e instanceof Error ? e.message : String(e)); }
    }
  });
  // Store image bytes on disk rather than in IndexedDB. Metadata is written
  // only after every page of a chapter has been staged by the importer.
  const stateQueues = new Map();
  const libraryInvoke = async (name,args={},options) => {
    try { return await invoke(name,args,options); }
    catch(e) { throw new Error(e instanceof Error ? e.message : String(e)); }
  };
  function mimeOf(buffer) {
    const b = new Uint8Array(buffer), t = String.fromCharCode(...b.subarray(0,16));
    return b[0]===137&&t.slice(1,4)==='PNG'?'image/png':b[0]===255&&b[1]===216?'image/jpeg':t.startsWith('GIF8')?'image/gif':t.startsWith('RIFF')&&t.slice(8,12)==='WEBP'?'image/webp':t.slice(4,8)==='ftyp'?'image/avif':t.startsWith('BM')?'image/bmp':'application/octet-stream';
  }
  const library = Object.freeze({
    status:()=>libraryInvoke('library_status'),
    all:store=>libraryInvoke('library_all',{store}),
    async get(store,id) {
      if(store!=='pages') return (await libraryInvoke('library_all',{store})).find(e=>e.id===id);
      const b=await archiveBuffer(await libraryInvoke('library_read_page',{page:id}));
      return {id,chapterId:id.split('|')[0],blob:new Blob([b],{type:mimeOf(b)})};
    },
    async writes(entries) {
      const meta=[];
      for(const [store,value] of entries) {
        if(store==='pages') {
          const bytes=new Uint8Array(await value.blob.arrayBuffer());
          await libraryInvoke('library_write_page',bytes,{headers:{'x-mangaka-page':value.id,'x-mangaka-mime':value.blob.type||'application/octet-stream'}});
        } else meta.push([store,value]);
      }
      if(meta.length) await libraryInvoke('library_metadata',{entries:meta});
    },
    deleteChapter:id=>libraryInvoke('library_delete_chapter',{id}),
    async deleteSeries(id) {
      await Promise.all([...stateQueues.values()]);
      return libraryInvoke('library_delete_series',{id});
    },
    stateGet:key=>libraryInvoke('library_state_get',{key}),
    statePut(key,value) {
      const task=(stateQueues.get(key)||Promise.resolve()).catch(()=>{}).then(()=>libraryInvoke('library_state_put',{key,value}));
      stateQueues.set(key,task);
      task.catch(showError);
      return task;
    },
    reveal:()=>libraryInvoke('library_reveal')
  });
  let listening = Promise.all([
    tauri.event.listen('mangaka:guest-url', event => {
      if (event.payload?.label === label) announce(event.payload.url);
    }),
    tauri.event.listen('mangaka:guest-action', async event => {
      const {label: sender,intent,target,cover,metadata} = event.payload||{};
      if (!desired || parked || sender!==label || confirming || !['read','save','download','open-tab','open-tab-script','app-back'].includes(intent)) return;
      confirming=true;
      const current=generation;
      try {
        const page=await invoke('guest_url');
        if(!page||!desired||sender!==label||current!==generation)return;
        const url=new URL(target||page);
        if(!['http:','https:'].includes(url.protocol))return;
        const sameOrigin=url.origin===new URL(page).origin;
        if(intent==="app-back"){for(const cb of actionListeners)await cb({url:url.href,intent,sameOrigin});return;}
        if(!sameOrigin&&!intent.startsWith('open-tab'))return;
        // Hide the native child before showing a local HTML dialog.
        // A webview JS confirm can leave the main window unresponsive.
        suspended=true;
        await invoke('guest_visibility',{visible:false});
        if(!desired||sender!==label||generation!==current)return;
        for(const cb of actionListeners)await cb({url:url.href,intent,sameOrigin,...(cover?{cover}:{}),...(metadata&&typeof metadata==="object"?{metadata}:{})});
      } catch(error){showError(error)}
      finally{
        if(generation===current&&desired&&sender===label&&suspended&&!parked){
          suspended=false;
          try{if(bounds)await invoke('guest_bounds',{bounds});else await invoke('guest_visibility',{visible:true})}catch(e){showError(e)}
        }
        suspended=false;confirming=false;
      }
    })
  ]).catch(showError);
  const picker = Object.freeze({
    async choose(folder) {
      const files = await libraryInvoke('import_pick',{folder:!!folder});
      if (files===null) return null;
      return files.map(file=>({
        name:file.name,size:file.size,parentName:file.parentName||'',webkitRelativePath:file.relativePath===file.name?'':file.relativePath,
        arrayBuffer:async()=>archiveBuffer(await libraryInvoke('import_read',{id:file.id})),
        async blob() {return new Blob([await this.arrayBuffer()],{type:mimeOfName(file.name)})}
      }));
    }
  });
  function mimeOfName(name){
    const type=name.toLowerCase().split('.').pop();
    return ['jpg','jpeg'].includes(type)?'image/jpeg':['png','webp','gif','avif','bmp'].includes(type)?'image/'+type:'application/octet-stream';
  }
  const desktop = Object.freeze({
    connector,
    library,
    visualPolicy,
    saveVisualPolicy,
    visualCategories:F.categories,
    picker,
    openSite(url,tabId="legacy") {
      const current = ++generation; desired=true; suspended=false; parked=false; label=null; lastURL=null; bounds=null;
      stopPoll();
      return enqueue(async () => {
        await listening;
        if (generation!==current || !desired) return;
        const id = await invoke('guest_open',{url:String(url),tabId:String(tabId),filters:{...filters}});
        if (generation!==current || !desired) return;
        label=id; announce(await invoke('guest_url'));
        if (parked) await invoke('guest_visibility',{visible:false});
        else if (bounds) await invoke('guest_bounds',{bounds});
        startPoll();
      });
    },
    closeTab(tabId) {return enqueue(()=>invoke("guest_close_tab",{tabId:String(tabId)}));},
    closeSite() {
      generation++; desired=false; suspended=false; parked=false; label=null; bounds=null; lastURL=null;
      stopPoll();
      return enqueue(()=>invoke('guest_close'));
    },
    // Park the same native child behind chapter selection. Unlike closing,
    // this keeps the current page, scroll state and native history alive.
    pauseSite() {
      parked=true;
      const current=generation;
      return enqueue(async()=> {
        if (generation===current && desired && label && parked)
          await invoke('guest_visibility',{visible:false});
      });
    },
    resumeSite() {
      parked=false;
      const current=generation;
      return enqueue(async()=> {
        if (generation!==current || !desired || !label || parked || suspended) return;
        if (bounds) await invoke('guest_bounds',{bounds});
        else await invoke('guest_visibility',{visible:true});
      });
    },
    setBounds(rect) {
      bounds=rect;
      if (!desired || pendingBounds || suspended || parked) return;
      pendingBounds=true;
      requestAnimationFrame(()=>{
        pendingBounds=false;
        const current=generation;
        enqueue(async()=>{
          if (generation===current && desired && !suspended && !parked && label && bounds) await invoke('guest_bounds',{bounds});
        });
      });
    },
    navigate(url) {return enqueue(async()=>{if(desired && label) await invoke('guest_navigate',{url:String(url)});});},
    back() {return enqueue(async()=>{if(desired && label) await invoke('guest_back');});},
    tool(action) {return enqueue(async()=>{if(desired&&label)await invoke("guest_tool",{action:String(action)});});},
    reload() {return enqueue(async()=>{if(desired && label) await invoke('guest_reload');});},
    async currentURL() { try { return await invoke("guest_url"); } catch { return null; } },
    onURL(cb) { if(typeof cb==='function')urlListeners.add(cb); },
    onAction(cb) { if(typeof cb==='function')actionListeners.add(cb); }
  });
  Object.defineProperty(window,'MangaKaDesktop',{value:desktop,writable:false,configurable:false});
})();
