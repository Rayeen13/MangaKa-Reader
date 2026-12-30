// Shared dialog navigation and responsive layout. The originating dialog stays
// alive (including its inputs and handlers) until the child is dismissed.
const mkDialogHistory=[];
function mkDialogHeading(){return dialog.querySelector("h2")?.textContent||""}
// Theme swatches use the actual palette colours, not remote images.
const mkThemeSwatches=Object.freeze({"dark":["18 19 21","26 28 31","222 196 142"],"light":["244 243 240","255 255 253","139 111 58"],"sepia":["236 226 207","248 242 228","134 97 48"],"onyx":["10 10 12","19 19 22","180 170 255"],"midnight":["11 18 31","18 27 45","124 177 249"],"jade":["13 23 20","21 35 29","130 218 170"],"burgundy":["28 16 21","42 24 32","239 177 180"],"lavender":["23 19 33","35 29 49","203 175 247"],"mocha":["29 22 18","44 34 28","231 183 131"],"ocean":["10 23 31","15 34 44","105 217 222"],"sakura":["250 240 244","255 250 251","158 62 101"],"nord":["238 243 248","249 251 254","47 103 158"],"onyx-light":["244 243 248","255 255 255","91 72 174"],"midnight-light":["237 243 253","250 252 255","35 88 161"],"jade-light":["234 246 238","250 255 250","23 113 68"],"burgundy-light":["249 239 241","255 252 252","145 39 75"],"lavender-light":["246 240 252","254 252 255","104 66 165"],"mocha-light":["250 241 231","255 251 245","133 76 32"],"ocean-light":["233 247 249","250 255 255","22 104 118"],"sepia-dark":["32 27 21","43 36 29","223 179 115"],"sakura-dark":["30 20 28","44 28 39","244 158 202"],"nord-dark":["18 26 37","28 38 51","124 182 232"],"liquid-glass":["18 18 22","31 31 36","184 192 227"],"liquid-glass-light":["245 245 247","255 255 255","67 73 113"]});
function mkThemeCarousel(select){
 if(!select||select.hidden)return;
 const wrap=document.createElement("div");wrap.className="mk-theme-picker";
 const strip=document.createElement("div");strip.className="mk-theme-carousel";strip.setAttribute("role","group");strip.setAttribute("aria-label","Choose theme");
 const current=document.createElement("span");current.className="mk-theme-current";
 const sync=()=>{current.textContent=select.selectedOptions[0]?.textContent||"";for(const card of strip.children)card.setAttribute("aria-pressed",String(card.dataset.themeChoice===select.value))};
 for(const opt of select.options){
  const card=document.createElement("button");card.type="button";card.className="mk-theme-card";card.dataset.themeChoice=opt.value;card.title=opt.textContent;
  const colors=mkThemeSwatches[opt.value]||mkThemeSwatches.dark;
  const preview=document.createElement("span");preview.className="mk-theme-swatch";["canvas","surface","accent"].forEach((k,i)=>preview.style.setProperty("--swatch-"+k,colors[i]));preview.innerHTML="<i></i><b></b><em></em>";
  const label=document.createElement("span");label.textContent=opt.textContent;card.append(preview,label);
  card.onclick=()=>{select.value=opt.value;select.dispatchEvent(new Event("change",{bubbles:true}));sync()};strip.append(card);
 }
 const nav=document.createElement("div");nav.className="mk-theme-nav";
 for(const [direction,label,char] of [[-1,"Previous themes","‹"],[1,"Next themes","›"]]){
  const button=document.createElement("button");button.type="button";button.className="mk-theme-arrow";button.setAttribute("aria-label",label);button.textContent=char;button.onclick=()=>strip.scrollBy({left:direction*strip.clientWidth,behavior:document.documentElement.dataset.motion!=="normal"||matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"});nav.append(button);
 }
 nav.insertBefore(current,nav.lastChild);wrap.append(nav,strip);
 select.hidden=true;select.insertAdjacentElement("afterend",wrap);sync();
 requestAnimationFrame(()=>{const card=strip.querySelector('[aria-pressed="true"]');if(card)strip.scrollLeft=card.getBoundingClientRect().left-strip.getBoundingClientRect().left+strip.scrollLeft});
}
function mkDialogLayout(){
 for(const select of dialog.querySelectorAll("#theme,#mk-tour-theme"))mkThemeCarousel(select);
 const header=dialog.querySelector("h2")?.closest(".border-b");header?.classList.add("mk-modal-heading");
 const settingsBody=dialog.querySelector("#mk-glass-settings")?.parentElement;
 dialog.classList.toggle("mk-settings-dialog",!!settingsBody);
 if(!settingsBody||settingsBody.classList.contains("mk-settings-columns"))return;
 const glass=settingsBody.querySelector("#mk-glass-settings");
 const appearance=document.createElement("section"),reading=document.createElement("section");
 appearance.className="mk-settings-column";reading.className="mk-settings-column mk-settings-reading";
 const nodes=[...settingsBody.children];
 for(const node of nodes){
  if(node===glass)continue;
  if(node.matches('[data-action="close-dialog"]')){node.classList.add("mk-settings-done");continue}
  if(node.querySelector("#theme")||node.matches(".mk-art-picker")||node.querySelector("#mk-card-ratio")||node.querySelector("#mk-motion-off")||node.querySelector("#mk-shell-layout"))appearance.append(node);
  else reading.append(node);
 }
 glass.classList.add("mk-settings-glass");settingsBody.classList.add("mk-settings-columns");
 settingsBody.prepend(appearance,glass,reading);
}
function mkDialogShow(html){
 const template=document.createElement("template");template.innerHTML=html;
 const nextTitle=template.content.querySelector("h2")?.textContent||"";
 // Re-rendering the same view (e.g. storage status or tour step) is not navigation.
 if(dialog.open&&nextTitle!==mkDialogHeading()&&(dialog.classList.contains("mk-settings-dialog")||mkDialogHistory.length)&&!template.content.querySelector("#mk-glass-settings")&&!dialog.querySelector("#mk-onboarding")){
  mkDialogHistory.push({nodes:[...dialog.childNodes],scroll:dialog.scrollTop});
 }
 dialog.replaceChildren(template.content);
 mkDialogLayout();
 if(mkDialogHistory.length){
  const header=dialog.querySelector("h2")?.parentElement;
  if(header){const back=document.createElement("button");back.type="button";back.className="btn mk-dialog-back";back.innerHTML=icon("arrow")+"Back";back.setAttribute("aria-label","Back to previous settings screen");back.onclick=mkDialogBack;header.prepend(back)}
 }
 window.MangaKaWorkspaceOverlays?.sync();
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
function mkDialogBack(){
 const previous=mkDialogHistory.pop();
 if(!previous)return;
 dialog.replaceChildren(...previous.nodes);mkDialogLayout();dialog.scrollTop=previous.scroll;
 dialog.querySelector("h2")?.setAttribute("tabindex","-1");dialog.querySelector("h2")?.focus({preventScroll:true});
 mkGlassSchedule();
}
// Escape in a child works like its Back button. A normal Close dismisses the stack.
if(typeof dialog!=="undefined"&&dialog?.addEventListener){
dialog.addEventListener("cancel",e=>{if(mkDialogHistory.length){e.preventDefault();mkDialogBack()}});
dialog.addEventListener("close",()=>{if(!dialog.open){mkDialogHistory.length=0;dialog.classList.remove("mk-settings-dialog")}});
dialog.addEventListener("click",e=>{if(mkDialogHistory.length&&e.target.closest('[data-action="shortcut-back"]')){e.preventDefault();e.stopPropagation();mkDialogBack()}});
}
