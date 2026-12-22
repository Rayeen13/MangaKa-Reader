// Check semantic token contrast for the new companion palettes.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const css=fs.readFileSync(path.join(__dirname,'../theme-variants.css'),'utf8');
const palettes=[...css.matchAll(/:root\[data-theme=([^\]]+)\]\{([^}]+)\}/g)];
assert.equal(palettes.length,10);
const lum=rgb=>rgb.split(' ').map(Number).map(n=>n/255).map(n=>n<=.04045?n/12.92:((n+.055)/1.055)**2.4).reduce((sum,n,i)=>sum+n*[.2126,.7152,.0722][i],0);
const contrast=(a,b)=>{const x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
for(const [,id,body] of palettes){
 const vars=Object.fromEntries(body.split(';').map(s=>s.split(':')));
 assert.equal(vars['color-scheme'],id.endsWith('-light')?'light':'dark');
 for(const [fg,bg] of [['--ink','--canvas'],['--ink','--surface'],['--muted','--canvas'],['--muted','--surface'],['--accent','--surface'],['--accent-ink','--accent']]){
  const ratio=contrast(vars[fg],vars[bg]);
  assert.ok(ratio>=4.5,`${id} ${fg}/${bg} contrast ${ratio.toFixed(2)}`);
 }
}
console.log('PASS: all ten companion palettes have >=4.5:1 text/accent contrast on tested surfaces');
