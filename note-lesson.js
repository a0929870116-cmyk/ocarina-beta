/* 陶笛失落地圖｜看譜小教室（note-lesson.js，全域 OLM_LESSON）：吹歌前，先看這首歌的音符各要吹多長
   內容從樂譜資料（OLM_SONGS.build 的結果）自動產生，只列這首歌真的出現的長度，符號就用這首歌第一次出現的那個音，不用逐首手寫。
   items(R)：[{key,rest,tie,dur,n 第一次出現的音,bar}]，由長到短。
   open({R,off,bpm,title,onStart,onClose})：打開說明。點一列會照速度吹出那個音，長度條跟著走。off＝陶笛移調半音，bpm＝每分鐘拍數（函式或數字）。
   目前只有開放版的 song-practice.html 使用；不依賴玩家模式，學生版之後要用，載入這個檔再呼叫 open() 就好。 */
(function(g){
'use strict';
const near=(a,b)=>Math.abs(a-b)<1e-6,INK='#3A2A1A';
function items(R){
  const m={},put=(key,o)=>{if(!m[key])m[key]=Object.assign({key},o);};
  R.notes.forEach(n=>{
    if(n.rest){put('r'+n.dur,{rest:true,dur:n.dur,n,bar:n.bar});return;}
    put('n'+n.dur,{dur:n.dur,n,bar:n.bar});
  });
  const t=R.events.find(e=>e.notes.length>1);if(t)put('t',{tie:true,dur:t.dur,n:t.notes[0],parts:t.notes.map(x=>x.dur),bar:t.bar});
  return Object.values(m).sort((a,b)=>(a.tie?0:1)-(b.tie?0:1)||(a.rest?1:0)-(b.rest?1:0)||b.dur-a.dur);
}
function beats(d){
  if(near(d,.5))return '半拍';if(near(d,.25))return '四分之一拍';if(near(d,.75))return '四分之三拍';if(near(d,1/3))return '三分之一拍';
  const i=Math.floor(d+1e-6),f=d-i;return near(f,0)?i+' 拍':near(f,.5)?i+' 拍半':(+d.toFixed(2))+' 拍';
}
/* 簡譜：數字＋增時線／底線／附點＋高低音點。回傳 [svg, 寬度] */
function num(n,d,x){
  const dot=[1.5,.75,.375].some(k=>near(k,d)),dash=d>=2?Math.round(d)-1:0,ul=d>=1?0:d>=.49?1:near(d,1/3)?1:2;
  let s='';const cx=x+9;
  if(n.acc)s+='<text x="'+(cx-10)+'" y="28" font-size="14" font-weight="700" text-anchor="middle">'+(n.acc>0?'♯':'♭')+'</text>';
  s+='<text x="'+cx+'" y="34" font-size="25" font-weight="700" text-anchor="middle">'+(n.rest?'0':n.deg)+'</text>';
  for(let k=0;k<Math.abs(n.oct||0);k++)s+='<circle cx="'+cx+'" cy="'+(n.oct>0?10-k*5:(ul?46+ul*4:41)+k*5)+'" r="2"/>';
  for(let k=0;k<ul;k++)s+='<path d="M'+(cx-9)+' '+(39+k*4.5)+'h18" stroke-width="2.200"/>';
  if(dot)s+='<circle cx="'+(cx+12)+'" cy="28" r="2.200"/>';
  for(let k=0;k<dash;k++)s+='<path d="M'+(cx+13+k*17)+' 26h11" stroke-width="2.600"/>';
  return [s,18+(dot?6:0)+dash*17];
}
function sym(it){
  let x=it.n.acc?12:4,s='',w;const parts=it.parts||[it.dur],mid=[];
  parts.slice(0,2).forEach(d=>{[s,w]=(r=>[s+r[0],r[1]])(num(it.n,d,x));mid.push(x+9);x+=w+12;});
  if(it.tie)s+='<path d="M'+mid[0]+' 8Q'+(mid[0]+mid[1])/2+' -4 '+mid[1]+' 8" fill="none" stroke-width="2.200"/>';
  return '<svg viewBox="-2 -6 '+Math.max(86,x)+' 62" aria-hidden="true" fill="'+INK+'" stroke="'+INK+'" stroke-width="0" stroke-linecap="round" font-family="Noto Sans TC,sans-serif">'+s+'</svg>';
}
function say(it){return it.rest?'休息 '+beats(it.dur)+'，不吹':it.tie?'一口氣吹 '+beats(it.dur):'吹 '+beats(it.dur);}
const CSS='.nl{position:fixed;inset:0;z-index:60;background:rgba(24,16,8,.62);display:flex;align-items:flex-end;justify-content:center;padding:14px;box-sizing:border-box}'
 +'.nl-b{position:relative;width:min(480px,100%);max-height:100%;display:flex;flex-direction:column;box-sizing:border-box;background:#F9F0D6;color:#3A2A1A;border:3px solid #3A2A1A;border-radius:8px;outline:1.5px solid #C8963A;outline-offset:-8px;padding:20px 18px 18px}'
 +'.nl h2{margin:0;font-family:Iansui,"Noto Sans TC",sans-serif;font-weight:400;font-size:25px;line-height:1.3}.nl .s{margin:2px 0 10px;font-size:15px;color:#6E5337}'
 +'.nl ul{list-style:none;margin:0;padding:0;overflow:auto;display:flex;flex-direction:column;gap:8px;min-height:0}'
 +'.nl li button{width:100%;display:grid;grid-template-columns:92px 1fr;gap:4px 12px;align-items:center;text-align:left;font:inherit;color:inherit;background:#fffaf0;border:2px solid #BFA470;border-radius:8px;padding:8px 10px;cursor:pointer;min-height:76px}'
 +'.nl li button.on{border-color:#3A2A1A;background:#fff}.nl li svg{display:block;width:92px;height:58px}'
 +'.nl .t{display:flex;justify-content:space-between;gap:8px;font-size:17px;font-weight:700;line-height:1.35}.nl .t small{font-weight:500;font-size:13px;color:#6E5337;white-space:nowrap;padding-top:3px}'
 +'.nl .bar{position:relative;display:grid;height:24px;margin-top:6px;border:2px solid #6E5337;border-radius:6px;overflow:hidden;background:#EFE1BF}'
 +'.nl .bar i{position:absolute;left:0;top:0;bottom:0;background:#E8BC58}.nl .rest .bar i{background:repeating-linear-gradient(45deg,#D9C494 0 5px,#EFE1BF 5px 10px)}.nl .bar em{position:absolute;left:0;top:0;bottom:0;width:0;background:#2E5B46}'
 +'.nl .bar b{position:relative;font-size:13px;font-weight:700;text-align:center;line-height:20px;border-left:1.5px solid #6E5337;grid-row:1}.nl .bar b:first-of-type{border-left:0}.nl .bar b.go{color:#F6E7B4}.nl .bar b.off{opacity:.35}'
 +'.nl .g{flex:none;margin-top:14px;min-height:58px;font:inherit;font-family:Iansui,"Noto Sans TC",sans-serif;font-size:21px;color:#3A2A1A;border:3px solid #3A2A1A;border-radius:8px;background:#E8BC58;box-shadow:0 3px 0 rgba(58,42,26,.28);cursor:pointer}'
 +'.nl button:focus-visible{outline:3px solid #9C3B30;outline-offset:2px}';
let cur=null;
function close(){if(!cur)return;const c=cur;cur=null;c.stop();if(c.ctx)c.ctx.close().catch(()=>{});document.removeEventListener('keydown',c.key);c.el.remove();if(c.back)try{c.back.focus({preventScroll:true});}catch(e){}if(c.o.onClose)c.o.onClose();}
function open(o){
  close();
  if(!document.getElementById('nl-css')){const s=document.createElement('style');s.id='nl-css';s.textContent=CSS;document.head.appendChild(s);}
  const list=items(o.R),top=Math.max(4,...list.map(i=>Math.ceil(i.dur-1e-6))),el=document.createElement('div');el.className='nl';
  el.innerHTML='<div class="nl-b" role="dialog" aria-modal="true" aria-labelledby="nl-h"><h2 id="nl-h">看譜小教室</h2><p class="s">一格是一拍。點一下，聽聽有多長。</p><ul></ul><button type="button" class="g">知道了，來吹吧</button></div>';
  const c=cur={el,o,ctx:null,raf:0,osc:[],back:document.activeElement,stop(){cancelAnimationFrame(c.raf);c.osc.forEach(x=>{try{x.stop();}catch(e){}});c.osc=[];el.querySelectorAll('li button').forEach(b=>{b.classList.remove('on');b.querySelector('em').style.width=0;b.querySelectorAll('b').forEach(x=>x.classList.remove('go'));});}};
  const ul=el.querySelector('ul');
  list.forEach(it=>{
    const li=document.createElement('li'),b=document.createElement('button');b.type='button';if(it.rest)b.className='rest';b.dataset.k=it.key;
    b.innerHTML=sym(it)+'<div><div class="t"><span>'+say(it)+'</span><small>'+(it.tie?'弧線相連':'第 '+it.bar+' 小節')+'</small></div><div class="bar" style="grid-template-columns:repeat('+top+',1fr)"><i style="width:'+it.dur/top*100+'%"></i><em></em>'
      +Array.from({length:top},(_,k)=>'<b'+(k<it.dur-1e-6?'':' class="off"')+'>'+(k+1)+'</b>').join('')+'</div></div>';
    b.addEventListener('click',()=>play(c,it,b,top));li.appendChild(b);ul.appendChild(li);
  });
  el.querySelector('.g').addEventListener('click',()=>{close();if(o.onStart)o.onStart();});
  el.addEventListener('click',e=>{if(e.target===el)close();});
  c.key=e=>{if(e.key==='Escape')close();};document.addEventListener('keydown',c.key);
  document.body.appendChild(el);el.querySelector('.g').focus({preventScroll:true});
}
/* 先敲每一拍的節拍聲，音從第 1 拍開始，吹滿就停；長度條同步往右走 */
async function play(c,it,b,top){
  c.stop();b.classList.add('on');
  try{
    if(!c.ctx){if(g.OLM_ACC&&OLM_ACC.session)OLM_ACC.session('playback');c.ctx=new (g.AudioContext||g.webkitAudioContext)();}
    if(c.ctx.state!=='running')await c.ctx.resume();
  }catch(e){}
  if(cur!==c||!c.ctx||!b.classList.contains('on'))return;
  const x=c.ctx,bt=60/(typeof c.o.bpm==='function'?c.o.bpm():c.o.bpm||60),t0=x.currentTime+.12,N=Math.ceil(it.dur-1e-6);
  const tone=(hz,t,d,v,type)=>{const o=x.createOscillator(),k=x.createGain();o.type=type;o.frequency.value=hz;k.gain.setValueAtTime(0,t);k.gain.linearRampToValueAtTime(v,t+.015);k.gain.setValueAtTime(v,Math.max(t+.02,t+d-.05));k.gain.linearRampToValueAtTime(0,t+d);o.connect(k);k.connect(x.destination);o.start(t);o.stop(t+d+.02);c.osc.push(o);};
  for(let k=0;k<=N;k++)tone(k?880:1320,t0+k*bt,.05,.12,'square');
  if(!it.rest)tone(440*Math.pow(2,(it.n.midi+(c.o.off||0)-69)/12),t0,it.dur*bt,.28,'triangle');
  const em=b.querySelector('em'),cells=b.querySelectorAll('b');
  (function loop(){if(cur!==c||!b.classList.contains('on'))return;const p=Math.max(0,Math.min(it.dur,(x.currentTime-t0)/bt));em.style.width=p/top*100+'%';cells.forEach((q,k)=>q.classList.toggle('go',p>k+.45));
    if((x.currentTime-t0)/bt<it.dur+.5)c.raf=requestAnimationFrame(loop);else c.stop();})();
}
g.OLM_LESSON={items,beats,say,open,close,get on(){return !!cur;}};
})(typeof window!=='undefined'?window:globalThis);
