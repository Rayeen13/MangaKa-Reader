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
 // Fluid variation is part of the same continuous field, not a second
 // rectangular turbulence filter. It fades out near the outer contour.
 const f=frequency/1000,flow=profile==="fluid"? .46*mkGlassSmooth(-d/Math.max(3,bezel*.5)):0;
 const u= flow?Math.sin((x*.83+y*.56)*f*3)+.4*Math.cos((y-x*.32)*f*4):0;
 const v= flow?Math.cos((y*.91-x*.42)*f*3)+.4*Math.sin((x+y*.27)*f*4):0;
 return [Math.max(-1,Math.min(1,nx*rim+u*flow)),Math.max(-1,Math.min(1,ny*rim+v*flow))];
}
function mkGlassBezel(w,h,depth){return Math.max(.5,Math.min(depth,Math.min(w,h)*.49))}
const mkRippleLifetime=680;
function mkGlassRippleVector(x,y,w,h,r,bezel,frequency,pulses,now){
 // A travelling, damped radial wave, not an animated highlight. The
 // displacement is added to the existing optical map and vanishes at the rim.
 const wavelength=Math.max(14,Math.min(68,36*24/frequency)),speed=Math.min(300,135+Math.min(w,h)*1.2);
 let dx=0,dy=0;
 for(const pulse of pulses){
  const age=now-pulse.at;if(age<0||age>=mkRippleLifetime)continue;
  const px=x-pulse.x,py=y-pulse.y,d=Math.hypot(px,py);
  const phase=(d-speed*age/1000)/wavelength;
  if(Math.abs(phase)>2)continue;
  const decay=Math.pow(1-age/mkRippleLifetime,1.4),ring=Math.exp(-phase*phase*2)*Math.sin(phase*Math.PI*2);
  const amplitude=.82*decay*ring/Math.max(1,d);
  dx+=px*amplitude;dy+=py*amplitude;
 }
 const edge=mkGlassSmooth(-mkGlassDistance(x,y,w,h,r)/Math.max(2,Math.min(10,bezel*.5)));
 return [Math.max(-.85,Math.min(.85,dx*edge)),Math.max(-.85,Math.min(.85,dy*edge))];
}
function mkGlassMap(w,h,r,depth,profile,frequency,pulses=null,now=0,surface=null){
 // Reuse a single low-resolution canvas and the static vector field for the
 // entire cursor interaction. The full-quality idle map stays cached separately.
 const buffer=surface||{};
 if(!buffer.canvas){
  const c=buffer.canvas=document.createElement("canvas");c.width=Math.max(2,Math.min(pulses?128:320,Math.ceil(w)));c.height=Math.max(2,Math.min(pulses?88:224,Math.ceil(h)));
  buffer.ctx=c.getContext("2d");buffer.img=buffer.ctx.createImageData(c.width,c.height);
  buffer.base=new Float32Array(c.width*c.height*2);
  const bezel=mkGlassBezel(w,h,depth);
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
   const [dx,dy]=mkGlassVector((x+.5)*w/c.width,(y+.5)*h/c.height,w,h,r,bezel,profile,frequency),i=(y*c.width+x)*2;
   buffer.base[i]=dx;buffer.base[i+1]=dy;
  }
 }
 const {canvas:c,ctx,img,base}=buffer,bezel=mkGlassBezel(w,h,depth);
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
  const px=(x+.5)*w/c.width,py=(y+.5)*h/c.height,i=(y*c.width+x)*4;
  let dx=base[i/2],dy=base[i/2+1];
  if(pulses){const [rx,ry]=mkGlassRippleVector(px,py,w,h,r,bezel,frequency,pulses,now);dx=Math.max(-1,Math.min(1,dx+rx));dy=Math.max(-1,Math.min(1,dy+ry))}
  img.data[i]=Math.round(128+dx*115);img.data[i+1]=Math.round(128+dy*115);img.data[i+2]=128;img.data[i+3]=255;
 }
 ctx.putImageData(img,0,0);return c.toDataURL("image/png");
}
const mkGlassPresets=Object.freeze({
 droplet:{label:"Water droplet",glassProfile:"lens",glassFrequency:24,glassStrength:48,glassDepth:12,glassBlur:1,glassTint:12,glassRadius:100},
 rounded:{label:"Rounded crystal",glassProfile:"lens",glassFrequency:24,glassStrength:42,glassDepth:14,glassBlur:3,glassTint:18,glassRadius:45},
 clear:{label:"Clear glass",glassProfile:"lens",glassFrequency:24,glassStrength:48,glassDepth:1,glassBlur:0,glassTint:8,glassRadius:100},
 deep:{label:"Deep lens",glassProfile:"lens",glassFrequency:24,glassStrength:48,glassDepth:32,glassBlur:0,glassTint:12,glassRadius:100},
 frost:{label:"Soft frost",glassProfile:"lens",glassFrequency:24,glassStrength:38,glassDepth:12,glassBlur:14,glassTint:40,glassRadius:100},
 fluid:{label:"Fluid ripple",glassProfile:"fluid",glassFrequency:24,glassStrength:38,glassDepth:16,glassBlur:6,glassTint:18,glassRadius:75}
});
const {label:mkGlassDefaultLabel,...mkGlassDefaultValues}=mkGlassPresets.droplet;
const mkGlassDefaults=Object.freeze(mkGlassDefaultValues);
const mkGlassFields=[["strength","Refraction",0,48,""],["frequency","Ripple frequency",6,60,""],["depth","Bezel depth",1,32,"px"],["blur","Blur",0,14,"px"],["tint","Frost / tint",0,80,"%"],["radius","Corner roundness",0,100,"%"]];
function mkGlassProperty(key){return "glass"+key[0].toUpperCase()+key.slice(1)}
function mkGlassProfile(value){return value==="fluid"?"fluid":"lens"}
function mkGlassRadius(value){return value>=100?999:Math.round(12+value*.75)}
function mkApplyGlassPreset(target,name){const preset=mkGlassPresets[name];if(!preset)return false;for(const key of Object.keys(mkGlassDefaults))target[key]=preset[key];return true}
function mkGlassPresetName(target){return Object.keys(mkGlassPresets).find(name=>Object.keys(mkGlassDefaults).every(key=>(target[key]??mkGlassDefaults[key])===mkGlassPresets[name][key]))||"custom"}
function mkResetGlassTuning(target){Object.assign(target,mkGlassDefaults)}
const mkGlassMaps=new Map();
function mkGlassCachedMap(key,w,h,r,depth,profile,frequency){if(!mkGlassMaps.has(key)){if(mkGlassMaps.size>=40)mkGlassMaps.delete(mkGlassMaps.keys().next().value);mkGlassMaps.set(key,mkGlassMap(w,h,r,depth,profile,frequency))}return mkGlassMaps.get(key)}
const mkGlassNodes=new Map();let mkGlassSvg=null,mkGlassId=0,mkGlassRAF=0,mkGlassResize=null;
const mkGlassTargets=".workspace-header,.workspace-rail,.reader-chrome,.reader-bottom,.dialog[open],.card:not(.mk-title),.activity-card,.source-card,.online-status,.mk-hosted-notice,.embedded-toolbar,.workspace-switch button.active,.mk-glass-preview,.mk-glass-lens-sample,.btn,.icon-btn,.field";
// One active optical surface at a time. No idle animation, no DOM reflow,
// and no animated map cache pollution: only its existing SVG image changes.
let mkRippleActive=null,mkRippleRAF=0;
function mkGlassCanRipple(root=document.documentElement){
 return root.dataset.glass==="on"&&root.dataset.glassEngine==="lens"&&root.dataset.glassProfile==="fluid"&&
  (root.dataset.motion||"normal")==="normal"&&!matchMedia("(prefers-reduced-motion: reduce)").matches&&
  !matchMedia("(prefers-reduced-transparency: reduce)").matches&&!document.hidden;
}
function mkGlassStopRipple(){
 if(mkRippleRAF)cancelAnimationFrame(mkRippleRAF);mkRippleRAF=0;
 if(mkRippleActive){const {el,record}=mkRippleActive;record.image.setAttribute("href",record.staticHref);el.removeAttribute("data-mk-rippling");mkRippleActive=null}
}
function mkGlassRippleFrame(now){
 mkRippleRAF=0;const state=mkRippleActive;
 if(!state||!mkGlassCanRipple()||mkGlassNodes.get(state.el)!==state.record){mkGlassStopRipple();return}
 state.pulses=state.pulses.filter(p=>now-p.at<mkRippleLifetime);
 if(!state.pulses.length){mkGlassStopRipple();return}
 if(now-state.lastFrame>=32){
  const {w,h,radius,depth,profile,frequency}=state.record.geometry;
  state.record.image.setAttribute("href",mkGlassMap(w,h,radius,depth,profile,frequency,state.pulses,now,state.surface));
  state.el.dataset.mkRippling="true";state.lastFrame=now;
 }
 mkRippleRAF=requestAnimationFrame(mkGlassRippleFrame);
}
function mkGlassPointerMove(event){
 if(event.pointerType==="touch"||!mkGlassCanRipple())return;
 const el=event.target?.closest?.("[data-mk-lens]"),record=mkGlassNodes.get(el);
 if(!record?.geometry||record.geometry.profile!=="fluid")return;
 const box=el.getBoundingClientRect();if(!box.width||!box.height)return;
 if(mkRippleActive?.el!==el){mkGlassStopRipple();mkRippleActive={el,record,pulses:[],surface:{},lastFrame:-Infinity}}
 const state=mkRippleActive,now=performance.now(),x=(event.clientX-box.left)*record.geometry.w/box.width,y=(event.clientY-box.top)*record.geometry.h/box.height,last=state.pulses.at(-1);
 if(last&&(now-last.at<42||Math.hypot(x-last.x,y-last.y)<2))return;
 state.pulses.push({x,y,at:now});if(state.pulses.length>4)state.pulses.shift();
 if(!mkRippleRAF)mkRippleRAF=requestAnimationFrame(mkGlassRippleFrame);
}
function mkGlassSupportsLens(){
 // WebKit/Gecko can parse filter URLs without rendering the backdrop lens.
 return /(?:Chrome|Chromium|Edg)\//.test(navigator.userAgent)&&!/Android|CriOS|EdgiOS/.test(navigator.userAgent)&&CSS.supports("backdrop-filter",'url("#mk-glass-probe")');
}
function mkGlassSchedule(){if(!mkGlassRAF)mkGlassRAF=requestAnimationFrame(()=>{mkGlassRAF=0;mkGlassRefresh()})}
function mkGlassPriority(el){
 // Real controls receive the optical budget before large decorative surfaces.
 return (el.matches(".mk-glass-lens-sample,.mk-glass-preview")?16:0)+(el.closest("dialog[open]")?8:0)+(el.matches(".btn,.icon-btn,.field,.workspace-switch button.active")?4:0)+(el.closest(".workspace-header,.reader-chrome,.reader-bottom,.embedded-toolbar")?2:0);
}
function mkGlassRefresh(){
 const root=document.documentElement,enabled=root.dataset.glass==="on"&&root.dataset.glassEngine==="lens"&&!matchMedia("(prefers-reduced-transparency: reduce)").matches;
 const items=enabled?[...document.querySelectorAll(mkGlassTargets)].filter(el=>{const b=el.getBoundingClientRect();return b.width>8&&b.height>8&&b.bottom>=-100&&b.top<=innerHeight+100&&b.right>0&&b.left<innerWidth}).sort((a,b)=>mkGlassPriority(b)-mkGlassPriority(a)).slice(0,72):[];
 const keep=new Set(items);
 for(const [el,record] of mkGlassNodes)if(!keep.has(el)){if(mkRippleActive?.el===el)mkGlassStopRipple();record.filter.remove();el.style.removeProperty("--mk-glass-lens");el.style.removeProperty("backdrop-filter");el.removeAttribute("data-mk-lens");mkGlassResize?.unobserve(el);mkGlassNodes.delete(el)}
 if(!items.length)return;
 const ns="http://www.w3.org/2000/svg",svgEl=name=>document.createElementNS(ns,name);
 if(!mkGlassSvg){mkGlassSvg=svgEl("svg");mkGlassSvg.setAttribute("width","0");mkGlassSvg.setAttribute("height","0");mkGlassSvg.setAttribute("aria-hidden","true");mkGlassSvg.style.cssText="position:fixed;pointer-events:none;overflow:hidden";document.body.append(mkGlassSvg)}
 if(!mkGlassResize&&typeof ResizeObserver==="function")mkGlassResize=new ResizeObserver(mkGlassSchedule);
 for(const el of items){
  const w=el.offsetWidth||Math.round(el.getBoundingClientRect().width),h=el.offsetHeight||Math.round(el.getBoundingClientRect().height);
  const radius=Math.min(w/2,h/2,parseFloat(getComputedStyle(el).borderTopLeftRadius)||0),depth=mkGlassNumber(settings.glassDepth,mkGlassDefaults.glassDepth,1,32),profile=mkGlassProfile(settings.glassProfile),frequency=profile==="fluid"?mkGlassNumber(settings.glassFrequency,mkGlassDefaults.glassFrequency,6,60):0,key=[w,h,radius,depth,profile,frequency].join(":");
  let record=mkGlassNodes.get(el);
  if(!record){
   const filter=svgEl("filter"),image=svgEl("feImage"),maps=[],id="mk-lens-"+ ++mkGlassId;
   for(const [k,v] of Object.entries({id,x:"0",y:"0",width:"100%",height:"100%","color-interpolation-filters":"sRGB"}))filter.setAttribute(k,v);
   for(const [k,v] of Object.entries({x:"0",y:"0",preserveAspectRatio:"none",result:"lensMap"}))image.setAttribute(k,v);
   filter.append(image);
   // Three slightly different optical paths model dispersion at the rim.
   // Inspired by the public Hire Digital generator's exported SVG chain.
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
   mkGlassSvg.append(filter);record={filter,image,maps,key:""};mkGlassNodes.set(el,record);
   el.style.setProperty("--mk-glass-lens",'url("#'+id+'")');el.style.setProperty("backdrop-filter",'blur(var(--mk-glass-blur,1px)) url("#'+id+'") blur(.35px) saturate(1.5) brightness(var(--mk-lens-brightness,1.07))');el.dataset.mkLens="true";mkGlassResize?.observe(el);
  }
  const strength=mkGlassNumber(settings.glassStrength,mkGlassDefaults.glassStrength,0,48);
  // Sample towards the lens centre, not beyond the rectangular filter region.
  // Smaller controls get proportionally less displacement.
  const power=Math.min(strength*2.5,Math.min(w,h)*1.35);
  record.maps.forEach((map,i)=>map.setAttribute("scale",String(-power*(1-i*.022))));
  if(record.key!==key){
   if(mkRippleActive?.el===el)mkGlassStopRipple();
   record.geometry={w,h,radius,depth,profile,frequency};record.staticHref=mkGlassCachedMap(key,w,h,radius,depth,profile,frequency);
   record.image.setAttribute("width",String(w));record.image.setAttribute("height",String(h));record.image.setAttribute("href",record.staticHref);record.key=key
  }

 }
}
function mkApplyGlass(){
 const root=document.documentElement;root.dataset.glass=mkGlassMode(settings.theme,settings.glassEnabled)?"on":"off";root.dataset.glassEngine=mkGlassSupportsLens()?"lens":"frost";root.dataset.glassProfile=mkGlassProfile(settings.glassProfile);root.dataset.glassTone=getComputedStyle(root).colorScheme.includes("light")?"light":"dark";
 if(mkRippleActive&&!mkGlassCanRipple())mkGlassStopRipple();
 root.style.setProperty("--mk-glass-radius",mkGlassRadius(mkGlassNumber(settings.glassRadius,mkGlassDefaults.glassRadius,0,100))+"px");root.style.setProperty("--mk-glass-tint",String(mkGlassNumber(settings.glassTint,mkGlassDefaults.glassTint,0,80)/100));root.style.setProperty("--mk-glass-blur",mkGlassNumber(settings.glassBlur,mkGlassDefaults.glassBlur,0,14)+"px");mkGlassSchedule();
}
function mkGlassPicker(){
 const builtIn=mkGlassMode(settings.theme,false);
 return '<fieldset class="mk-motion-settings" id="mk-glass-settings"><legend class="label">Surface material</legend><label class="mk-motion-row"><span><strong>Liquid Glass</strong><small>Apply refractive glass to the current palette.</small></span><input id="mk-glass-enabled" type="checkbox" role="switch" '+(mkGlassMode(settings.theme,settings.glassEnabled)?"checked":"")+(builtIn?" disabled":"")+'></label><div><div class="label">Glass presets <span id="mk-glass-custom" class="float-right text-muted" hidden>Custom tuning</span></div><div id="mk-glass-preset" class="mk-glass-presets" role="group" aria-label="Glass presets">'+Object.entries(mkGlassPresets).map(([name,p])=>'<button type="button" class="mk-preset-card" data-glass-preset="'+name+'" aria-pressed="false"><span class="mk-preset-swatch" style="--sample-radius:'+Math.min(100,p.glassRadius)+'%;--sample-blur:'+p.glassBlur/2+'px;--sample-tint:'+p.glassTint/100+'"><i></i></span><span>'+p.label+'</span></button>').join("")+'</div></div><div><label class="label" for="mk-glass-profile">Optical profile</label><select class="field" id="mk-glass-profile"><option value="lens">Clear lens</option><option value="fluid">Fluid ripple</option></select></div><div class="mk-glass-preview-stage"><div class="mk-glass-lens-stage"><div class="mk-glass-lens-sample"><strong>Liquid Glass</strong></div></div><div class="mk-glass-preview card rounded-2xl p-4"><strong>Material preview</strong><div class="mk-glass-preview-controls" aria-hidden="true"><span class="btn">Button</span><span class="btn btn-primary">Active</span><span class="field">Input field</span></div></div></div><p id="mk-glass-status" class="text-xs text-muted"></p><div class="mk-glass-sliders">'+mkGlassFields.map(([key,label,min,max,suffix])=>{const prop=mkGlassProperty(key),value=mkGlassNumber(settings[prop],mkGlassDefaults[prop],min,max);return '<div><label class="label" for="mk-glass-'+key+'">'+label+' <span class="float-right" id="mk-glass-'+key+'-value">'+value+suffix+'</span></label><input id="mk-glass-'+key+'" type="range" min="'+min+'" max="'+max+'" value="'+value+'" class="w-full"></div>'}).join("")+'</div><div class="mk-glass-reset-row"><span class="text-xs text-muted">Restore Water droplet preset.</span><button type="button" id="mk-glass-reset" class="btn">Reset tuning</button></div></fieldset>';
}
function mkBindGlass(){
 const field=$("#mk-glass-enabled");if(!field)return;
 const syncPreset=()=>{const name=mkGlassPresetName(settings);$("#mk-glass-custom").hidden=name!=="custom";for(const button of document.querySelectorAll("[data-glass-preset]")){button.disabled=!field.checked;button.setAttribute("aria-pressed",String(button.dataset.glassPreset===name))}};
 const sync=()=>{
  const optical=mkGlassSupportsLens();
  field.checked=mkGlassMode(settings.theme,settings.glassEnabled);field.disabled=mkGlassMode(settings.theme,false);
  $("#mk-glass-status").textContent=optical?(mkGlassProfile(settings.glassProfile)==="fluid"?"Move your cursor over the glass to create ripples (normal motion).":"Rounded refraction available."):"Frosted-glass fallback on this engine.";
  $("#mk-glass-profile").disabled=!field.checked||!optical;$("#mk-glass-profile").value=mkGlassProfile(settings.glassProfile);
  syncPreset();
  for(const [key,,min,max,suffix] of mkGlassFields){const input=$("#mk-glass-"+key),prop=mkGlassProperty(key),value=mkGlassNumber(settings[prop],mkGlassDefaults[prop],min,max);input.value=value;input.style.setProperty("--mk-range-progress",100*(value-min)/(max-min)+"%");$("#mk-glass-"+key+"-value").textContent=value+suffix;input.disabled=!field.checked||(["strength","depth","frequency"].includes(key)&&!optical)||(key==="frequency"&&mkGlassProfile(settings.glassProfile)==="lens")}
 };
 $("#mk-glass-profile").onchange=e=>{settings.glassProfile=mkGlassProfile(e.target.value);saveSettings();sync()};
 for(const button of document.querySelectorAll("[data-glass-preset]"))button.onclick=()=>{if(mkApplyGlassPreset(settings,button.dataset.glassPreset)){saveSettings();sync()}};
 field.onchange=()=>{settings.glassEnabled=field.checked;saveSettings();sync()};
 for(const [key,suffix] of mkGlassFields.map(([k,,,,s])=>[k,s]))$("#mk-glass-"+key).oninput=e=>{settings[mkGlassProperty(key)]=Number(e.target.value);$("#mk-glass-"+key+"-value").textContent=e.target.value+suffix;syncPreset();saveSettings()};
 $("#mk-glass-reset").onclick=()=>{mkResetGlassTuning(settings);saveSettings();sync()};
 sync();
}
if(typeof document!=="undefined"&&typeof window!=="undefined"&&typeof MutationObserver==="function"){
 const observer=new MutationObserver(mkGlassSchedule);for(const el of [document.querySelector("#app"),document.querySelector("#dialog")])if(el)observer.observe(el,{childList:true,subtree:true,attributes:true,attributeFilter:["open"]});
 document.addEventListener("pointermove",mkGlassPointerMove,{passive:true});
 window.addEventListener("blur",mkGlassStopRipple);document.addEventListener("visibilitychange",()=>{if(document.hidden)mkGlassStopRipple()});
 for(const preference of ["(prefers-reduced-motion: reduce)","(prefers-reduced-transparency: reduce)"])matchMedia(preference).addEventListener?.("change",()=>{if(!mkGlassCanRipple())mkGlassStopRipple()});
 window.addEventListener("resize",mkGlassSchedule,{passive:true});document.addEventListener("scroll",mkGlassSchedule,{capture:true,passive:true});matchMedia("(prefers-reduced-transparency: reduce)").addEventListener?.("change",mkGlassSchedule);
}
