// Original, procedurally illustrated sample pages. No copyrighted manga or requests.
const sampleStories=[
 {id:"quiet-orbit",name:"The Quiet Orbit",type:"manga",colors:["#101a35","#546eb9","#efd8a0"],lines:["The sky was quiet.","One light blinked back.","Tomorrow, we follow it."]},
 {id:"paper-forest",name:"The Paper Forest",type:"manga",colors:["#183b35","#6da98c","#f1d5a2"],lines:["A path through the trees.","Every leaf held a secret.","The forest remembered."]},
 {id:"petals-at-dusk",name:"Petals at Dusk",type:"manhwa",colors:["#563349","#d989ac","#ffdfb5"],lines:["The wind brought spring.","A letter waited on the bridge.","Some stories bloom slowly."]},
 {id:"tide-and-sky",name:"Tide & Sky",type:"webtoon",colors:["#1c405e","#58aeb9","#f6dcaa"],lines:["Beyond the harbor.","The tide drew a map.","A new morning."]}
];
function samplePage(story,page){
 const canvas=document.createElement("canvas");canvas.width=600;canvas.height=900;
 const ctx=canvas.getContext("2d"),[dark,mid,light]=story.colors;
 function scene(x,y,w,h,shift){
  ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip();
  const grad=ctx.createLinearGradient(x,y,x,y+h);grad.addColorStop(0,dark);grad.addColorStop(1,mid);ctx.fillStyle=grad;ctx.fillRect(x,y,w,h);
  ctx.fillStyle=light;ctx.beginPath();ctx.arc(x+w*.68,y+h*.3,h*.13,0,Math.PI*2);ctx.fill();
  for(let i=0;i<26;i++){ctx.fillStyle=light;ctx.globalAlpha=.3+((i*17)%5)/10;ctx.beginPath();ctx.arc(x+(i*97+shift*23)%w,y+(i*43)%Math.max(20,h*.55),1.5+(i%3),0,Math.PI*2);ctx.fill()}
  ctx.globalAlpha=1;
  for(let j=0;j<3;j++){ctx.fillStyle=[mid,dark,"#121b26"][j];ctx.beginPath();ctx.moveTo(x,y+h);for(let i=0;i<=7;i++)ctx.lineTo(x+w*i/7,y+h*(.55+j*.12+Math.sin(i*2+shift+j)*.13));ctx.lineTo(x+w,y+h);ctx.closePath();ctx.fill()}
  if(story.id==="paper-forest"||story.id==="petals-at-dusk"){ctx.strokeStyle=dark;ctx.lineWidth=5;for(let i=0;i<4;i++){const bx=x+w*(.08+.23*i);ctx.beginPath();ctx.moveTo(bx,y+h);ctx.lineTo(bx+20,y+h*.24);ctx.lineTo(bx+45,y+h*.12);ctx.stroke();ctx.fillStyle=light;for(let k=0;k<7;k++){ctx.globalAlpha=.7;ctx.beginPath();ctx.ellipse(bx+20+Math.sin(k*2)*28,y+h*.22+Math.cos(k*2)*25,10,5,k,0,Math.PI*2);ctx.fill()}}ctx.globalAlpha=1}
  if(story.id==="tide-and-sky"){ctx.strokeStyle=light;ctx.globalAlpha=.65;ctx.lineWidth=2;for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(x,y+h*(.7+i*.05));ctx.quadraticCurveTo(x+w*.5,y+h*(.6+i*.05),x+w,y+h*(.72+i*.05));ctx.stroke()}ctx.globalAlpha=1}
  ctx.restore();
 }
 ctx.fillStyle=page===0?dark:"#f4ede2";ctx.fillRect(0,0,600,900);
 if(page===0){scene(0,0,600,900,2);ctx.fillStyle=dark;ctx.globalAlpha=.82;ctx.fillRect(0,600,600,300);ctx.globalAlpha=1;ctx.fillStyle=light;ctx.font="bold 46px Georgia";const words=story.name.split(" ");let line="",lines=[];for(const word of words){if(ctx.measureText(line+" "+word).width>510){lines.push(line);line=word}else line+=(line?" ":"")+word}lines.push(line);lines.forEach((v,i)=>ctx.fillText(v,45,670+i*55));ctx.font="20px sans-serif";ctx.fillText("MANGAKA ORIGINAL SAMPLE",45,850);}
 else {scene(26,26,548,340,page);scene(26,388,265,320,page+1);scene(309,388,265,320,page+2);ctx.fillStyle=dark;ctx.font="28px Georgia";ctx.fillText(story.lines[(page-1)%story.lines.length],35,775);ctx.font="18px sans-serif";ctx.fillText("Original demo • "+page,35,855)}
 return new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
}
let sampleLoading=false;
async function loadSampleLibrary(){
 if(sampleLoading)return;sampleLoading=true;
 const button=document.querySelector('[data-action="sample-library"]');if(button)button.disabled=true;
 try{
  for(const story of sampleStories){
   const id="mangaka-original-demo-"+story.id;if(seriesList.some(s=>s.id===id))continue;
   const chapter={id:id+"-ch1",seriesId:id,key:"n:1",label:"Chapter 1",language:"en",editions:{original:4},dimensions:{original:[]},bytes:0,progress:0,created:Date.now()};
   const rows=[];
   for(let i=0;i<4;i++){const blob=await samplePage(story,i);if(!blob)throw Error("Sample image generation failed.");chapter.dimensions.original.push([600,900]);chapter.bytes+=blob.size;rows.push(["pages",{id:chapter.id+"|original|"+i,chapterId:chapter.id,blob}]);}
   rows.push(["series",{id,title:story.name+" (Sample)",type:story.type,created:Date.now(),updated:Date.now()}],["chapters",chapter]);await writes(rows);
  }
  await refresh();libraryView();say("Original sample library ready. Remove sample titles whenever you like.");
 }catch(e){say(e.message||"Could not create sample library.");}
 finally{sampleLoading=false;if(button?.isConnected)button.disabled=false;}
}
