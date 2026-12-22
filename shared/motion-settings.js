// Global motion preference for both editions; saved in the existing local settings.
function mkMotionMode(value){return ["normal","reduced","off"].includes(value)?value:"normal"}
function mkApplyMotion(){document.documentElement.dataset.motion=mkMotionMode(settings.motionMode)}
function mkMotionPicker(){
 const mode=mkMotionMode(settings.motionMode);
 return '<fieldset class="mk-motion-settings"><legend class="label">Interface motion</legend>'+
 '<label class="mk-motion-row"><span><strong>Reduce animations</strong><small>Keep subtle feedback; remove decorative movement.</small></span><input id="mk-motion-reduce" type="checkbox" role="switch" '+(mode==="reduced"?"checked":"")+(mode==="off"?" disabled":"")+'></label>'+
 '<label class="mk-motion-row"><span><strong>Disable animations</strong><small>Turn off app transitions and smooth scrolling.</small></span><input id="mk-motion-off" type="checkbox" role="switch" '+(mode==="off"?"checked":"")+'></label>'+
 '<p class="text-xs text-muted">Applies to every theme. Your device’s reduced-motion setting is respected.</p></fieldset>';
}
function mkBindMotion(){
 const reduce=$("#mk-motion-reduce"),off=$("#mk-motion-off");if(!reduce||!off)return;
 const update=mode=>{settings.motionMode=mode;saveSettings();reduce.checked=mode==="reduced";reduce.disabled=mode==="off";off.checked=mode==="off"};
 reduce.onchange=()=>update(reduce.checked?"reduced":"normal");
 off.onchange=()=>update(off.checked?"off":"normal");
}
