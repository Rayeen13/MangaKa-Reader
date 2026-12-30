// Reusable viewport geometry for native top-layer dialogs and fixed feedback.
// The host opts in by passing an anchor selector; absence means full window.
(function(){
 "use strict";
 function ruiOverlayBounds(rect,width,height){
  const left=Math.min(width,Math.max(0,rect?.left??0)),top=Math.min(height,Math.max(0,rect?.top??0));
  const right=Math.max(left,Math.min(width,rect?.right??width)),bottom=Math.max(top,Math.min(height,rect?.bottom??height));
  return {left,top,right:width-right,bottom:height-bottom,width:right-left,height:bottom-top,center:left+(right-left)/2};
 }
 if(typeof module==="object"&&module.exports)module.exports={ruiOverlayBounds};
 if(typeof document==="undefined")return;
 function attach(selector){
  const root=document.documentElement;
  let anchor=null;
  const observer=typeof ResizeObserver==="function"?new ResizeObserver(sync):null;
  function sync(){
   const next=document.querySelector(selector);
   if(next!==anchor){if(anchor)observer?.unobserve(anchor);anchor=next;if(anchor)observer?.observe(anchor)}
   const viewportWidth=root.clientWidth,viewportHeight=root.clientHeight;
   const rect=anchor?.getBoundingClientRect();
   const bounds=ruiOverlayBounds(rect,viewportWidth,viewportHeight);
   for(const [key,value] of Object.entries(bounds)){
    const name="--rui-overlay-"+key,px=value+"px";
    if(root.style.getPropertyValue(name)!==px)root.style.setProperty(name,px);
   }
   if(anchor&&bounds.width>0&&bounds.height>0)root.dataset.ruiOverlayScope="workspace";
   else delete root.dataset.ruiOverlayScope;
  }
  // Recalculate when the shell is replaced, resized, scrolled, or animated.
  // Observe the actual frame, not a hard-coded sidebar width.
  const changes=new MutationObserver(sync);
  changes.observe(document.body,{childList:true});
  const app=document.querySelector("#app");if(app)changes.observe(app,{childList:true});
  changes.observe(root,{attributes:true,attributeFilter:["data-shell-layout","data-shell-rail"]});
  window.addEventListener("resize",sync,{passive:true});
  window.addEventListener("scroll",sync,{passive:true});
  sync();
  return {sync,dispose(){observer?.disconnect();changes.disconnect();window.removeEventListener("resize",sync);window.removeEventListener("scroll",sync)}};
 }
 window.RuiWorkspaceOverlays={attach};
})();
