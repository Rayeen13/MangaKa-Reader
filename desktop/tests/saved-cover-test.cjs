const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../desktop-ui.js'),'utf8');
const code=source.slice(source.indexOf('function desktopCoverUrl('));
const test=new Function('assert',`
 const safeWebUrl=value=>{try{const u=new URL(value);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:null}catch{return null}};
 const sourceDomain=value=>new URL(value).hostname;
 const esc=value=>String(value).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
 const onlineIntro=()=>'',desktopLayoutClass=()=> 'mk-collection mk-cards',coverPlaceholder=()=>'<span>placeholder</span>',btn=()=>'',say=()=>{};
 let savedSources=[],calls=0;
 const saveOnline=()=>calls++;
 ${code}
 return (async()=>{
  const url='https://example.org/title/a',cover='https://cdn.example.org/art.jpg',thumbnail='data:image/jpeg;base64,AAAA';
  desktopCoverThumbnail=async value=>value===cover?thumbnail:'';
  await desktopSaveSeriesReference({url,title:'A',cover});
  assert.equal(savedSources[0].coverData,thumbnail);
  assert.equal(savedSources[0].coverUrl,cover);
  assert.match(desktopSavedView(),/class="mk-saved-cover"/);
  assert.ok(desktopSavedView().includes(thumbnail));
  await desktopSaveSeriesReference({url,title:'A'});assert.equal(savedSources[0].coverData,thumbnail);
  assert.equal(savedSources.length,1);
  await desktopSaveSeriesReference({url:'https://other.example.org/title/a',title:'A',cover:'javascript:alert(1)'});
  assert.equal(savedSources.length,2);
  assert.equal(savedSources[0].coverData,'');
  assert.equal(desktopCoverUrl('https://user:pass@example.org/a'),null);
  assert.equal(desktopCoverData('data:image/svg+xml;base64,AAAA'),'');
  assert.equal(calls,3);
 })();
`);
test(assert).then(()=>console.log('PASS: saved source cover persistence, thumbnail rendering, safe fallback and separate source identities')).catch(e=>{console.error(e);process.exitCode=1});
