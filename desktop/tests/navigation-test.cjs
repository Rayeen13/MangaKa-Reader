const fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const text=fs.readFileSync(path.join(__dirname,'../navigation.js'),'utf8');
const make=new Function(text.slice(0,text.indexOf('const desktopNavigation='))+'return createNavigationStack')();
const n=make(5);
n.enter({key:'library'});n.enter({key:'online'},42);n.enter({key:'catalog'},21);
n.enter({key:'catalog',query:'foo'},100);n.enter({key:'browser',url:'https://example.org'},200);
n.update({url:'https://example.org/title'});n.enter({key:'series'},0);n.enter({key:'reader',id:1},90);n.enter({key:'reader',id:2});
assert.equal(n.pop().key,'series');assert.equal(n.pop().url,'https://example.org/title');
const c=n.pop();assert.equal(c.key,'catalog');assert.equal(c.query,'foo');assert.equal(c.scroll,200);
assert.equal(n.pop().key,'online');assert.equal(n.pop().key,'library');assert.equal(n.pop(),null);
console.log('PASS: ordered screen stack, rerenders deduplicated, browser URL and scroll restored, reader switches do not pollute history');

// Reader shortcuts are desktop only and preserve the existing RTL mapping.
const code=text.slice(text.indexOf("function desktopReaderKey"),text.indexOf('window.addEventListener("keydown"'));
const keyboard=new Function("assert",`
 let reader={mode:"single",dir:"ltr"},dialog={open:false},calls=[],canChapter=true;
 const document={fullscreenElement:null},window={innerHeight:800,scrollBy:value=>calls.push(["scroll",value.top])};
 const goPage=n=>calls.push(["page",n]),readCount=()=>12,stepPage=n=>calls.push(["step",n]),desktopBack=()=>calls.push(["back"]),
 desktopHasChapter=()=>canChapter,switchChapter=n=>calls.push(["chapter",n]);
 ${code}
 const press=(key,extra={})=>desktopReaderKey({key,...extra});
 press("a");press("d");press("w");press("S");press("t");press("b");press("j");press("l");
 assert.deepEqual(calls,[["step",-1],["step",1],["scroll",-40],["scroll",40],["page",0],["page",11],["chapter",-1],["chapter",1]]);
 calls=[];press(" ");press(" ",{shiftKey:true});assert.deepEqual(calls,[["scroll",720],["scroll",-720]]);
 calls=[];reader.dir="rtl";press("a");press("d");assert.deepEqual(calls,[["step",1],["step",-1]]);
 calls=[];reader.mode="webtoon";assert.equal(press("s"),false);assert.equal(press("d"),false);press("w");press("a");assert.deepEqual(calls,[["scroll",-40],["step",1]]);
 calls=[];canChapter=false;press("j");press("l");canChapter=true;press("l",{repeat:true});assert.deepEqual(calls,[]);
 dialog.open=true;assert.equal(press("Escape"),false);dialog.open=false;press("Escape");press("Escape",{repeat:true});assert.deepEqual(calls,[["back"]]);
 reader=null;assert.equal(press("Escape"),false);
`);
keyboard(assert);
console.log("PASS: Escape, mode-aware WASD, RTL, T/B, chapter J/L, boundaries, modal priority and held keys");

const themeCode=text.slice(text.indexOf("const desktopThemePairs"),text.indexOf("// Desktop reader shortcuts"));
new Function("assert",`
 let settings={theme:"dark"},writes=0,notices=[],scheme="dark";const document={documentElement:{}},getComputedStyle=()=>({colorScheme:scheme}),saveSettings=()=>writes++,say=m=>notices.push(m);
 ${themeCode}
 assert.equal(desktopToggleTheme(),true);assert.equal(settings.theme,"light");
 assert.equal(desktopToggleTheme(),true);assert.equal(settings.theme,"dark");
 for(const [from,to] of Object.entries(desktopThemePairs)){settings.theme=from;assert.equal(desktopToggleTheme(),true);assert.equal(settings.theme,to);assert.equal(desktopThemePairs[to],from);}
 const expectedWrites=2+Object.keys(desktopThemePairs).length;
 settings.theme="unpaired-dark";assert.equal(desktopToggleTheme(),false);assert.equal(settings.theme,"unpaired-dark");
 settings.theme="unpaired-light";scheme="light";assert.equal(desktopToggleTheme(),false);assert.equal(settings.theme,"unpaired-light");
 assert.equal(writes,expectedWrites);assert.deepEqual(notices,["Current theme doesn’t have a light variation.","Current theme doesn’t have a dark variation."]);
`)(assert);
console.log("PASS: only explicitly paired themes toggle");
