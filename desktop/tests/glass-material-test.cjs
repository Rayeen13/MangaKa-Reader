const assert=require("node:assert/strict"),vm=require("node:vm"),fs=require("node:fs"),path=require("node:path");
const js=fs.readFileSync(path.join(__dirname,"../../shared/glass-material.js"),"utf8");
vm.runInNewContext(js+`
 assert.equal(mkGlassMode("dark",false),false);
 assert.equal(mkGlassMode("dark",true),true);
 assert.equal(mkGlassMode("sakura",true),true);
 assert.equal(mkGlassMode("liquid-glass",false),true);
 assert.equal(mkGlassMode("liquid-glass-light",false),true);
 assert.equal(mkGlassNumber(999,28,0,48),48);assert.equal(mkGlassNumber(null,28,0,48),28);
 const target={theme:"sakura",glassEnabled:true,glassTint:80,glassDepth:32,glassBlur:14,glassStrength:0};
 mkResetGlassTuning(target);assert.equal(target.theme,"sakura");assert.equal(target.glassEnabled,true);
 assert.equal(mkGlassPresetName(target),"droplet");assert.equal(target.glassRadius,100);assert.equal(target.glassDepth,12);
 for(const name of Object.keys(mkGlassPresets)){assert.ok(mkApplyGlassPreset(target,name));assert.equal(mkGlassPresetName(target),name)}
 target.glassDepth=21;assert.equal(mkGlassPresetName(target),"custom");assert.equal(mkGlassProfile("invalid"),"lens");
 assert.equal(mkRippleEnabled({glassProfile:"fluid"}),true);
 assert.equal(mkRippleEnabled({glassProfile:"lens"}),false);
 assert.equal(mkRippleEnabled({glassProfile:"fluid",glassRippleEnabled:false}),false);
 assert.equal(mkRipplePolicy(true,"inherit","inherit"),true);
 assert.equal(mkRipplePolicy(false,"on","inherit"),true);
 assert.equal(mkRipplePolicy(true,"off","inherit"),false);
 assert.equal(mkRipplePolicy(true,"on","off"),false);
 assert.equal(mkRipplePolicy(false,"off","on"),true);
 assert.equal(mkRipplePolicy(false,"invalid","invalid"),false);
  assert.equal(mkGlassRadius(100),999);assert.ok(mkGlassRadius(45)<mkGlassRadius(75));
 assert.ok(mkGlassBezel(120,30,32)<15);assert.equal(mkGlassBezel(180,100,1),1);
 // Deep bezels across the old diagonal seam must remain continuous,
 // including capsule ends and small controls.
 for(const [w,h,r] of [[180,100,14],[180,100,50],[120,32,16]]){
  const depth=mkGlassBezel(w,h,32);
  for(const profile of ["lens","fluid"]){
   const v=(x,y)=>mkGlassVector(x,y,w,h,r,depth,profile,24);
   for(let y=2;y<h-2;y+=2)for(let x=2;x<w-2;x+=2){
    const p=v(x,y);for(const q of [v(x+.2,y),v(x,y+.2)])assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])<.12,JSON.stringify({w,h,r,profile,x,y,p,q}));
   }
  }
 }
 const vector=(x,y)=>mkGlassVector(x,y,180,100,14,16);
 assert.equal(vector(90,50).join(","),"0,0");
 assert.ok(vector(1,50)[0]<-.8);assert.ok(vector(179,50)[0]>.8);
 assert.ok(vector(90,1)[1]<-.8);assert.ok(vector(90,99)[1]>.8);
 assert.ok(Math.abs(vector(10,50)[0])<Math.abs(vector(1,50)[0]));
 assert.ok(vector(5,5).every(v=>v<0));
 const pulse={x:90,y:50,at:0};
 const start=mkRipplePose(pulse,0,180,100),early=mkRipplePose(pulse,200,180,100),late=mkRipplePose(pulse,900,180,100),end=mkRipplePose(pulse,mkRippleLifetime,180,100);
 assert.equal(start.amplitude,0);assert.equal(end.amplitude,0);
 assert.ok(early.amplitude>.25&&late.amplitude<early.amplitude);
 assert.ok(start.radius<early.radius&&early.radius<late.radius&&late.radius<end.radius);
 for(let t=0;t<mkRippleLifetime;t+=16){
  const a=mkRipplePose(pulse,t,180,100),b=mkRipplePose(pulse,t+16,180,100);
  assert.ok(Math.abs(a.amplitude-b.amplitude)<.06);assert.ok(b.radius>=a.radius);
 }
 for(const frequency of [6,24,60]){
  assert.equal(mkRippleNormal(0,0,frequency).join(","),"0,0");
  assert.equal(mkRippleNormal(1,0,frequency).join(","),"0,0");
  for(let x=.01;x<1;x+=.01){
   const a=mkRippleNormal(x,0,frequency),b=mkRippleNormal(-x,0,frequency);
   assert.ok(Math.abs(a[0]+b[0])<1e-8);
   assert.ok(Math.abs(a[0]-mkRippleNormal(x+.001,0,frequency)[0])<.06);
  }
 }
 assert.equal(mkGlassVector(90,50,180,100,14,16,"fluid",24).join(","),"0,0","Fluid is calm at rest");
`,{assert});
console.log("PASS: theme-independent opt-in, built-in glass, bounded settings, six presets, bounded settings and continuous rounded lens vectors and continuous expanding and damped radial waves");
