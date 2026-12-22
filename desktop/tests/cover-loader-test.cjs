const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../cover-loader.js'),'utf8');
const make=new Function(source.slice(0,source.indexOf('const desktopThumbnailCache='))+'return createThumbnailCache')();
(async()=>{
 let active=0,max=0,calls=0;
 const get=make(async u=>{calls++;active++;max=Math.max(max,active);await new Promise(r=>setTimeout(r,5));active--;return u==='bad'?'':u},{limit:3,concurrency:2});
 const output=await Promise.all(['a','a','b','c','bad'].map(get));
 assert.deepEqual(output,['a','a','b','c','']);assert.equal(calls,4);assert.equal(max,2);
 await get('bad');assert.equal(calls,4);await get('a');assert.equal(calls,5);
 console.log('PASS: lazy cover queue, concurrent limit, deduplication, bounded LRU and missing image fallback');
})().catch(e=>{console.error(e);process.exitCode=1});
