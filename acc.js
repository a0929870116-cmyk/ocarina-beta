/* 陶笛失落地圖｜每週任務伴奏（acc.js，全域 OLM_ACC）
   給 weekly-practice.html、song-practice.html 的「跟伴奏吹」共用：依旋律自動配和弦，用 WebAudio 合成伴奏（不用音檔）。
   ⚠ 所有伴奏音都壓在 G4（MIDI 67）以下，陶笛最低音是 A4（69）：手機喇叭的伴奏被麥克風收進去時，
     練習頁把低於 MIN_MIDI 的畫格丟掉，伴奏就不會被當成吹奏。改音域時兩邊要一起看。 */
(function(g){
'use strict';
const TOP=67,MIN_MIDI=68;
/* 調內和弦：[距主音半音, 是否小三和弦, 基本偏好] */
const DEG=[[0,0,.5],[2,1,0],[4,1,-.35],[5,0,.3],[7,0,.35],[9,1,.1]];
/* 配和弦：每小節一或兩個和弦（四拍以上可在小節中間換），用動態規劃同時找調性與和弦，允許中途轉調。
   notes：[{beat,dur,midi}]（不含休止）。回傳 [{beat,dur,root,minor,key}] */
function harmonize(notes,total,bpb){
  const half=bpb>=4?bpb/2:bpb,segs=[];
  for(let b=0;b<total-1e-6;b+=half)segs.push({b,d:Math.min(half,total-b),bar:Math.abs(b/bpb-Math.round(b/bpb))<1e-6});
  const ST=[];for(let k=0;k<12;k++)DEG.forEach((c,i)=>ST.push({k,i,r:(k+c[0])%12,m:c[1],p:c[2]}));
  const em=segs.map(s=>{
    const w=new Array(12).fill(0);
    notes.forEach(n=>{const o=Math.min(n.beat+n.dur,s.b+s.d)-Math.max(n.beat,s.b);if(o>1e-6)w[n.midi%12]+=o*(Math.abs(n.beat-s.b)<1e-6?1.6:1);});
    return ST.map(c=>{
      const tri=[c.r,(c.r+(c.m?3:4))%12,(c.r+7)%12],sc=[0,2,4,5,7,9,11];
      let x=c.p*.5;
      for(let p=0;p<12;p++)if(w[p]){x+=tri.includes(p)?w[p]*(p===c.r?1.15:1):-w[p]*.7;if(!sc.includes((p-c.k+12)%12))x-=w[p]*2.5;}
      return x;
    });
  });
  const tr=(a,b,s)=>{
    let x=0;
    if(a.k!==b.k)x-=5;
    if(a.r===b.r&&a.m===b.m)x+=s.bar?-.15:.7;
    else if(a.k===b.k&&((a.i===4&&b.i===0)||(a.i===3&&b.i===4)||(a.i===1&&b.i===4)||(a.i===5&&b.i===3)))x+=.35;
    return x;
  };
  let sc=em[0].slice(),back=[];
  for(let j=1;j<segs.length;j++){
    const nx=[],bk=[];
    ST.forEach((c,ci)=>{let best=-1e9,bi=0;ST.forEach((a,ai)=>{const v=sc[ai]+tr(a,c,segs[j]);if(v>best){best=v;bi=ai;}});nx.push(best+em[j][ci]);bk.push(bi);});
    sc=nx;back.push(bk);
  }
  sc=sc.map((v,i)=>v+(ST[i].i===0?1:0));   /* 結尾偏好回到主和弦 */
  let cur=sc.indexOf(Math.max(...sc));const path=[cur];
  for(let j=back.length-1;j>=0;j--){cur=back[j][cur];path.unshift(cur);}
  return segs.map((s,j)=>({beat:s.b,dur:s.d,root:ST[path[j]].r,minor:!!ST[path[j]].m,key:ST[path[j]].k}));
}
const hz=m=>440*Math.pow(2,(m-69)/12);
/* 風格：同一首歌固定同一種，不同歌聽起來不一樣；三拍子與八分音符拍號用圓舞曲 */
const STYLES=['harp','cafe','lake','walk'];
function styleOf(id,bpb){
  if(bpb===3)return 'waltz';
  let h=0;String(id||'').split('').forEach(c=>{h=(h*31+c.charCodeAt(0))>>>0;});
  return STYLES[h%STYLES.length];
}
/* 播放：S＝第一拍的時間（ctx 秒），beat＝一拍秒數。回傳 {stop()} */
function play(ctx,dest,o){
  const beat=o.beat,S=o.S,bpb=o.bpb,ch=harmonize(o.notes,o.total,bpb),st=o.style||styleOf(o.id,bpb),src=[];
  const out=ctx.createGain(),comp=ctx.createDynamicsCompressor();
  out.gain.value=o.vol||.5;out.connect(comp);comp.connect(dest);
  const osc=(type,f,t,end,dst)=>{const x=ctx.createOscillator();x.type=type;x.frequency.value=f;x.connect(dst);x.start(t);x.stop(end);src.push(x);return x;};
  const env=(t,a,peak,d,dst)=>{const q=ctx.createGain();q.gain.setValueAtTime(.0001,t);q.gain.linearRampToValueAtTime(peak,t+a);q.gain.exponentialRampToValueAtTime(.0001,t+a+d);q.connect(dst||out);return q;};
  const sub=(v,dst)=>{const q=ctx.createGain();q.gain.value=v;q.connect(dst);return q;};
  const harp=(m,t,v,d)=>{const q=env(t,.008,v,d);osc('triangle',hz(m),t,t+d+.1,q);osc('sine',hz(m)*2,t,t+d+.1,sub(.2,q));};
  const bass=(m,t,d,v)=>{const q=env(t,.012,v,Math.max(.25,d));osc('triangle',hz(m),t,t+d+.3,q);osc('sine',hz(m)*2,t,t+d+.3,sub(.25,q));};
  const pad=(ms,t,d,v)=>ms.forEach(m=>{
    const q=ctx.createGain(),lp=ctx.createBiquadFilter();q.gain.setValueAtTime(.0001,t);q.gain.linearRampToValueAtTime(v,t+Math.min(.4,d*.4));q.gain.setValueAtTime(v,t+d*.8);q.gain.linearRampToValueAtTime(.0001,t+d+.15);
    q.connect(out);lp.type='lowpass';lp.frequency.value=900;lp.connect(q);osc('sawtooth',hz(m),t,t+d+.2,lp);osc('sawtooth',hz(m)*1.004,t,t+d+.2,lp);});
  const drum=(t,v)=>{const q=env(t,.003,v,.2),x=osc('sine',150,t,t+.3,q);x.frequency.setValueAtTime(150,t);x.frequency.exponentialRampToValueAtTime(60,t+.2);
    const n=Math.floor(ctx.sampleRate*.05),b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
    const ns=ctx.createBufferSource(),bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=900;ns.buffer=b;ns.connect(bp);bp.connect(sub(v*.5,out));ns.start(t);src.push(ns);};
  const low=pc=>48+pc;                                         /* 低音 C3～B3 */
  const mid=pc=>{let m=60+pc;while(m>TOP)m-=12;return m;};     /* 中音 G#3～G4 */
  ch.forEach((c,ci)=>{
    const R=low(c.root),tri=[c.root,(c.root+(c.minor?3:4))%12,(c.root+7)%12].map(mid).sort((a,b)=>a-b),fifth=R+7<=59?R+7:R-5,last=ci===ch.length-1;
    if(st==='lake'||st==='waltz')pad(tri,S+c.beat*beat,c.dur*beat,st==='lake'?.05:.03);
    for(let i=0;i<c.dur-1e-6;i++){
      const pos=c.beat+i,t=S+pos*beat,ib=Math.round(pos%bpb)%bpb,one=ib===0,rest=Math.min(1,c.dur-i);
      drum(t,one?.5:.26);   /* 每拍都有手鼓，取代節拍器 */
      if(last&&i>=1&&st!=='waltz')continue;
      if(st==='waltz'){if(one)bass(R,t,beat*.9,.3);else{harp(tri[1],t,.13,.5);harp(tri[2],t,.12,.5);}}
      else if(st==='cafe'){bass(i%2?fifth:R,t,beat*.5,.28);if(rest>.5){harp(tri[1],t+beat/2,.11,.3);harp(tri[2],t+beat/2,.1,.3);}}
      else if(st==='walk'){bass([R,fifth][i%2],t,beat*.8,.28);harp(tri[(i+1)%3],t,.13,.8);if(rest>.5)harp(tri[(i+2)%3],t+beat/2,.09,.5);}
      else if(st==='lake'){if(i===0)bass(R,t,beat*1.6,.26);harp(tri[(i*2)%3],t,.1,1.2);}
      else{if(i===0)bass(R,t,beat*1.6,.24);harp(tri[i%2?2:0],t,.15,1.2);if(rest>.5)harp(tri[1],t+beat/2,.12,1);}
    }
  });
  return {chords:ch,style:st,stop(){try{const n=ctx.currentTime;out.gain.setValueAtTime(out.gain.value,n);out.gain.linearRampToValueAtTime(.0001,n+.15);src.forEach(x=>{try{x.stop(n+.2);}catch(e){}});}catch(e){}}};
}
g.OLM_ACC={harmonize,play,styleOf,MIN_MIDI,TOP};
})(typeof window!=='undefined'?window:globalThis);
