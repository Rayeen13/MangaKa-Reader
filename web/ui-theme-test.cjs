const assert=require('node:assert/strict');
const themes=require('../shared/toolkit-themes.js');
const theme={version:1,name:'Custom',scheme:'dark',motion:'reduced',font:'system',palette:Object.fromEntries(themes.colors.map(x=>[x,'#137890'])),geometry:Object.fromEntries(Object.entries(themes.geometry).map(([key,range])=>[key,range[2]]))};
assert.deepEqual(themes.parse(themes.serialize(theme)),theme);
const style=new Map(),element={style:{setProperty:(key,value)=>style.set(key,value)},dataset:{}};
themes.apply(element,theme);
assert.equal(style.get('--canvas'),'19 120 144');
assert.equal(style.get('--rui-control-radius'),'10px');
assert.equal(element.dataset.motion,'reduced');
const before=JSON.stringify([...style]);
for(const invalid of [
 {...theme,version:2},{...theme,font:'url(https://example.com)'},{...theme,motion:'fast'},
 {...theme,palette:{...theme.palette,canvas:'red; background: url(x)'}},
 {...theme,geometry:{...theme.geometry,curve:1000}},{...theme,geometry:{...theme.geometry,curve:'20px'}},
 {...theme,palette:null}
])assert.throws(()=>themes.apply(element,invalid));
assert.equal(JSON.stringify([...style]),before);assert.throws(()=>themes.parse(' '.repeat(16385)));
console.log('Theme contract: round trip, token mapping, validation and atomic rejection passed');
