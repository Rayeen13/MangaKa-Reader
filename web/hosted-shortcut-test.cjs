// Regression: the hosted keyboard handler must close over private reader state.
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),vm=require("node:vm");
const root=path.resolve(__dirname,"..");
const generated=fs.readFileSync(path.join(root,".pages-dist/index.html"),"utf8");
const scripts=[...generated.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]);
const handler=fs.readFileSync(path.join(__dirname,"theme-shortcut.js"),"utf8").replace(/\r\n/g,"\n").trim();
const reader=scripts.find(s=>s.includes('const $=s=>document.querySelector(s), app='));
assert.ok(reader,"Reader script missing");
assert.ok(reader.includes(handler),"Shortcut must be installed in the private reader scope");
assert.equal(scripts.filter(s=>s.includes(handler)).length,1,"Exactly one shortcut registration");
const start=reader.indexOf("const desktopThemePairs=");
const end=reader.indexOf("// Global motion preference",start);
assert.ok(start>=0&&end>start,"Paired theme implementation missing");
const sandbox={assert};
vm.runInNewContext(`(()=>{
 let saves=0,listener;
 const settings={theme:"liquid-glass"},dialog={open:false},window={addEventListener:(name,fn,capture)=>{assert.equal(name,"keydown");assert.equal(capture,true);listener=fn}};
 const saveSettings=()=>saves++;
 ${reader.slice(start,end)}
 ${handler}
 const event=(overrides={})=>({key:"u",target:{closest:()=>null},preventDefault(){this.defaultPrevented=true},...overrides});
 const first=event();listener(first);assert.equal(settings.theme,"liquid-glass-light");assert.equal(first.defaultPrevented,true);
 listener(event());assert.equal(settings.theme,"liquid-glass");
 listener(event({target:{closest:()=>({})}}));listener(event({ctrlKey:true}));listener(event({repeat:true}));
 dialog.open=true;listener(event());assert.equal(saves,2);assert.equal(settings.theme,"liquid-glass");
 })()`,sandbox);
console.log("PASS: Hosted shortcut shares reader closure, toggles both directions, respects input, modifiers and modal");
