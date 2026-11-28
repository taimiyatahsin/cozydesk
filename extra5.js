'use strict';
/* CozyDesk final reliability layer: private-mode coverage and resilient reminders. */
(()=>{
  if(window.__cozydeskQualityV1)return;
  window.__cozydeskQualityV1=true;
  const style=document.createElement('style');
  style.textContent=`
    /* Privacy mode must cover editable personal content, not only saved lists. */
    body.private #taskText,
    body.private #taskPrio,
    body.private #taskDue,
    body.private #noteSearch,
    body.private #noteText,
    body.private #taskFilterPanel,
    body.private #tab-planner input,
    body.private #tab-planner select,
    body.private #tab-planner textarea,
    body.private #tab-planner ul,
    body.private #tab-planner #achievements,
    body.private .cozy-command-dialog .cozy-command-head input,
    body.private .cozy-command-dialog .cozy-command-results{
      filter:blur(9px)!important;
      user-select:none!important;
      pointer-events:none!important
    }
    body.private #tab-planner .planner-card h3,
    body.private #tab-planner .planner-hero{filter:none!important}
    body.private #tab-notes #noteText{caret-color:transparent}
    @media(prefers-reduced-motion:reduce){
      body.private #taskText,body.private #noteText,body.private #tab-planner input,
      body.private #tab-planner select,body.private #tab-planner textarea{transition:none!important}
    }
  `;
  document.head.appendChild(style);

  // Recover reminders missed while the browser was asleep or the tab was suspended.
  // Fire only within a five-minute grace window; older reminders are quietly expired.
  const pad=n=>String(n).padStart(2,'0');
  try{if(typeof S!=='undefined'&&!S.ext3){const saved=JSON.parse(localStorage.getItem('cozydesk.v1')||'{}');if(saved.ext3&&typeof saved.ext3==='object')S.ext3=saved.ext3}}catch(_){}
  function checkMissedReminders(){
    try{
      if(typeof S==='undefined'||!S.ext3||!Array.isArray(S.ext3.reminders))return;
      const now=new Date(),today=now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate());
      const current=now.getHours()*60+now.getMinutes();
      let changed=false;
      for(const reminder of S.ext3.reminders){
        if(!reminder||reminder.fired||!/^\\d{4}-\\d{2}-\\d{2}$/.test(reminder.date)||!/^\\d{2}:\\d{2}$/.test(reminder.time))continue;
        const [y,m,d]=reminder.date.split('-').map(Number),[hh,mm]=reminder.time.split(':').map(Number);
        const dueDate=new Date(y,m-1,d);
        if(dueDate.getFullYear()!==y||dueDate.getMonth()!==m-1||dueDate.getDate()!==d||hh>23||mm>59)continue;
        const due=hh*60+mm;
        if(reminder.date>today||(reminder.date===today&&due>current))continue;
        const age=reminder.date===today?current-due:Infinity;
        reminder.fired=true;changed=true;
        if(age<=5){
          const message=String(reminder.text||'A reminder is due').slice(0,240);
          if(!document.hidden){
            const bubble=document.querySelector('#bubble');
            if(bubble&&!S.mode?.quiet&&!S.mode?.privacy){bubble.textContent='🔔 '+message;bubble.classList.add('show');}
          }
          if('Notification'in window&&Notification.permission==='granted'){
            try{new Notification('CozyDesk reminder',{body:message,silent:true})}catch(_){}
          }
        }
      }
      if(changed){
        localStorage.setItem('cozydesk.v1',JSON.stringify(S));
        const status=document.querySelector('#rmList');
        if(status&&typeof status.closest==='function')status.dispatchEvent(new Event('cozydesk:reminders-updated'));
      }
    }catch(error){console.warn('CozyDesk reminder recovery skipped:',error)}
  }
  checkMissedReminders();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkMissedReminders()});
  window.addEventListener('focus',checkMissedReminders);
  setInterval(checkMissedReminders,30000);
})();