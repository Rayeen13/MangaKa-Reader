const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const js=fs.readFileSync(path.join(__dirname,"../../shared/glass-material.js"),"utf8");
vm.runInNewContext(js+`
 assert.equal(mkGlassMode("dark",false),false);
 assert.equal(mkGlassMode("dark",true),true);
 assert.equal(mkGlassMode("sakura",true),true);
 assert.equal(mkGlassMode("liquid-glass",false),true);
 assert.equal(mkGlassMode("liquid-glass-light",false),true);
 assert.equal(mkGlassNumber(999,28,0,48),48);assert.equal(mkGlassNumber(null,28,0,48),28);
 const target={theme:"sakura",glassEnabled:true,glassTint:80,glassDepth:32,glassBlur:14,glassStrength:0};mkResetGlassTuning(target);assert.equal(target.theme,"sakura");assert.equal(target.glassEnabled,true);assert.equal(target.glassTint,18);assert.equal(target.glassDepth,16);assert.equal(target.glassBlur,6);assert.equal(target.glassStrength,38);
 assert.equal(target.glassProfile,"fluid");assert.equal(target.glassFrequency,24);assert.equal(mkGlassProfile("invalid"),"fluid");assert.equal(mkGlassFlowScale(38,100,"lens"),0);assert.ok(mkGlassFlowScale(38,100,"fluid")>60);assert.ok(mkGlassFlowScale(38,35,"fluid")<mkGlassFlowScale(38,100,"fluid"));
 const vector=(x,y)=>mkGlassVector(x,y,180,100,14,16);
 assert.equal(vector(90,50).join(","),"0,0");
 assert.ok(vector(1,50)[0]<-.8);assert.ok(vector(179,50)[0]>.8);
 assert.ok(vector(90,1)[1]<-.8);assert.ok(vector(90,99)[1]>.8);
 assert.ok(Math.abs(vector(10,50)[0])<Math.abs(vector(1,50)[0]));
 assert.ok(vector(5,5).every(v=>v<0));
`,{assert});
console.log("PASS: theme-independent opt-in, built-in glass, bounded settings, neutral centre and beveled lens vectors");
