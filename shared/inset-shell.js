// Standalone settings normalization; host adapter uses the existing local store.
function ruiShellPreferences(raw={}){
 const n=Number(raw.shellCurve);
 return {layout:raw.shellLayout==="classic"?"classic":"inset",rail:raw.shellRail==="compact"?"compact":"wide",curve:Number.isFinite(n)?Math.max(12,Math.min(36,Math.round(n))):28};
}
function mkApplyShell(){
 const p=ruiShellPreferences(settings),root=document.documentElement;
 root.dataset.shellLayout=p.layout;root.dataset.shellRail=p.rail;root.style.setProperty("--rui-curve",p.curve+"px");
 const button=document.querySelector(".mk-shell-toggle");
 if(button){button.setAttribute("aria-pressed",String(p.rail==="compact"));button.setAttribute("aria-label",p.rail==="compact"?"Expand sidebar":"Collapse sidebar");button.title=button.getAttribute("aria-label")}
}
function mkShellToggleMarkup(){
 const compact=ruiShellPreferences(settings).rail==="compact",label=compact?"Expand sidebar":"Collapse sidebar";
 return '<button type="button" class="mk-shell-toggle" data-action="shell-rail" aria-pressed="'+compact+'" aria-label="'+label+'" title="'+label+'">'+icon("menu")+'</button>';
}
function mkToggleShellRail(){
 settings.shellRail=ruiShellPreferences(settings).rail==="compact"?"wide":"compact";saveSettings();
}
function mkShellPicker(){
 const p=ruiShellPreferences(settings);
 return '<fieldset><legend class="label">Workspace layout</legend><div class="mk-shell-settings"><label for="mk-shell-layout">App shell<select id="mk-shell-layout" class="field">'+option("inset","Inset workspace",p.layout)+option("classic","Classic",p.layout)+'</select></label><label for="mk-shell-curve">Corner radius <output id="mk-shell-curve-value">'+p.curve+'px</output><input id="mk-shell-curve" type="range" min="12" max="36" step="2" value="'+p.curve+'"></label><label class="rui-switch">Compact sidebar<input id="mk-shell-compact" type="checkbox" '+(p.rail==="compact"?"checked":"")+'></label></div></fieldset>';
}
function mkBindShell(){
 const layout=document.querySelector("#mk-shell-layout"),curve=document.querySelector("#mk-shell-curve"),compact=document.querySelector("#mk-shell-compact");
 if(layout)layout.onchange=()=>{settings.shellLayout=layout.value;saveSettings()};
 if(curve)curve.oninput=()=>{settings.shellCurve=Number(curve.value);document.querySelector("#mk-shell-curve-value").textContent=curve.value+"px";saveSettings()};
 if(compact)compact.onchange=()=>{settings.shellRail=compact.checked?"compact":"wide";saveSettings()};
}
if(typeof module==="object"&&module.exports)module.exports={ruiShellPreferences};
