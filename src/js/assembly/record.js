/* ---------- the assembly recorded as a video file (⬇ in the panel: controls.js, and in the player: overlay.js) ----------
   recorder(api, name) — api: the player's (player.js), name() — the file's name, no extension. The canvas (what is over it, the panel,
   is not in it), from the start (■, then ▶) to where it stops going. → {can() — the browser records (none: no button), on() — recording:
   'frames' or 'live' (none: false), start() — on (on already: as cancel(), or, live, stopped there and saved), cancel() — stopped,
   nothing saved (■), sync() — every frame (controls.js), sizes — the frames to pick from (frame by frame; live: none — the window's),
   size(key) — the one picked (key: pick it; none: as it is; persisted in localStorage REC_KEY, shared across rooms), orients,
   orient(key) — the same for its way: across (16:9) or upright (9:16)}.
   Two ways:
   - frame by frame (VideoEncoder, VideoFrame; a config REC.codecs has that it takes): drawn at the size picked (REC.sizes: w × h px, its
     bits a second; at first — REC.size), upright — w and h swapped (REC.orients; at first — REC.orient), each frame the scene stepped
     by 1/REC.fps s (engine.js: frameStep; frameOwner — the loop draws nothing meanwhile), not waiting for the screen: as fast as it
     can be drawn and encoded, no frame dropped; a key frame each REC.key s; its end — the file (.mp4: mp4.js); stopped before it
     (⏸, the layout gone) — none. The scene under a cover meanwhile (recCover: seen through it, how far, «Отменить»; the mouse not
     reaching it); after — the scene as it was: how far it was put together, going or not, the camera. The page let go each
     REC.yield ms (what is on it drawn, clicks taken), the encoder waited for past REC.queue frames;
   - live (MediaRecorder, the canvas's stream) — no encoder: as it is drawn, as long as it goes, at the window's size; ⏸ or ⬇ again —
     stopped there, saved. */
const REC={fps:30,bits:8e6,key:2,queue:8,yield:100,
  sizes:[{key:'1080p',w:1920,h:1080,bits:8e6},{key:'720p',w:1280,h:720,bits:5e6}],size:'720p',orients:['16:9','9:16'],orient:'16:9',
  codecs:['avc1.640028','avc1.4d0028','avc1.42e028'],   // H.264 High, Main, Baseline; level 4
  types:[['video/mp4;codecs=avc1','mp4'],['video/mp4','mp4'],['video/webm;codecs=vp9','webm'],['video/webm','webm']]};
// remembered video format (shared across rooms, persisted in localStorage; invalid values fall back to REC defaults)
const REC_KEY='asm-vid-v1';
const recPref=(()=>{const s=readJSON(REC_KEY)||{};
  return {size:REC.sizes.some(z=>z.key===s.size)?s.size:REC.size,
    orient:REC.orients.includes(s.orient)?s.orient:REC.orient};})();
// the cover over the scene while it is recorded frame by frame: «Запись видео…», how far (set(f): 0…1), «Отменить» (cancel); off() — gone
function recCover(cancel){
  const el=document.createElement('div');el.className='rec-cover';el.setAttribute('role','status');
  el.innerHTML=`<div class="rec-box"><div class="rec-head"><i class="rec-dot"></i>Запись видео…<span class="rec-pct">0 %</span></div>
    <div class="rec-bar"><i></i></div><button type="button" class="rec-x">Отменить</button></div>`;
  viewer.appendChild(el);el.querySelector('.rec-x').addEventListener('click',cancel);
  const pct=el.querySelector('.rec-pct'),bar=el.querySelector('.rec-bar i');let p=0;
  return {set(f){const k=Math.max(0,Math.min(100,Math.floor(f*100)));if(k===p)return;p=k;pct.textContent=k+' %';bar.style.width=k+'%';},off:()=>el.remove()};
}
function recorder(api,name){
  const live=()=>typeof MediaRecorder==='function'&&typeof canvas.captureStream==='function';
  const frames=()=>typeof VideoEncoder==='function'&&typeof VideoFrame==='function';
  let r=null;   // the one going: ({rec: the MediaRecorder, keep: save it once stopped}) live; ({frames: true}) frame by frame
  const sizeOf=()=>{const s=REC.sizes.find(z=>z.key===recPref.size);return recPref.orient==='9:16'?{...s,w:s.h,h:s.w}:s;};
  const end=keep=>{if(!r)return;const x=r;r=null;if(x.rec){x.keep=keep;x.rec.stop();}};   // (frame by frame: its loop sees it)
  // the first config the encoder takes at frame sz (none: null)
  async function config(sz){
    for(const codec of REC.codecs){const c={codec,width:sz.w,height:sz.h,bitrate:sz.bits,framerate:REC.fps,avc:{format:'avc'}};
      try{if((await VideoEncoder.isConfigSupported(c)).supported)return c;}catch(e){}}
    return null;
  }
  // frame by frame: from the start to where it stops going, then saved — unless cancelled (r is not x any more)
  async function byFrames(x){
    const sz=sizeOf(),c=await config(sz);if(r!==x)return;
    if(!c){r=null;startLive();return;}   // (no H.264 encoder: live)
    let mux=null,failed=null,k=0,cover=null;
    // as it was: how far, going, the camera following or theirs, where it is
    const s0=api.state(),f0=api.follow(),c0={cam:{...cam,target:cam.target.clone()},goal:{...goal},goalT:goalT.clone()};
    const enc=new VideoEncoder({error:e=>{failed=e;},output:(chunk,meta)=>{
      const d=meta&&meta.decoderConfig&&meta.decoderConfig.description;   // (with the first key frame)
      if(!mux){if(!d){failed=new Error('no avcC');return;}
        mux=mp4Muxer({w:sz.w,h:sz.h,fps:REC.fps,avcC:ArrayBuffer.isView(d)?new Uint8Array(d.buffer,d.byteOffset,d.byteLength):new Uint8Array(d)});}
      const b=new Uint8Array(chunk.byteLength);chunk.copyTo(b);mux.add(b,chunk.type==='key');}});
    const go=()=>r===x&&!failed;
    try{
      enc.configure(c);hideItemDot();closeItemCard();cover=recCover(()=>end(false));shotAt(sz);frameOwner=x;api.stop();
      if(api.play()){
        let t0=performance.now();
        while(go()&&api.state().play){
          frameStep(1/REC.fps);const st=api.state();cover.set(st.t/st.n);
          const f=new VideoFrame(canvas,{timestamp:Math.round(k*1e6/REC.fps),duration:Math.round(1e6/REC.fps)});   // (µs)
          enc.encode(f,{keyFrame:k%(REC.key*REC.fps)===0});f.close();k++;
          while(go()&&enc.encodeQueueSize>REC.queue)await new Promise(res=>setTimeout(res,1));
          if(performance.now()-t0>REC.yield){await new Promise(res=>setTimeout(res,0));t0=performance.now();}
        }
        const st=api.state();   // (all of it: to the end)
        if(go()&&st.t>=st.n){await enc.flush();const parts=go()&&mux&&mux.done();if(parts)saveFile(new Blob(parts,{type:'video/mp4'}),name()+'.mp4','video/mp4');}
      }
    }catch(e){failed=e;}
    finally{
      if(r===x)r=null;if(frameOwner===x)frameOwner=null;shotAt(null);if(cover)cover.off();
      api.pause();api.seek(s0.t);if(s0.play)api.play();if(!f0&&api.follow())hands();   // (theirs: as their moving it)
      Object.assign(cam,c0.cam,{target:cam.target.copy(c0.cam.target)});Object.assign(goal,c0.goal);goalT.copy(c0.goalT);
      if(enc.state!=='closed')enc.close();
      if(failed)console.error('video:',failed);
    }
  }
  // live: as it is drawn
  function startLive(){
    const ty=REC.types.find(([t])=>MediaRecorder.isTypeSupported(t));if(!ty)return false;
    api.stop();if(!api.play())return false;
    const [mime,ext]=ty,stream=canvas.captureStream(REC.fps),chunks=[];
    const x={rec:new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:REC.bits}),keep:true};
    x.rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
    x.rec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());if(x.keep&&chunks.length)saveFile(new Blob(chunks,{type:mime}),name()+'.'+ext,mime);};
    x.rec.start(1000);r=x;return true;   // (its chunks each second: a long one not held in one piece)
  }
  return {
    can:()=>frames()||live(),on:()=>r?(r.rec?'live':'frames'):false,
    get sizes(){return frames()?REC.sizes.map(s=>s.key):[];},
    size(key){if(key&&REC.sizes.some(s=>s.key===key)&&recPref.size!==key){recPref.size=key;writeJSON(REC_KEY,recPref);}return recPref.size;},
    get orients(){return frames()?REC.orients.slice():[];},
    orient(key){if(REC.orients.includes(key)&&recPref.orient!==key){recPref.orient=key;writeJSON(REC_KEY,recPref);}return recPref.orient;},
    start(){
      if(r){if(r.rec){api.pause();end(true);}else end(false);return true;}
      if(frames()){const x={frames:true};r=x;byFrames(x);return true;}
      return live()&&startLive();
    },
    cancel:()=>end(false),
    sync(){if(r&&r.rec&&!api.state().play)end(true);}
  };
}
