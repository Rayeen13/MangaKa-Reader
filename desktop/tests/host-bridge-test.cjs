const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const calls=[],states=new Map(),pages=new Map(),events=new Map();
const invoke=async(name,args,options)=>{
 calls.push({name,args,options});
 if(name==='library_status')return {root:'C:\\reader\\mangas'};
 if(name==='library_write_page'){pages.set(options.headers['x-mangaka-page'],args);return null;}
 if(name==='library_read_page')return pages.get(args.page);
 if(name==='library_state_put'){states.set(args.key,args.value);return null;}
 if(name==='library_state_get')return states.get(args.key);
 if(name==='library_metadata'||name==='library_delete_series')return null;
 if(name==='import_pick')return [{id:'picked-1',name:'Chapter 01.cbz',relativePath:'Series/English/Chapter 01.cbz',parentName:'English',size:4}];
 if(name==='import_read')return Uint8Array.from([80,75,3,4]);
 if(name==='guest_open')return 'site-test';
 if(name==='guest_url')return 'https://mangadex.org/titles';
 if(name==='connector_download')return Uint8Array.from([80,75,3,4]);
 return null;
};
const window={__TAURI__:{core:{invoke},event:{listen:async(name,callback)=>{events.set(name,callback);return ()=>{}}}}};
const context={window,URL,document:{querySelector:()=>null},console,Blob,Uint8Array,ArrayBuffer,Map,Set,Promise,Object,String,Number,Error,Math,Date,setTimeout,clearTimeout,setInterval,clearInterval,requestAnimationFrame:fn=>fn()};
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
 const desktop=window.MangaKaDesktop;
 const picked=await desktop.picker.choose(true);
 assert.equal(picked[0].webkitRelativePath,'Series/English/Chapter 01.cbz');
 assert.equal(picked[0].name,'Chapter 01.cbz');
 assert.equal(picked[0].parentName,'English');
 assert.equal((await picked[0].arrayBuffer()).byteLength,4);
 await desktop.openSite('https://mangadex.org/titles');
 let payload; desktop.onAction(async action=>{payload=action});
 await events.get('mangaka:guest-action')({payload:{label:'site-test',intent:'save',target:'https://mangadex.org/title/unique'}});
 assert.equal(payload.url,'https://mangadex.org/title/unique');
 assert.equal(calls.filter(c=>c.name==='guest_visibility').at(-2).args.visible,false);
 assert.equal(calls.filter(c=>c.name==='guest_visibility').at(-1).args.visible,true);
 payload=null;
 await events.get('mangaka:guest-action')({payload:{label:'site-test',intent:'save',target:'https://example.org/title'}});
 assert.equal(payload,null);
 await events.get('mangaka:guest-action')({payload:{label:'site-test',intent:'open-tab',target:'https://mangadex.org/chapter/unique'}});
 assert.equal(payload.intent,'open-tab');
 // Parking must retain the same guest, including when a card confirmation
 // is what opened the chapter list. Resizing must not show a parked guest.
 desktop.onAction(async action=>{if(action.intent==='download')await desktop.pauseSite()});
 const opens=calls.filter(c=>c.name==='guest_open').length;
 await events.get('mangaka:guest-action')({payload:{label:'site-test',intent:'download',target:'https://mangadex.org/title/unique'}});
 assert.equal(calls.at(-1).name,'guest_visibility');
 assert.equal(calls.at(-1).args.visible,false);
 const before=calls.length;
 desktop.setBounds({x:10,y:20,width:500,height:700});
 await Promise.resolve();
 assert.equal(calls.length,before,'Parked child should remain hidden');
 await desktop.resumeSite();
 assert.equal(calls.at(-1).name,'guest_bounds');
 assert.equal(calls.filter(c=>c.name==='guest_open').length,opens);
 assert.equal(calls.filter(c=>c.name==='guest_close').length,0);
 await desktop.pauseSite();
 await desktop.closeSite();
 console.log('PASS: native picker handles, binary read, card target routing, cross-site trust checks, guest visibility restoration, and new tabs.');
 console.log('PASS: native binary page transport, metadata ordering, bookmark persistence ordering, complete deletion and binary download adapter.');
})().catch(e=>{console.error(e);process.exitCode=1});
