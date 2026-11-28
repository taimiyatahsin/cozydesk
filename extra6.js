'use strict';
/* Sleep scene: close the bunny's eyes, tuck it in beside a tiny bed, and dim the room. */
(()=>{
  if(window.__cozySleepSceneV1)return;
  window.__cozySleepSceneV1=true;
  const stage=document.querySelector('#bunnyStage');
  const pet=document.querySelector('#pet');
  if(!stage||!pet)return;
  // Home's mood selector sets data-mood="sleep" without toggling body:is(.sleepy,.cozy-home-sleep).
  const syncHomeSleep=()=>{
    const sleeping=stage.dataset.mood==='sleep';
    document.body.classList.toggle('cozy-home-sleep',sleeping);
  };
  // Observe the actual Home bunny mood and listen to the mood control as a fallback.
  new MutationObserver(syncHomeSleep).observe(stage,{attributes:true,attributeFilter:['data-mood']});
  document.addEventListener('click',event=>{
    const button=event.target.closest('.home-mood-btn[data-bunny-mood]');
    if(button) requestAnimationFrame(syncHomeSleep);
  });
  syncHomeSleep();
  const bed=document.createElement('div');
  bed.className='cozy-sleep-bed';
  bed.setAttribute('aria-hidden','true');
  bed.innerHTML='<div class="sleep-bed-head"></div><div class="sleep-pillow"></div><div class="sleep-duvet"><span>✦</span><i>☾</i></div><div class="sleep-bed-foot"></div>';
  stage.appendChild(bed);
  const night=document.createElement('div');
  night.className='cozy-night-sky';
  night.setAttribute('aria-hidden','true');
  night.innerHTML='<span class="night-moon">☾</span><span class="night-star star-one">✦</span><span class="night-star star-two">·</span><span class="night-star star-three">✧</span>';
  stage.appendChild(night);
  const style=document.createElement('style');
  style.textContent=`
    #bunnyStage{position:relative;isolation:isolate;overflow:hidden;border-radius:28px;transition:background .7s,box-shadow .7s}
    .cozy-sleep-bed,.cozy-night-sky{display:none}
    body:is(.sleepy,.cozy-home-sleep) #bunnyStage{
      background:radial-gradient(ellipse at 78% 75%,#77709b55 0%,transparent 58%),linear-gradient(145deg,#34324f 0%,#494461 56%,#625573 100%)!important;
      box-shadow:inset 0 0 45px #17172d66,0 10px 28px #30294422;
    }
    body:is(.sleepy,.cozy-home-sleep) #bunnyStage:after{content:"";position:absolute;inset:0;pointer-events:none;z-index:0;background:linear-gradient(180deg,#191a3433,transparent 48%,#1e1b3444)}
    body:is(.sleepy,.cozy-home-sleep) .cozy-night-sky{display:block;position:absolute;inset:0;z-index:1;pointer-events:none;color:#fff1c9}
    body:is(.sleepy,.cozy-home-sleep) .night-moon{position:absolute;right:34px;top:18px;font-size:38px;color:#fff0c1;text-shadow:0 0 18px #ffe9a888;transform:rotate(-18deg)}
    body:is(.sleepy,.cozy-home-sleep) .night-star{position:absolute;color:#fff4d8;text-shadow:0 0 9px #fff4d8;animation:sleepTwinkle 2.8s ease-in-out infinite}
    body:is(.sleepy,.cozy-home-sleep) .star-one{right:88px;top:30px;font-size:15px}
    body:is(.sleepy,.cozy-home-sleep) .star-two{right:25px;top:85px;font-size:30px;animation-delay:.8s}
    body:is(.sleepy,.cozy-home-sleep) .star-three{left:32px;top:42px;font-size:18px;animation-delay:1.4s}
    body:is(.sleepy,.cozy-home-sleep) #bunny{position:relative;z-index:2;transform:translateX(-46px) translateY(10px) scale(.82);transform-origin:center bottom;transition:transform .7s}
    body:is(.sleepy,.cozy-home-sleep) .cozy-sleep-bed{display:block;position:absolute;z-index:2;width:124px;height:88px;right:8px;bottom:16px;filter:drop-shadow(0 8px 9px #17172d55)}
    .sleep-bed-head{position:absolute;left:9px;right:4px;top:8px;height:54px;border-radius:19px 19px 13px 13px;background:linear-gradient(145deg,#c9b9e9,#8f82b7);border:2px solid #e1d5f4}
    .sleep-pillow{position:absolute;left:18px;top:17px;width:43px;height:31px;border-radius:13px;background:linear-gradient(145deg,#fff8ff,#e9dff5);box-shadow:inset 0 -3px 0 #d6c8e8}
    .sleep-duvet{position:absolute;left:48px;right:0;top:30px;height:47px;border-radius:19px 12px 15px 13px;background:linear-gradient(145deg,#f4c5dc,#c58eaf);border:2px solid #f9e0ed;color:#fff5fa;display:flex;align-items:center;justify-content:space-around;font-size:13px}
    .sleep-duvet i{font-style:normal;font-size:19px;color:#fff0bf}
    .sleep-bed-foot{position:absolute;left:4px;right:0;bottom:1px;height:13px;border-radius:5px;background:linear-gradient(90deg,#987ba9,#c09abf);box-shadow:0 3px 0 #6d5b83}
    body:is(.sleepy,.cozy-home-sleep) #bunnyStage .eyes-happy,body:is(.sleepy,.cozy-home-sleep) #bunnyStage .eyes-focus,body:is(.sleepy,.cozy-home-sleep) #bunnyStage .eyes-shy,body:is(.sleepy,.cozy-home-sleep) #bunnyStage .eyes-surprised,
    body:is(.sleepy,.cozy-home-sleep) #bunnyStage .mouth-happy,body:is(.sleepy,.cozy-home-sleep) #bunnyStage .mouth-focus,body:is(.sleepy,.cozy-home-sleep) #bunnyStage .mouth-shy,body:is(.sleepy,.cozy-home-sleep) #bunnyStage .mouth-surprised{display:none!important}
    body:is(.sleepy,.cozy-home-sleep) #bunnyStage .eyes-sleep,body:is(.sleepy,.cozy-home-sleep) #bunnyStage .mouth-sleep{display:block!important}
    body:is(.sleepy,.cozy-home-sleep) #bunnyStage .bunny-zzz-layer{display:block!important;z-index:4}
    body:is(.sleepy,.cozy-home-sleep) #pet{background:linear-gradient(145deg,#e7e2f6,#d8d0ea)!important;border-color:#c8bddf!important;transition:background .7s}
    body:is(.sleepy,.cozy-home-sleep) #pet .bunny-mood-status{background:#f7f3ff!important;color:#625879!important;border-color:#cfc4e5!important}
    body:is(.sleepy,.cozy-home-sleep) #pet .home-bunny-moods{background:#f6f1ff!important}
    body:is(.sleepy,.cozy-home-sleep) #pet .home-mood-btn{background:#fffaff!important}
    @keyframes sleepTwinkle{0%,100%{opacity:.45;transform:scale(.85)}50%{opacity:1;transform:scale(1.15)}}
    @media(max-width:480px){body:is(.sleepy,.cozy-home-sleep) #bunny{transform:translateX(-30px) translateY(12px) scale(.78)}body:is(.sleepy,.cozy-home-sleep) .cozy-sleep-bed{right:0;transform:scale(.86);transform-origin:right bottom}}
    @media(prefers-reduced-motion:reduce){.night-star{animation:none!important}#bunnyStage,#bunny{transition:none!important}}
  `;
  document.head.appendChild(style);
})();
