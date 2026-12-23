// Shared local preferences for complete collection cards, not their images.
function mkCardRatio(value){return ["manga","compact","portrait"].includes(value)?value:"manga"}
function mkCardActions(value){return value==="hover"?"hover":"always"}
function mkApplyCardPreferences(){
 document.documentElement.dataset.cardRatio=mkCardRatio(settings.cardRatio);
 document.documentElement.dataset.cardActions=mkCardActions(settings.cardActions);
}
function mkCardPreferencesPicker(){
 return '<fieldset><legend class="label">Collection cards</legend><div class="mk-card-preferences">'+
 '<label>Card shape <select id="mk-card-ratio" class="field">'+[["manga","2:3 Manga"],["compact","3:4 Compact"],["portrait","5:7 Portrait"]].map(([v,l])=>option(v,l,mkCardRatio(settings.cardRatio))).join("")+'</select></label>'+
 '<label>Actions <select id="mk-card-actions" class="field">'+[["always","Always visible"],["hover","On hover or focus"]].map(([v,l])=>option(v,l,mkCardActions(settings.cardActions))).join("")+'</select></label></div>'+
 '<p class="text-xs text-muted">Touch screens always show actions. List layouts are unchanged.</p></fieldset>';
}
function mkBindCardPreferences(){
 const ratio=$("#mk-card-ratio"),actions=$("#mk-card-actions");
 if(ratio)ratio.onchange=()=>{settings.cardRatio=mkCardRatio(ratio.value);saveSettings()};
 if(actions)actions.onchange=()=>{settings.cardActions=mkCardActions(actions.value);saveSettings()};
}
