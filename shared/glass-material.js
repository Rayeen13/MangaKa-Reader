// Local optical material: a procedural organic flow field plus a rounded lens.
// All inputs are generated locally; text is never passed through the filter.
function mkGlassMode(theme,enabled){return theme==="liquid-glass"||theme==="liquid-glass-light"||enabled===true}
function mkGlassNumber(value,fallback,min,max){return typeof value==="number"&&Number.isFinite(value)?Math.min(max,Math.max(min,value)):fallback}
function mkGlassVector(x,y,w,h,r,bezel){
 // Signed distance to the rounded rectangle and its outward normal.
 const qx=Math.abs(x-w/2)-(w/2-r),qy=Math.abs(y-h/2)-(h/2-r);
 const ox=Math.max(qx,0),oy=Math.max(qy,0),len=Math.hypot(ox,oy);
 const d=len+Math.min(Math.max(qx,qy),0)-r;
 if(d<=-bezel)return [0,0];
 let nx=0,ny=0;
 if(len>0){nx=ox/len*Math.sign(x-w/2);ny=oy/len*Math.sign(y-h/2)}
 else if(qx>qy)nx=Math.sign(x-w/2);else ny=Math.sign(y-h/2);
 const t=Math.max(0,Math.min(1,1+d/bezel)),curve=t*t*(3-2*t);
 return [nx*curve,ny*curve];
}
function mkGlassMap(w,h,r,depth){
 const c=document.createElement("canvas");c.width=Math.max(2,Math.min(256,Math.ceil(w/2)));c.height=Math.max(2,Math.min(192,Math.ceil(h/2)));
 const ctx=c.getContext("2d"),img=ctx.createImageData(c.width,c.height),bezel=Math.max(3,Math.min(depth,h*.4,w*.4));
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
  const [dx,dy]=mkGlassVector((x+.5)*w/c.width,(y+.5)*h/c.height,w,h,r,bezel),i=(y*c.width+x)*4;
  img.data[i]=Math.round(128+dx*115);img.data[i+1]=Math.round(128+dy*115);img.data[i+2]=128;img.data[i+3]=255;
 }
 ctx.putImageData(img,0,0);return c.toDataURL("image/png");
}
const mkGlassDefaults=Object.freeze({glassProfile:"fluid",glassFrequency:24,glassStrength:38,glassDepth:16,glassBlur:6,glassTint:18});
function mkGlassProfile(value){return value==="lens"?"lens":"fluid"}
function mkGlassFlowScale(strength,height,profile){return profile==="fluid"?strength*1.75*Math.min(1,Math.max(.35,height/96)):0}
function mkResetGlassTuning(target){Object.assign(target,mkGlassDefaults)}
const mkGlassMaps=new Map();
function mkGlassCachedMap(key,w,h,r,depth){if(!mkGlassMaps.has(key)){if(mkGlassMaps.size>=40)mkGlassMaps.delete(mkGlassMaps.keys().next().value);mkGlassMaps.set(key,mkGlassMap(w,h,r,depth))}return mkGlassMaps.get(key)}
const mkGlassNodes=new Map();let mkGlassSvg=null,mkGlassId=0,mkGlassRAF=0,mkGlassResize=null;
const mkGlassTargets=".workspace-header,.workspace-rail,.reader-chrome,.reader-bottom,.dialog[open],.card:not(.mk-title),.activity-card,.source-card,.online-status,.mk-hosted-notice,.embedded-toolbar,.workspace-switch button.active,.mk-glass-preview,.btn,.icon-btn,.field";
function mkGlassSupportsLens(){
 // WebKit/Gecko can parse filter URLs without rendering the backdrop lens.
 return /(?:Chrome|Chromium|Edg)\//.test(navigator.userAgent)&&!/Android|CriOS|EdgiOS/.test(navigator.userAgent)&&CSS.supports("backdrop-filter",'url("#mk-glass-probe")');
}
function mkGlassSchedule(){if(!mkGlassRAF)mkGlassRAF=requestAnimationFrame(()=>{mkGlassRAF=0;mkGlassRefresh()})}
function mkGlassPriority(el){
 // Real controls receive the optical budget before large decorative surfaces.
 return (el.closest("dialog[open]")?8:0)+(el.matches(".btn,.icon-btn,.field,.workspace-switch button.active")?4:0)+(el.closest(".workspace-header,.reader-chrome,.reader-bottom,.embedded-toolbar")?2:0);
}
function mkGlassRefresh(){
 const root=document.documentElement,enabled=root.dataset.glass==="on"&&root.dataset.glassEngine==="lens"&&!matchMedia("(prefers-reduced-transparency: reduce)").matches;
 const items=enabled?[...document.querySelectorAll(mkGlassTargets)].filter(el=>{const b=el.getBoundingClientRect();return b.width>8&&b.height>8&&b.bottom>=-100&&b.top<=innerHeight+100&&b.right>0&&b.left<innerWidth}).sort((a,b)=>mkGlassPriority(b)-mkGlassPriority(a)).slice(0,72):[];
 const keep=new Set(items);
 for(const [el,record] of mkGlassNodes)if(!keep.has(el)){record.filter.remove();el.style.removeProperty("--mk-glass-lens");el.style.removeProperty("backdrop-filter");el.removeAttribute("data-mk-lens");mkGlassResize?.unobserve(el);mkGlassNodes.delete(el)}
 if(!items.length)return;
 const ns="http://www.w3.org/2000/svg",svgEl=name=>document.createElementNS(ns,name);
 if(!mkGlassSvg){mkGlassSvg=svgEl("svg");mkGlassSvg.setAttribute("width","0");mkGlassSvg.setAttribute("height","0");mkGlassSvg.setAttribute("aria-hidden","true");mkGlassSvg.style.cssText="position:fixed;pointer-events:none;overflow:hidden";document.body.append(mkGlassSvg)}
 if(!mkGlassResize&&typeof ResizeObserver==="function")mkGlassResize=new ResizeObserver(mkGlassSchedule);
 for(const el of items){
  const w=el.offsetWidth||Math.round(el.getBoundingClientRect().width),h=el.offsetHeight||Math.round(el.getBoundingClientRect().height);
  const radius=Math.min(w/2,h/2,parseFloat(getComputedStyle(el).borderTopLeftRadius)||0),depth=mkGlassNumber(settings.glassDepth,mkGlassDefaults.glassDepth,4,32),key=[w,h,radius,depth].join(":");
  let record=mkGlassNodes.get(el);
  if(!record){
   const filter=svgEl("filter"),noise=svgEl("feTurbulence"),flow=svgEl("feDisplacementMap"),image=svgEl("feImage"),map=svgEl("feDisplacementMap"),id="mk-lens-"+ ++mkGlassId;
   for(const [k,v] of Object.entries({id,x:"0",y:"0",width:"100%",height:"100%","color-interpolation-filters":"sRGB"}))filter.setAttribute(k,v);
   for(const [k,v] of Object.entries({type:"fractalNoise",baseFrequency:".024",numOctaves:"2",seed:"19",result:"flowMap"}))noise.setAttribute(k,v);
   for(const [k,v] of Object.entries({in:"SourceGraphic",in2:"flowMap",xChannelSelector:"R",yChannelSelector:"G",result:"flowed"}))flow.setAttribute(k,v);
   for(const [k,v] of Object.entries({x:"0",y:"0",preserveAspectRatio:"none",result:"lensMap"}))image.setAttribute(k,v);
   for(const [k,v] of Object.entries({in:"flowed",in2:"lensMap",xChannelSelector:"R",yChannelSelector:"G"}))map.setAttribute(k,v);
   filter.append(noise,flow,image,map);mkGlassSvg.append(filter);record={filter,noise,flow,image,map,key:""};mkGlassNodes.set(el,record);
   el.style.setProperty("--mk-glass-lens",'url("#'+id+'")');el.style.setProperty("backdrop-filter",'blur(var(--mk-glass-blur,6px)) url("#'+id+'") saturate(145%)');el.dataset.mkLens="true";mkGlassResize?.observe(el);
  }
  const profile=mkGlassProfile(settings.glassProfile),strength=mkGlassNumber(settings.glassStrength,mkGlassDefaults.glassStrength,0,48);
  const frequency=mkGlassNumber(settings.glassFrequency,mkGlassDefaults.glassFrequency,6,60)/1000;
  record.noise.setAttribute("baseFrequency",String(frequency));
  record.flow.setAttribute("scale",String(mkGlassFlowScale(strength,h,profile)));
  record.map.setAttribute("scale",String(profile==="fluid"?strength*.6:strength));
  if(record.key!==key){record.image.setAttribute("width",String(w));record.image.setAttribute("height",String(h));record.image.setAttribute("href",mkGlassCachedMap(key,w,h,radius,depth));record.key=key}
 }
}
function mkApplyGlass(){
 const root=document.documentElement;root.dataset.glass=mkGlassMode(settings.theme,settings.glassEnabled)?"on":"off";root.dataset.glassEngine=mkGlassSupportsLens()?"lens":"frost";root.dataset.glassProfile=mkGlassProfile(settings.glassProfile);root.dataset.glassTone=getComputedStyle(root).colorScheme.includes("light")?"light":"dark";
 root.style.setProperty("--mk-glass-tint",String(mkGlassNumber(settings.glassTint,mkGlassDefaults.glassTint,0,80)/100));root.style.setProperty("--mk-glass-blur",mkGlassNumber(settings.glassBlur,mkGlassDefaults.glassBlur,0,14)+"px");mkGlassSchedule();
}
function mkGlassPicker(){
 const builtIn=mkGlassMode(settings.theme,false);
 return '<fieldset class="mk-motion-settings" id="mk-glass-settings"><legend class="label">Surface material</legend><label class="mk-motion-row"><span><strong>Liquid Glass</strong><small>Apply refractive glass to the current palette.</small></span><input id="mk-glass-enabled" type="checkbox" role="switch" '+(mkGlassMode(settings.theme,settings.glassEnabled)?"checked":"")+(builtIn?" disabled":"")+'></label><div><label class="label" for="mk-glass-profile">Optical profile</label><select class="field" id="mk-glass-profile"><option value="fluid" '+(mkGlassProfile(settings.glassProfile)==="fluid"?"selected":"")+'>Fluid ripple</option><option value="lens" '+(mkGlassProfile(settings.glassProfile)==="lens"?"selected":"")+'>Clear lens</option></select></div><div class="mk-glass-preview-stage"><div class="mk-glass-preview card rounded-2xl p-4"><strong>Material preview</strong><div class="mk-glass-preview-controls" aria-hidden="true"><span class="btn">Button</span><span class="btn btn-primary">Active</span><span class="field">Input field</span></div></div></div><p id="mk-glass-status" class="text-xs text-muted"></p>'+[["strength","Refraction",mkGlassDefaults.glassStrength,0,48,""],["frequency","Ripple frequency",mkGlassDefaults.glassFrequency,6,60,""],["depth","Bezel depth",mkGlassDefaults.glassDepth,4,32,"px"],["blur","Frost",mkGlassDefaults.glassBlur,0,14,"px"],["tint","Tint",mkGlassDefaults.glassTint,0,80,"%"]].map(([key,label,def,min,max,suffix])=>{const value=mkGlassNumber(settings["glass"+key[0].toUpperCase()+key.slice(1)],def,min,max);return '<div><label class="label" for="mk-glass-'+key+'">'+label+' <span class="float-right" id="mk-glass-'+key+'-value">'+value+suffix+'</span></label><input id="mk-glass-'+key+'" type="range" min="'+min+'" max="'+max+'" value="'+value+'" class="w-full"></div>'}).join("")+'<div class="mk-glass-reset-row"><span class="text-xs text-muted">Restore material tuning only.</span><button type="button" id="mk-glass-reset" class="btn">Reset tuning</button></div></fieldset>';
}
function mkBindGlass(){
 const field=$("#mk-glass-enabled");if(!field)return;
 const sync=()=>{field.checked=mkGlassMode(settings.theme,settings.glassEnabled);field.disabled=mkGlassMode(settings.theme,false);$("#mk-glass-status").textContent=mkGlassSupportsLens()?"Fluid displacement and lens refraction available.":"Frosted-glass fallback on this engine.";$("#mk-glass-profile").disabled=!field.checked||!mkGlassSupportsLens();$("#mk-glass-profile").value=mkGlassProfile(settings.glassProfile);for(const key of ["strength","frequency","depth","blur","tint"])$("#mk-glass-"+key).disabled=!field.checked||(["strength","depth","frequency"].includes(key)&&!mkGlassSupportsLens())||(key==="frequency"&&mkGlassProfile(settings.glassProfile)==="lens")};
 $("#mk-glass-profile").onchange=e=>{settings.glassProfile=mkGlassProfile(e.target.value);saveSettings();sync()};
 field.onchange=()=>{settings.glassEnabled=field.checked;saveSettings();sync()};
 for(const [key,suffix] of [["strength",""],["frequency",""],["depth","px"],["blur","px"],["tint","%"]])$("#mk-glass-"+key).oninput=e=>{settings["glass"+key[0].toUpperCase()+key.slice(1)]=Number(e.target.value);$("#mk-glass-"+key+"-value").textContent=e.target.value+suffix;saveSettings()};
 $("#mk-glass-reset").onclick=()=>{mkResetGlassTuning(settings);for(const [key,suffix] of [["strength",""],["frequency",""],["depth","px"],["blur","px"],["tint","%"]]){const input=$("#mk-glass-"+key);input.value=settings["glass"+key[0].toUpperCase()+key.slice(1)];$("#mk-glass-"+key+"-value").textContent=input.value+suffix;input.dispatchEvent(new Event("input",{bubbles:true}))}saveSettings();sync()};
 sync();
}
if(typeof document!=="undefined"&&typeof window!=="undefined"&&typeof MutationObserver==="function"){
 const observer=new MutationObserver(mkGlassSchedule);for(const el of [document.querySelector("#app"),document.querySelector("#dialog")])if(el)observer.observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:["open"]});
 window.addEventListener("resize",mkGlassSchedule,{passive:true});document.addEventListener("scroll",mkGlassSchedule,{capture:true,passive:true});matchMedia("(prefers-reduced-transparency: reduce)").addEventListener?.("change",mkGlassSchedule);
}
