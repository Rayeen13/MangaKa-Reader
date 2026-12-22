const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"../../shared/motion-settings.js"),"utf8");
new Function("assert",src+`
const settings={},document={documentElement:{dataset:{}}},elements={"#mk-motion-reduce":{},"#mk-motion-off":{}};
const $=key=>elements[key];const saveSettings=()=>mkApplyMotion();
assert.equal(mkMotionMode("bad"),"normal");mkApplyMotion();
assert.equal(document.documentElement.dataset.motion,"normal");
mkBindMotion();elements["#mk-motion-reduce"].checked=true;elements["#mk-motion-reduce"].onchange();
assert.equal(settings.motionMode,"reduced");assert.equal(document.documentElement.dataset.motion,"reduced");
elements["#mk-motion-off"].checked=true;elements["#mk-motion-off"].onchange();
assert.equal(settings.motionMode,"off");assert.equal(elements["#mk-motion-reduce"].disabled,true);
assert.match(mkMotionPicker(),/id="mk-motion-reduce"[^>]+disabled/);
elements["#mk-motion-off"].checked=false;elements["#mk-motion-off"].onchange();
assert.equal(settings.motionMode,"normal");assert.equal(elements["#mk-motion-reduce"].disabled,false);
`)(assert);
console.log("PASS: global motion preference, reduced/off switches, disabled conflict, normal fallback");
