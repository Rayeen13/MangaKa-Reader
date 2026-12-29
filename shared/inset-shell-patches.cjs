// The packaged workspace owns its own scrolling region. Keep the original
// local reader and native embedded browser layout untouched.
module.exports=function wrapInsetWorkspace(html){
 let count=0;
 const next=html.replace(/app\.innerHTML=header\(\)\+'<main\b[\s\S]*?<\/main>/g,match=>{
  count++;
  return match.replace("header()+'<main","header()+'<div class=\"mk-workspace-scroll\" role=\"region\" aria-label=\"Workspace content\" tabindex=\"0\"><main")+"</div>";
 });
 if(count!==7)throw Error("Expected seven workspace content regions, found "+count);
 return next;
};
