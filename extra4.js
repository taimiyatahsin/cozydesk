'use strict';
/* CozyDesk quality-of-life layer: quick switcher, keyboard navigation and safer focus handling. */
(()=>{
  const $=s=>document.querySelector(s);
  const panel=$('#panel'),nav=$('nav');
  if(!panel||!nav)return;
  const style=document.createElement('style');
  style.textContent=`
  #taskList li[hidden]{display:none!important}
  #taskFilterPanel{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin:4px 0 12px;padding:10px;border:1px solid #f0dce8;border-radius:16px;background:linear-gradient(120deg,#fff8fc,#f7f3ff)}
  #taskFilterPanel input{flex:1 1 180px;min-width:0}
  #taskFilterPanel select{flex:0 1 130px;min-width:110px}
  #taskFilterSummary{flex:0 0 100%;font-size:11px;color:#a08799;padding:0 3px}
  body.private #taskFilterPanel{filter:blur(9px);user-select:none;pointer-events:none}
  @media(max-width:560px){#taskFilterPanel input,#taskFilterPanel select{flex:1 1 100%}}
  .cozy-command-trigger{border-radius:999px!important;padding:8px 12px!important;font-weight:800!important;white-space:nowrap}
  .cozy-command-backdrop{position:fixed;inset:0;z-index:9998;display:none;align-items:flex-start;justify-content:center;padding:12vh 18px 24px;background:rgba(66,43,64,.28);backdrop-filter:blur(8px)}
  .cozy-command-backdrop.open{display:flex}
  .cozy-command-dialog{width:min(620px,100%);max-height:min(70vh,680px);overflow:hidden;border:1px solid #efd6e5;border-radius:22px;background:linear-gradient(145deg,#fff,#fff7fb);box-shadow:0 28px 90px rgba(82,48,76,.25);display:flex;flex-direction:column}
  .cozy-command-head{padding:17px;border-bottom:1px solid #f1e2eb}
  .cozy-command-head strong{display:block;color:#815b75;margin-bottom:10px}
  .cozy-command-head input{width:100%;padding:13px 15px;border-radius:14px;background:#fff}
  .cozy-command-results{padding:8px;overflow:auto}
  .cozy-command-result{display:flex;width:100%;align-items:center;gap:12px;text-align:left;margin:4px 0;padding:11px 13px;border:1px solid transparent;border-radius:13px;background:transparent;box-shadow:none;color:#75566f}
  .cozy-command-result:hover,.cozy-command-result:focus-visible{background:#fff0f6;border-color:#efd3e2;transform:none;box-shadow:none}
  .cozy-command-result .cozy-result-icon{width:30px;height:30px;display:grid;place-items:center;border-radius:10px;background:#f8eaf2;flex:0 0 auto}
  .cozy-command-result .cozy-result-copy{min-width:0;display:flex;flex-direction:column;gap:2px}
  .cozy-command-result small{color:#a38a9b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .cozy-command-empty{padding:22px;text-align:center;color:#a38a9b;font-size:13px}
  .cozy-command-foot{padding:10px 15px;border-top:1px solid #f1e2eb;color:#a38a9b;font-size:11px}
  .cozy-command-highlight{animation:cozyCommandPulse 1.5s ease}
  @keyframes cozyCommandPulse{0%,100%{box-shadow:0 0 0 0 transparent}25%,65%{box-shadow:0 0 0 4px #e9b5cf}}
  @media(prefers-reduced-motion:reduce){.cozy-command-highlight{animation:none}}
  @media(max-width:560px){.cozy-command-backdrop{padding:8vh 10px 12px}.cozy-command-dialog{border-radius:17px}}
  body.private #tab-planner #plList,body.private #tab-planner #haList,body.private #tab-planner #reList,body.private #tab-planner #rmList,body.private #tab-planner #jText,body.private #tab-planner #jMood,
  body.private #tab-calendar,body.private #tab-alarms,body.private #tab-study,body.private #tab-faith,body.private #tab-wellness{filter:blur(9px);user-select:none;pointer-events:none}
  body.private #tab-planner .planner-hero,body.private #tab-planner .planner-card h3{filter:none}
  `;
  document.head.appendChild(style);
  const taskList=$('#taskList'),taskTab=$('#tab-tasks');
  if(taskList&&taskTab){
    const bar=document.createElement('div');bar.id='taskFilterPanel';
    bar.innerHTML='<input id="taskFilterSearch" type="search" aria-label="Search tasks" placeholder="Search your tasks…"><select id="taskFilterState" aria-label="Filter tasks"><option value="all">All tasks</option><option value="open">Open only</option><option value="done">Completed only</option></select><span id="taskFilterSummary" aria-live="polite"></span>';
    taskTab.insertBefore(bar,taskList);
    const search=$('#taskFilterSearch'),state=$('#taskFilterState'),summary=$('#taskFilterSummary');
    function filterTasks(){
      const q=search.value.trim().toLowerCase(),mode=state.value;
      let visible=0,open=0,done=0;
      if(typeof S!=='undefined'&&Array.isArray(S.tasks)){open=S.tasks.filter(t=>!t.done).length;done=S.tasks.filter(t=>t.done).length}
      taskList.querySelectorAll('li[data-id]').forEach(li=>{
        const checkbox=li.querySelector('input[type="checkbox"]'),isDone=!!checkbox?.checked;
        const matchText=li.textContent.toLowerCase().includes(q),matchState=mode==='all'||(mode==='done'&&isDone)||(mode==='open'&&!isDone);
        li.hidden=!(matchText&&matchState);if(!li.hidden)visible++;
      });
      summary.textContent=visible+' shown · '+open+' open · '+done+' completed';
    }
    search.addEventListener('input',filterTasks);state.addEventListener('change',filterTasks);
    const baseRender=window.renderTasks;
    if(typeof baseRender==='function'){
      window.renderTasks=function(){baseRender();filterTasks()};
    }
    filterTasks();
  }
  const trigger=document.createElement('button');
  trigger.type='button';trigger.className='cozy-command-trigger';trigger.textContent='⌕ Search';trigger.title='Quick search and switcher (Ctrl/⌘ + K)';trigger.setAttribute('aria-haspopup','dialog');trigger.setAttribute('aria-keyshortcuts','Control+K Meta+K');
  const quick=nav.querySelector('.quick-modes');
  nav.insertBefore(trigger,quick||null);
  const backdrop=document.createElement('div');backdrop.className='cozy-command-backdrop';
  backdrop.innerHTML='<section class="cozy-command-dialog" role="dialog" aria-modal="true" aria-labelledby="cozyCommandTitle"><div class="cozy-command-head"><strong id="cozyCommandTitle">Quick search ✨</strong><input id="cozyCommandInput" type="search" autocomplete="off" placeholder="Find a page, task or note…"></div><div class="cozy-command-results" id="cozyCommandResults" role="listbox" aria-label="Search results"></div><div class="cozy-command-foot">Enter to open · ↑ ↓ to move · Esc to close · Ctrl/⌘ K to open</div></section>';
  document.body.appendChild(backdrop);
  const input=$('#cozyCommandInput'),results=$('#cozyCommandResults');
  let active=-1,items=[];
  const tabs=()=>[...nav.querySelectorAll('[data-tab]')].map(b=>({kind:'tab',label:b.textContent.trim(),sub:'Open page',icon:'✦',run:()=>b.click()}));
  const addResult=(kind,label,sub,icon,run)=>({kind,label,sub,icon,run});
  function collect(q){
    const out=tabs();
    if(!document.body.classList.contains('private')&&typeof S!=='undefined'&&Array.isArray(S.tasks))S.tasks.forEach(t=>{if(!q||t.text.toLowerCase().includes(q))out.push(addResult('task',t.text,t.done?'Completed task':'Task · '+(t.prio||'medium')+' priority','☑',()=>{const b=nav.querySelector('[data-tab="tasks"]');if(b)b.click();setTimeout(()=>focusItem('#taskList',t.id),60)}))});
    if(!document.body.classList.contains('private')&&typeof S!=='undefined'&&Array.isArray(S.notes))S.notes.forEach(n=>{if(!q||n.text.toLowerCase().includes(q))out.push(addResult('note',n.text,'Saved note'+(n.pin?' · Pinned':''),'📔',()=>{const b=nav.querySelector('[data-tab="notes"]');if(b)b.click();setTimeout(()=>focusItem('#noteList',n.id),60)}))});
    return out.filter(x=>(x.label+' '+x.sub).toLowerCase().includes(q)).slice(0,45);
  }
  function focusItem(list,id){
    const li=[...document.querySelectorAll(list+' li[data-id]')].find(x=>x.dataset.id===String(id));
    if(li){li.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});li.classList.add('cozy-command-highlight');setTimeout(()=>li.classList.remove('cozy-command-highlight'),1600)}
  }
  function choose(i){if(!items[i])return;const fn=items[i].run;close();fn()}
  function draw(){
    const q=input.value.trim().toLowerCase();items=collect(q);active=items.length?0:-1;results.replaceChildren();
    if(!items.length){const empty=document.createElement('div');empty.className='cozy-command-empty';empty.textContent='No matches yet. Try another word. 🌷';results.appendChild(empty);return}
    items.forEach((it,i)=>{const b=document.createElement('button');b.type='button';b.className='cozy-command-result';b.setAttribute('role','option');b.setAttribute('aria-selected',String(i===active));const ico=document.createElement('span');ico.className='cozy-result-icon';ico.textContent=it.icon;const copy=document.createElement('span');copy.className='cozy-result-copy';const title=document.createElement('b');title.textContent=it.label;const sub=document.createElement('small');sub.textContent=it.sub;copy.append(title,sub);b.append(ico,copy);b.addEventListener('click',()=>choose(i));results.appendChild(b)});
    syncActive();
  }
  function syncActive(){[...results.children].forEach((el,i)=>{el.setAttribute('aria-selected',String(i===active));if(i===active)el.scrollIntoView({block:'nearest'})})}
  function open(){backdrop.classList.add('open');input.value='';draw();setTimeout(()=>input.focus(),0)}
  function close(){backdrop.classList.remove('open');trigger.focus()}
  trigger.addEventListener('click',open);
  backdrop.addEventListener('click',e=>{if(e.target===backdrop)close()});
  input.addEventListener('input',draw);
  backdrop.addEventListener('keydown',e=>{if(e.key==='Tab'){const focusables=[...backdrop.querySelectorAll('input,button:not([disabled])')];if(!focusables.length)return;const first=focusables[0],last=focusables[focusables.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}});
  input.addEventListener('keydown',e=>{
    if(e.key==='ArrowDown'){e.preventDefault();active=Math.min(items.length-1,active+1);syncActive()}
    if(e.key==='ArrowUp'){e.preventDefault();active=Math.max(0,active-1);syncActive()}
    if(e.key==='Enter'){e.preventDefault();choose(active)}
    if(e.key==='Escape'){e.preventDefault();close()}
  });
  document.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();backdrop.classList.contains('open')?close():open();return}
    if(e.key==='Escape'&&backdrop.classList.contains('open'))close();
    if(e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName||'')){
      const map={'1':'home','2':'tasks','3':'notes','4':'timer'};const id=map[e.key];if(id){const b=nav.querySelector('[data-tab="'+id+'"]');if(b){e.preventDefault();b.click()}}
    }
  });
})();
