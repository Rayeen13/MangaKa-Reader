const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {humanSize,fileSelectionSummary}=new Function(fs.readFileSync(path.join(__dirname,"../../web/file-size.js"),"utf8")+";return {humanSize,fileSelectionSummary}")();
assert.equal(humanSize(0),"0 B");assert.equal(humanSize(4),"4 B");assert.equal(humanSize(1024),"1.0 KB");
assert.equal(fileSelectionSummary(Array.from({length:58},()=>({size:4}))),"58 selected · 232 B");
assert.equal(fileSelectionSummary([{size:undefined}]),"1 selected · Size unavailable");
assert.equal(fileSelectionSummary([]),"No files selected");
console.log("PASS: real byte counts, tiny nonzero files never show 0 KB, unavailable size is explicit");
