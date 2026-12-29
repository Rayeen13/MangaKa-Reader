// Guest-side cosmetic controls; user choices are scoped to this site's origin.
// uBlock Origin Lite remains the network blocker. These rules hide DOM elements.
(() => {
 if(window.top!==window||!/^https?:$/.test(location.protocol))return;
 const key="__mangaka_cosmetic_v1",hidden=new Map();
 let rules=[];try{const r=JSON.parse(localStorage.getItem(key)||"[]");if(Array.isArray(r))rules=r.filter(x=>typeof x==="string"&&x.length<=600).slice(-100)}catch{}
 let picking=false,highlight=null,outline=null,scheduled=false;
 function persist(){try{localStorage.setItem(key,JSON.stringify(rules))}catch{}}
 function apply(){
  scheduled=false;
  for(const [el,old] of hidden){if(el.isConnected)el.style.setProperty("display",old.value,old.priority);hidden.delete(el)}
  for(const rule of rules)try{for(const el of document.querySelectorAll(rule)){
   if(el===document.body||el===document.documentElement||el.closest("mangaka-actions"))continue;
   if(!hidden.has(el))hidden.set(el,{value:el.style.getPropertyValue("display"),priority:el.style.getPropertyPriority("display")});
   el.style.setProperty("display","none","important");
  }}catch{}
 }
 function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(apply)}}
 function selector(el){
  const parts=[];
  while(el&&el!==document.body&&parts.length<8){
   if(el.id){parts.unshift("#"+CSS.escape(el.id));break}
   let part=el.localName;const classes=[...el.classList].filter(c=>c.length<=50).slice(0,2);
   if(classes.length)part+=classes.map(c=>"."+CSS.escape(c)).join("");
   else if(el.parentElement){const siblings=[...el.parentElement.children].filter(x=>x.localName===el.localName);if(siblings.length>1)part+=":nth-of-type("+(siblings.indexOf(el)+1)+")"}
   parts.unshift(part);
   if(document.querySelectorAll(parts.join(" > ")).length===1)break;
   el=el.parentElement;
  }
  return parts.join(" > ").slice(0,600);
 }
 function clear(){if(highlight){highlight.style.setProperty("outline",outline.value,outline.priority);highlight=null}picking=false;document.documentElement.style.cursor=""}
 function move(e){if(!picking||!e.isTrusted||!(e.target instanceof Element))return;if(highlight===e.target)return;
  if(highlight)highlight.style.setProperty("outline",outline.value,outline.priority);
  highlight=e.target;outline={value:highlight.style.getPropertyValue("outline"),priority:highlight.style.getPropertyPriority("outline")};highlight.style.setProperty("outline","3px solid #efb653","important");
 }
 document.addEventListener("pointermove",move,true);
 document.addEventListener("click",e=>{
  if(!picking||!e.isTrusted)return;
  e.preventDefault();e.stopImmediatePropagation();const el=e.target;clear();
  if(!(el instanceof Element)||el===document.body||el===document.documentElement||el.closest("mangaka-actions"))return;
  const rule=selector(el);if(rule&&!rules.includes(rule)){rules.push(rule);rules=rules.slice(-100);persist();apply()}
 },true);
 document.addEventListener("keydown",e=>{
  if(!e.isTrusted||e.isComposing)return;
  if(picking&&e.key==="Escape"){e.preventDefault();e.stopImmediatePropagation();clear();return}
  if(e.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))return;
  if(e.key==="Backspace"||(e.altKey&&e.key==="ArrowLeft")||e.key==="BrowserBack"){e.preventDefault();e.stopImmediatePropagation();location.assign("https://mangaka.invalid/__action/app-back")}
 },true);
 Object.defineProperty(window,"__mangakaGuestTool",{value:action=>{
  if(action==="save"||action==="download"){
   const raw=document.querySelector('meta[property="og:image"],meta[name="twitter:image"]')?.content;
   let cover="";try{const u=new URL(raw,location.href);if(raw&&/^https?:$/.test(u.protocol)&&!u.username&&!u.password&&u.href.length<=1800)cover=u.href}catch{}
   const detail=document.querySelector('[itemtype*="ComicSeries"],[itemtype*="Book"],.manga-info,.series-info,.post-title');const metadata=window.__mangakaReadMetadata?.(detail||document.head,true);
   location.assign("https://mangaka.invalid/__action/"+action+"?target="+encodeURIComponent(location.href)+(cover?"&cover="+encodeURIComponent(cover):"")+(metadata?"&metadata="+encodeURIComponent(JSON.stringify(metadata)):""));
  }
  else if(action==="pick"){clear();picking=true;document.documentElement.style.cursor="crosshair"}
  else if(action==="undo"){clear();rules.pop();persist();apply()}
  else if(action==="reset"){clear();rules=[];persist();apply()}
 },configurable:false,writable:false});
 const start=()=>{apply();new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true})};
 if(document.body)start();else document.addEventListener("DOMContentLoaded",start,{once:true});
})();
