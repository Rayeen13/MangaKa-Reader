// Read only bounded, explicitly labelled metadata at a user-requested save/download.
// No network requests, no whole-page text classification, no persistent guest data.
(()=>{
 if(window.top!==window)return;
 function read(root,detail=false){
  const genres=[],seen=new Set();
  const add=raw=>{if(typeof raw!=="string")return;for(const value of raw.split(/[,;|/&]+/)){const s=value.trim().replace(/\s+/g," ");if(s&&s.length<=64&&!/[<>]/.test(s)&&!seen.has(s.toLowerCase())&&genres.length<20){seen.add(s.toLowerCase());genres.push(s)}}};
  const statusValue=raw=>{const x=String(raw||"").trim().replace(/^status\s*:\s*/i,"");return /^(completed|complete|finished|ongoing|publishing|hiatus|on hiatus|halted|paused|dropped|cancelled|canceled|discontinued)$/i.test(x)?x:""};
  for(const el of root.querySelectorAll('[itemprop="genre"],[data-genre],.genre a,.genres a,.genre-tag,.genre-badge,a[rel="tag"]')){
   if(el.closest("mangaka-actions"))continue;
   add(el.getAttribute("content")||el.getAttribute("data-genre")||el.textContent);
   if(genres.length>=20)break;
  }
  let status="",format="";
  for(const el of root.querySelectorAll('[data-publication-status],[itemprop="publicationStatus"],.publication-status,.manga-status,.series-status')){
   status=statusValue(el.getAttribute("data-publication-status")||el.getAttribute("content")||el.textContent);if(status)break;
  }
  for(const el of root.querySelectorAll('[data-comic-type],[itemprop="bookFormat"],.manga-type,.series-type')){const v=String(el.getAttribute("data-comic-type")||el.getAttribute("content")||el.textContent||"").trim().replace(/^type\s*:\s*/i,"").toLowerCase();if(/^(manga|manhwa|manhua|webtoon|comic)$/.test(v)){format=v;break}}
  if(detail){
   for(const el of document.querySelectorAll('meta[name="genre"],meta[property="book:genre"]'))add(el.content);
   status||=statusValue(document.querySelector('meta[name="publication-status"]')?.content);
  }
  return {genres,status,...(format?{format}:{})};
 }
 Object.defineProperty(window,"__mangakaReadMetadata",{value:read,writable:false,configurable:false});
})();
