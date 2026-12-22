/* Only the static hosted shell is cached; never cache arbitrary navigations. */
const CACHE="mangaka-hosted-__VERSION__",ASSETS=/*ASSETS*/;
const scope=new URL(self.registration.scope),shell=new URL("index.html",scope).pathname;
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("mangaka-hosted-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
 const req=event.request,u=new URL(req.url);
 if(req.method!=="GET"||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 if(req.mode==="navigate"&&(u.pathname===scope.pathname||u.pathname===shell)){
  event.respondWith(fetch(req).then(r=>{if(!r.ok)throw Error("unavailable");return r}).catch(()=>caches.match("./index.html")));return;
 }
 if(ASSETS.some(a=>new URL(a,scope).pathname===u.pathname))event.respondWith(caches.match(req,{ignoreSearch:true}).then(r=>r||fetch(req)));
});
