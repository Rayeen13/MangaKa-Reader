// Local, conservative visual filtering. This is a metadata heuristic, not image recognition.
const MangaKaContentFilter = (() => {
 const categories = Object.freeze([
  {id:"adult",label:"Adult / age restricted",tags:["adult","adults only","18+","19+","21+","r18","r18+","r-18","nsfw","mature","explicit","age restricted","age gate","restricted","rated m","rated r","rated x","xxx"]},
  {id:"sexual",label:"Sexual content",tags:["sexual content","sexual themes","erotica","erotic","pornographic","pornography","hentai","smut","lewd"]},
  {id:"suggestive",label:"Suggestive / fan service",tags:["suggestive","sexually suggestive","ecchi","fanservice","fan service","risque","risqué","sensual"]},
  {id:"nudity",label:"Nudity / uncensored",tags:["nudity","nude","naked","partial nudity","uncensored","uncut","revealing clothing"]},
  {id:"sexual-violence",label:"Sexual violence",tags:["sexual violence","sexual assault","non-consensual","sexual abuse"]},
  {id:"violence",label:"Graphic violence / gore",tags:["graphic violence","strong violence","gore","blood and gore","dismemberment","body horror"]},
  {id:"abuse",label:"Abuse / disturbing themes",tags:["abuse","domestic violence","torture","disturbing content","bullying"]},
  {id:"self-harm",label:"Self-harm warnings",tags:["self harm","self-harm","suicide","suicidal themes"]},
  {id:"substances",label:"Substance use",tags:["drug use","substance abuse","alcohol abuse","tobacco use"]},
  {id:"language",label:"Strong language",tags:["strong language","explicit language","profanity","swearing"]}
 ]);
 const normalize = value => String(value||"").normalize("NFKC").toLowerCase().replace(/[_–—-]+/g," ").replace(/\s+/g," ").trim();
 const escape = value => value.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
 const matchers = categories.flatMap(c=>c.tags.map(tag=>({id:c.id,tag,key:c.id+":"+tag,re:new RegExp("(?:^|[^\\p{L}\\p{N}])"+escape(normalize(tag))+"(?:$|[^\\p{L}\\p{N}])","iu")})));
 const defaults=()=>({mode:"hide",lastMode:"hide",unknown:true,allowed:[],allowedTags:[]});
 function clean(value){
  const p=value&&typeof value==="object"?value:{};
  return {mode:["allow","blur","hide"].includes(p.mode)?p.mode:"hide",lastMode:p.mode==="blur"||p.mode==="hide"?p.mode:p.lastMode==="blur"?"blur":"hide",unknown:p.unknown!==false,allowed:categories.filter(c=>Array.isArray(p.allowed)&&p.allowed.includes(c.id)).map(c=>c.id),allowedTags:matchers.filter(m=>Array.isArray(p.allowedTags)&&p.allowedTags.includes(m.key)).map(m=>m.key)};
 }
 function host(url){try{const u=new URL(url);return ["http:","https:"].includes(u.protocol)?u.hostname.toLowerCase():""}catch{return ""}}
 function matches(value){const text=normalize(value);return matchers.filter(m=>m.re.test(text)).map(({id,tag,key})=>({id,tag,key}))}
 function classify(value){return [...new Set(matches(value).map(m=>m.id))]}
 return Object.freeze({categories,defaults,clean,host,classify,matches});
})();
if(typeof module==="object"&&module.exports)module.exports=MangaKaContentFilter;
