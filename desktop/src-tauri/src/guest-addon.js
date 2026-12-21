// A separate, non-privileged browser add-on. It cannot call native commands.
(() => {
  if (window.top !== window || !/^https?:$/.test(location.protocol)) return;
  const id = 'mangaka-web-tools';
  const attach = () => {
    if (!document.body || document.getElementById(id)) return;
    const host = document.createElement('div');
    host.id = id;
    Object.assign(host.style,{position:'fixed',right:'17px',bottom:'19px',zIndex:'2147483647',maxWidth:'calc(100vw - 34px)'});
    const shadow = host.attachShadow({mode:'closed'});
    const box = document.createElement('div');
    Object.assign(box.style,{display:'flex',gap:'6px',padding:'8px',border:'1px solid #36363b',borderRadius:'14px',background:'#17171c',boxShadow:'0 4px 25px #0006',fontFamily:'system-ui'});
    for (const [name,action] of [['Read in MangaKa','read'],['Add to library','save'],['Download ▾','download']]) {
      const button = document.createElement('button');
      button.type='button';button.textContent=name;
      Object.assign(button.style,{border:0,borderRadius:'8px',padding:'9px 12px',fontSize:'12px',fontWeight:'600',cursor:'pointer',color:action==='download'?'#151515':'#f0f0f2',background:action==='download'?'#e1c38a':'#292931'});
      button.addEventListener('click', event => {
        if(!event.isTrusted)return;
        event.preventDefault(); event.stopPropagation();
        // This command-free signal is cancelled in Rust. The trusted reader
        // confirms the current site's URL before doing anything.
        location.assign('https://mangaka.invalid/__action/'+action);
      });box.append(button);
    }
    shadow.append(box);document.body.append(host);
  };
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach,{once:true});
  else attach();
})();
