// Hosted PWA uses the same paired palettes as the desktop, without native navigation.
window.addEventListener("keydown",e=>{
 if(e.defaultPrevented||e.repeat||e.isComposing||e.ctrlKey||e.metaKey||e.altKey||e.shiftKey||e.key.toLowerCase()!=="u"||dialog.open||e.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))return;
 e.preventDefault();desktopToggleTheme();
},true);
