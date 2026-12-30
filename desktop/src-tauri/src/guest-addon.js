// Guest-only injected tools. No native permission; links request trusted UI confirmation.
(() => {
  if (window.top !== window || !/^https?:$/.test(location.protocol)) return;
  if (window.__mangakaCardTools) return;
  window.__mangakaCardTools=true;
  const publicLink=value=>{try{const u=new URL(value,location.href);return /^https?:$/.test(u.protocol)?u:null}catch{return null}};
  const signalTab=(url,scripted=false)=>location.assign('https://mangaka.invalid/__action/'+(scripted?'open-tab-script':'open-tab')+'?target='+encodeURIComponent(url.href));
  // Standard _blank links and modifier/middle clicks become logical in-app tabs.
  // Script-driven popups without a user activation are still denied.
  function newLink(e){
    if(!e.isTrusted)return;
    const a=e.target?.closest?.('a[href]');
    if(!a||a.hasAttribute('download'))return;
    if(a.target.toLowerCase()!=='_blank'&&!e.ctrlKey&&!e.metaKey&&e.button!==1)return;
    const u=publicLink(a.href);if(!u)return;
    e.preventDefault();e.stopImmediatePropagation();signalTab(u);
  }
  document.addEventListener('click',newLink,true);
  document.addEventListener('auxclick',newLink,true);
  document.addEventListener('submit',e=>{
    if(e.isTrusted&&e.target?.target?.toLowerCase()==='_blank'&&publicLink(e.target.action))e.target.target='_self';
  },true);
  try{
    Object.defineProperty(window,'open',{configurable:false,writable:false,value:(value)=>{
      const u=publicLink(value);if(u&&navigator.userActivation?.isActive)signalTab(u,true);
      return null;
    }});
  }catch{}
  // Browser-only readers keep normal navigation, but receive no unsupported download controls.
  if (typeof desktopBrowserOnly==="function" && desktopBrowserOnly(location.href)) return;
  function seriesURL(value) {
    try {
      const u=new URL(value,location.href);
      if(u.origin!==location.origin||!/^https?:$/.test(u.protocol)) return null;
      const p=u.pathname.replace(/\/$/,'');
      if(!/(?:^|\/)(?:title|manga|manhwa|manhua|comic|comics|series|webtoon|read|book)\/[^/]+/i.test(p))return null;
      if(/(?:^|\/)(?:chapter|chapters|episode|episodes|login|register|search|genres?|tags?|authors?|read)\//i.test(p))return null;
      if(/(?:\/|[-_])(?:chapter|chap|ch)[-_ ]*\d/i.test(p))return null;
      u.hash=''; return u.href;
    }catch{return null}
  }
  // MangaDex cover/title anchors may differ by optional slug or query.
  function seriesKey(url){
    if(!url)return null;
    const u=new URL(url);
    const md=/(?:^|\.)mangadex\.org$/i.test(u.hostname)&&u.pathname.match(/^\/title\/([0-9a-f-]{36})(?:\/|$)/i);
    return md?u.origin+'/title/'+md[1].toLowerCase():url;
  }
  function cardFor(a){
    const slide=a.closest('.owl-item');
    if(slide&&slide.querySelector('img,[style*="background-image"]')){
      const keys=new Set([...slide.querySelectorAll('a[href]')].map(x=>seriesKey(seriesURL(x.href))).filter(Boolean));
      if(keys.size===1)return slide;
    }
    const direct=a.closest('article,li,[data-manga-id],[data-series-id],[data-title-id],.manga-card,.manga-item,.manga-card-small,.manga-card-large,.comic-card,.series-card,.page-item-detail,.bsx,.bs');
    if(direct&&direct!==document.body&&direct.querySelector('img,[style*="background-image"]')) {
      // A whole list/grid isn't a single title card.
      const urls=new Set([...direct.querySelectorAll('a[href]')].map(x=>seriesKey(seriesURL(x.href))).filter(Boolean));
      if(urls.size<=1)return direct;
    }
    // On many scanlation sites the cover and the title are sibling anchors.
    // Prefer the closest small container holding a cover and only one title.
    let p=a.parentElement;
    for(let i=0;i<3&&p&&p!==document.body;i++,p=p.parentElement){
      if(!p.querySelector('img,[style*="background-image"]'))continue;
      const links=[...p.querySelectorAll('a[href]')];
      if(links.length>8)break;
      const urls=new Set(links.map(x=>seriesKey(seriesURL(x.href))).filter(Boolean));
      if(urls.size===1&&p.tagName!=='A'&&p.tagName!=='BUTTON')return p;
    }
    return a.querySelector('img,[style*="background-image"]')?a:null;
  }
  function coverFor(card) {
    const images=[...card.querySelectorAll('img')].filter(img=>!/(avatar|favicon|logo|icon)/i.test(img.className+' '+img.alt));
    for(const img of images){
      for(const raw of [img.currentSrc,img.getAttribute('data-src'),img.getAttribute('data-lazy-src'),img.getAttribute('src')]){
        try{const u=new URL(raw,location.href);if(raw&&u.href.length<=1800&&['https:','http:'].includes(u.protocol)&&!u.username&&!u.password)return u.href}catch{}
      }
    }
    for(const el of [card,...card.querySelectorAll('[style*="background-image"]')]){
      const match=getComputedStyle(el).backgroundImage.match(/url\(["']?(.*?)["']?\)/);
      if(match)try{const u=new URL(match[1],location.href);if(u.href.length<=1800&&['https:','http:'].includes(u.protocol)&&!u.username&&!u.password)return u.href}catch{}
    }
    return '';
  }
  function actionRow(url,card,overlay=false) {
    const host=document.createElement('mangaka-actions');
    host.dataset.mangakaTarget=url;
    Object.assign(host.style,{display:'block',position:'relative',maxWidth:'100%',padding:'4px 0',margin:'0',zIndex:'5',clear:'both',gridColumn:'1 / -1',minWidth:'0'});
    if(overlay){
      // A carousel slide is a positioned element. Do not alter its height
      // or the site's scroll geometry; keep controls above its caption.
      Object.assign(host.style,{position:'absolute',left:'3px',right:'3px',bottom:'32px',padding:'0',zIndex:'10'});
    }
    const shadow=host.attachShadow({mode:'closed'}), box=document.createElement('div');
    Object.assign(box.style,{display:'flex',flexWrap:'wrap',gap:'4px',fontFamily:'system-ui',fontSize:'12px',boxSizing:'border-box',width:'100%'});
    for(const [name,action] of [['Add to library','save'],['Download ▾','download']]){
      const button=document.createElement('button');button.type='button';button.textContent=overlay?(action==='save'?'Save':'Download'):name;button.title=name;button.setAttribute('aria-label',name);
      Object.assign(button.style,{flex:'1 1 auto',border:'1px solid #5c5649',borderRadius:'5px',padding:'5px 7px',fontSize:'11px',fontWeight:'600',cursor:'pointer',userSelect:'none',webkitUserSelect:'none',color:action==='download'?'#191713':'#f0eee9',background:action==='download'?'#e1c38a':'#292931',whiteSpace:'nowrap'});
      if(overlay)Object.assign(button.style,{fontSize:'10px',padding:'4px 3px',minWidth:'0'});
      button.addEventListener('click',event=>{
        if(!event.isTrusted)return;
        event.preventDefault();event.stopPropagation();
        const cover=coverFor(card),metadata=window.__mangakaReadMetadata?.(card);location.assign('https://mangaka.invalid/__action/'+action+'?target='+encodeURIComponent(host.dataset.mangakaTarget)+(cover?'&cover='+encodeURIComponent(cover):'')+(metadata?'&metadata='+encodeURIComponent(JSON.stringify(metadata)):''));
      });
      box.append(button);
    }
    shadow.append(box);return host;
  }
  // Keep ownership by card element, not by href alone: the same title may
  // legitimately appear in two separate lists or in two chapter-update rows.
  let queued=false;
  const owned=new Map();
  function inject(){
    queued=false;
    if(!document.body)return;
    const links=[...document.querySelectorAll('a[href*="/title/"],a[href*="/manga/"],a[href*="/manhwa/"],a[href*="/manhua/"],a[href*="/comic/"],a[href*="/comics/"],a[href*="/series/"],a[href*="/webtoon/"],a[href*="/book/"]')].slice(0,1500);
    const candidates=new Map();
    // Discover all candidates first, before writing anything into the page.
    for(const a of links){
      const url=seriesURL(a.href);if(!url)continue;
      const card=cardFor(a);if(!card)continue;
      const holder=card.tagName==='A'?card.parentElement:card;
      if(!holder||holder===document.body)continue;
      const key=seriesKey(url);
      const keys=new Set([...holder.querySelectorAll('a[href]')].map(x=>seriesKey(seriesURL(x.href))).filter(Boolean));
      if(keys.size!==1||!keys.has(key))continue;
      if(!candidates.has(holder))candidates.set(holder,{url,key,card:holder});
    }
    const desired=new Map();
    const priority=holder=>holder.matches(".owl-item.active")?0:holder.matches(".owl-item")?2:1;
    for(const [holder,item] of [...candidates].sort(([a],[b])=>priority(a)-priority(b))){
      let nested=false;
      for(let p=holder.parentElement;p&&p!==document.body;p=p.parentElement){
        if(candidates.get(p)?.key===item.key){nested=true;break}
      }
      if(!nested&&desired.size<200)desired.set(holder,item);
    }
    // Remove stale or duplicate controls after SPA navigation or card reuse.
    // Existing valid rows stay mounted, preserving focus and avoiding observer loops.
    for(const [holder,entry] of owned){
      if(!desired.has(holder)||desired.get(holder).key!==entry.key||!holder.contains(entry.row)){
        entry.row.remove();owned.delete(holder);
      }
    }
    const validRows=new Set([...owned.values()].map(entry=>entry.row));
    for(const row of document.querySelectorAll("mangaka-actions"))if(!validRows.has(row))row.remove();
    for(const [holder,item] of desired){
      const entry=owned.get(holder);
      if(entry){entry.row.dataset.mangakaTarget=item.url;continue}
      const slide=holder.matches('.owl-item');
      if(slide&&getComputedStyle(holder).position==='static')continue;
      const row=actionRow(item.url,holder,slide);
      // In a horizontal cover/details layout, put the controls in the text
      // column instead of adding another item beside the cover.
      const style=getComputedStyle(holder);
      const horizontal=style.display.includes('grid')||(style.display.includes('flex')&&style.flexDirection.startsWith('row'));
      const content=horizontal&&[...holder.children].find(el=>!['A','BUTTON','IMG'].includes(el.tagName)&&!el.querySelector('img,[style*="background-image"]')&&[...el.querySelectorAll('a[href]')].some(a=>seriesKey(seriesURL(a.href))===item.key));
      (slide?holder:content||holder).append(row);
      owned.set(holder,{key:item.key,row});
    }
  }
  function schedule(){if(!queued){queued=true;setTimeout(inject,150)}}
  const start=()=>{if(!document.body)return;schedule();new MutationObserver(records=>{if(records.some(r=>r.type==="childList"||r.attributeName==="href"||r.target.matches?.(".owl-item")))schedule()}).observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:["href","class"]});};
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
})();
