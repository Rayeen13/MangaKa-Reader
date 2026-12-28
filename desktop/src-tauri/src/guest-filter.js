// Runs at document start in every guest frame. No network, no image uploads.
// A hostile page can defeat cosmetic CSS; this is not a security boundary.
(() => {
 const F=MangaKaContentFilter;
 let policy=F.defaults(), style=null, scheduled=false;
 const media="img,video,canvas,svg,image,object,embed,iframe,input[type=image]";
 const card="article,li,[role=listitem],[data-rating],[data-content-rating],[data-nsfw],[data-adult],[class*=card i],[class*=manga-item i],[class*=comic-item i],[class*=series-item i]";
 const tags="[rel=tag],[class*=genre i],[class*=tag i],[class*=rating i],[class*=badge i],[data-tag],[data-genre]";
 const info=["class","id","title","alt","aria-label","data-rating","data-content-rating","data-genre","data-tags","data-tag","data-nsfw","data-adult","href","src"];
 const attr="data-mk-visual", flag="data-mk-flagged";
 function labels(el){
  const values=info.map(x=>el.getAttribute(x)||"");
  if(el.matches(tags)&&el.textContent.length<=150)values.push(el.textContent);
  for(const key of ["data-nsfw","data-adult"])if(/^(true|1|yes)$/i.test(el.getAttribute(key)||""))values.push("adult");
  return F.matches(values.join(" "));
 }
 function install(){
  if(!document.documentElement)return;
  if(!style){style=document.createElement("style");style.id="mk-guest-content-filter"}
  if(!style.isConnected)(document.head||document.documentElement).append(style);
  if(policy.mode==="allow"){if(style.textContent)style.textContent="";return}
  const effect=policy.mode==="hide"?"visibility:hidden!important":"filter:blur(32px)!important;opacity:.23!important";
  // Unknown images are covered before the asynchronous DOM scan runs.
  const unknown=policy.unknown?":not(["+attr+"=allowed])":"["+attr+"=blocked]";
  const selectors=media.split(",").map(s=>s+unknown).join(",");
  const css=selectors+",["+flag+"]{"+effect+"}"+
   (policy.unknown?"*{background-image:none!important;list-style-image:none!important}*::before,*::after{background-image:none!important;content:normal!important}":"");
  if(style.textContent!==css)style.textContent=css;
 }
 function scan(){
  scheduled=false;install();
  if(!document.documentElement||policy.mode==="allow")return;
  const blocked=new Set(),known=new Set();
  const classify=(el,owner)=>{
   const ids=labels(el);if(!ids.length){if(["data-rating","data-content-rating"].some(a=>/^(safe|all ages|general|everyone|g)$/i.test((el.getAttribute(a)||"").trim())))known.add(owner);return}
   if(ids.some(m=>!policy.allowed.includes(m.id)&&!policy.allowedTags.includes(m.key)))blocked.add(owner);
   else known.add(owner);
  };
  for(const el of document.querySelectorAll(card+","+tags+","+media+",[data-tags],[data-genre],[data-nsfw],[data-adult]"))
   classify(el,el.closest(card)||el.closest(media)||el);
  for(const el of document.querySelectorAll("["+flag+"]"))if(!blocked.has(el))el.removeAttribute(flag);
  for(const el of blocked)if(!el.matches(media))el.setAttribute(flag,"");
  for(const el of document.querySelectorAll(media)){
   let node=el,deny=false,allow=false;
   while(node&&node!==document.documentElement){if(blocked.has(node))deny=true;if(known.has(node))allow=true;node=node.parentElement}
   const value=deny?"blocked":allow?"allowed":"unknown";
   if(el.getAttribute(attr)!==value)el.setAttribute(attr,value);
  }
 }
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(scan)}}
 document.addEventListener("DOMContentLoaded",scan,{once:true});
 const observer=new MutationObserver(()=>{if(!style?.isConnected)install();schedule()});
 observer.observe(document,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:info});
 install();schedule();
 // The trusted native browser invokes this for the current hostname, then
 // again after navigation. A foreign document always starts in Hide mode.
 Object.defineProperty(window,"__mangakaApplyContentFilter",{value:(host,value)=>{
  if(F.host(location.href)!==host)return;
  policy=F.clean(value);install();scan();
  // Same-origin frames can follow the site preference without reload;
  // foreign frames independently begin in the conservative default.
  for(let i=0;i<window.frames.length;i++)try{window.frames[i].__mangakaApplyContentFilter?.(host,value)}catch{}
 },writable:false,configurable:false});
})();
