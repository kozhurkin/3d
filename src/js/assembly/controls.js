/* ---------- the assembly's buttons in the room's panel (its element el: #px-asm; a room with a scenario, while laid out) ----------
   Two rows. «Сборка» — playing it: ▶/⏸, ▶| (the next step: the one it is in or about to start, to its end), ■ (back to the start; a
   recording cancelled), the camera following it or not (player.js: follow). «Видео» — ⬇: the assembly from the start to the end recorded
   as a video file (rec: record.js), again — frame by frame: cancelled, live: stopped there, saved; beside it the video's size and its way
   (frame by frame: rec.sizes, rec.orients; the ones picked — rec.size, rec.orient), not while recording. The browser cannot record: no
   «Видео». Where it is, its stages and steps — the player over the scene (overlay.js).
   All through the player's api (player.js). → {sync(tl): every frame — tl: the timeline shown (none: hidden)} */
const ICON={play:'M2 1l9 5-9 5z',pause:'M2 1h3v10H2zM7 1h3v10H7z',stop:'M2 2h8v8H2z',next:'M1 1l7 5-7 5zM9 1h2v10H9z',
  rec:'M5 1h2v5h2.5L6 9.5 2.5 6H5zM1 10h10v1.5H1z',cam:'M1 3.5h2.5l1-1.5h3l1 1.5H11V10H1zM6 4.6a2 2 0 1 0 0 4a2 2 0 1 0 0-4z',
  land:'M1 3h10v6H1zM2.3 4.3v3.4h7.4V4.3z',port:'M3 1h6v10H3zM4.3 2.3v7.4h3.4V2.3z',
  x:'M2 3.4L3.4 2 6 4.6 8.6 2 10 3.4 7.4 6 10 8.6 8.6 10 6 7.4 3.4 10 2 8.6 4.6 6z'};   // (x: the player's cards closed, overlay.js)
const svg=(k,c='')=>`<svg viewBox="0 0 12 12" class="${c}" aria-hidden="true"><path fill-rule="evenodd" d="${ICON[k]}"/></svg>`;
function controls(el,api,rec){
  let shown=null,key0='',playBtn=null,camBtn=null,recBtn=null,sels=[];
  // (anew for each timeline: the recorder asked then what it can)
  function build(){
    const can=!!rec&&rec.can(),opts=list=>list.map(v=>`<option value="${v}">${v}</option>`).join('');
    el.innerHTML=`<h3>Сборка</h3><div class="asm-ctl"><button type="button" class="asm-play" aria-label="Собрать">${svg('play','i-play')}${svg('pause','i-pause')}</button>
      <button type="button" class="asm-next" aria-label="Следующий шаг">${svg('next')}</button>
      <button type="button" class="asm-stop" aria-label="В начало">${svg('stop')}</button>
      <button type="button" class="asm-cam" aria-label="Камера следит за сборкой" title="Камера следит за сборкой">${svg('cam')}</button></div>
      ${!can?'':`<h3>Видео</h3><div class="asm-ctl asm-vid"><button type="button" class="asm-rec" aria-label="Записать сборку в видео">${svg('rec')}</button>
      ${!rec.sizes.length?'':`<select class="asm-res" aria-label="Разрешение видео" title="Разрешение видео">${opts(rec.sizes)}</select>
      <select class="asm-ori" aria-label="Ориентация видео" title="Ориентация видео: 16:9 — горизонтально, 9:16 — вертикально">${opts(rec.orients)}</select>`}</div>`}`;
    const q=c=>el.querySelector(c);playBtn=q('.asm-play');camBtn=q('.asm-cam');recBtn=q('.asm-rec');
    playBtn.addEventListener('click',()=>{if(api.state().play)api.pause();else api.play();});
    q('.asm-next').addEventListener('click',()=>api.next());
    q('.asm-stop').addEventListener('click',()=>{if(rec)rec.cancel();api.stop();});
    camBtn.addEventListener('click',()=>api.follow(!api.follow()));
    if(recBtn)recBtn.addEventListener('click',()=>rec.start());
    // (the video's size and its way: as the recorder has them; one it has not — as it was)
    sels=[['.asm-res','size'],['.asm-ori','orient']].map(([c,k])=>{const s=q(c);if(!s)return null;
      s.value=rec[k]();s.addEventListener('change',()=>{s.value=rec[k](s.value);});return [s,k];}).filter(Boolean);
  }
  // every frame: shown while there is a timeline, as the player has it
  function sync(tl){
    if(rec)rec.sync();   // (it stopped going: the video saved)
    el.hidden=!tl;if(tl!==shown){shown=tl;key0='';if(tl)build();}if(!tl)return;
    const play=api.state().play,fw=api.follow(),on=!!rec&&rec.on(),sz=rec?rec.size():'',ori=rec?rec.orient():'';
    const key=[play,fw,on,sz,ori].join();if(key===key0)return;key0=key;
    camBtn.setAttribute('aria-pressed',fw);el.toggleAttribute('data-rec',!!on);
    sels.forEach(([s,k])=>{s.disabled=!!on;if(s.value!==rec[k]())s.value=rec[k]();});
    if(recBtn)recBtn.setAttribute('aria-label',on==='frames'?'Отменить запись':on?'Остановить запись и сохранить':'Записать сборку в видео');
    el.toggleAttribute('data-play',play);playBtn.setAttribute('aria-label',play?'Пауза':'Собрать');
  }
  return {sync};
}
