/* Progressive enhancement: keep native scroll and range interactions. */
(function(){
  "use strict";
  const depth=(position,extent,viewport)=>extent>viewport+1?Math.max(0,Math.min(1,position/(extent-viewport))):null;
  function makeIndicator(type){
    const el=document.createElement("div");el.className="mk-depth mk-depth--"+type;
    el.hidden=true;el.setAttribute("aria-hidden","true");return el;
  }
  function updateIndicator(el,value){
    el.hidden=value===null;if(value!==null)el.style.setProperty("--mk-depth",String(value));
  }
  function updateRange(el){
    const min=el.min===""?0:Number(el.min),max=el.max===""?100:Number(el.max),value=Number(el.value);
    const percentage=max>min?Math.max(0,Math.min(100,(value-min)/(max-min)*100)):0;
    el.style.setProperty("--mk-range-progress",percentage+"%");
    const label=el.previousElementSibling;
    if(el.id&&label?.tagName==="LABEL"&&!label.htmlFor&&!el.hasAttribute("aria-label"))label.htmlFor=el.id;
  }
  const root=makeIndicator("window");document.body.append(root);
  let pending=false;
  const refresh=()=>{
    pending=false;
    const scroll=document.scrollingElement;
    const modal=document.querySelector("dialog.dialog[open]");
    const workspace=document.documentElement.dataset.shellLayout==="inset"&&document.querySelector("#app:has(>.workspace-header)");
    const reader=document.querySelector(".reader-shell");
    // Keep workspace progress inside its own stationary header; the reader has its own progress.
    updateIndicator(root,workspace||modal||reader||!scroll?null:depth(scroll.scrollTop,scroll.scrollHeight,scroll.clientHeight));
    const header=workspace&&workspace.querySelector(":scope > .workspace-header");
    if(header){
      let indicator=header.querySelector(":scope > .mk-depth--workspace");
      if(!indicator){indicator=makeIndicator("workspace");header.append(indicator)}
      updateIndicator(indicator,modal||reader?null:depth(workspace.scrollTop,workspace.scrollHeight,workspace.clientHeight));
    }else document.querySelector(".mk-depth--workspace")?.remove();
    if(modal){
      let indicator=modal.querySelector(":scope > .mk-depth--dialog");
      if(!indicator){indicator=makeIndicator("dialog");modal.prepend(indicator)}
      updateIndicator(indicator,depth(modal.scrollTop,modal.scrollHeight,modal.clientHeight));
    }
    document.querySelectorAll('input[type="range"]').forEach(updateRange);
  };
  function schedule(){if(!pending){pending=true;requestAnimationFrame(refresh)}}
  window.addEventListener("resize",schedule,{passive:true});
  document.addEventListener("scroll",schedule,{capture:true,passive:true});
  document.addEventListener("load",schedule,true);
  document.addEventListener("input",e=>{if(e.target.matches?.('input[type="range"]'))updateRange(e.target)},true);
  new MutationObserver(schedule).observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:["open"]});
  new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:["data-shell-layout"]});
  if(typeof ResizeObserver==="function")new ResizeObserver(schedule).observe(document.body);
  schedule();
})();
