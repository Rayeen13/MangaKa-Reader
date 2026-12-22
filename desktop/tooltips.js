// One reusable floating tooltip for truncated card names, independent of layout.
(() => {
 let target=null,tip=null,focusOwner=null;
 const selector=".mk-card-name";
 function hide(){
  if(focusOwner?.getAttribute("aria-describedby")==="mk-card-tooltip")focusOwner.removeAttribute("aria-describedby");
  tip?.remove();tip=null;target=null;focusOwner=null;
 }
 function show(name,owner=null){
  if(!name?.isConnected||name.scrollHeight<=name.clientHeight+1){hide();return}
  if(target===name&&tip)return;
  hide();target=name;focusOwner=owner;
  tip=document.createElement("div");tip.id="mk-card-tooltip";tip.className="mk-card-tooltip";tip.setAttribute("role","tooltip");
  tip.textContent=name.textContent.trim();document.body.append(tip);
  if(owner&&!owner.hasAttribute("aria-describedby"))owner.setAttribute("aria-describedby",tip.id);
  const r=name.getBoundingClientRect(),t=tip.getBoundingClientRect(),margin=10,gap=8;
  const left=Math.max(margin,Math.min(r.left+(r.width-t.width)/2,window.innerWidth-t.width-margin));
  const top=Math.max(margin,Math.min(r.bottom+gap+t.height<=window.innerHeight-margin?r.bottom+gap:r.top-t.height-gap,window.innerHeight-t.height-margin));
  tip.style.left=left+"px";tip.style.top=top+"px";
 }
 document.addEventListener("pointerover",e=>{const name=e.target.closest?.(selector);if(name)show(name)});
 document.addEventListener("pointerout",e=>{if(target&&target.contains(e.target)&&!target.contains(e.relatedTarget))hide()});
 document.addEventListener("focusin",e=>{
  const card=e.target.closest?.(".mk-offline-card,.mk-offline-list-card,.mk-title");
  const name=e.target.matches?.(selector)?e.target:card?.querySelector(selector);
  if(name)show(name,e.target);
 });
 document.addEventListener("focusout",e=>{if(focusOwner===e.target)hide()});
 document.addEventListener("keydown",e=>{if(e.key==="Escape")hide()});
 document.addEventListener("click",hide,true);
 window.addEventListener("scroll",hide,true);
 window.addEventListener("resize",hide);
 // Renders replace cards wholesale. Never leave an orphan tooltip on a new screen.
 if(typeof MutationObserver==="function"&&document.body)new MutationObserver(()=>{if(target&&!target.isConnected)hide()}).observe(document.body,{childList:true,subtree:true});
})();
