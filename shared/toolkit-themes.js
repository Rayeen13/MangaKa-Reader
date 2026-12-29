/* Portable, versioned theme data. Only validated values reach CSS. */
(function(root){
 'use strict';
 const colors=['canvas','surface','raised','ink','muted','accent','accent-ink'];
 const geometry={curve:[12,36,28],'control-radius':[4,24,10],'card-radius':[4,32,16],'layout-radius':[4,36,18],'pane-radius':[4,32,12],'component-gap':[4,24,10],'component-padding':[4,24,12],'control-height':[28,56,36]};
 const fonts={system:'system-ui,sans-serif',serif:'Georgia,serif',mono:'ui-monospace,monospace'};
 const triplet=v=>typeof v==='string'&&/^#([0-9a-f]{6})$/i.test(v)?v.slice(1).match(/../g).map(n=>parseInt(n,16)).join(' '):null;
 function normalize(theme){
  if(!theme||theme.version!==1||typeof theme.name!=='string'||!theme.name.trim()||theme.name.length>80||!['light','dark'].includes(theme.scheme)||!['full','reduced','off'].includes(theme.motion)||!Object.hasOwn(fonts,theme.font))throw Error('Unsupported theme format');
  const palette={},sizes={};
  for(const key of colors){const value=theme.palette?.[key];if(!triplet(value))throw Error('Invalid color: '+key);palette[key]=value.toLowerCase()}
  for(const [key,[min,max]] of Object.entries(geometry)){const value=theme.geometry?.[key];if(!Number.isInteger(value)||value<min||value>max)throw Error('Invalid size: '+key);sizes[key]=value}
  return {version:1,name:theme.name.trim(),scheme:theme.scheme,palette,geometry:sizes,motion:theme.motion,font:theme.font};
 }
 function apply(element,theme){
  const t=normalize(theme); // Validate everything before mutating the element.
  element.style.colorScheme=t.scheme;
  for(const key of colors)element.style.setProperty('--'+key,triplet(t.palette[key]));
  for(const [key,value] of Object.entries(t.geometry))element.style.setProperty('--rui-'+key,value+'px');
  element.style.setProperty('--rui-font',fonts[t.font]);element.dataset.ruiFont=t.font;element.dataset.motion=t.motion;
  return t;
 }
 function capture(element,name='Custom theme'){
  const style=getComputedStyle(element),palette={},sizes={};
  for(const key of colors){
   const c=style.getPropertyValue('--'+key).trim().split(/\s+/).map(Number);
   palette[key]='#'+c.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
  }
  for(const [key,[min,max,def]] of Object.entries(geometry)){const value=parseInt(style.getPropertyValue('--rui-'+key),10);sizes[key]=Number.isFinite(value)?Math.max(min,Math.min(max,value)):def}
  return normalize({version:1,name,scheme:style.colorScheme==='light'?'light':'dark',palette,geometry:sizes,motion:element.dataset.motion||'full',font:element.dataset.ruiFont||'system'});
 }
 function parse(json){if(typeof json!=='string'||json.length>16384)throw Error('Theme JSON is too large or invalid');return normalize(JSON.parse(json))}
 function serialize(theme){return JSON.stringify(normalize(theme),null,2)}
 root.RiyanzeThemes=Object.freeze({normalize,apply,capture,parse,serialize,colors:Object.freeze(colors),geometry:Object.freeze(Object.fromEntries(Object.entries(geometry).map(([k,v])=>[k,Object.freeze([...v])]))),fonts:Object.freeze(fonts)});
 if(typeof module==='object'&&module.exports)module.exports=root.RiyanzeThemes;
})(globalThis);
