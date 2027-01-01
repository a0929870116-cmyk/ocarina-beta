/* 陶笛失落地圖｜每週任務伴奏（acc.js，全域 OLM_ACC）
   給 weekly-practice.html、song-practice.html 共用：依旋律自動配和弦，用 WebAudio 合成伴奏（不用音檔）。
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
/* 節奏型：同一首歌固定同一種，不同歌聽起來不一樣；三拍子用圓舞曲 */
const STYLES=['harp','cafe','lake','walk'];
function styleOf(id,bpb){
  if(bpb===3)return 'waltz';
  let h=0;String(id||'').split('').forEach(c=>{h=(h*31+c.charCodeAt(0))>>>0;});
  return STYLES[h%STYLES.length];
}
const INST=[['piano','鋼琴'],['guitar','吉他'],['strings','弦樂'],['band','貝斯＋鼓']];
/* 前奏 2 小節（拍位是負的，結束在第 0 拍）：主和弦一小節，下一小節下屬→屬和弦，帶進第一句 */
const INTRO_BARS=2;
function introOf(ch,bpb){
  const k=ch[0].key,c=(beat,dur,d,minor)=>({beat,dur,root:(k+d)%12,minor:!!minor,key:k});
  return bpb>=4?[c(-2*bpb,bpb,0),c(-bpb,bpb/2,5),c(-bpb/2,bpb/2,7)]:[c(-2*bpb,bpb,0),c(-bpb,bpb,7)];
}
/* 播放：intro＝true 時先彈前奏（從 S 往前 INTRO_BARS 小節）。S＝第一拍的時間（ctx 秒），beat＝一拍秒數，vol 0～1，inst 見 INST。
   melody：''＝不放旋律；'real'＝原音高（聆聽用，麥克風是關的）；'low'＝低八度、純正弦（跟著吹用，練習頁用 isGuide 濾掉）。回傳 {stop()} */
function play(ctx,dest,o){
  const beat=o.beat,S=o.S,bpb=o.bpb,main=harmonize(o.notes,o.total,bpb),ch=(o.intro?introOf(main,bpb):[]).concat(main),st=o.style||styleOf(o.id,bpb),inst=o.inst||'piano',src=[];
  const out=ctx.createGain(),comp=ctx.createDynamicsCompressor();
  out.gain.value=o.vol==null?.5:o.vol*.85;out.connect(comp);comp.connect(dest);
  const osc=(type,f,t,end,dst)=>{const x=ctx.createOscillator();x.type=type;x.frequency.value=f;x.connect(dst);x.start(t);x.stop(end);src.push(x);return x;};
  const env=(t,a,peak,d,dst)=>{const q=ctx.createGain();q.gain.setValueAtTime(.0001,t);q.gain.linearRampToValueAtTime(peak,t+a);q.gain.exponentialRampToValueAtTime(.0001,t+a+d);q.connect(dst||out);return q;};
  const sub=(v,dst)=>{const q=ctx.createGain();q.gain.value=v;q.connect(dst);return q;};
  const noise=(t,len,type,f,v)=>{const n=Math.floor(ctx.sampleRate*len),b=ctx.createBuffer(1,n,ctx.sampleRate),d=b.getChannelData(0);for(let i=0;i<n;i++)d[i]=(Math.random()*2-1)*(1-i/n);
    const ns=ctx.createBufferSource(),bp=ctx.createBiquadFilter();bp.type=type;bp.frequency.value=f;ns.buffer=b;ns.connect(bp);bp.connect(sub(v,out));ns.start(t);src.push(ns);};
  const bow=(m,t,d,v)=>{const q=ctx.createGain(),lp=ctx.createBiquadFilter(),a=Math.min(.18,d*.35);q.gain.setValueAtTime(.0001,t);q.gain.linearRampToValueAtTime(v,t+a);q.gain.setValueAtTime(v,t+Math.max(a,d*.85));q.gain.linearRampToValueAtTime(.0001,t+d+.12);
    q.connect(out);lp.type='lowpass';lp.frequency.value=1000;lp.connect(q);osc('sawtooth',hz(m),t,t+d+.15,lp);osc('sawtooth',hz(m)*1.004,t,t+d+.15,lp);};
  /* 中音（和弦）與低音：依樂器換音色 */
  const tone=(m,t,v,d)=>{
    if(inst==='strings'){bow(m,t,Math.max(d,beat*.9),v*.4);return;}
    if(inst==='guitar'){const q=env(t,.004,v*1.1,d*.8),lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(2200,t);lp.frequency.exponentialRampToValueAtTime(400,t+d*.7);lp.connect(q);osc('sawtooth',hz(m),t,t+d+.1,lp);return;}
    const q=env(t,.006,v,d);osc('triangle',hz(m),t,t+d+.1,q);osc('sine',hz(m)*2,t,t+d+.1,sub(.3,q));osc('sine',hz(m)*3,t,t+d+.1,sub(.1,q));};
  const bass=(m,t,d,v)=>{
    if(inst==='strings'){bow(m,t,Math.max(d,beat*.9),v*.4);return;}
    const q=env(t,.012,v,Math.max(.25,d));osc('triangle',hz(m),t,t+d+.3,q);osc('sine',hz(m)*2,t,t+d+.3,sub(.25,q));};
  const band=inst==='band';
  const drum=(t,ib)=>{
    const v=band?(ib===0?.6:.4):(ib===0?.36:.2);   /* 每拍都有鼓點，取代節拍器 */
    if(band&&ib%2===1)noise(t,.12,'bandpass',1800,.45);
    else{const q=env(t,.003,v,.2),x=osc('sine',150,t,t+.3,q);x.frequency.setValueAtTime(150,t);x.frequency.exponentialRampToValueAtTime(60,t+.2);noise(t,.05,'bandpass',900,v*.5);}
    if(band){noise(t,.03,'highpass',6000,.12);noise(t+beat/2,.03,'highpass',6000,.09);}};
  const low=pc=>48+pc;                                         /* 低音 C3～B3 */
  const mid=pc=>{let m=60+pc;while(m>TOP)m-=12;return m;};     /* 中音 G#3～G4 */
  const harp=(m,t,v,d)=>tone(m,t,band?v*.6:v,d);
  ch.forEach((c,ci)=>{
    const R=low(c.root),tri=[c.root,(c.root+(c.minor?3:4))%12,(c.root+7)%12].map(mid).sort((a,b)=>a-b),fifth=R+7<=59?R+7:R-5,last=ci===ch.length-1;
    if(inst==='strings')tri.forEach(m=>bow(m,S+c.beat*beat,c.dur*beat,.06));
    for(let i=0;i<c.dur-1e-6;i++){
      const pos=c.beat+i,t=S+pos*beat,ib=(Math.round(pos)%bpb+bpb)%bpb,one=ib===0,rest=Math.min(1,c.dur-i);
      drum(t,ib);
      if(last&&i>=1&&st!=='waltz')continue;
      if(inst==='strings'){if(i===0)bass(R,t,c.dur*beat*.9,.3);continue;}
      if(st==='waltz'){if(one)bass(R,t,beat*.9,.3);else{harp(tri[1],t,.13,.5);harp(tri[2],t,.12,.5);}}
      else if(st==='cafe'){bass(i%2?fifth:R,t,beat*.5,.28);if(rest>.5){harp(tri[1],t+beat/2,.11,.3);harp(tri[2],t+beat/2,.1,.3);}}
      else if(st==='walk'){bass(i%2?fifth:R,t,beat*.8,.28);harp(tri[(i+1)%3],t,.13,.8);if(rest>.5)harp(tri[(i+2)%3],t+beat/2,.09,.5);}
      else if(st==='lake'){if(i===0){bass(R,t,beat*1.6,.26);tri.forEach(m=>harp(m,t,.08,1.6));}else harp(tri[(i*2)%3],t,.1,1.2);}
      else{if(i===0)bass(R,t,beat*1.6,.24);harp(tri[i%2?2:0],t,.15,1.2);if(rest>.5)harp(tri[1],t+beat/2,.12,1);}
    }
  });
  if(o.melody){const lowG=o.melody==='low';o.notes.forEach(e=>{
    const len=e.dur*beat*(e.cut?.5:1),d=e.leg?len+.04:len-Math.min(.06,.15*len),t=S+e.beat*beat,q=ctx.createGain(),v=.34*(e.amp||1),v0=e.dyn==='<'?v*.3:v,v1=e.dyn==='>'?v*.3:v,f=hz(e.midi-(lowG?12:0));   /* 尾端留空隙，同音連吹才分得開；leg＝弧線裡、和下一個音連著；cut＝短，只響半拍；amp＝輕重；dyn＝越來越大聲／小聲 */
    q.gain.setValueAtTime(.0001,t);q.gain.linearRampToValueAtTime(v0,t+Math.min(.04,.3*d));q.gain[e.dyn?'linearRampToValueAtTime':'setValueAtTime'](v1,Math.max(t+Math.min(.04,.3*d),t+d-(e.leg?.04:Math.min(.07,.2*d))));q.gain.linearRampToValueAtTime(.0001,t+d);
    q.connect(out);osc('sine',f,t,t+d+.02,q);if(!lowG)osc('sine',f*2,t,t+d+.02,sub(.12,q));});}
  return {chords:ch,style:st,stop(){try{const n=ctx.currentTime;out.gain.setValueAtTime(out.gain.value,n);out.gain.linearRampToValueAtTime(.0001,n+.15);src.forEach(x=>{try{x.stop(n+.2);}catch(e){}});}catch(e){}}};
}
/* 這個音高是不是喇叭放出來的（伴奏，或「跟著吹」的低八度示範旋律）？pos＝目前拍位 */
function isGuide(m,pos,notes,melody){
  if(m<MIN_MIDI)return true;
  if(!melody)return false;
  const near=(d,tail)=>notes.some(e=>pos>e.beat-.3&&pos<e.beat+e.dur+tail&&Math.abs(m-e.midi-d)<.7);
  return near(-12,.6)&&!near(0,.3);   /* 剛好也是附近該吹的音，就當成是學生吹的 */
}
/* 「跟著吹」的收音濾波：低八度的示範旋律和學生吹的音是倍頻關係，混在一起會被判成低八度，
   所以先把「目前該吹的音」以下的聲音濾掉再判音高；喇叭失真的殘音靠較高的音量門檻 GUIDE_RMS 擋。set(midi,t)：換音時更新 */
const GUIDE_RMS=.02;
function guideFilter(ctx){
  const fs=[.52,.6,.9,2.56].map(Q=>{const f=ctx.createBiquadFilter();f.type='highpass';f.Q.value=20*Math.log10(Q);f.frequency.value=400;return f;});
  fs.forEach((f,i)=>{if(i)fs[i-1].connect(f);});
  return {input:fs[0],output:fs[3],set(midi,t){fs.forEach(f=>f.frequency.setTargetAtTime(hz(midi)*.8,t,.01));}};
}
/* iPhone／iPad 的聲音出口（12/23 使用者手機沒聲音）：
   ① 網頁合成的聲音預設會被「靜音開關」關掉 → 只播放時設 playback、收音時設 play-and-record（iOS 16.4+ 才有 audioSession，沒有就略過）。
   ② 開麥克風又關掉回音消除時，iPhone 把聲音送到聽筒、小到聽不見（WebKit 326286、218012）→ 有伴奏時開回音消除，聲音才回到喇叭。
      單獨吹奏不放伴奏，維持不處理的原音收音。非蘋果手機不變。 */
const IOS=typeof navigator!=='undefined'&&(/iP(hone|ad|od)/.test(navigator.userAgent||'')||(/Macintosh/.test(navigator.userAgent||'')&&navigator.maxTouchPoints>1));
function session(type){try{if(navigator.audioSession&&navigator.audioSession.type!==type)navigator.audioSession.type=type;}catch(e){}}
function micOpts(withAcc){return {audio:{echoCancellation:!!(IOS&&withAcc),noiseSuppression:false,autoGainControl:false}};}
g.OLM_ACC={session,micOpts,INTRO_BARS,introOf,harmonize,play,styleOf,isGuide,guideFilter,GUIDE_RMS,INST,MIN_MIDI,TOP};
})(typeof window!=='undefined'?window:globalThis);
