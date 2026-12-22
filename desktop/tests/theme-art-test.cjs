const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const dir=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(dir,'theme-art.js'),'utf8');
const css=fs.readFileSync(path.join(dir,'theme-art.css'),'utf8');
const check=new Function('assert','fs','path','dir','css',source+`
 const settings={theme:"dark"},document={documentElement:{dataset:{}}};
 desktopApplyArt();assert.deepEqual(document.documentElement.dataset,{themeArt:"plain",motif:"graphite"});
 assert.equal(Object.keys(desktopMotifs).length,24);assert.equal(new Set(Object.values(desktopMotifs)).size,12);
 for(const [theme,motif] of Object.entries(desktopMotifs)){
  const svg=fs.readFileSync(path.join(dir,"theme-art",motif+".svg"),"utf8");
  assert.match(svg,/viewBox="0 0 [1-9][0-9]* [1-9][0-9]*"/);assert.doesNotMatch(svg,/<script|<foreignObject|(?:href|src)="https?:/i);
  assert.ok(css.includes('./theme-art/'+motif+'.svg'));
  settings.theme=theme;settings.themeArt="illustrated";desktopApplyArt();assert.equal(document.documentElement.dataset.motif,motif);assert.equal(document.documentElement.dataset.themeArt,"illustrated");
 }
 settings.themeArt="unknown";desktopApplyArt();assert.equal(document.documentElement.dataset.themeArt,"plain");
 assert.match(css,/#app:has\\\(\\.reader-shell\\\)\\{background-image:none\\}/);
`);
check(assert,fs,path,dir,css);
console.log('PASS: 24 palettes, 12 bundled SVG motifs, plain default, safe invalid mode, no remote artwork, reader background excluded');
