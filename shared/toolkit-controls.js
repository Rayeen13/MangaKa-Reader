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
  root.RiyanzeControls=Object.freeze({setupChecklist,setupTags,setupStepper});
})(globalThis);
