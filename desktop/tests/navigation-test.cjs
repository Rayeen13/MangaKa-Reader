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

// One form action for both Enter and the search button, respecting the selected site.
const ui=fs.readFileSync(path.join(__dirname,'../desktop-ui.js'),'utf8');
const policy=fs.readFileSync(path.join(__dirname,'../source-policy.js'),'utf8');
new Function("assert",`
 const sources=[{domain:"mgeko.cc",url:"https://mgeko.cc/"},{domain:"mangadex.org",url:"https://mangadex.org/"},{domain:"disabled.example",url:"https://disabled.example/"},{domain:"comicatch.com",url:"https://comicatch.com/",browserOnly:true}];
 const allSources=()=>sources,enabledSources=["mgeko.cc","mangadex.org","comicatch.com"],sourceDomain=url=>new URL(url).hostname,option=(value,label,selected)=>({value,label,selected});
 let catalogQuery="",catalogData={items:[1]},catalogPage=24,onlineTab="popular",onlineError="",calls=[];
 const controls={"#search-provider":{value:"mgeko.cc"},"#catalog-form":{},"#catalog-search":{value:"mieruko"}};
 const $=id=>controls[id],onlineView=()=>calls.push("view"),say=m=>calls.push(m),desktopNavOnline=()=>calls.push(["route",desktopSearchScope,catalogQuery]),browseSite=url=>calls.push(["browser",url]),loadCatalog=n=>calls.push(["catalogue",n]);
 ${policy}
 ${ui.slice(ui.indexOf('let desktopSearchScope'),ui.indexOf('function desktopLayoutOptions'))}
 assert.deepEqual([...desktopSearchChoices().keys()],["mangadex.org","","mgeko.cc"]);
 desktopBindSearch();controls["#search-provider"].onchange();
 assert.equal(onlineTab,"catalog");assert.equal(catalogPage,0);assert.equal(catalogData,null);assert.equal(catalogQuery,"mieruko");assert.equal(desktopSearchLabel(),"Search mgeko.cc");
 let prevented=false;controls["#catalog-form"].onsubmit({preventDefault:()=>prevented=true});
 assert.ok(prevented);assert.deepEqual(calls.slice(-2),[["route","mgeko.cc","mieruko"],["browser","https://duckduckgo.com/?q=mieruko%20manga%20site%3Amgeko.cc"]]);
 assert.deepEqual(desktopSearchPlan("","one piece"),{kind:"browser",url:"https://duckduckgo.com/?q=one%20piece%20manga"});
 assert.deepEqual(desktopSearchPlan("mgeko.cc"," "),{kind:"empty"});
 controls["#search-provider"].value="mangadex.org";controls["#search-provider"].onchange();controls["#catalog-form"].onsubmit({preventDefault(){}});
 assert.deepEqual(calls.at(-1),["catalogue",0]);
 controls["#search-provider"].value="disabled.example";desktopSubmitSearch();assert.equal(calls.at(-1),"Choose an enabled search source.");
`)(assert);
console.log("PASS: selected source dispatch, stale catalogue cleared, source-scoped web search, MangaDex and empty/disabled source behavior");

new Function("assert",policy+`
 assert.equal(desktopBrowserSources.length,1);
 for(const u of ["https://comicatch.com/","https://www.comicatch.com/manga/demo","https://comicatch.com./series/a"])assert.ok(desktopBrowserOnly(u));
 for(const u of ["https://mangadex.org/","https://comicatch.com.example.test/","not a URL"])assert.equal(desktopBrowserOnly(u),false);
`)(assert);
console.log("PASS: browser-only readers are excluded from native search and capability checks match exact domains");

new Function("assert",policy+`
 const buttons=[{hidden:false,disabled:false,style:{}},{hidden:false,disabled:false,style:{}}];
 const document={querySelector:s=>buttons[s.includes("embedded-save")?0:1]};
 ${ui.slice(ui.indexOf("function desktopRefreshBrowserActions"),ui.indexOf("function desktopTabNavigated"))}
 desktopRefreshBrowserActions("https://comicatch.com/");
 assert.ok(buttons.every(b=>b.hidden&&b.disabled&&b.style.display==="none"));
 desktopRefreshBrowserActions("https://mangadex.org/");
 assert.ok(buttons.every(b=>!b.hidden&&!b.disabled&&b.style.display===""));
`)(assert);
console.log("PASS: unsupported browser toolbar actions are hidden and restored on navigation");
