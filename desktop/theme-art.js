// Decoration is independent of the selected light/dark palette.
const desktopMotifs={dark:"graphite",light:"graphite",sepia:"paper","sepia-dark":"paper",onyx:"onyx","onyx-light":"onyx",midnight:"midnight","midnight-light":"midnight",jade:"jade","jade-light":"jade",burgundy:"burgundy","burgundy-light":"burgundy",lavender:"lavender","lavender-light":"lavender",mocha:"mocha","mocha-light":"mocha",ocean:"ocean","ocean-light":"ocean",sakura:"sakura","sakura-dark":"sakura",nord:"frost","nord-dark":"frost","liquid-glass":"liquid-glass","liquid-glass-light":"liquid-glass"};
const desktopArtModes={plain:["Plain","Only the color palette."],header:["Header art","Decorative title bars and frames."],illustrated:["Illustrated","Header art plus workspace backgrounds."]};
function desktopArtMode(mode){return Object.hasOwn(desktopArtModes,mode)?mode:"plain"}
function desktopArtFamily(theme){return desktopMotifs[theme]||"graphite"}
function desktopApplyArt(){
 const root=document.documentElement;root.dataset.themeArt=desktopArtMode(settings.themeArt);root.dataset.motif=desktopArtFamily(settings.theme);
}
function desktopArtPicker(id,theme,mode){
 return '<fieldset class="mk-art-picker" id="'+id+'" data-motif="'+desktopArtFamily(theme)+'"><legend class="label">Theme artwork</legend><div class="mk-art-choices">'+Object.entries(desktopArtModes).map(([key,[name,desc]])=>'<label class="mk-art-choice"><input type="radio" name="'+id+'" value="'+key+'" '+(key===desktopArtMode(mode)?"checked":"")+'><span class="mk-art-sample" data-art-sample="'+key+'" aria-hidden="true"><span></span><i></i><i></i></span><strong>'+name+'</strong><small>'+desc+'</small></label>').join("")+'</div><p class="text-xs text-muted">Artwork never covers the manga pages. All illustrations are bundled and work offline.</p></fieldset>';
}
function desktopBindArt(id,theme,change){
 const field=$("#"+id);if(!field)return;
 field.dataset.motif=desktopArtFamily(theme);
 field.onchange=e=>{if(e.target.matches('input[type="radio"]'))change(desktopArtMode(e.target.value))};
}
