const humanSize=n=>!Number.isFinite(n)||n<0?"Unknown":n<1024?n+" B":n<1024**2?(n/1024).toFixed(1)+" KB":n<1024**3?(n/1024**2).toFixed(1)+" MB":(n/1024**3).toFixed(2)+" GB";
function fileSelectionSummary(files){
 if(!files.length)return "No files selected";
 const known=files.every(f=>Number.isFinite(f.size)&&f.size>=0);
 return files.length+" selected · "+(known?humanSize(files.reduce((a,f)=>a+f.size,0)):"Size unavailable");
}
