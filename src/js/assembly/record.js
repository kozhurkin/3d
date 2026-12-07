/* ---------- the assembly recorded as a video file (the roadmap's ⬇: roadmap.js) ----------
   recorder(api, name) — api: the player's (player.js), name() — the file's name, no extension. The canvas (what is over it, the panel,
   is not in it), from the start (■, then ▶) to where it stops going. → {can() — the browser records (none: no button), on() — recording:
   'frames' or 'live' (none: false),
   start() — on (on already: as cancel(), or, live, stopped there and saved), cancel() — stopped, nothing saved (■), sync() — every
   frame (roadmap.js)}. Two ways:
   - frame by frame (VideoEncoder, VideoFrame; a config REC.codecs has that it takes): drawn at REC.size, each frame the scene stepped
     by 1/REC.fps s (engine.js: frameStep; frameOwner — the loop draws nothing meanwhile), not waiting for the screen: as fast as it
     can be drawn and encoded, no frame dropped; a key frame each REC.key s; its end — the file (.mp4: mp4.js), ⏸ too. The page let
     go each REC.yield ms (what is on it drawn, clicks taken), the encoder waited for past REC.queue frames;
   - live (MediaRecorder, the canvas's stream) — no encoder: as it is drawn, as long as it goes, at the window's size; ⏸ or ⬇ again —
     stopped there, saved. */
const REC={fps:30,bits:8e6,size:{w:1920,h:1080},key:2,queue:8,yield:100,
  codecs:['avc1.640028','avc1.4d0028','avc1.42e028'],   // H.264 High, Main, Baseline; level 4
  types:[['video/mp4;codecs=avc1','mp4'],['video/mp4','mp4'],['video/webm;codecs=vp9','webm'],['video/webm','webm']]};
function recorder(api,name){
  const live=()=>typeof MediaRecorder==='function'&&typeof canvas.captureStream==='function';
  const frames=()=>typeof VideoEncoder==='function'&&typeof VideoFrame==='function';
  let r=null;   // the one going: ({rec: the MediaRecorder, keep: save it once stopped}) live; ({frames: true}) frame by frame
  const end=keep=>{if(!r)return;const x=r;r=null;if(x.rec){x.keep=keep;x.rec.stop();}};   // (frame by frame: its loop sees it)
  // the first config the encoder takes (none: null)
  async function config(){
    for(const codec of REC.codecs){const c={codec,width:REC.size.w,height:REC.size.h,bitrate:REC.bits,framerate:REC.fps,avc:{format:'avc'}};
      try{if((await VideoEncoder.isConfigSupported(c)).supported)return c;}catch(e){}}
    return null;
  }
  // frame by frame: from the start to where it stops going, then saved — unless cancelled (r is not x any more)
  async function byFrames(x){
    const c=await config();if(r!==x)return;
    if(!c){r=null;startLive();return;}   // (no H.264 encoder: live)
    let mux=null,failed=null,k=0;
    const enc=new VideoEncoder({error:e=>{failed=e;},output:(chunk,meta)=>{
      const d=meta&&meta.decoderConfig&&meta.decoderConfig.description;   // (with the first key frame)
      if(!mux){if(!d){failed=new Error('no avcC');return;}
        mux=mp4Muxer({...REC.size,fps:REC.fps,avcC:ArrayBuffer.isView(d)?new Uint8Array(d.buffer,d.byteOffset,d.byteLength):new Uint8Array(d)});}
      const b=new Uint8Array(chunk.byteLength);chunk.copyTo(b);mux.add(b,chunk.type==='key');}});
    const go=()=>r===x&&!failed;
    try{
      enc.configure(c);shotAt(REC.size);frameOwner=x;api.stop();
      if(api.play()){
        let t0=performance.now();
        while(go()&&api.state().play){
          frameStep(1/REC.fps);
          const f=new VideoFrame(canvas,{timestamp:Math.round(k*1e6/REC.fps),duration:Math.round(1e6/REC.fps)});   // (µs)
          enc.encode(f,{keyFrame:k%(REC.key*REC.fps)===0});f.close();k++;
          while(go()&&enc.encodeQueueSize>REC.queue)await new Promise(res=>setTimeout(res,1));
          if(performance.now()-t0>REC.yield){await new Promise(res=>setTimeout(res,0));t0=performance.now();}
        }
        if(go()){await enc.flush();const parts=go()&&mux&&mux.done();if(parts)saveFile(new Blob(parts,{type:'video/mp4'}),name()+'.mp4','video/mp4');}
      }
    }catch(e){failed=e;}
    finally{
      if(r===x)r=null;if(frameOwner===x)frameOwner=null;shotAt(null);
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
    start(){
      if(r){if(r.rec){api.pause();end(true);}else end(false);return true;}
      if(frames()){const x={frames:true};r=x;byFrames(x);return true;}
      return live()&&startLive();
    },
    cancel:()=>end(false),
    sync(){if(r&&r.rec&&!api.state().play)end(true);}
  };
}
