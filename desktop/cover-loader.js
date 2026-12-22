// Framework-independent asynchronous thumbnail loader with request deduplication.
function createThumbnailCache(load,{limit=180,concurrency=3,retryMs=30000}={}){
 const cache=new Map(),pending=new Map(),queue=[];let active=0;
 function pump(){
  while(active<concurrency&&queue.length){
   const {url,resolve}=queue.shift();active++;
   Promise.resolve().then(()=>load(url)).catch(()=>"").then(value=>{
    cache.set(url,{value,time:Date.now()});while(cache.size>limit)cache.delete(cache.keys().next().value);
    pending.delete(url);active--;resolve(value);pump();
   });
  }
 }
 return function get(url){
  if(!url)return Promise.resolve("");
  const entry=cache.get(url);
  if(entry&&(entry.value||Date.now()-entry.time<retryMs)){cache.delete(url);cache.set(url,entry);return Promise.resolve(entry.value)}
  if(pending.has(url))return pending.get(url);
  let resolve;const promise=new Promise(r=>resolve=r);pending.set(url,promise);queue.push({url,resolve});pump();return promise;
 };
}
const desktopThumbnailCache=createThumbnailCache(desktopFetchCoverThumbnail);
let desktopCoverObserver;
function desktopLoadCatalogueCovers(){
 desktopCoverObserver?.disconnect();
 const all=[...document.querySelectorAll("[data-mk-cover-url]")];
 const load=async el=>{
  const url=desktopCoverUrl(el.dataset.mkCoverUrl);
  const data=await desktopThumbnailCache(url);
  if(!el.isConnected||el.querySelector("img.mk-catalog-art"))return;
  if(!data){el.title="Cover unavailable from this source";el.classList.add("mk-cover-unavailable");return;}
  const img=document.createElement("img");img.className="mk-catalog-art";img.alt="";img.decoding="async";img.src=data;
  try{await img.decode();if(el.isConnected)el.append(img)}catch{}
 };
 if(typeof IntersectionObserver==="function"){
  desktopCoverObserver=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting){desktopCoverObserver.unobserve(entry.target);load(entry.target)}},{rootMargin:"400px"});
  all.forEach(el=>desktopCoverObserver.observe(el));
 }else all.forEach(load);
}
