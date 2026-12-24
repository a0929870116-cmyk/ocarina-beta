/* 陶笛失落地圖｜玩家的陶笛（ocarina-kit.js，全域 OLM_OCA）：開放版選「幾孔」和「什麼調」
   簡譜和指法不變，只移動判音目標與伴奏：off＝吹「全部按住的 Do」時，比 C5（MIDI 72）高幾個半音（C＝0、F＝5、G＝7、低音 C＝-12）。
   沒選過（學生版）＝不移調，行為和以前一樣。設定只留在這支裝置（鍵名 olm_set_ 開頭，不算進度、不上雲）。
   低於 C 的陶笛會和伴奏（最高 G4）撞在一起，麥克風分不開，所以只能「單獨吹奏／聆聽」（soloOnly）。 */
(function(g){
'use strict';
const KEY='olm_set_oca_v1',BASE=72;
/* 99＝複管：雙管吹得到高音高音 1；三管最上面的 A7 超過判音上限（3500Hz），這裡的歌用不到，所以先以雙管為準。
   各種陶笛在 C 調時的最低、最高音（MIDI）。6 孔有些型號能吹到高音 4，先以高音 3 為準 */
const KINDS={6:{name:'6 孔',lo:72,hi:88},12:{name:'12 孔',lo:69,hi:89},99:{name:'複管',lo:69,hi:96}};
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
const INK='#3A2A1A',GD='fill="#E8BC58" stroke="'+INK+'" stroke-width="2.4" stroke-linejoin="round"',H=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(r||4)+'" fill="'+INK+'"/>';
const SV=s=>'<svg viewBox="0 0 120 84" aria-hidden="true">'+s+'</svg>',BODY='<path d="M8 50c0-14 14-24 34-26l4-14 16 1-1 13c22 0 40 4 50 12 6 5 3 12-6 16-16 8-34 20-60 20C24 72 8 64 8 50z" '+GD+'/>';
const ART={6:SV('<path d="M52 14c0-6 16-6 16 0v8c18 3 28 14 28 28 0 17-16 28-36 28S24 67 24 50c0-14 10-25 28-28z" '+GD+'/>'+H(47,42)+H(73,42)+H(45,59)+H(75,59)),
  12:SV(BODY+[[26,42],[38,38],[50,36],[62,36],[72,40],[82,42],[91,43],[99,44]].map(p=>H(p[0],p[1],3.4)).join('')+H(33,47,1.8)+H(67,47,1.8)),
  99:SV('<path d="M36 6h9v14h-9zM51 6h9v14h-9z" '+GD+'/><path d="M6 52c0-16 14-32 36-33l24 1c24 2 42 9 48 18 4 7-2 12-10 15-16 6-32 22-58 22C22 75 6 67 6 52z" '+GD+'/><path d="M30 28c24 0 50 4 74 13" fill="none" stroke="'+INK+'" stroke-width="2.4"/>'+[[24,50],[36,47],[48,46],[60,47],[72,49],[84,50]].map(p=>H(p[0],p[1],3.4)).join('')+[[46,35],[60,36],[74,38]].map(p=>H(p[0],p[1],2.6)).join(''))};

/* 開放版共用的跳出視窗：留在原來的頁面上。fill(內容框, 關閉) 畫內容；onClose 關掉時收尾 */
function sheet(title,fill,onClose){
  if(!document.getElementById('oc-css')){const c=document.createElement('style');c.id='oc-css';c.textContent=
    '.oc-bg{position:fixed;inset:0;z-index:90;background:rgba(20,14,10,.55);display:flex;align-items:center;justify-content:center;padding:16px}'
    +'.oc-box{width:100%;max-width:420px;max-height:100%;overflow-y:auto;overscroll-behavior:contain;background:#F9F0D6;color:#3A2A1A;border:3px solid #3A2A1A;border-radius:8px;box-shadow:inset 0 0 0 4px #F9F0D6,inset 0 0 0 5.5px #C8963A;padding:18px 18px 20px;font-size:17px;line-height:1.5}'
    +'.oc-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}.oc-top h2{margin:0;font-family:Iansui,"Noto Sans TC",sans-serif;font-weight:400;font-size:23px;line-height:1.3}'
    +'.oc-x{flex:none;width:44px;height:44px;border:0;background:none;font-size:26px;line-height:1;color:inherit;cursor:pointer}.oc-box p{margin:0 0 12px}'
    +'.oc-b{font:inherit;font-weight:700;color:#3A2A1A;min-height:52px;width:100%;padding:8px 10px;border:2.5px solid #3A2A1A;border-radius:8px;background:#F9F0D6;box-shadow:0 3px 0 rgba(58,42,26,.28);cursor:pointer}.oc-b:active{transform:translateY(2px)}.oc-b[aria-pressed=true]{background:#E8BC58}.oc-b.go{background:#2E5B46;color:#F6E7B4}.oc-b:disabled{opacity:.45}'
    +'.oc-g{display:grid;gap:10px;margin:0 0 12px}.oc-g.k3{grid-template-columns:repeat(3,1fr)}.oc-g.k2{grid-template-columns:1fr 1fr}.oc-g svg{display:block;width:100%;height:auto;margin-bottom:4px}'
    +'.oc-box select{width:100%;min-height:48px;font:inherit;color:#3A2A1A;background:#fff;border:2px solid #6E5337;border-radius:8px;padding:6px 10px}.oc-box label{display:grid;gap:6px;font-size:15px}.oc-ring{display:block;width:104px;height:104px;margin:0 auto 10px}';document.head.append(c);}
  const bg=document.createElement('div'),box=document.createElement('div'),top=document.createElement('div'),h=document.createElement('h2'),x=document.createElement('button'),body=document.createElement('div'),back=document.activeElement;
  bg.className='oc-bg';box.className='oc-box';top.className='oc-top';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',title);h.textContent=title;x.type='button';x.className='oc-x';x.textContent='×';x.setAttribute('aria-label','關閉');
  const close=()=>{if(!bg.isConnected)return;bg.remove();document.removeEventListener('keydown',esc);if(onClose)onClose();if(back&&back.isConnected)back.focus({preventScroll:true});},esc=e=>{if(e.key==='Escape')close();};
  x.onclick=close;bg.onclick=e=>{if(e.target===bg)close();};document.addEventListener('keydown',esc);top.append(h,x);box.append(top,body);bg.append(box);document.body.append(bg);x.focus({preventScroll:true});fill(body,close,h);return {close,body,title:h};
}
const btn=(t,f,c)=>{const b=document.createElement('button');b.type='button';b.className='oc-b'+(c?' '+c:'');b.innerHTML=t;b.onclick=f;return b;},par=t=>{const p=document.createElement('p');p.textContent=t;return p;};
/* 換陶笛：①選幾孔 ②吹 Do，聽出什麼調。不離開原來的頁面；選完呼叫 done() */
function pick(done){
  let hr=null;const stop=()=>{if(hr){hr.stop();hr=null;}};
  sheet('你的陶笛是哪一種？',(b,close,h)=>{
    const g1=document.createElement('div');g1.className='oc-g k3';[6,12,99].forEach(n=>{const x=btn(ART[n]+KINDS[n].name,()=>two(n));x.dataset.hole=n;if(cur.hole===n)x.setAttribute('aria-pressed','true');g1.append(x);});b.append(g1);
    function two(n){
      h.textContent='吹一個 Do';b.innerHTML='';
      const how=par(n===6?'孔全部按住，吹一個長長的 Do。':n===12?'兩個小孔放開，其他全按住，吹長長的 Do。':'用第一管吹：小孔放開，其他全按住，吹長長的 Do。'),msg=par('正在聽…');msg.setAttribute('role','status');msg.id='oc-msg';msg.style.cssText='font-weight:700;text-align:center';
      const ring=document.createElement('div');ring.innerHTML='<svg class="oc-ring" viewBox="0 0 104 104" aria-hidden="true"><circle cx="52" cy="52" r="44" fill="none" stroke="#D9C494" stroke-width="9"/><circle id="oc-arc" cx="52" cy="52" r="44" fill="none" stroke="#C8963A" stroke-width="9" stroke-linecap="round" stroke-dasharray="0 277" transform="rotate(-90 52 52)"/></svg>';
      const again=btn('再聽一次',listen),ok=btn('就用這個',()=>{stop();set({hole:n,off});close();if(done)done();},'go'),lab=document.createElement('label'),se=document.createElement('select');let off=null;
      again.hidden=true;again.style.marginBottom='12px';ok.disabled=true;lab.append('聽不到也可以自己選調',se);lab.style.marginBottom='14px';
      const list=o=>{const a=[0,2,5,7,10,12];if(o!==null&&!a.includes(o))a.push(o);se.innerHTML='';se.add(new Option('選擇調性',''));a.forEach(x=>se.add(new Option(keyName(x)+(x?'':'（最常見）'),x,false,x===o)));};list(null);
      const got=o=>{off=o;list(o);ok.disabled=false;};
      se.onchange=()=>{stop();again.hidden=false;if(se.value===''){off=null;ok.disabled=true;return;}got(+se.value);msg.textContent='選好了：'+keyName(off).replace(/ /g,'');};
      b.append(how,ring,msg,again,lab,ok);if(n===99)b.append(Object.assign(par('複管最高的幾個音，手機聽不到；這裡的歌不會用到。'),{style:'margin:12px 0 0;font-size:14px;color:#6E5337'}));
      async function listen(){
        stop();again.hidden=true;msg.textContent='正在聽…';const me=hr=hear(k=>{const a=document.getElementById('oc-arc');if(a)a.setAttribute('stroke-dasharray',(k*277)+' 277');});
        try{let o=await me.done;if(hr!==me)return;hr=null;again.hidden=false;if(o===undefined)return;
          if(o===null){msg.textContent='聽起來不太像 Do，再吹一次。';return;}
          if(n!==6&&[0,5,7,12].includes(o+3))o+=3;   /* 小孔忘了放開會低 3 個半音 */
          got(o);try{sessionStorage.setItem('olm_mic','1');}catch(e){}   /* 麥克風確認過了，練習頁不用再問 */
          msg.textContent='聽到了，是'+keyName(o).replace(/ /g,'')+(o<0?'。低音陶笛先不配伴奏':'');
        }catch(e){if(hr!==me)return;hr=null;again.hidden=false;msg.textContent=e&&e.name==='NotAllowedError'?'麥克風沒有打開，請在下面自己選。':'聽不到聲音，請在下面自己選。';}
      }
      listen();
    }
  },stop);
}
/* 歌曲、學習地圖頁的底部分頁，和首頁一樣（首頁的在 player-home2.js） */
function nav(cur){
  const c=document.createElement('style'),n=document.createElement('nav'),A=(k,t,u,ic)=>'<a href="'+u+(u.includes('#')?'':(u.includes('?')?'&':'?')+'b='+g.OLM_OCA.B)+'"'+(k===cur?' aria-current="page"':'')+'><svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round">'+ic+'</svg>'+t+'</a>';
  c.textContent='.oc-nav{position:fixed;left:0;right:0;bottom:0;z-index:30;background:#F3E6C4;border-top:3px double #C8963A;padding:6px 10px calc(6px + env(safe-area-inset-bottom,0px))}.oc-nav div{max-width:520px;margin:0 auto;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}.oc-nav a{border:2px solid transparent;min-height:60px;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font-size:13px;font-weight:700;color:#6E5337;text-decoration:none}.oc-nav svg{width:32px;height:32px}.oc-nav a[aria-current]{color:#3A2A1A;background:#C9CFAE;border-color:#2E5B46}body.has-nav{padding-bottom:calc(112px + env(safe-area-inset-bottom,0px))}';
  n.className='oc-nav';n.setAttribute('aria-label','主選單');
  n.innerHTML='<div>'+A('practice','練習','game-test.html#practice','<path d="M4.500 19C4.500 12 11.500 8 19 10C26 12 28 19 23 23C18 27 8 26.500 4.500 19Z"/><path d="M19.500 10L21.500 5C22.500 4 25 4 25.700 5.200L25 11.500"/><g stroke="#C8963A"><circle cx="11.500" cy="17" r="1.900"/><circle cx="16.500" cy="19" r="1.900"/></g>')
    +A('song','歌曲','pick-song.html','<path d="M12 25V8l14-3v17"/><path d="M12 12l14-3" stroke="#C8963A"/><ellipse cx="8.500" cy="25" rx="3.800" ry="3"/><ellipse cx="22.500" cy="22" rx="3.800" ry="3"/>')
    +A('road','學習地圖','today.html?map=1','<path d="M8 5c0 6 16 5 16 11S8 21 8 27" stroke-dasharray="1 4.500"/><circle cx="8" cy="5" r="3" fill="#C8963A"/><circle cx="24" cy="16" r="3" fill="#C8963A"/><path d="M8 28v-9l7 2.500-7 2.500"/>')
    +A('map','星空地圖','game-test.html#map','<path d="M3.500 8L11 5.500L21 8.500L28.500 6V24L21 26.500L11 23.500L3.500 26Z"/><path d="M11 5.500V23.500M21 8.500V26.500" stroke-width="1.500"/><circle cx="16" cy="16" r="4.200" stroke="#C8963A"/>')+'</div>';
  document.head.append(c);document.body.append(n);document.body.classList.add('has-nav');const b=document.getElementById('back');if(b)b.style.visibility='hidden';
}
g.OLM_OCA={B:7,nav,ART,   /* B＝版號：開放版換頁時帶在網址，改版後手機才不會拿到舊頁；和 index.html 的 &b= 一起加 */
  sheet,pick,btn,KINDS,get,set,needs,rangeOf,keyName,hear,detect,
  get off(){return cur.hole?cur.off:0;},get hole(){return cur.hole;},get soloOnly(){return !!cur.hole&&cur.off<0;},
  label(){return cur.hole?KINDS[cur.hole].name+'・'+keyName(cur.off):'';}};
})(window);
