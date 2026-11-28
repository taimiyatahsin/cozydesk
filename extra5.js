'use strict';
/* CozyDesk final reliability layer: private-mode coverage and resilient reminders. */
(()=>{
  if(window.__cozydeskQualityV1)return;
  window.__cozydeskQualityV1=true;
  const style=document.createElement('style');
  style.textContent=`
    /* Privacy mode must cover editable personal content, not only saved lists. */
    /* Privacy mode masks both saved content and the fields used to edit it. */
    body.private #taskText,body.private #taskPrio,body.private #taskDue,
    body.private #taskList,body.private #taskFilterPanel,
    body.private #noteSearch,body.private #noteText,body.private #noteList,
    body.private #tab-planner .planner-card>*:not(h3),
    body.private #tab-planner .planner-hero p,
    body.private #tab-faith,body.private #tab-wellness,
    body.private #tab-calendar,body.private #tab-study,
    body.private #tab-alarms,body.private #tab-clock,
    body.private .cozy-command-dialog .cozy-command-head input,
    body.private .cozy-command-dialog .cozy-command-results,
    body.private .privatable{
      filter:blur(12px)!important;
      user-select:none!important;
      pointer-events:none!important
    }
    body.private #tab-planner .planner-card h3,
    body.private #tab-planner .planner-hero,
    body.private #tab-planner .planner-hero h2{filter:none!important}
    body.private #tab-notes #noteText{caret-color:transparent}
    /* Wardrobe colors change the bow itself, not just the surrounding panel. */
    body[data-bunny-outfit="pink"] #bunnyBow path:first-child{fill:#ff78a5!important}
    body[data-bunny-outfit="lavender"] #bunnyBow path:first-child{fill:#b7a0e8!important;stroke:#9178c7!important}
    body[data-bunny-outfit="mint"] #bunnyBow path:first-child{fill:#8fcdb1!important;stroke:#69ad8d!important}
    body[data-bunny-outfit="peach"] #bunnyBow path:first-child{fill:#f4b18e!important;stroke:#d98d70!important}
    body[data-bunny-outfit="lavender"] #bunnyBow circle{fill:#e4d9ff!important}
    body[data-bunny-outfit="mint"] #bunnyBow circle{fill:#d4f2df!important}
    body[data-bunny-outfit="peach"] #bunnyBow circle{fill:#ffe0c9!important}
    #bunnyBow{transform-box:fill-box;transform-origin:center;animation:bunnyBowBob 3.6s ease-in-out infinite}
    @keyframes bunnyBowBob{0%,100%{rotate:-1deg}50%{rotate:2deg}}
    @media(prefers-reduced-motion:reduce){
      #bunnyBow{animation:none!important}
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