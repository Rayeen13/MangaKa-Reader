/* Generic, opt-in DOM behaviors. No storage, network, or application globals. */
(function(root){
  'use strict';
  function setupChecklist(container){
    const parent=container.querySelector('[data-rui-select-all]');
    const items=[...container.querySelectorAll('[data-rui-item]')];
    function sync(){
      const count=items.filter(x=>x.checked).length;
      parent.checked=items.length>0&&count===items.length;
      parent.indeterminate=count>0&&count<items.length;
      const output=container.querySelector('output');
      if(output)output.textContent=count+' selected';
    }
    parent.addEventListener('change',()=>{items.forEach(x=>x.checked=parent.checked);sync()});
    items.forEach(x=>x.addEventListener('change',sync));sync();
  }
  function setupTags(container){
    const input=container.querySelector('input'),list=container.querySelector('[data-rui-tags]');
    function add(value){
      value=value.trim();
      if(!value||[...list.children].some(x=>x.dataset.value.toLowerCase()===value.toLowerCase()))return;
      const chip=document.createElement('span');chip.className='rui-chip';chip.dataset.value=value;
      const remove=document.createElement('button');remove.type='button';remove.textContent='×';remove.setAttribute('aria-label','Remove '+value);
      remove.addEventListener('click',()=>{chip.remove();input.focus();container.dispatchEvent(new Event('change',{bubbles:true}))});
      chip.append(document.createTextNode(value),remove);list.append(chip);container.dispatchEvent(new Event('change',{bubbles:true}));
    }
    function submit(){add(input.value);input.value=''}
    input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();submit()}});
    container.querySelector('[data-rui-add]').addEventListener('click',submit);
    return {add,values:()=>[...list.children].map(x=>x.dataset.value)};
  }
  function setupStepper(container){
    const steps=[...container.querySelectorAll('li')],prev=container.querySelector('[data-rui-prev]'),next=container.querySelector('[data-rui-next]');
    let index=0;
    function sync(){steps.forEach((x,i)=>i===index?x.setAttribute('aria-current','step'):x.removeAttribute('aria-current'));prev.disabled=index===0;next.disabled=index===steps.length-1;container.dispatchEvent(new CustomEvent('rui-step',{detail:{index},bubbles:true}))}
    prev.addEventListener('click',()=>{if(index>0){index--;sync()}});
    next.addEventListener('click',()=>{if(index<steps.length-1){index++;sync()}});
    sync();
  }
  function setupSplit(container,{initial=50,min=20,max=80}={}){
    const handle=container.querySelector('[role=separator]');
    if(!handle||!Number.isFinite(min)||!Number.isFinite(max)||min<0||max>100||min>=max)throw Error('Invalid split pane');
    const controller=new AbortController(),opts={signal:controller.signal};
    let value;
    function set(next){if(!Number.isFinite(next))return;value=Math.round(Math.max(min,Math.min(max,next)));container.style.setProperty('--rui-split-position',value+'%');handle.setAttribute('aria-valuenow',String(value));container.dispatchEvent(new CustomEvent('rui-resize',{detail:{value},bubbles:true}))}
    handle.setAttribute('aria-valuemin',String(min));handle.setAttribute('aria-valuemax',String(max));
    handle.addEventListener('keydown',e=>{const step=e.shiftKey?10:2;const rtl=getComputedStyle(container).direction==='rtl'?-1:1;const next={ArrowLeft:value-step*rtl,ArrowRight:value+step*rtl,Home:min,End:max}[e.key];if(next!==undefined){e.preventDefault();set(next)}},opts);
    function move(e){const r=container.getBoundingClientRect();if(r.width>0)set((getComputedStyle(container).direction==='rtl'?r.right-e.clientX:e.clientX-r.left)/r.width*100)}
    handle.addEventListener('pointerdown',e=>{if(e.button!==0)return;handle.setPointerCapture(e.pointerId);move(e)},opts);
    handle.addEventListener('pointermove',e=>{if(handle.hasPointerCapture(e.pointerId))move(e)},opts);
    set(initial);return {set,value:()=>value,destroy:()=>controller.abort()};
  }
  function setupDataGrid(container,{rows,columns}){
    // Generic row model: IDs must be stable; never interpolate user values into HTML.
    const table=container.querySelector('table'),body=table.tBodies[0],head=table.tHead.rows[0];
    const search=container.querySelector('[data-rui-grid-search]'),status=container.querySelector('output');
    const all=container.querySelector('[data-rui-grid-all]'),selected=new Set(),expanded=new Set();
    const model=rows.map(row=>({...row,id:String(row.id)}));
    if(new Set(model.map(r=>r.id)).size!==model.length)throw Error('Duplicate row ID');
    const controller=new AbortController(),opts={signal:controller.signal};
    let key=null,dir=1,query='';
    function visible(){
      const filtered=model.filter(r=>columns.some(c=>String(r[c.key]??'').toLowerCase().includes(query)));
      if(key)filtered.sort((a,b)=>String(a[key]??'').localeCompare(String(b[key]??''),undefined,{numeric:true})*dir);
      return filtered;
    }
    function updateSelection(){
      const list=visible(),count=list.filter(r=>selected.has(r.id)).length;
      all.checked=list.length>0&&count===list.length;all.indeterminate=count>0&&count<list.length;all.disabled=!list.length;
      status.textContent=list.length+' shown · '+selected.size+' selected';
    }
    function render(){
      body.replaceChildren();
      const list=visible();
      for(const row of list){
        const tr=body.insertRow();tr.dataset.id=row.id;
        const check=document.createElement('input');check.type='checkbox';check.checked=selected.has(row.id);check.setAttribute('aria-label','Select '+String(row[columns[0].key]??row.id));check.addEventListener('change',()=>{check.checked?selected.add(row.id):selected.delete(row.id);updateSelection()});tr.insertCell().append(check);
        for(const col of columns){const td=tr.insertCell();if(col.editable){
          const field=document.createElement('input');field.className='rui-field';field.value=String(row[col.key]??'');field.maxLength=200;field.setAttribute('aria-label',col.label+' for '+String(row[columns[0].key]??row.id));
          field.addEventListener('change',()=>{row[col.key]=field.value;container.dispatchEvent(new CustomEvent('rui-grid-edit',{detail:{id:row.id,key:col.key,value:field.value},bubbles:true}))});td.append(field);
        }else td.textContent=String(row[col.key]??'')}
        const toggle=document.createElement('button');toggle.type='button';toggle.className='rui-button';toggle.dataset.size='xs';toggle.textContent=expanded.has(row.id)?'Hide':'Details';toggle.setAttribute('aria-expanded',String(expanded.has(row.id)));toggle.setAttribute('aria-label','Details for '+String(row[columns[0].key]??row.id));
        toggle.addEventListener('click',()=>{expanded.has(row.id)?expanded.delete(row.id):expanded.add(row.id);render();body.querySelectorAll('button')[list.indexOf(row)]?.focus()});tr.insertCell().append(toggle);
        if(expanded.has(row.id)){const detail=body.insertRow();detail.dataset.detailRow='';const td=detail.insertCell();td.colSpan=columns.length+2;td.textContent=String(row.details??'No details');}
      }
      if(!list.length){const td=body.insertRow().insertCell();td.colSpan=columns.length+2;td.textContent='No matching items'}
      updateSelection();
    }
    columns.forEach((col,i)=>{
      const th=head.cells[i+1],button=th.querySelector('[data-sort]');
      if(!button)return;
      // Keep the accessible column name stable when CSS adds a sort-direction glyph.
      // The header's aria-sort exposes the current direction separately.
      button.setAttribute('aria-label',col.label);
      button.addEventListener('click',()=>{dir=key===col.key?-dir:1;key=col.key;for(const other of head.cells)other.removeAttribute('aria-sort');th.setAttribute('aria-sort',dir===1?'ascending':'descending');render()},opts);
    });
    search.addEventListener('input',()=>{query=search.value.trim().toLowerCase();render()},opts);
    all.addEventListener('change',()=>{for(const row of visible())all.checked?selected.add(row.id):selected.delete(row.id);render()},opts);
    render();return {rows:()=>model.map(r=>({...r})),selected:()=>[...selected],destroy:()=>{controller.abort();body.replaceChildren()}};
  }
  root.RiyanzeControls=Object.freeze({setupChecklist,setupTags,setupStepper,setupSplit,setupDataGrid});
})(globalThis);
