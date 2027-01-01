/* 陶笛失落地圖｜玩家的陶笛（ocarina-kit.js，全域 OLM_OCA）：開放版選「幾孔」和「什麼調」
   簡譜和指法不變，只移動判音目標與伴奏：off＝吹「全部按住的 Do」時，比 C5（MIDI 72）高幾個半音（C＝0、F＝5、G＝7、低音 C＝-12）。
   沒選過（學生版）＝不移調，行為和以前一樣。設定只留在這支裝置（鍵名 olm_set_ 開頭，不算進度、不上雲）。
   低於 C 的陶笛會和伴奏（最高 G4）撞在一起，麥克風分不開，所以只能「單獨吹奏／聆聽」（soloOnly）。 */
(function(g){
'use strict';
const KEY='olm_set_oca_v1',BASE=72;
/* 99＝複管：雙管吹得到高音高音 1；三管最上面的 A7 超過判音上限（3500Hz），這裡的歌用不到，所以先以雙管為準。
   各種陶笛在 C 調時的最低、最高音（MIDI）。6 孔有些型號能吹到高音 4，先以高音 3 為準 */
const KINDS={6:{name:'6 孔',lo:72,hi:89},12:{name:'12 孔',lo:69,hi:89},99:{name:'複管',lo:69,hi:96}};
const PC=['C','D♭','D','E♭','E','F','F♯','G','A♭','A','B♭','B'];
function get(){const o=g.OLMSave.read(KEY);return {hole:KINDS[o.hole]?+o.hole:0,off:Number.isInteger(o.off)&&Math.abs(o.off)<=12?o.off:0,auto:!!o.auto};}
let cur=get();
function set(o){g.OLMSave.patch(KEY,d=>{Object.assign(d,o);});cur=get();return cur;}
/* 只說什麼調，不分高低音（使用者 12/25） */
function keyName(off){return PC[((off%12)+12)%12]+' 調';}
/* 自己選調（沒有吹 Do）：同一個調有高低兩種陶笛，差八度。先猜一種並記 auto:1，練習頁聽到整個差八度就用 shift 自動換過去，確認後 sure() */
const KEYS=[['C 調',0],['F 調',5],['G 調',7]],guess=(hole,k)=>hole===99&&k?k-12:k;   /* 複管的 F、G 調以低的較常見（AF、AG），先猜低的 */
function shift(d){const o=cur.off+d;if(!cur.auto||Math.abs(o)>12)return false;set({off:o});return true;}
function sure(){if(cur.auto)set({auto:0});}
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
  /* 收音時請外殼停背景音樂，不然會聽到自己的音樂 */
  const quiet=on=>{try{if(g.parent!==g)g.parent.postMessage({type:'sound',ms:on?6e5:0},'*');}catch(e){}};quiet(true);
  let stream,ctx,raf=0,over=false,fin;
  const stop=()=>{if(!over)quiet(false);over=true;cancelAnimationFrame(raf);if(stream)stream.getTracks().forEach(t=>t.stop());if(ctx)ctx.close().catch(()=>{});stream=ctx=null;};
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
/* 陶笛圖：自己拿著看，吹嘴朝下、左手在左邊（和 fingering.js 同方向）；兩手由左到右都是食、中、無名、小。
   12 孔＝正面 8 個大孔＋左右中指旁各 1 個小孔，拇指孔在背面；6 孔＝正面 4 孔。複管另外畫，見 tri()。
   吹 Do 的說明照使用者 12/25 的話：指孔全部按住、小孔不按，就是中央 1；不寫左邊或右邊的吹孔。
   art(12,true)＝12 孔吹 Do 的按法：黑色按住，小孔空心（放開） */
const INK='#3A2A1A';
/* 12 孔的外形和孔位（使用者 12/25 手繪）：自己拿著看，吹嘴朝下。h＝左手食中無小、右手食中無小 [x,y,半徑]；s＝左、右小孔。指法圖（fingering.js）也用這一份 */
const O12={d:'M19 31C26 26 44 21 58 16C68 12.5 76 12 88 12L122 12C136 12 143 15 154 19.5C163 23 171 24 177 26C183 28 181 31 177 35C171 42 164 44.5 152 49C136 55 108 63.5 92 70C88 71.5 88 75 87 79C85 87 78 92 68 92L62 92C58 92 56 88 55.5 83C55 74 50 67 41 62C34 58 26 57.5 20.5 54C15 50 15.5 42 15.5 38C15.5 34 17 32.5 19 31Z',h:[[31.5,38.5,6],[48.5,30,6],[66,25.5,6],[85,21.5,5],[112,50,6],[129,45.5,6],[145.5,39.5,5.6],[160.5,33,4.8]],s:[[52,45],[128,31]]};
function art(n,open){
  const P=(d,f,w)=>'<path d="'+d+'" fill="'+(f||'none')+'" stroke="'+INK+'" stroke-width="'+(w||2.6)+'" stroke-linejoin="round" stroke-linecap="round"/>',SH=d=>'<path d="'+d+'" fill="#C98F33"/>',HI=d=>'<path d="'+d+'" fill="none" stroke="#FBE7AE" stroke-width="3.6" stroke-linecap="round"/>',
    H=a=>a.map(h=>'<ellipse cx="'+h[0]+'" cy="'+h[1]+'" rx="'+h[2]+'" ry="'+(h[2]*.92).toFixed(1)+'" fill="'+INK+'"/><path d="M'+(h[0]-h[2]*.62).toFixed(1)+' '+(h[1]+h[2]*.75).toFixed(1)+'q'+(h[2]*.62).toFixed(1)+' '+(h[2]*.5).toFixed(1)+' '+(h[2]*1.24).toFixed(1)+' 0" fill="none" stroke="#FBE7AE" stroke-width="1.1"/>').join(''),
    S=a=>a.map(h=>'<circle cx="'+h[0]+'" cy="'+h[1]+'" r="'+(open?3.2:2.2)+'" fill="'+(open?'#FFF8E2':INK)+'"'+(open?' stroke="#2E5B46" stroke-width="2.2"':'')+'/>').join(''),
    G='#E3AE4C',mouth=(x,t)=>P('M'+(x-9)+' 42L'+(x-7+t)+' 12C'+(x-6.5+t)+' 8 '+(x+7+t)+' 8 '+(x+7.5+t)+' 12L'+(x+10)+' 42Z',G)+'<path d="M'+(x-3+t)+' 12.500h6.500" stroke="'+INK+'" stroke-width="2.2" stroke-linecap="round"/>';
  let b;
  /* 12/25：和指法紙條同一個方向，自己拿著看，吹嘴朝下。6 孔上排中指、下排食指 */
  if(n===6)b=P('M70 70L72 94C72 98 88 98 88 94L90 70Z',G)+'<path d="M77 92.500h6" stroke="'+INK+'" stroke-width="2.2" stroke-linecap="round"/>'
    +P('M80 7C108 7 124 23 124 42C124 64 104 77 80 77C56 77 36 64 36 42C36 23 52 7 80 7Z',G)+SH('M121 46C119 64 102 75 80 75C60 75 43 66 39 50C48 62 62 67 80 67C99 67 113 60 121 46Z')+HI('M45 33C49 23 57 17 66 15')
    +H([[62,32,5.4],[98,32,4.6],[60,54,6],[100,54,5.2]]);
  else{
    b='<g transform="translate(-5.5 -1.5) scale(.87)">'+P(O12.d,G,3)+SH('M175 34C164 42 150 45 134 50C116 56 98 61 86 67C80 71 82 82 74 86C70 88 64 88 62 86C68 78 62 66 50 60C40 55 26 54 19 47C20 52 24 54.500 32 57C46 61 56 68 57 82C57.500 88 59 90.500 63 90.500L68 90.500C77 90.500 83.500 86 85.500 78C86.500 73 87 70.500 91 68.500C108 61.500 136 53.500 151 47.500C163 43 170 40.500 175 34Z')+HI('M24 32C34 26 48 21.500 60 18')
     +H(O12.h.map(h=>[h[0],h[1],h[2]*.85]))+S(O12.s)+'<path d="M62 88.500h8" stroke="'+INK+'" stroke-width="2.4" stroke-linecap="round"/></g>';
  }
  return '<svg viewBox="'+(n===6?'30 0 100 104':'0 0 160 104')+'" aria-hidden="true">'+b+'</svg>';
}
/* 三管陶笛（使用者 12/25：「外型就是陶笛精靈的頭的樣子」）。外形與孔位照使用者提供的 TNG 三管指法表重畫（遊樂場「複管指法」同一張），座標是「自己拿著看」：吹嘴朝下、左手在左。
   up＝轉過來，吹嘴朝上，就是精靈頭的方向；on(名稱)＝1 按住、0 放開、.5 按一半，不給就畫沒有按法的外觀 */
const TRI={L:[[19,68.5],[32.4,62],[43,53],[52.4,42.5]],s1:[[40,70.5],[64.5,47]],A:[[65,66.5],[74.5,54.5],[84.5,43.500],[96.5,33.5]],B:[[77.6,79],[87,67],[97.4,56],[109,45]],s2:[[86,87]],C:[[97.4,95.6],[104.500,81.5],[113.8,69.5],[123.5,57.500]],T:[[24,117]]};
function tri(up,on,m){   /* m＝吹哪一個吹口（0 左、1 中、2 右），用綠圈標出來 */
  const P='M156 7C124 8 86 18 54 34C34 44 14 56 9 68C5 80 12 88 22 94C38 103 46 112 47 134C47 138 49 139 52 140L83 148.500C87 149.500 89 148 90 144C93 122 104 98 121 76C134 59 144 40 160 21C166 14 164 7 156 7Z',INK='#3A2A1A';
  let h='<path d="'+P+'" fill="#EE9A6B" stroke="'+INK+'" stroke-width="3.6" stroke-linejoin="round"/><path d="'+(up?'M22 92C40 101 49 111 50.500 135':'M85 145C88 122 100 98 117 75C130 58 141 38 156 21')+'" fill="none" stroke="#C9683C" stroke-width="4" stroke-linecap="round" opacity=".55"/>'
    +[[54.5,139],[67.5,142.500],[80.5,146]].map(p=>'<ellipse cx="'+p[0]+'" cy="'+(p[1]-2.500)+'" rx="4.600" ry="2" transform="rotate(15 '+p[0]+' '+p[1]+')" fill="'+INK+'"/>').join('')
    +(m==null?'':'<ellipse cx="'+[54.5,67.5,80.5][m]+'" cy="'+[138,141.5,145][m]+'" rx="8" ry="5.500" transform="rotate(15 '+[54.5,67.5,80.5][m]+' '+[138,141.5,145][m]+')" fill="none" stroke="#2E5B46" stroke-width="3"/>');
  for(const k in TRI){if(k==='T'&&!on)continue;TRI[k].forEach((p,i)=>{const s=k[0]==='s',r=s?2.900:k==='T'?6:5,v=on?on(k,i):1;
    if(v===null){h+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(r-1)+'" fill="none" stroke="#A85F38" stroke-width="1.300" opacity=".7"/>';return;}
    h+='<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+(on&&s?3.600:r)+'" fill="'+(v===1?INK:'#FFF8E2')+'" stroke="'+(on&&s&&!v?'#2E5B46':INK)+'" stroke-width="'+(on&&s&&!v?2.600:1.600)+'"/>'+(v===.5?'<path d="M'+p[0]+' '+(p[1]-r)+'a'+r+' '+r+' 0 0 1 0 '+2*r+'z" fill="'+INK+'"/>':'');});}
  return '<svg viewBox="'+(up?'-26 -8 206 158':'0 0 170 156')+'" aria-hidden="true">'+(up?'<g transform="rotate(206 82 76)">'+h+'</g>':h)+'</svg>';
}
/* 吹 Do：左手四孔、第一管四孔、背面大拇指按住，兩個小孔不按；其他管不用按 */
const TRI_DO=k=>k==='L'||k==='A'||k==='T'?1:0;
const ART={6:art(6),12:art(12),99:tri(true)};
/* 一條線的小圖示（底部分頁用），和上面同一個外形 */
const ICON='<path d="M2.4 12.5C3.6 11.6 6.7 10.7 9.1 9.9C10.8 9.3 12.2 9.2 14.3 9.2L20.1 9.2C22.5 9.2 23.7 9.7 25.6 10.5C27.2 11.1 28.5 11.3 29.6 11.6C30.6 12.0 30.3 12.5 29.6 13.2C28.5 14.4 27.3 14.8 25.3 15.6C22.5 16.6 17.7 18.1 15.0 19.2C14.3 19.4 14.3 20.0 14.1 20.7C13.8 22.1 12.6 23.0 10.8 23.0L9.8 23.0C9.1 23.0 8.8 22.3 8.7 21.4C8.6 19.9 7.7 18.7 6.2 17.8C5.0 17.1 3.6 17.0 2.7 16.4C1.7 15.7 1.8 14.4 1.8 13.7C1.8 13.0 2.1 12.7 2.4 12.5Z"/><g stroke="#C8963A"><circle cx="4.6" cy="13.8" r="1"/><circle cx="8.9" cy="11.9" r="1"/><circle cx="13.8" cy="10.9" r="1"/><circle cx="18.4" cy="15.7" r="1"/><circle cx="24.2" cy="13.9" r="1"/></g>';

/* 開放版共用的跳出視窗：留在原來的頁面上。fill(內容框, 關閉) 畫內容；onClose 關掉時收尾 */
function sheet(title,fill,onClose){
  if(!document.getElementById('oc-css')){const c=document.createElement('style');c.id='oc-css';c.textContent=
    '.oc-bg{position:fixed;inset:0;z-index:90;background:rgba(20,14,10,.55);display:flex;align-items:flex-end;justify-content:center;padding:14px 14px calc(14px + env(safe-area-inset-bottom,0px))}'
    +'.oc-box{width:100%;max-width:440px;max-height:100%;overflow-y:auto;overscroll-behavior:contain;color:#3A2A1A;border:3px solid #3A2A1A;border-radius:10px;padding:18px 20px 22px;font-size:17px;line-height:1.5;box-shadow:inset 0 0 0 4px #FBF3DC,inset 0 0 0 5.5px #C8963A;background:'
      +['10px 10px','calc(100% - 10px) 10px','10px calc(100% - 10px)','calc(100% - 10px) calc(100% - 10px)'].map(c=>'radial-gradient(circle at '+c+',#C8963A 0 3px,transparent 4px)').join(',')+',#FBF3DC}'
    +'.oc-top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}.oc-top h2{margin:0;font-family:Iansui,"Noto Sans TC",sans-serif;font-weight:400;font-size:23px;line-height:1.3}'
    +'.oc-x{flex:none;width:44px;height:44px;border:0;background:none;font-size:26px;line-height:1;color:inherit;cursor:pointer}.oc-box p{margin:0 0 12px}'
    /* 選項沒有框，選到的是黃底；整個視窗只有一顆金色主按鈕（.go） */
    +'.oc-b{font:inherit;font-weight:700;color:#3A2A1A;min-height:52px;width:100%;padding:8px 10px;border:0;border-radius:10px;background:#F4E8C8;cursor:pointer}.oc-b:active{transform:translateY(2px)}.oc-b[aria-pressed=true]{background:#FFE08A}.oc-b.go{min-height:60px;border:2.5px solid #3A2A1A;border-radius:12px;background:#E8BC58;box-shadow:0 3px 0 #3A2A1A44}.oc-b.lk{display:flex;align-items:center;justify-content:center;gap:8px;background:none}.oc-b:disabled{opacity:.45}'
    +'.oc-g{display:grid;gap:10px;margin:0 0 12px}.oc-g.k3{grid-template-columns:repeat(3,1fr)}.oc-g.k2{grid-template-columns:1fr 1fr}.oc-g svg{display:block;width:100%;height:62px;margin-bottom:8px}'
    +'.oc-box select{width:100%;min-height:48px;font:inherit;color:#3A2A1A;background:#fff;border:2px solid #6E5337;border-radius:8px;padding:6px 10px}.oc-box label{display:grid;gap:6px;font-size:15px}.oc-ring{display:block;width:64px;height:64px;margin:0 auto 6px}.oc-pic svg{display:block;width:210px;max-width:80%;margin:-4px auto 6px}';document.head.append(c);}
  const bg=document.createElement('div'),box=document.createElement('div'),top=document.createElement('div'),h=document.createElement('h2'),x=document.createElement('button'),body=document.createElement('div'),back=document.activeElement;
  bg.className='oc-bg';box.className='oc-box';top.className='oc-top';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');box.setAttribute('aria-label',title);h.textContent=title;x.type='button';x.className='oc-x';x.textContent='×';x.setAttribute('aria-label','關閉');
  const close=()=>{if(!bg.isConnected)return;bg.remove();document.removeEventListener('keydown',esc);if(onClose)onClose();if(back&&back.isConnected)back.focus({preventScroll:true});},esc=e=>{if(e.key==='Escape')close();};
  x.onclick=close;bg.onclick=e=>{if(e.target===bg)close();};document.addEventListener('keydown',esc);top.append(h,x);box.append(top,body);bg.append(box);document.body.append(bg);box.tabIndex=-1;box.style.outline='none';box.focus({preventScroll:true});fill(body,close,h);return {close,body,title:h};
}
const btn=(t,f,c)=>{const b=document.createElement('button');b.type='button';b.className='oc-b'+(c?' '+c:'');b.innerHTML=t;b.onclick=f;return b;},par=t=>{const p=document.createElement('p');p.textContent=t;return p;};
/* 換陶笛：幾孔、什麼調在同一個畫面選，按「選好了」才換；不知道什麼調就吹一個 Do。不離開原來的頁面；選完呼叫 done() */
const EAR='<svg viewBox="0 0 32 32" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.500v7h5l7 5.500V7l-7 5.500z"/><path d="M20.500 12a5.500 5.500 0 0 1 0 8M24.500 8.500a10.500 10.500 0 0 1 0 15"/></svg>';
function pick(done){
  let hr=null;const stop=()=>{if(hr){hr.stop();hr=null;}};
  sheet('你的陶笛',(b,close,h)=>{
    const now=n=>{const x=n&&cur.hole===n&&KEYS.find(([,k])=>((cur.off-k)%12+12)%12===0);return x?x[1]:null;};
    keys(cur.hole||0);
    function keys(n){
      h.textContent='你的陶笛';b.innerHTML='';let key=now(n);
      const g1=document.createElement('div'),g2=document.createElement('div'),on=(x,v)=>x.setAttribute('aria-pressed',v?'true':'false');g1.className=g2.className='oc-g k3';
      [6,12,99].forEach(v=>{const x=btn(ART[v]+KINDS[v].name,()=>{n=v;if(key===null)key=now(n);show();});x.dataset.hole=v;g1.append(x);});
      KEYS.forEach(([t,k])=>{const x=btn(t,()=>{key=k;show();});x.dataset.key=k;g2.append(x);});
      const t=btn('',()=>two(n),'lk');t.dataset.key='test';t.style.marginBottom='12px';
      const ok=btn('選好了',()=>{if(!(n===cur.hole&&(key===null||key===now(n))))set({hole:n,off:guess(n,key),auto:1});close();if(done)done();},'go');ok.id='oc-ok';
      function show(){const odd=n&&n===cur.hole&&key===null;   /* odd＝用吹的測出別的調（例如 D 調），三個按鈕都不是 */
        g1.childNodes.forEach(x=>on(x,+x.dataset.hole===n));g2.childNodes.forEach(x=>{on(x,+x.dataset.key===key);x.disabled=!n;});
        t.disabled=!n;t.innerHTML=EAR+(odd?'現在是 '+keyName(cur.off).trim()+'，再測一次':'不確定？吹 Do 測測看');ok.disabled=!n||(key===null&&!odd);}
      b.append(g1,g2,t,ok);show();
    }
    function two(n){
      h.textContent='吹一個 Do';b.innerHTML='';
      const how=par(n===6?'正面和背面的孔都按住，吹一個長長的 Do。':'指孔全部按住，小孔（綠圈）不按，就是中央 1。吹長一點。'),msg=par('正在聽…');msg.setAttribute('role','status');msg.id='oc-msg';msg.style.cssText='font-weight:700;text-align:center';
      const ring=document.createElement('div');ring.innerHTML='<svg class="oc-ring" viewBox="0 0 104 104" aria-hidden="true"><circle cx="52" cy="52" r="44" fill="none" stroke="#D9C494" stroke-width="9"/><circle id="oc-arc" cx="52" cy="52" r="44" fill="none" stroke="#C8963A" stroke-width="9" stroke-linecap="round" stroke-dasharray="0 277" transform="rotate(-90 52 52)"/></svg>';
      const again=btn('再聽一次',listen),ok=btn('就用這個',()=>{stop();set({hole:n,off,auto:0});close();if(done)done();},'go'),own=btn('自己選調',()=>{stop();keys(n);},'lk');let off=null;
      again.hidden=true;again.style.marginBottom='12px';own.style.marginTop='4px';ok.disabled=true;
      const got=o=>{off=o;ok.disabled=false;};
      const pic=document.createElement('div');pic.className='oc-pic';pic.innerHTML=n===99?tri(false,k=>k==='B'||k==='C'||k==='s2'?null:TRI_DO(k)):art(n,n===12);b.append(how,pic,ring,msg,again,ok,own);
      async function listen(){
        stop();again.hidden=true;msg.textContent='正在聽…';const me=hr=hear(k=>{const a=document.getElementById('oc-arc');if(a)a.setAttribute('stroke-dasharray',(k*277)+' 277');});
        try{let o=await me.done;if(hr!==me)return;hr=null;again.hidden=false;if(o===undefined)return;
          if(o===null){msg.textContent='聽起來不太像 Do，再吹一次。';return;}
          if(n!==6&&[-7,-5,0,5,7,12].includes(o+3))o+=3;   /* 小孔忘了放開會低 3 個半音 */
          got(o);try{sessionStorage.setItem('olm_mic','1');}catch(e){}   /* 麥克風確認過了，練習頁不用再問 */
          msg.textContent='聽到了，是'+keyName(o).replace(/ /g,'')+(o<0?'。這支先不配伴奏':'');
        }catch(e){if(hr!==me)return;hr=null;again.hidden=false;msg.textContent=e&&e.name==='NotAllowedError'?'麥克風沒有打開，按「自己選調」也可以。':'聽不到聲音，按「自己選調」也可以。';}
      }
      listen();
    }
  },stop);
}
/* 歌曲、學習羅盤頁的底部分頁，和首頁一樣（首頁的在 player-home2.js） */
/* 「怎麼用」的燈泡（12/25 使用者：問號改成燈泡）：照其他圖例的線條和金色畫，不用 emoji */
const BULB='<svg viewBox="0 0 32 32" width="24" height="24" aria-hidden="true" fill="none" stroke="#3A2A1A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><path d="M12 22c0-3-4-5-4-10a8 8 0 0 1 16 0c0 5-4 7-4 10z" fill="#E8BC58"/><path d="M12.500 25.500h7M14 29h4"/><path d="M16 22v-6l-2.500-2.500M16 16l2.500-2.500"/><path d="M4 5l-1.500-1M28 5l1.500-1M3.500 12H2M28.500 12H30" stroke="#C8963A"/></svg>';
function how(b){b.classList.add('oc-how');b.innerHTML=BULB+'怎麼用';b.style.cssText+=';display:inline-flex;align-items:center;gap:4px;flex:none;min-height:44px;padding:0 4px;border:0;background:none;color:#6E5337;font:inherit;font-size:16px;font-weight:700;white-space:nowrap;cursor:pointer';return b;}
const CMP='<circle cx="16" cy="16" r="12.500"/><path d="M16 1.500v3M16 27.500v3M1.500 16h3M27.500 16h3"/><path d="M21.500 10.500L18 18l-7.500 3.500L14 14z" stroke="#C8963A" fill="#E8BC58"/><circle cx="16" cy="16" r="1.200" fill="currentColor"/>';   /* 學習羅盤 */
function nav(cur){
  const c=document.createElement('style'),n=document.createElement('nav'),A=(k,t,u,ic)=>'<a href="'+u+(u.includes('#')?'':(u.includes('?')?'&':'?')+'b='+g.OLM_OCA.B)+'"'+(k===cur?' aria-current="page"':'')+'><svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.100" stroke-linecap="round" stroke-linejoin="round">'+ic+'</svg>'+t+'</a>';
  c.textContent='.oc-nav{position:fixed;left:0;right:0;bottom:0;z-index:30;background:#F3E6C4;border-top:3px double #C8963A;padding:6px 10px calc(6px + env(safe-area-inset-bottom,0px))}.oc-nav div{max-width:520px;margin:0 auto;display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px}.oc-nav a{border:2px solid transparent;min-height:60px;border-radius:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;font-size:13px;font-weight:700;color:#6E5337;text-decoration:none}.oc-nav svg{width:32px;height:32px}.oc-nav a[aria-current]{color:#3A2A1A;background:#C9CFAE;border-color:#2E5B46}body.has-nav{padding-bottom:calc(112px + env(safe-area-inset-bottom,0px))}';
  n.className='oc-nav';n.setAttribute('aria-label','主選單');
  n.innerHTML='<div>'+A('map','星空地圖','game-test.html#map','<path d="M3.500 8L11 5.500L21 8.500L28.500 6V24L21 26.500L11 23.500L3.500 26Z"/><path d="M11 5.500V23.500M21 8.500V26.500" stroke-width="1.500"/><circle cx="16" cy="16" r="4.200" stroke="#C8963A"/>')
    +A('practice','每日任務','game-test.html#practice',''+ICON)
    +A('song','歌曲','pick-song.html','<path d="M12 25V8l14-3v17"/><path d="M12 12l14-3" stroke="#C8963A"/><ellipse cx="8.500" cy="25" rx="3.800" ry="3"/><ellipse cx="22.500" cy="22" rx="3.800" ry="3"/>')
    +A('road','學習羅盤','today.html?map=1','<circle cx="16" cy="16" r="12.500"/><path d="M16 1.500v3M16 27.500v3M1.500 16h3M27.500 16h3"/><path d="M21.500 10.500L18 18l-7.500 3.500L14 14z" stroke="#C8963A" fill="#E8BC58"/><circle cx="16" cy="16" r="1.200" fill="currentColor"/>')+'</div>';
  document.head.append(c);document.body.append(n);document.body.classList.add('has-nav');const b=document.querySelector('.top');if(b)b.style.display='none';
  const w=document.getElementById('howBtn'),h=document.querySelector('h1');   /* 上面那排收起來了，說明的燈泡移到大標題右邊 */
  if(w&&h&&!w.hidden){const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;gap:8px';h.before(r);r.append(h,how(w));h.style.flex='1';h.style.minWidth='0';}
  const t=h&&(h.parentNode.contains(w)?h.parentNode:h);if(t&&g.parent!==g)document.querySelectorAll('h1').forEach(x=>{(x===h?t:x).style.marginRight='48px';});   /* 右上角的音樂鈕不要壓到標題的金線 */
}
/* 進階先不公開（12/25 使用者：「進階先不公開 我們再調整」）：只有網址帶 &adv=1 才打開，其他人看到「準備中」。
   練習紀錄都留著；沒打開時只把每日任務換回平常的三種基本功 */
let ADV=false;try{ADV=sessionStorage.getItem('olm_adv')==='1';}catch(e){}
function noAdv(){if(!ADV&&g.OLMSave.read('olm_day_v1').ph)g.OLMSave.patch('olm_day_v1',o=>{o.ph='';});}
/* 每一頁共用的字級（player-type.css）；改了要提高 ?v= */
if(g.OLMSave.player&&g.OLMSave.player()){document.documentElement.classList.add('ty');const l=document.createElement('link');l.rel='stylesheet';l.href='player-type.css?v=9';document.head.append(l);
  /* 高音的點用組合字元寫（1\u0307），換字型時點會跑到旁邊去壓到後面的 ♭，所以畫面上的一律換成 .hi8 */
  const dot=n=>{if(n.nodeType===3){const p=n.parentElement;if(!p||!n.data.includes('\u0307')||p.closest('svg,option,script,style,title'))return;const f=document.createDocumentFragment();n.data.split(/(\d\u0307)/).forEach(t=>{if(/^\d\u0307$/.test(t)){const e=document.createElement('span');e.className='hi8';e.textContent=t[0];f.append(e);}else if(t)f.append(t);});n.replaceWith(f);}
    else if(n.nodeType===1){const w=document.createTreeWalker(n,4),a=[];let x;while(x=w.nextNode())if(x.data.includes('\u0307'))a.push(x);a.forEach(dot);}};
  new MutationObserver(m=>m.forEach(x=>x.type==='characterData'?dot(x.target):x.addedNodes.forEach(dot))).observe(document.documentElement,{childList:true,subtree:true,characterData:true});if(document.body)dot(document.body);}
g.OLM_OCA={ADV,noAdv,B:41,O12,nav,how,CMP,ART,ICON,tri,TRI,detect,   /* B＝版號：開放版換頁時帶在網址，改版後手機才不會拿到舊頁；和 index.html 的 &b= 一起加 */
  sheet,pick,btn,KINDS,get,set,guess,shift,sure,get auto(){return !!cur.hole&&cur.auto;},needs,rangeOf,keyName,hear,detect,
  get off(){return cur.hole?cur.off:0;},get hole(){return cur.hole;},get soloOnly(){return !!cur.hole&&cur.off<0;},
  label(){return cur.hole?KINDS[cur.hole].name+'・'+keyName(cur.off):'';}};
})(window);
