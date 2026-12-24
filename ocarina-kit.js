/* 陶笛失落地圖｜玩家的陶笛（ocarina-kit.js，全域 OLM_OCA）：開放版選「幾孔」和「什麼調」
   簡譜和指法不變，只移動判音目標與伴奏：off＝吹「全部按住的 Do」時，比 C5（MIDI 72）高幾個半音（C＝0、F＝5、G＝7、低音 C＝-12）。
   沒選過（學生版）＝不移調，行為和以前一樣。設定只留在這支裝置（鍵名 olm_set_ 開頭，不算進度、不上雲）。
   低於 C 的陶笛會和伴奏（最高 G4）撞在一起，麥克風分不開，所以只能「單獨吹奏／聆聽」（soloOnly）。 */
(function(g){
'use strict';
const KEY='olm_set_oca_v1',BASE=72;
/* 各種陶笛在 C 調時的最低、最高音（MIDI）。6 孔有些型號能吹到高音 4，先以高音 3 為準 */
const KINDS={6:{name:'6 孔',lo:72,hi:88},12:{name:'12 孔',lo:69,hi:89}};
const PC=['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
function get(){const o=g.OLMSave.read(KEY);return {hole:KINDS[o.hole]?+o.hole:0,off:Number.isInteger(o.off)&&Math.abs(o.off)<=12?o.off:0};}
let cur=get();
function set(o){g.OLMSave.patch(KEY,d=>{Object.assign(d,o);});cur=get();return cur;}
function keyName(off){return (off<0?'低音 ':off>=5?'高音 ':'中音 ')+PC[((off%12)+12)%12]+' 調';}
function rangeOf(ev){let lo=999,hi=0;ev.forEach(e=>{lo=Math.min(lo,e);hi=Math.max(hi,e);});return [lo,hi];}
/* 這首歌（記譜音高）吹不吹得到：回傳 0＝可以，否則＝需要的孔數 */
function needs(lo,hi){const k=KINDS[cur.hole];if(!k||(lo>=k.lo&&hi<=k.hi))return 0;return lo>=69&&hi<=89?12:99;}

/* 音高偵測：和 song-practice.html 相同（正規化自相關） */
function detect(buf,sr){
  const n=buf.length,a0=Math.max(2,Math.floor(sr/5000)),a1=Math.min(n-2,Math.floor(sr/180)),f=new Float32Array(a1+2);
  for(let l=a0-1;l<=a1+1;l++){let s=0,m=0;for(let i=0;i<n-l;i++){const a=buf[i],b=buf[i+l];s+=a*b;m+=a*a+b*b;}f[l]=m>0?2*s/m:0;}
  const pk=[];let neg=false,mx=-1,ix=-1;
  for(let l=a0;l<=a1;l++){const v=f[l];if(v<=0){if(ix>=0){pk.push(ix);ix=-1;mx=-1;}neg=true;continue;}if(neg&&v>mx){mx=v;ix=l;}}
  if(ix>=0)pk.push(ix);if(!pk.length)return null;
  const top=Math.max(...pk.map(p=>f[p])),c=pk.find(p=>f[p]>=.9*top);if(c<=a0||c>=a1)return null;
  const a=f[c-1],b=f[c],d=f[c+1],q=a-2*b+d,hz=sr/(c+(q?(a-d)/(2*q):0));
  return hz>3500?null:{hz,clarity:b};
}
/* 聽一個 Do：onLevel(0～1 穩定程度)；聽到穩定 0.8 秒的音 → resolve(off)；太高太低 → resolve(null)。回傳 {done,stop} */
function hear(onLevel){
  let stream,ctx,raf=0,over=false,fin;
  const stop=()=>{over=true;cancelAnimationFrame(raf);if(stream)stream.getTracks().forEach(t=>t.stop());if(ctx)ctx.close().catch(()=>{});stream=ctx=null;};
  const done=(async()=>{
    if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw {name:'SecurityError'};
    try{if(navigator.audioSession)navigator.audioSession.type='play-and-record';}catch(e){}
    ctx=new (g.AudioContext||g.webkitAudioContext)();ctx.resume();
    const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});
    if(over){s.getTracks().forEach(t=>t.stop());return undefined;}
    stream=s;if(ctx.state!=='running')await ctx.resume();
    const an=ctx.createAnalyser();an.fftSize=2048;ctx.createMediaStreamSource(stream).connect(an);
    const buf=new Float32Array(2048);let ms=[],t0=0,last=0;
    return new Promise(r=>{fin=r;const loop=()=>{
      if(over){r(undefined);return;}raf=requestAnimationFrame(loop);
      an.getFloatTimeDomainData(buf);let e=0;for(const v of buf)e+=v*v;
      const now=ctx.currentTime,p=Math.sqrt(e/buf.length)>=.012?detect(buf,ctx.sampleRate):null;
      if(p&&p.clarity>=.85){const m=69+12*Math.log2(p.hz/440);
        if(!ms.length||Math.abs(m-ms[ms.length-1])>.6){ms=[];t0=now;}ms.push(m);last=now;}
      else if(now-last>.15)ms=[];
      const k=ms.length?Math.min(1,(now-t0)/.8):0;onLevel&&onLevel(k);
      if(k>=1&&ms.length>=6){const x=ms.slice().sort((a,b)=>a-b)[ms.length>>1],off=Math.round(x)-BASE;stop();r(Math.abs(off)<=12?off:null);}
    };loop();});
  })();
  return {done,stop(){stop();if(fin)fin(undefined);}};
}
g.OLM_OCA={KINDS,get,set,needs,rangeOf,keyName,hear,detect,
  get off(){return cur.hole?cur.off:0;},get hole(){return cur.hole;},get soloOnly(){return !!cur.hole&&cur.off<0;},
  label(){return cur.hole?KINDS[cur.hole].name+'・'+keyName(cur.off):'';}};
})(window);
