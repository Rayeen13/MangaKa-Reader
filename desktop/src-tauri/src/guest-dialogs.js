// Runs at document start in all guest frames, not in the trusted local reader.
(() => {
  if (!/^https?:$/.test(location.protocol)) return;
  for (const [name,fn] of [['alert',()=>undefined],['confirm',()=>false],['prompt',()=>null]]) {
    try { Object.defineProperty(window,name,{value:fn,writable:false,configurable:false}); } catch {}
  }
  // Prevent nuisance beforeunload popups. Native settings also disable dialogs.
  window.addEventListener('beforeunload',e=>{e.stopImmediatePropagation();},true);
  try {Object.defineProperty(navigator,'globalPrivacyControl',{get:()=>true});}catch{}
  try {Object.defineProperty(navigator,'doNotTrack',{get:()=>'1'});}catch{}
})();
