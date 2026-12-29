// Local-only welcome and profile. Uses ordinary web controls, never a native OS-specific picker.
const desktopAvatars={ink:"Ink",peach:"Peach",mint:"Mint",violet:"Violet"};
const desktopPrivacyText="Your library, reading history, bookmarks, settings and profile stay on this device. MangaKa does not collect personal information, analytics or telemetry, and requires no account. Online sources and search providers receive requests when you use them, under their own privacy policies.";
function desktopProfileValue(value=settings.desktopProfile){
 const v=value||{};
 return {name:typeof v.name==="string"?v.name.trim().slice(0,48):"",avatar:Object.hasOwn(desktopAvatars,v.avatar)?v.avatar:"ink",photo:typeof v.photo==="string"&&v.photo.length<=100000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(v.photo)?v.photo:""};
}
function desktopAvatar(p){
 return '<span class="mk-avatar mk-avatar-'+p.avatar+'" aria-hidden="true">'+(p.photo?'<img src="'+esc(p.photo)+'" alt="">':'<span class="mk-avatar-hair"></span><span class="mk-avatar-face"><i></i><b></b></span><span class="mk-avatar-shirt"></span>')+'</span>';
}
function desktopProfileButton(){
 const p=desktopProfileValue();
 return '<button class="mk-profile-button" data-action="local-profile" aria-label="Local profile" title="Local profile">'+desktopAvatar(p)+'<span><strong>'+esc(p.name||"Reader")+'</strong><small>Local profile</small></span>'+icon("right")+'</button>';
}
function desktopProfileFields(p){
 return '<div class="mk-profile-edit"><label class="label" for="mk-profile-name">Display name (optional)</label><input id="mk-profile-name" class="field" maxlength="48" placeholder="Reader" value="'+esc(p.name)+'"><label class="label" id="mk-avatar-label">Avatar (optional)</label><div id="mk-avatar-options" class="mk-avatar-options" role="group" aria-labelledby="mk-avatar-label"></div><label class="label" for="mk-avatar-file">Or choose a photo from this device</label><input type="file" id="mk-avatar-file" class="field" accept="image/*"><p id="mk-avatar-status" class="text-xs text-muted" role="status">Photos are resized locally and never uploaded.</p></div>';
}
function desktopBindProfile(p){
 const draw=()=>{$("#mk-avatar-options").innerHTML=Object.entries(desktopAvatars).map(([id,label])=>'<button type="button" class="mk-avatar-option" data-avatar="'+id+'" aria-pressed="'+(!p.photo&&p.avatar===id)+'">'+desktopAvatar({avatar:id,photo:""})+'<span>'+label+'</span></button>').join("")+(p.photo?'<button type="button" class="mk-avatar-option" aria-pressed="true" data-avatar="photo">'+desktopAvatar(p)+'<span>Your photo</span></button>':'');};
 draw();
 $("#mk-profile-name").oninput=e=>{p.name=e.target.value};
 $("#mk-avatar-options").onclick=e=>{const id=e.target.closest("[data-avatar]")?.dataset.avatar;if(Object.hasOwn(desktopAvatars,id)){p.avatar=id;p.photo="";draw()}};
 $("#mk-avatar-file").onchange=async e=>{
  const file=e.target.files?.[0],status=$("#mk-avatar-status");if(!file)return;
  if(file.size>20*1024*1024){status.textContent="Choose an image under 20 MB.";return}
  const url=URL.createObjectURL(file);
  try{
   const img=new Image();img.src=url;await img.decode();
   const size=Math.min(img.naturalWidth,img.naturalHeight);if(!size)throw Error("Invalid photo");
   const canvas=document.createElement("canvas");canvas.width=canvas.height=192;
   const ctx=canvas.getContext("2d");ctx.fillStyle="#e8e8e8";ctx.fillRect(0,0,192,192);ctx.drawImage(img,(img.naturalWidth-size)/2,(img.naturalHeight-size)/2,size,size,0,0,192,192);
   const photo=canvas.toDataURL("image/jpeg",.8);
   if(!desktopProfileValue({...p,photo}).photo)throw Error("Image too large");
   if(!status.isConnected||!dialog.open)return;p.photo=photo;draw();status.textContent="Photo ready. Saved only when you confirm.";
  }catch{if(status.isConnected)status.textContent="Could not read that image. Try a JPG, PNG or WebP."}
  finally{URL.revokeObjectURL(url)}
 };
}
function desktopRefreshProfile(){const old=$(".mk-profile-button");if(old)old.outerHTML=desktopProfileButton()}
function desktopOpenProfile(){
 const p=desktopProfileValue();
 showDialog(dialogTitle("Your local profile","No sign-in. No cloud account.")+'<div class="p-5 space-y-4">'+desktopProfileFields(p)+'<p class="mk-privacy-note">'+esc(desktopPrivacyText)+'</p><div class="flex gap-2 justify-end"><button type="button" id="mk-profile-reset" class="btn">Reset profile</button><button type="button" id="mk-profile-save" class="btn btn-primary">Save profile</button></div></div>');
 desktopBindProfile(p);
 $("#mk-profile-save").onclick=()=>{settings.desktopProfile=desktopProfileValue(p);saveSettings();desktopRefreshProfile();closeDialog();say("Local profile saved")};
 $("#mk-profile-reset").onclick=()=>{delete settings.desktopProfile;saveSettings();desktopRefreshProfile();closeDialog();say("Local profile reset")};
}
function desktopWelcome(){
 const draft={theme:settings.theme,art:desktopArtMode(settings.themeArt),fit:settings.fit,profile:desktopProfileValue()};let step=0;
 const steps=[
  ['Welcome to MangaKa','Your reading room, your rules.','<div class="mk-tour-features"><div>'+icon("archive")+'<strong>Offline library</strong><p>Import archives or folders. Keep chapters on your device.</p></div><div>'+icon("globe")+'<strong>Online workspace</strong><p>Browse chosen sources, save references and read available chapters.</p></div><div>'+icon("book")+'<strong>Reader</strong><p>Choose page direction, single pages, spreads or scrolling. Bookmarks remember your place.</p></div></div><p class="mk-privacy-note">'+esc(desktopPrivacyText)+'</p>'],
  ['Make it yours','All settings are optional. Keep the defaults or change them later.',''],
  ['Your local profile','An optional name and avatar, stored only on your device.','']
 ];
 const finish=apply=>{if(apply){settings.theme=draft.theme;settings.themeArt=draft.art;settings.fit=draft.fit;settings.desktopProfile=desktopProfileValue(draft.profile)}settings.desktopOnboarded=true;saveSettings();desktopRefreshProfile();closeDialog()};
 const render=()=>{
  const [title,sub,body]=steps[step];
  showDialog('<div id="mk-onboarding">'+dialogTitle(title,sub)+'<div class="p-5 space-y-4"><div class="mk-tour-progress" aria-label="Step '+(step+1)+' of 3">'+steps.map((_,i)=>'<span class="'+(i<=step?'active':'')+'"></span>').join("")+'</div>'+ (step===0?body:step===1?'<label class="label" for="mk-tour-theme">Theme</label><select id="mk-tour-theme" class="field">'+Object.entries(THEMES).map(([k,v])=>option(k,v,draft.theme)).join("")+'</select>'+desktopArtPicker("mk-tour-art",draft.theme,draft.art)+'<label class="label" for="mk-tour-fit">Page fit</label><select id="mk-tour-fit" class="field">'+option("height","Fit height",draft.fit)+option("width","Fit width",draft.fit)+'</select><p class="text-sm text-muted">Keyboard shortcuts and reading preferences are available in the Menu and Settings.</p>':desktopProfileFields(draft.profile))+'<div class="mk-tour-actions"><button class="btn btn-quiet" id="mk-tour-skip" type="button">Skip tour</button><div class="flex gap-2">'+(step?'<button type="button" class="btn" id="mk-tour-back">Back</button>':'')+'<button type="button" class="btn btn-primary" id="mk-tour-next">'+(step===2?"Finish":"Next")+'</button></div></div></div></div>');
  if(step===1){const bindArt=()=>desktopBindArt("mk-tour-art",draft.theme,mode=>draft.art=mode);bindArt();$("#mk-tour-theme").onchange=e=>{draft.theme=e.target.value;bindArt()};$("#mk-tour-fit").onchange=e=>draft.fit=e.target.value}
  if(step===2)desktopBindProfile(draft.profile);
  $("#mk-tour-skip").onclick=()=>finish(false);
  $("#mk-onboarding [data-action=close-dialog]").onclick=e=>{e.stopPropagation();finish(false)};
  if(step)$("#mk-tour-back").onclick=()=>{step--;render()};
  $("#mk-tour-next").onclick=()=>{if(step===2)finish(true);else{step++;render()}};
 };
 render();
}
function desktopMaybeWelcome(){
 if(settings.desktopOnboarded)return;
 if(seriesList.length||savedSources.length){settings.desktopOnboarded=true;saveSettings();return}
 desktopWelcome();
}
