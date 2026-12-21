const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const calls=[],states=new Map(),pages=new Map();
const invoke=async(name,args,options)=>{
 calls.push({name,args,options});
 if(name==='library_status')return {root:'C:\\reader\\mangas'};
 if(name==='library_write_page'){pages.set(options.headers['x-mangaka-page'],args);return null;}
 if(name==='library_read_page')return pages.get(args.page);
 if(name==='library_state_put'){states.set(args.key,args.value);return null;}
 if(name==='library_state_get')return states.get(args.key);
 if(name==='library_metadata'||name==='library_delete_series')return null;
 if(name==='connector_download')return Uint8Array.from([80,75,3,4]);
 return null;
};
const window={__TAURI__:{core:{invoke},event:{listen:async()=>()=>{}}}};
const context={window,document:{querySelector:()=>null},console,Blob,Uint8Array,ArrayBuffer,Map,Set,Promise,Object,String,Number,Error,Math,Date,setTimeout,clearTimeout,setInterval,clearInterval,requestAnimationFrame:fn=>fn()};
vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../host-bridge.js'),'utf8'),context);
(async()=>{
 const lib=window.MangaKaDesktop.library;
 const blob=new Blob([Uint8Array.of(137,80,78,71,13,10,26,10)],{type:'image/png'});
 await lib.writes([['pages',{id:'chapter-123|original|0',blob}],['series',{id:'series-123',title:'Test'}],['chapters',{id:'chapter-123'}]]);
 assert.equal(calls[0].name,'library_write_page');
 assert.equal(calls[0].options.headers['x-mangaka-mime'],'image/png');
 assert.equal(calls[1].name,'library_metadata');
 assert.equal((await lib.get('pages','chapter-123|original|0')).blob.type,'image/png');
 const a=lib.statePut('bookmarks',{pages:[1]});const b=lib.statePut('bookmarks',{pages:[2]});await Promise.all([a,b]);assert.deepEqual(await lib.stateGet('bookmarks'),{pages:[2]});
 await lib.deleteSeries('series-123');assert.equal(calls.at(-1).name,'library_delete_series');
 assert.equal((await window.MangaKaDesktop.connector.request('download',{session:'s',chapter:'c'},true)).byteLength,4);
 console.log('PASS: native binary page transport, metadata ordering, bookmark persistence ordering, complete deletion and binary download adapter.');
})().catch(e=>{console.error(e);process.exitCode=1});
