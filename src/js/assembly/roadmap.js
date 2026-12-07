/* ---------- the roadmap in the room's panel (its element el: #px-asm; a room with a scenario, while laid out) ----------
   ▶/⏸, ▶| (the next step: the one it is in or about to start, to its end), ■, the camera following it or not (player.js: follow),
   the stages — each a dot on a line (a button: to its start; its name too),
   its name, its slider (its segments), under the one
   it is in its steps (each a button: to its start — a caravan's one for all its segments; the ones done marked, the one it is in or about
   to start too), once opened: by ▶, a
   stage or step clicked, a slider, or off the start (■ — none open). The line under a dot fills as its stage goes, the dots of the
   stages done are filled, the one it is in marked. A slider held: it waits; let go — on, as it was.
   ⬇ — the assembly from the start to the end recorded as a video file (rec: record.js; the browser cannot — none), again — frame by frame:
   cancelled, live: stopped there, saved; beside it the video's size and its way (frame by frame: rec.sizes, rec.orients; the ones picked —
   rec.size, rec.orient), not while recording.
   All through the player's api (player.js). → {sync(tl): every frame — tl: the timeline shown (none: hidden)} */
const ICON={play:'M2 1l9 5-9 5z',pause:'M2 1h3v10H2zM7 1h3v10H7z',stop:'M2 2h8v8H2z',next:'M1 1l7 5-7 5zM9 1h2v10H9z',
  rec:'M5 1h2v5h2.5L6 9.5 2.5 6H5zM1 10h10v1.5H1z',cam:'M1 3.5h2.5l1-1.5h3l1 1.5H11V10H1zM6 4.6a2 2 0 1 0 0 4a2 2 0 1 0 0-4z',
  x:'M2 3.4L3.4 2 6 4.6 8.6 2 10 3.4 7.4 6 10 8.6 8.6 10 6 7.4 3.4 10 2 8.6 4.6 6z'};   // (x: the player's cards closed, overlay.js)
const svg=(k,c='')=>`<svg viewBox="0 0 12 12" class="${c}" aria-hidden="true"><path fill-rule="evenodd" d="${ICON[k]}"/></svg>`;
function roadmap(el,api,rec){
  let shown=null,key0='',drag=null,lis=[],playBtn=null,camBtn=null,recBtn=null,resSel=[],open=false;
  function build(tl){
    shown=tl;key0='';lis=[];drag=null;open=false;
    el.innerHTML=!tl?'':`<h3>Сборка</h3><div class="asm-ctl"><button type="button" class="asm-play" aria-label="Собрать">${svg('play','i-play')}${svg('pause','i-pause')}</button>
      <button type="button" class="asm-next" aria-label="Следующий шаг">${svg('next')}</button>
      <button type="button" class="asm-stop" aria-label="В начало">${svg('stop')}</button>
      ${rec&&rec.can()?`<button type="button" class="asm-rec" aria-label="Записать сборку в видео">${svg('rec')}</button>`:''}
      ${rec&&rec.can()&&rec.sizes.length?`<select class="asm-res" aria-label="Разрешение видео" title="Разрешение видео">${rec.sizes.map(k=>
      `<option value="${k}">${k}</option>`).join('')}</select><select class="asm-ori" aria-label="Ориентация видео"
      title="Ориентация видео: 16:9 — горизонтально, 9:16 — вертикально">${rec.orients.map(k=>`<option value="${k}">${k}</option>`).join('')}</select>`:''}
      <button type="button" class="asm-cam" aria-label="Камера следит за сборкой"
      title="Камера следит за сборкой">${svg('cam')}</button></div><ol class="asm-stages">${tl.stages.map(g=>`<li class="asm-stage">
      <span class="asm-line"><span class="asm-fill"></span></span><button type="button" class="asm-dot" aria-label="К этапу «${g.name}»"></button>
      <div class="asm-body"><div class="asm-name">${g.name}</div><input class="asm-t" type="range" min="0" max="${g.t1-g.t0}" step="any" value="0"
      aria-label="Ход этапа «${g.name}»"><ol class="asm-steps" hidden>${tl.names.slice(g.t0,g.t1).map((_,j)=>tl.lead[g.t0+j]!==g.t0+j?'':`<li>
      <button type="button" class="asm-sub" data-k="${g.t0+j}">${tl.heads[g.t0+j]}</button></li>`).join('')}</ol></div></li>`).join('')}</ol>`;
    if(!tl)return;
    playBtn=el.querySelector('.asm-play');playBtn.addEventListener('click',()=>{open=true;if(api.state().play)api.pause();else api.play();});
    el.querySelector('.asm-next').addEventListener('click',()=>{open=true;api.next();});
    el.querySelector('.asm-stop').addEventListener('click',()=>{open=false;if(rec)rec.cancel();api.stop();});
    recBtn=el.querySelector('.asm-rec');if(recBtn)recBtn.addEventListener('click',()=>{open=true;rec.start();});
    // (the video's size and its way: as the recorder has them; one it has not — as it was)
    resSel=[['.asm-res','size'],['.asm-ori','orient']].map(([c,k])=>{const s=el.querySelector(c);if(!s)return null;
      s.value=rec[k]();s.addEventListener('change',()=>{s.value=rec[k](s.value);});return s;}).filter(Boolean);
    camBtn=el.querySelector('.asm-cam');camBtn.addEventListener('click',()=>api.follow(!api.follow()));
    const to=k=>{open=true;api.seek(k);};
    lis=[...el.querySelectorAll('.asm-stage')].map((li,i)=>{   // (a NodeList: no map)
      const g=tl.stages[i],q=c=>li.querySelector(c),s=q('.asm-t');
      ['.asm-dot','.asm-name'].forEach(c=>q(c).addEventListener('click',()=>{open=true;api.seek(g.t0,true);}));
      const grab=()=>{drag={s,was:api.state().play};api.pause();};
      const release=()=>{if(!drag||drag.s!==s)return;const w=drag.was;drag=null;if(w&&api.state().t<tl.n)api.play();};
      s.addEventListener('pointerdown',grab);
      s.addEventListener('input',()=>{if(!drag)grab();to(g.t0+ +s.value);});
      ['pointerup','pointercancel','change'].forEach(t=>s.addEventListener(t,release));
      const subs=[...li.querySelectorAll('.asm-sub')].map(b=>{const k=+b.dataset.k;b.addEventListener('click',()=>to(k));
        let e=k+1;while(tl.lead[e]===k)e++;return {li:b.parentElement,k,e};});   // (e: where it ends)
      return {li,g,s,fill:q('.asm-fill'),steps:q('.asm-steps'),subs};
    });
  }
  // every frame: shown while there is a timeline (its stages anew for a new one), as the player has it
  function sync(tl){
    if(rec)rec.sync();   // (it stopped going: the video saved)
    el.hidden=!tl;if(tl!==shown)build(tl);if(!tl)return;
    const st=api.state(),fw=api.follow(),on=!!rec&&rec.on(),key=[st.t,st.play,!!drag,open,fw,on].join();if(key===key0)return;key0=key;
    camBtn.setAttribute('aria-pressed',fw);el.toggleAttribute('data-rec',on);
    resSel.forEach(s=>{s.disabled=!!on;});
    if(recBtn)recBtn.setAttribute('aria-label',on==='frames'?'Отменить запись':on?'Остановить запись и сохранить':'Записать сборку в видео');
    const opened=open||st.t>0||st.play;   // (its steps under the stage it is in)
    el.toggleAttribute('data-play',st.play);playBtn.setAttribute('aria-label',st.play?'Пауза':'Собрать');
    const k=Math.min(st.n-1,Math.floor(st.t+1e-9));   // (the segment it is in or about to start: state's step)
    // each stage only when it changed (going: the one it is in)
    lis.forEach((x,i)=>{const {li,g,s,fill,steps,subs}=x,f=Math.max(0,Math.min(1,(st.t-g.t0)/(g.t1-g.t0))),now=i===st.stage;
      const key=[f,now&&k,drag&&drag.s===s,now&&opened].join();if(key===x.key)return;x.key=key;
      li.toggleAttribute('data-done',st.t>=g.t1);li.toggleAttribute('data-now',now);
      fill.style.height=+(f*100).toFixed(1)+'%';if(!drag||drag.s!==s)s.value=String(f*(g.t1-g.t0));
      steps.hidden=!(now&&opened);subs.forEach(b=>{b.li.toggleAttribute('data-done',st.t>=b.e);b.li.toggleAttribute('data-now',b.k===tl.lead[k]);});});
  }
  return {sync};
}
