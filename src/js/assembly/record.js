/* ---------- the assembly recorded as a video file (the roadmap's ⬇: roadmap.js) ----------
   recorder(api, name) — api: the player's (player.js), name() — the file's name, no extension. The canvas as it is drawn (what is over it,
   the panel, is not in it), as long as it goes. → {can() — the browser records (MediaRecorder, the canvas's stream; none: no button),
   on() — recording, start() — from the start (■, then ▶) to where it stops going: the end, ⏸ — then the file saved; again while on —
   it stops there, saved; cancel() — stopped, nothing saved (■); sync() — every frame (roadmap.js)} */
const REC={fps:30,bits:8e6,types:[['video/mp4;codecs=avc1','mp4'],['video/mp4','mp4'],['video/webm;codecs=vp9','webm'],['video/webm','webm']]};
function recorder(api,name){
  const can=()=>typeof MediaRecorder==='function'&&typeof canvas.captureStream==='function';
  let r=null;   // ({rec: the MediaRecorder, keep: save it once stopped})
  const end=keep=>{if(!r)return;r.keep=keep;const x=r;r=null;x.rec.stop();};
  return {
    can,on:()=>!!r,
    start(){
      if(!can())return false;if(r){api.pause();end(true);return true;}
      const ty=REC.types.find(([t])=>MediaRecorder.isTypeSupported(t));if(!ty)return false;
      api.stop();if(!api.play())return false;
      const [mime,ext]=ty,stream=canvas.captureStream(REC.fps),chunks=[];
      const x={rec:new MediaRecorder(stream,{mimeType:mime,videoBitsPerSecond:REC.bits}),keep:true};
      x.rec.ondataavailable=e=>{if(e.data&&e.data.size)chunks.push(e.data);};
      x.rec.onstop=()=>{stream.getTracks().forEach(t=>t.stop());if(x.keep&&chunks.length)saveFile(new Blob(chunks,{type:mime}),name()+'.'+ext,mime);};
      x.rec.start(1000);r=x;return true;   // (its chunks each second: a long one not held in one piece)
    },
    cancel:()=>end(false),
    sync(){if(r&&!api.state().play)end(true);}
  };
}
