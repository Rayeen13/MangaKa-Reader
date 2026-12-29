// Local optical material: a procedural organic flow field plus a rounded lens.
// All inputs are generated locally; text is never passed through the filter.
function mkGlassMode(theme,enabled){return theme==="liquid-glass"||theme==="liquid-glass-light"||enabled===true}
function mkGlassNumber(value,fallback,min,max){return typeof value==="number"&&Number.isFinite(value)?Math.min(max,Math.max(min,value)):fallback}
function mkGlassDistance(x,y,w,h,r){
 const qx=Math.abs(x-w/2)-(w/2-r),qy=Math.abs(y-h/2)-(h/2-r);
 return Math.hypot(Math.max(qx,0),Math.max(qy,0))+Math.min(Math.max(qx,qy),0)-r;
}
function mkGlassSmooth(t){t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
function mkGlassVector(x,y,w,h,r,bezel,profile="lens",frequency=24){
 // The derivative of a rounded signed-distance field, averaged over a
 // finite neighbourhood, blends opposing normals at the medial axis.
 // Never choose a hard horizontal/vertical branch at deep bevel settings.
 r=Math.max(0,Math.min(r,w/2,h/2));
 const d=mkGlassDistance(x,y,w,h,r),e=Math.max(1,Math.min(12,bezel*.35));
 const distance=(a,b)=>mkGlassDistance(a,b,w,h,r);
 const nx=(distance(x+e,y)-distance(x-e,y))/(2*e),ny=(distance(x,y+e)-distance(x,y-e))/(2*e);
 const rim=mkGlassSmooth(1+d/bezel);
 // In Fluid Ripple mode the resting lens is still water, not a frozen
 // turbulence pattern. The moving wave is a separate optical layer.
 return [Math.max(-1,Math.min(1,nx*rim)),Math.max(-1,Math.min(1,ny*rim))];
}
function mkGlassBezel(w,h,depth){return Math.max(.5,Math.min(depth,Math.min(w,h)*.49))}
const mkRippleLifetime=1350;
// A reusable radial normal texture. Its concentric crests and troughs are
// smooth, with a neutral centre and perimeter. No time-dependent noise.
function mkRippleNormal(x,y,frequency){
 const d=Math.hypot(x,y);
 if(d>=1||d===0)return [0,0];
 const cycles=2+frequency/24;
 const envelope=mkGlassSmooth(d/.23)*mkGlassSmooth((1-d)/.19)*Math.exp(-Math.pow((d-.69)/.43,2));
 const v=Math.sin((d-.76)*Math.PI*2*cycles)*envelope;
 return [x/d*v,y/d*v];
}
function mkRipplePose(pulse,now,w,h){
 const t=Math.max(0,Math.min(1,(now-pulse.at)/mkRippleLifetime));
 // Reach the far edge of a control; large panels continue the same wave
 // beyond the cursor. Rise and decay both have zero end-point slope.
 const reach=Math.min(640,Math.max(80,Math.hypot(Math.max(pulse.x,w-pulse.x),Math.max(pulse.y,h-pulse.y))*1.25));
 return {radius:12+reach*t,amplitude:.36*mkGlassSmooth(t/.12)*mkGlassSmooth((1-t)/.70)};
}
const mkRippleTextures=new Map();
function mkRippleImage(frequency){
 if(mkRippleTextures.has(frequency))return mkRippleTextures.get(frequency);
 const c=document.createElement("canvas");c.width=c.height=192;
 const ctx=c.getContext("2d"),img=ctx.createImageData(c.width,c.height);
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
  const [dx,dy]=mkRippleNormal((x+.5)*2/c.width-1,(y+.5)*2/c.height-1,frequency),i=(y*c.width+x)*4;
  img.data[i]=Math.round(128+115*dx);img.data[i+1]=Math.round(128+115*dy);img.data[i+2]=128;img.data[i+3]=255;
 }
 ctx.putImageData(img,0,0);const href=c.toDataURL("image/png");
 if(mkRippleTextures.size>=12)mkRippleTextures.delete(mkRippleTextures.keys().next().value);
 mkRippleTextures.set(frequency,href);return href;
}
function mkGlassMap(w,h,r,depth,profile,frequency){
 const c=document.createElement("canvas");c.width=Math.max(2,Math.min(320,Math.ceil(w)));c.height=Math.max(2,Math.min(224,Math.ceil(h)));
 const ctx=c.getContext("2d"),img=ctx.createImageData(c.width,c.height),bezel=mkGlassBezel(w,h,depth);
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
  const [dx,dy]=mkGlassVector((x+.5)*w/c.width,(y+.5)*h/c.height,w,h,r,bezel,profile,frequency),i=(y*c.width+x)*4;
  img.data[i]=Math.round(128+dx*115);img.data[i+1]=Math.round(128+dy*115);img.data[i+2]=128;img.data[i+3]=255;
 }
 ctx.putImageData(img,0,0);return c.toDataURL("image/png");
}
function mkRippleMask(w,h,r,depth){
 const c=document.createElement("canvas");c.width=Math.max(2,Math.min(160,Math.ceil(w)));c.height=Math.max(2,Math.min(112,Math.ceil(h)));
 const ctx=c.getContext("2d"),img=ctx.createImageData(c.width,c.height),fade=Math.max(3,Math.min(15,mkGlassBezel(w,h,depth)*.7));
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
  const i=(y*c.width+x)*4,d=mkGlassDistance((x+.5)*w/c.width,(y+.5)*h/c.height,w,h,r);
  img.data[i]=img.data[i+1]=img.data[i+2]=255;img.data[i+3]=Math.round(255*mkGlassSmooth(-d/fade));
 }
 ctx.putImageData(img,0,0);return c.toDataURL("image/png");
}
const mkGlassPresets=Object.freeze({
 droplet:{label:"Water droplet",glassProfile:"lens",glassFrequency:24,glassStrength:48,glassDepth:12,glassBlur:1,glassTint:12,glassRadius:100},
 rounded:{label:"Rounded crystal",glassProfile:"lens",glassFrequency:24,glassStrength:42,glassDepth:14,glassBlur:3,glassTint:18,glassRadius:45},
 clear:{label:"Clear glass",glassProfile:"lens",glassFrequency:24,glassStrength:48,glassDepth:1,glassBlur:0,glassTint:8,glassRadius:100},
 deep:{label:"Deep lens",glassProfile:"lens",glassFrequency:24,glassStrength:48,glassDepth:32,glassBlur:0,glassTint:12,glassRadius:100},
 frost:{label:"Soft frost",glassProfile:"lens",glassFrequency:24,glassStrength:38,glassDepth:12,glassBlur:14,glassTint:40,glassRadius:100},
 fluid:{label:"Fluid ripple",glassProfile:"fluid",glassFrequency:24,glassStrength:38,glassDepth:16,glassBlur:2,glassTint:12,glassRadius:75}
});
const {label:mkGlassDefaultLabel,...mkGlassDefaultValues}=mkGlassPresets.droplet;
const mkGlassDefaults=Object.freeze(mkGlassDefaultValues);
const mkGlassFields=[["strength","Refraction",0,48,""],["frequency","Ripple frequency",6,60,""],["depth","Bezel depth",1,32,"px"],["blur","Blur",0,14,"px"],["tint","Frost / tint",0,80,"%"],["radius","Corner roundness",0,100,"%"]];
function mkGlassProperty(key){return "glass"+key[0].toUpperCase()+key.slice(1)}
function mkGlassProfile(value){return value==="fluid"?"fluid":"lens"}
function mkGlassRadius(value){return value>=100?999:Math.round(12+value*.75)}
function mkApplyGlassPreset(target,name){const preset=mkGlassPresets[name];if(!preset)return false;for(const key of Object.keys(mkGlassDefaults))target[key]=preset[key];target.glassRippleEnabled=name==="fluid";return true}
function mkGlassPresetName(target){return Object.keys(mkGlassPresets).find(name=>Object.keys(mkGlassDefaults).every(key=>(target[key]??mkGlassDefaults[key])===mkGlassPresets[name][key]))||"custom"}
function mkResetGlassTuning(target){Object.assign(target,mkGlassDefaults);target.glassRippleEnabled=false}
// A shared, declarative ripple contract. Component overrides beat category
// overrides, which beat the app default. Accessibility/material gates win.
const mkRippleGroups=[["background","Workspace background"],["controls","Buttons & fields"],["cards","Collection cards"],["panels","Panels & dialogs"],["chrome","Navigation & reader bars"]];
function mkRippleMode(value){return value==="on"||value==="off"?value:"inherit"}
function mkRippleEnabled(prefs){return typeof prefs.glassRippleEnabled==="boolean"?prefs.glassRippleEnabled:mkGlassProfile(prefs.glassProfile)==="fluid"}
function mkRipplePolicy(global,group,component){
 const local=mkRippleMode(component),category=mkRippleMode(group);
 return local!=="inherit"?local==="on":category!=="inherit"?category==="on":global===true;
}
function mkRippleGroup(el){
 if(mkRippleGroups.some(([group])=>group===el.dataset.mkRippleGroup))return el.dataset.mkRippleGroup;
 if(el.matches("#mk-ripple-background"))return "background";
 if(el.matches(".btn,.icon-btn,.field,.workspace-switch button,.workspace-nav-item,.mk-reader-segment"))return "controls";
 if(el.matches(".card:not(.mk-glass-preview),.activity-card,.source-card,.mk-title,.mk-offline-card,.mk-offline-list-card"))return "cards";
 if(el.matches(".workspace-header,.workspace-rail,.reader-chrome,.reader-bottom,.embedded-toolbar,.mk-webtabs,.mk-webtab"))return "chrome";
 return "panels";
}
function mkRippleAllowed(el,root=document.documentElement){
 return mkRipplePolicy(root.dataset.rippleEnabled==="on",root.getAttribute("data-ripple-"+mkRippleGroup(el)),el.dataset.mkRipple);
}
function mkRippleBackground(root,enabled){
 const app=document.querySelector("#app");if(!app)return;
 let layer=app.querySelector(":scope > #mk-ripple-background");
 const use=enabled&&mkGlassCanRipple()&&mkRipplePolicy(root.dataset.rippleEnabled==="on",root.dataset.rippleBackground,"inherit")&&app.querySelector(".workspace-header")&&!app.querySelector(".reader-shell");
 if(!use){if(layer){mkRippleDetach(layer);layer.remove()}return}
 if(!layer){
  layer=document.createElement("div");layer.id="mk-ripple-background";layer.setAttribute("aria-hidden","true");layer.dataset.mkRippleGroup="background";app.prepend(layer);
 }
 const box=app.getBoundingClientRect();layer.style.left=Math.max(0,box.left)+"px";layer.style.right=Math.max(0,innerWidth-box.right)+"px";
}
let mkNeutralHref;
function mkNeutralMap(){
 if(!mkNeutralHref){const c=document.createElement("canvas");c.width=c.height=1;const ctx=c.getContext("2d");ctx.fillStyle="#808080";ctx.fillRect(0,0,1,1);mkNeutralHref=c.toDataURL("image/png")}
 return mkNeutralHref;
}
const mkGlassMaps=new Map();
function mkGlassCachedMap(key,w,h,r,depth,profile,frequency){if(!mkGlassMaps.has(key)){if(mkGlassMaps.size>=40)mkGlassMaps.delete(mkGlassMaps.keys().next().value);mkGlassMaps.set(key,mkGlassMap(w,h,r,depth,profile,frequency))}return mkGlassMaps.get(key)}
const mkGlassNodes=new Map();let mkGlassSvg=null,mkGlassId=0,mkGlassRAF=0,mkGlassResize=null;
const mkGlassTargets="#mk-ripple-background,[data-mk-ripple=on],[data-mk-ripple-group],.workspace-header,.workspace-rail,.reader-chrome,.reader-bottom,.dialog[open],.card:not(.mk-title),.activity-card,.source-card,.online-status,.mk-hosted-notice,.embedded-toolbar,.workspace-switch button.active,.mk-glass-preview,.mk-glass-lens-sample,.btn,.icon-btn,.field,.workspace-nav-item.active,.workspace-nav-item[aria-current=page],.mk-reader-segment,.mk-webtabs,.mk-webtab";
// The static displacement map is NEVER replaced during motion. Each active
// surface gets two persistent radial textures, transformed and attenuated by
// SVG primitives. Changing numeric attributes avoids per-frame PNG encoding,
// decoding, resolution jumps and flicker. Existing waves finish independently.
const mkRippleSurfaces=new Map();let mkRippleRAF=0;
function mkGlassCanRipple(root=document.documentElement){
 return root.dataset.glass==="on"&&root.dataset.glassEngine==="lens"&&
  (root.dataset.motion||"normal")==="normal"&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&
  !matchMedia("(prefers-reduced-transparency: reduce)").matches&&!document.hidden;
}
function mkRippleAttach(el,record){
 const {w,h,radius,depth,frequency}=record.geometry,ns="http://www.w3.org/2000/svg",nodes=[];
 const region={x:0,y:0,width:w,height:h};
 const add=(name,attrs)=>{const node=document.createElementNS(ns,name);for(const [k,v] of Object.entries(attrs))node.setAttribute(k,String(v));record.filter.insertBefore(node,record.maps[0]);nodes.push(node);return node};
 add("feImage",{...region,href:mkRippleMask(w,h,radius,depth),preserveAspectRatio:"none",result:"waveMask"});
 add("feFlood",{...region,"flood-color":"#808080",result:"waveNeutral"});
 const slots=[];let input="lensMap";
 for(let i=0;i<2;i++){
  const image=add("feImage",{x:0,y:0,width:24,height:24,href:mkRippleImage(frequency),preserveAspectRatio:"none",result:"waveTexture"+i});
  add("feComposite",{...region,in:"waveTexture"+i,in2:"waveMask",operator:"in",result:"waveClipped"+i});
  add("feComposite",{...region,in:"waveClipped"+i,in2:"waveNeutral",operator:"over",result:"waveFull"+i});
  const mix=add("feComposite",{...region,in:input,in2:"waveFull"+i,operator:"arithmetic",k1:0,k2:1,k3:0,k4:0,result:"waveMixed"+i});
  slots.push({image,mix,pulse:null});input="waveMixed"+i;
 }
 record.maps.forEach(m=>m.setAttribute("in2",input));
 if(record.background)el.style.filter="url(#"+record.filter.id+")";
 const state={el,record,nodes,slots,last:null};mkRippleSurfaces.set(el,state);return state;
}
function mkRippleDetach(el){
 const state=mkRippleSurfaces.get(el);if(!state)return;
 state.record.maps.forEach(m=>m.setAttribute("in2","lensMap"));state.nodes.forEach(n=>n.remove());
 if(state.record.background)el.style.removeProperty("filter");
 el.removeAttribute("data-mk-rippling");mkRippleSurfaces.delete(el);
}
function mkGlassStopRipple(){
 if(mkRippleRAF)cancelAnimationFrame(mkRippleRAF);mkRippleRAF=0;
 for(const el of mkRippleSurfaces.keys())mkRippleDetach(el);
}
function mkGlassRippleFrame(now){
 mkRippleRAF=0;if(!mkGlassCanRipple()){mkGlassStopRipple();return}
 for(const [el,state] of mkRippleSurfaces){
  if(mkGlassNodes.get(el)!==state.record||!mkRippleAllowed(el)){mkRippleDetach(el);continue}
  const {w,h}=state.record.geometry;let living=false;
  for(const slot of state.slots){
   const pulse=slot.pulse;if(!pulse)continue;
   const {radius,amplitude}=mkRipplePose(pulse,now,w,h);
   if(now-pulse.at>=mkRippleLifetime){slot.pulse=null;slot.mix.setAttribute("k3","0");slot.mix.setAttribute("k4","0");continue}
   living=true;
   slot.image.setAttribute("x",String(pulse.x-radius));slot.image.setAttribute("y",String(pulse.y-radius));
   slot.image.setAttribute("width",String(2*radius));slot.image.setAttribute("height",String(2*radius));
   slot.mix.setAttribute("k3",String(amplitude));slot.mix.setAttribute("k4",String(-amplitude*128/255));
  }
  if(living)el.dataset.mkRippling="true";else mkRippleDetach(el);
 }
 if(mkRippleSurfaces.size)mkRippleRAF=requestAnimationFrame(mkGlassRippleFrame);
}
function mkRippleEmit(el,event){
 const record=mkGlassNodes.get(el);
 if(!record?.geometry||!mkRippleAllowed(el))return;
 const box=el.getBoundingClientRect();if(!box.width||!box.height||event.clientX<box.left||event.clientX>box.right||event.clientY<box.top||event.clientY>box.bottom)return;
 let state=mkRippleSurfaces.get(el);
 // Keep a dedicated budget for the workspace background: it never waits
 // for old component waves to finish. Other surfaces remain bounded.
 if(!state){const count=[...mkRippleSurfaces.values()].filter(s=>!s.record.background).length;if(!record.background&&count>=3)return;state=mkRippleAttach(el,record)}
 const now=performance.now(),x=(event.clientX-box.left)*record.geometry.w/box.width,y=(event.clientY-box.top)*record.geometry.h/box.height,last=state.last;
 if(last&&(now-last.at<220||Math.hypot(x-last.x,y-last.y)<Math.min(36,Math.min(record.geometry.w,record.geometry.h)*.4)))return;
 const slot=state.slots.find(s=>!s.pulse);if(!slot)return;
 slot.pulse=state.last={x,y,at:now};if(!mkRippleRAF)mkRippleRAF=requestAnimationFrame(mkGlassRippleFrame);
}
function mkGlassPointerMove(event){
 if(event.pointerType==="touch"||!mkGlassCanRipple())return;
 const target=event.target,app=target?.closest?.("#app");
 if(app&&!document.querySelector("dialog[open]"))mkRippleEmit(app.querySelector(":scope > #mk-ripple-background"),event);
 // No bubbling up to another optical surface when a child opts out. Its
 // parent art can still move independently via the background layer.
 const explicit=target?.closest?.("[data-mk-ripple=off],[data-mk-ripple=on]"),el=target?.closest?.("[data-mk-lens]");
 if(explicit?.dataset.mkRipple==="off"&&(!el||explicit===el||el.contains(explicit)))return;
 if(el)mkRippleEmit(el,event);
}
function mkGlassSupportsLens(){
 // WebKit/Gecko can parse filter URLs without rendering the backdrop lens.
 return /(?:Chrome|Chromium|Edg)\//.test(navigator.userAgent)&&!/Android|CriOS|EdgiOS/.test(navigator.userAgent)&&CSS.supports("backdrop-filter",'url("#mk-glass-probe")');
}
function mkGlassSchedule(){if(!mkGlassRAF)mkGlassRAF=requestAnimationFrame(()=>{mkGlassRAF=0;mkGlassRefresh()})}
function mkGlassPriority(el){
 // Real controls receive the optical budget before large decorative surfaces.
 return (el.id==="mk-ripple-background"?64:0)+(el.dataset.mkRipple==="on"?32:0)+(el.matches(".mk-glass-lens-sample,.mk-glass-preview")?16:0)+(el.closest("dialog[open]")?8:0)+(el.matches(".btn,.icon-btn,.field,.workspace-switch button.active")?4:0)+(el.closest(".workspace-header,.reader-chrome,.reader-bottom,.embedded-toolbar")?2:0);
}
function mkGlassRefresh(){
 const root=document.documentElement,enabled=root.dataset.glass==="on"&&root.dataset.glassEngine==="lens"&&!matchMedia("(prefers-reduced-transparency: reduce)").matches;
 mkRippleBackground(root,enabled);
 const items=enabled?[...document.querySelectorAll(mkGlassTargets)].filter(el=>{if(root.dataset.shellLayout==="inset"&&el.matches(".workspace-rail"))return false;const b=el.getBoundingClientRect();return b.width>8&&b.height>8&&b.bottom>=-100&&b.top<=innerHeight+100&&b.right>0&&b.left<innerWidth}).sort((a,b)=>mkGlassPriority(b)-mkGlassPriority(a)).slice(0,72):[];
 const keep=new Set(items);
 for(const [el,record] of mkGlassNodes)if(!keep.has(el)){mkRippleDetach(el);record.filter.remove();el.style.removeProperty("--mk-glass-lens");el.style.removeProperty("backdrop-filter");el.removeAttribute("data-mk-lens");mkGlassResize?.unobserve(el);mkGlassNodes.delete(el)}
 if(!items.length)return;
 const ns="http://www.w3.org/2000/svg",svgEl=name=>document.createElementNS(ns,name);
 if(!mkGlassSvg){mkGlassSvg=svgEl("svg");mkGlassSvg.setAttribute("width","0");mkGlassSvg.setAttribute("height","0");mkGlassSvg.setAttribute("aria-hidden","true");mkGlassSvg.style.cssText="position:fixed;pointer-events:none;overflow:hidden";document.body.append(mkGlassSvg)}
 if(!mkGlassResize&&typeof ResizeObserver==="function")mkGlassResize=new ResizeObserver(mkGlassSchedule);
 for(const el of items){
  const w=el.offsetWidth||Math.round(el.getBoundingClientRect().width),h=el.offsetHeight||Math.round(el.getBoundingClientRect().height);
  const background=el.id==="mk-ripple-background",radius=background?0:Math.min(w/2,h/2,parseFloat(getComputedStyle(el).borderTopLeftRadius)||0),depth=mkGlassNumber(settings.glassDepth,mkGlassDefaults.glassDepth,1,32),profile=mkGlassProfile(settings.glassProfile),frequency=mkGlassNumber(settings.glassFrequency,mkGlassDefaults.glassFrequency,6,60),key=[w,h,radius,depth,profile,frequency,background].join(":");
  let record=mkGlassNodes.get(el);
  if(!record){
   const filter=svgEl("filter"),image=svgEl("feImage"),maps=[],id="mk-lens-"+ ++mkGlassId;
   for(const [k,v] of Object.entries({id,x:"0",y:"0",width:"100%",height:"100%","color-interpolation-filters":"sRGB"}))filter.setAttribute(k,v);
   for(const [k,v] of Object.entries({x:"0",y:"0",preserveAspectRatio:"none",result:"lensMap"}))image.setAttribute(k,v);
   filter.append(image);
   // Three slightly different optical paths model dispersion at the rim.
   // Inspired by the public Hire Digital generator's exported SVG chain.
   if(background){
    const map=svgEl("feDisplacementMap");
    for(const [k,v] of Object.entries({in:"SourceGraphic",in2:"lensMap",xChannelSelector:"R",yChannelSelector:"G"}))map.setAttribute(k,v);
    filter.append(map);maps.push(map);
   }else{
   for(let channel=0;channel<3;channel++){
    const map=svgEl("feDisplacementMap"),matrix=svgEl("feColorMatrix");
    for(const [k,v] of Object.entries({in:"SourceGraphic",in2:"lensMap",xChannelSelector:"R",yChannelSelector:"G",result:"ray"+channel}))map.setAttribute(k,v);
    const values=Array(20).fill(0);values[channel*5+channel]=1;values[18]=1;
    for(const [k,v] of Object.entries({in:"ray"+channel,type:"matrix",values:values.join(" "),result:"colour"+channel}))matrix.setAttribute(k,v);
    filter.append(map,matrix);maps.push(map);
   }
   for(const [a,b,out] of [["colour0","colour1","rg"],["rg","colour2","rgb"]]){
    const blend=svgEl("feBlend");for(const [k,v] of Object.entries({in:a,in2:b,mode:"screen",result:out}))blend.setAttribute(k,v);filter.append(blend);
   }
   }
   mkGlassSvg.append(filter);record={filter,image,maps,key:"",background};mkGlassNodes.set(el,record);
   el.style.setProperty("--mk-glass-lens",'url("#'+id+'")');if(!background)el.style.setProperty("backdrop-filter",'blur(var(--mk-glass-blur,1px)) url("#'+id+'") blur(.35px) saturate(1.5) brightness(var(--mk-lens-brightness,1.07))');el.dataset.mkLens="true";mkGlassResize?.observe(el);
  }
  const strength=mkGlassNumber(settings.glassStrength,mkGlassDefaults.glassStrength,0,48);
  // Sample towards the lens centre, not beyond the rectangular filter region.
  // Smaller controls get proportionally less displacement.
  const power=background?Math.min(strength*2.8,120):Math.min(strength*2.5,Math.min(w,h)*1.35);
  record.maps.forEach((map,i)=>map.setAttribute("scale",String(-power*(1-i*.022))));
  if(record.key!==key){
   mkRippleDetach(el);
   record.geometry={w,h,radius,depth,profile,frequency};record.staticHref=background?mkNeutralMap():mkGlassCachedMap(key,w,h,radius,depth,profile,frequency);
   record.image.setAttribute("width",String(w));record.image.setAttribute("height",String(h));record.image.setAttribute("href",record.staticHref);record.key=key
  }

 }
}
function mkApplyGlass(){
 const root=document.documentElement;root.dataset.glass=mkGlassMode(settings.theme,settings.glassEnabled)?"on":"off";root.dataset.glassEngine=mkGlassSupportsLens()?"lens":"frost";root.dataset.glassProfile=mkGlassProfile(settings.glassProfile);root.dataset.glassTone=getComputedStyle(root).colorScheme.includes("light")?"light":"dark";
 root.dataset.rippleEnabled=mkRippleEnabled(settings)?"on":"off";
 for(const [group] of mkRippleGroups)root.setAttribute("data-ripple-"+group,mkRippleMode(settings.glassRippleGroups?.[group]));
 if(!mkGlassCanRipple())mkGlassStopRipple();else for(const el of mkRippleSurfaces.keys())if(!mkRippleAllowed(el))mkRippleDetach(el);
 root.style.setProperty("--mk-glass-radius",mkGlassRadius(mkGlassNumber(settings.glassRadius,mkGlassDefaults.glassRadius,0,100))+"px");root.style.setProperty("--mk-glass-tint",String(mkGlassNumber(settings.glassTint,mkGlassDefaults.glassTint,0,80)/100));root.style.setProperty("--mk-glass-blur",mkGlassNumber(settings.glassBlur,mkGlassDefaults.glassBlur,0,14)+"px");mkGlassSchedule();
}
function mkRipplePicker(){
 return '<label class="mk-motion-row"><span><strong>Ripple throughout app</strong><small>Default for every glass component.</small></span><input id="mk-ripple-enabled" type="checkbox" role="switch" '+(mkRippleEnabled(settings)?"checked":"")+'></label><details class="mk-ripple-overrides"><summary>Component ripple overrides</summary><div class="mk-ripple-groups">'+mkRippleGroups.map(([group,label])=>'<label for="mk-ripple-'+group+'-mode">'+label+'<select class="field" id="mk-ripple-'+group+'-mode"><option value="inherit">App default</option><option value="on">On</option><option value="off">Off</option></select></label>').join("")+'</div></details>';
}
function mkGlassPicker(){
 const builtIn=mkGlassMode(settings.theme,false);
 return '<fieldset class="mk-motion-settings" id="mk-glass-settings"><legend class="label">Surface material</legend><label class="mk-motion-row"><span><strong>Liquid Glass</strong><small>Apply refractive glass to the current palette.</small></span><input id="mk-glass-enabled" type="checkbox" role="switch" '+(mkGlassMode(settings.theme,settings.glassEnabled)?"checked":"")+(builtIn?" disabled":"")+'></label><div><div class="label">Glass presets <span id="mk-glass-custom" class="float-right text-muted" hidden>Custom tuning</span></div><div id="mk-glass-preset" class="mk-glass-presets" role="group" aria-label="Glass presets">'+Object.entries(mkGlassPresets).map(([name,p])=>'<button type="button" class="mk-preset-card" data-glass-preset="'+name+'" aria-pressed="false"><span class="mk-preset-swatch" style="--sample-radius:'+Math.min(100,p.glassRadius)+'%;--sample-blur:'+p.glassBlur/2+'px;--sample-tint:'+p.glassTint/100+'"><i></i></span><span>'+p.label+'</span></button>').join("")+'</div></div><div><label class="label" for="mk-glass-profile">Optical profile</label><select class="field" id="mk-glass-profile"><option value="lens">Clear lens</option><option value="fluid">Fluid ripple</option></select></div>'+mkRipplePicker()+'<div class="mk-glass-preview-stage"><div class="mk-glass-lens-stage"><div class="mk-glass-lens-sample"><strong>Liquid Glass</strong></div></div><div class="mk-glass-preview card rounded-2xl p-4"><strong>Material preview</strong><div class="mk-glass-preview-controls" aria-hidden="true"><span class="btn">Button</span><span class="btn btn-primary">Active</span><span class="field">Input field</span></div></div></div><p id="mk-glass-status" class="text-xs text-muted"></p><div class="mk-glass-sliders">'+mkGlassFields.map(([key,label,min,max,suffix])=>{const prop=mkGlassProperty(key),value=mkGlassNumber(settings[prop],mkGlassDefaults[prop],min,max);return '<div><label class="label" for="mk-glass-'+key+'">'+label+' <span class="float-right" id="mk-glass-'+key+'-value">'+value+suffix+'</span></label><input id="mk-glass-'+key+'" type="range" min="'+min+'" max="'+max+'" value="'+value+'" class="w-full"></div>'}).join("")+'</div><div class="mk-glass-reset-row"><span class="text-xs text-muted">Restore Water droplet preset.</span><button type="button" id="mk-glass-reset" class="btn">Reset tuning</button></div></fieldset>';
}
function mkBindGlass(){
 const field=$("#mk-glass-enabled");if(!field)return;
 const syncPreset=()=>{const name=mkGlassPresetName(settings);$("#mk-glass-custom").hidden=name!=="custom";for(const button of document.querySelectorAll("[data-glass-preset]")){button.disabled=!field.checked;button.setAttribute("aria-pressed",String(button.dataset.glassPreset===name))}};
 const sync=()=>{
  const optical=mkGlassSupportsLens();
  field.checked=mkGlassMode(settings.theme,settings.glassEnabled);field.disabled=mkGlassMode(settings.theme,false);
  $("#mk-glass-status").textContent=optical?((mkRippleEnabled(settings)||mkRippleGroups.some(([group])=>settings.glassRippleGroups?.[group]==="on"))?"Move your cursor over the glass to send out soft, expanding waves (normal motion).":"Rounded refraction available."):"Frosted-glass fallback on this engine.";
  $("#mk-glass-profile").disabled=!field.checked||!optical;$("#mk-glass-profile").value=mkGlassProfile(settings.glassProfile);
  $("#mk-ripple-enabled").checked=mkRippleEnabled(settings);$("#mk-ripple-enabled").disabled=!field.checked||!optical;
  for(const [group] of mkRippleGroups){const input=$("#mk-ripple-"+group+"-mode");input.value=mkRippleMode(settings.glassRippleGroups?.[group]);input.disabled=!field.checked||!optical}
  syncPreset();
  for(const [key,,min,max,suffix] of mkGlassFields){const input=$("#mk-glass-"+key),prop=mkGlassProperty(key),value=mkGlassNumber(settings[prop],mkGlassDefaults[prop],min,max);input.value=value;input.style.setProperty("--mk-range-progress",100*(value-min)/(max-min)+"%");$("#mk-glass-"+key+"-value").textContent=value+suffix;input.disabled=!field.checked||(["strength","depth","frequency"].includes(key)&&!optical)||(key==="frequency"&&!mkRippleEnabled(settings)&&!mkRippleGroups.some(([group])=>settings.glassRippleGroups?.[group]==="on"))}
 };
 $("#mk-glass-profile").onchange=e=>{settings.glassProfile=mkGlassProfile(e.target.value);settings.glassRippleEnabled=settings.glassProfile==="fluid";saveSettings();sync()};
 for(const button of document.querySelectorAll("[data-glass-preset]"))button.onclick=()=>{if(mkApplyGlassPreset(settings,button.dataset.glassPreset)){saveSettings();sync()}};
 $("#mk-ripple-enabled").onchange=e=>{settings.glassRippleEnabled=e.target.checked;saveSettings();sync()};
 for(const [group] of mkRippleGroups)$("#mk-ripple-"+group+"-mode").onchange=e=>{settings.glassRippleGroups={...settings.glassRippleGroups,[group]:mkRippleMode(e.target.value)};saveSettings();sync()};
 field.onchange=()=>{settings.glassEnabled=field.checked;saveSettings();sync()};
 for(const [key,suffix] of mkGlassFields.map(([k,,,,s])=>[k,s]))$("#mk-glass-"+key).oninput=e=>{settings[mkGlassProperty(key)]=Number(e.target.value);$("#mk-glass-"+key+"-value").textContent=e.target.value+suffix;syncPreset();saveSettings()};
 $("#mk-glass-reset").onclick=()=>{mkResetGlassTuning(settings);saveSettings();sync()};
 sync();
}
if(typeof document!=="undefined"&&typeof window!=="undefined"&&typeof MutationObserver==="function"){
 const observer=new MutationObserver(mkGlassSchedule);for(const el of [document.querySelector("#app"),document.querySelector("#dialog")])if(el)observer.observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:["open","data-mk-ripple","data-mk-ripple-group"]});
 document.addEventListener("pointermove",mkGlassPointerMove,{passive:true});
 window.addEventListener("blur",mkGlassStopRipple);document.addEventListener("visibilitychange",()=>{if(document.hidden)mkGlassStopRipple()});
 for(const preference of ["(prefers-reduced-motion: reduce)","(prefers-reduced-transparency: reduce)"])matchMedia(preference).addEventListener?.("change",()=>{if(!mkGlassCanRipple())mkGlassStopRipple();mkGlassSchedule()});
 window.addEventListener("resize",mkGlassSchedule,{passive:true});document.addEventListener("scroll",mkGlassSchedule,{capture:true,passive:true});matchMedia("(prefers-reduced-transparency: reduce)").addEventListener?.("change",mkGlassSchedule);
}
