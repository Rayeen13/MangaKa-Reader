// Original QA content served via a real loopback HTTP server.
// Never use a real scanlation site or production downloader in this fixture.
const http=require('node:http');
const assert=require('node:assert/strict');
const listing={title:"MangaKa QA Fixture",grabber:"Test fixture",chapters:[
 {number:"1",language:"en",group:"QA",groups:["QA"],volume:"1"},
 {number:"2.1",language:"en",group:"QA",groups:["QA"],volume:"1"},
 {number:"3",language:"ja",group:"QA",groups:["QA"],volume:"2"},
 {number:"4",language:"en",locked:true}
],languages:{values:["en","ja"],all:true}};
const series='/qa-fixture/title/mangaka-qa';
async function startFixture(png,archive){
 const requests=[];let listReads=0;
 const server=http.createServer((req,res)=>{
  const u=new URL(req.url,'http://127.0.0.1');requests.push(u.pathname+u.search);
  res.setHeader('Cache-Control','no-store');
  if(u.pathname==='/qa-fixture/shelf'){
   res.setHeader('Content-Type','text/html; charset=utf-8');
   return res.end(`<!doctype html><html><head><meta charset="utf-8"><title>QA comic shelf</title><style>body{background:#f6f2e8;font-family:system-ui;margin:20px}article{width:420px;padding:12px;border:1px solid #888}a{display:block}img{width:80px;height:120px;display:block}</style></head><body id="qa-shelf"><h1>QA comic website</h1><article class="manga-card"><a href="${series}"><img src="/qa-fixture/cover.png" alt="Original QA illustration"></a><div class="manga-card"><a href="${series}"><img src="/qa-fixture/cover.png" alt="Thumbnail" style="width:12px;height:18px">MangaKa QA Fixture</a><p>Chapter 1</p></div></article></body></html>`);
  }
  if(u.pathname==='/qa-fixture/cover.png'){res.setHeader('Content-Type','image/png');return res.end(png)}
  if(u.pathname===series+'/list.json'){res.setHeader('Content-Type','application/json');const fresh=++listReads>=3?{...listing,chapters:[...listing.chapters,{number:"5",language:"ja",group:"QA",groups:["QA"],volume:"2"}]}:listing;return res.end(JSON.stringify(fresh))}
  if([series+'/chapter/1.cbz',series+'/chapter/2.1.cbz',series+'/chapter/3.cbz',series+'/chapter/5.cbz'].includes(u.pathname)){
   res.setHeader('Content-Type','application/zip');return res.end(archive);
  }
  res.writeHead(404);res.end('Not found');
 });
 await new Promise((resolve,reject)=>{server.once('error',reject);server.listen(0,'127.0.0.1',resolve)});
 return {server,origin:'http://127.0.0.1:'+server.address().port,requests,assertDownloads(){
  assert.ok(requests.includes('/qa-fixture/shelf?click=save'),'Save website page never requested');
  assert.ok(requests.includes('/qa-fixture/shelf?click=download'),'Download website page never requested');
  assert.ok(requests.filter(p=>p===series+'/list.json').length>=2,'Missing website chapter-list requests');
  assert.deepEqual(requests.filter(p=>p.endsWith('.cbz')),[series+'/chapter/1.cbz',series+'/chapter/2.1.cbz',series+'/chapter/5.cbz']);
 }};
}
module.exports={startFixture};
