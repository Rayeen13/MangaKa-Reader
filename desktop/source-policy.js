// Browsable readers without a verified public native search/chapter API.
// Never advertise MangaKa downloads for these websites.
const desktopBrowserSources=Object.freeze([
 Object.freeze({domain:"comicatch.com",url:"https://comicatch.com/",languages:Object.freeze(["English","Spanish"]),browserOnly:true})
]);
function desktopBrowserOnly(value){
 try{
  const u=new URL(value);
  if(!["https:","http:"].includes(u.protocol))return false;
  const host=u.hostname.toLowerCase().replace(/\.$/,"");
  return desktopBrowserSources.some(s=>host===s.domain||host.endsWith("."+s.domain));
 }catch{return false}
}
