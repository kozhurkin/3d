/* ---------- an MP4 file of an H.264 video, frame by frame (record.js: the assembly's) ----------
   mp4Muxer({w, h, fps, avcC}) — w × h px, each frame 1/fps s long; avcC — the encoder's decoderConfig.description (the avcC box's
   body, bytes). → {add(data, key) — the next frame (bytes: its NAL units, each after its length — the encoder's 'avc' format; key — a key
   frame), n() — how many, done() → the file in parts: its head (ftyp, moov, mdat's header), then each frame's bytes as added (for a
   Blob: not copied into one); no frames — null}. moov before mdat: it plays before it is all read. All the frames — one chunk. */
const mp4Muxer=(()=>{
  const u32=v=>[v>>>24&255,v>>>16&255,v>>>8&255,v&255],u16=v=>[v>>>8&255,v&255],str=s=>[...s].map(c=>c.charCodeAt(0)),zeros=n=>Array(n).fill(0);
  // a box: its size, its type, its body; a full box — after its type its version and flags (24 bits)
  const box=(t,...b)=>{const body=[].concat(...b);return [...u32(body.length+8),...str(t),...body];};
  const full=(t,v,f,...b)=>box(t,[v,...u32(f).slice(1)],...b);
  const MATRIX=[0x10000,0,0,0,0x10000,0,0,0,0x40000000].flatMap(u32);   // (as it is: not turned, not scaled)
  const LANG=u16((21<<10)|(14<<5)|4);   // 'und': each letter − 0x60, 5 bits
  return function mp4Muxer({w,h,fps,avcC}){
    const frames=[],sizes=[],keys=[],T=fps*1000,D=1000;   // the track's units per s; a frame's length in them
    let total=0;
    return {
      add(data,key){const d=data instanceof Uint8Array?data:new Uint8Array(data);frames.push(d);sizes.push(d.length);total+=d.length;
        if(key)keys.push(frames.length);},   // (frames counted from 1)
      n:()=>frames.length,
      done(){
        const n=frames.length;if(!n)return null;
        const ms=Math.round(n*1000/fps);   // its length in the movie's units (ms)
        const moov=off=>box('moov',
          full('mvhd',0,0,u32(0),u32(0),u32(1000),u32(ms),u32(0x10000),u16(0x100),zeros(10),MATRIX,zeros(24),u32(2)),
          box('trak',
            full('tkhd',0,3,u32(0),u32(0),u32(1),u32(0),u32(ms),zeros(8),zeros(8),MATRIX,u32(w*65536),u32(h*65536)),   // (on, in the movie)
            box('mdia',
              full('mdhd',0,0,u32(0),u32(0),u32(T),u32(n*D),LANG,u16(0)),
              full('hdlr',0,0,u32(0),str('vide'),zeros(12),str('VideoHandler'),[0]),
              box('minf',
                full('vmhd',0,1,zeros(8)),
                box('dinf',full('dref',0,0,u32(1),full('url ',0,1))),   // (the frames in this file)
                box('stbl',
                  full('stsd',0,0,u32(1),box('avc1',zeros(6),u16(1),zeros(16),u16(w),u16(h),u32(0x480000),u32(0x480000),u32(0),u16(1),
                    zeros(32),u16(0x18),u16(0xffff),box('avcC',[...avcC]))),
                  full('stts',0,0,u32(1),u32(n),u32(D)),                 // each frame as long
                  full('stss',0,0,u32(keys.length),keys.flatMap(u32)),   // the key frames
                  full('stsc',0,0,u32(1),u32(1),u32(n),u32(1)),          // one chunk: all of them
                  full('stsz',0,0,u32(0),u32(n),sizes.flatMap(u32)),
                  full('stco',0,0,u32(1),u32(off)))))));                 // where the chunk starts in the file
        const ftyp=box('ftyp',str('isom'),u32(512),str('isomiso2avc1mp41')),off=ftyp.length+moov(0).length+8;
        if(off+total>0xffffffff)throw new Error('mp4: over 4 GB');
        return [new Uint8Array([...ftyp,...moov(off),...u32(total+8),...str('mdat')]),...frames];
      }
    };
  };
})();
