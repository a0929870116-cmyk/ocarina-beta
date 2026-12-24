/* 開放版首頁（12/24）：index.html?player=1 就是這一頁；舊的首頁留在 &home=1。
   使用者要「用原本的介面」：版面、按鈕、底部導覽全部沿用學生版的練習頁，只把「本週任務」那張卡的內容換掉；不加新的樣式。
   使用者 12/24 定：每日練習不超過 3 個＝基本訓練（運指、運舌、長音，一天一種）、歌曲吹奏、樂理小知識（一個概念）。
   三顆星是真的：正式吹完一遍、答過小知識就亮，隔天重來。內容與規則都在 drills.js 的 daily()。小知識＝一句話＋答一題（12/24 使用者選 1B）；沒練的日子不扣、不顯示連續天數（3A）。 */
(function(){
'use strict';
if(!PLAYER)return;
const D=OLM_DRILLS;let show=false,said=null;
/* 凱爾特編織星：一筆畫五角星，線條一上一下交織；練完一項亮一顆 */
function star(on){
  const P=k=>{const a=(-90+72*k)*Math.PI/180;return [32+Math.cos(a)*26,34+Math.sin(a)*26];},seg=(k,s,e)=>{const p=P(k),q=P(k+2),f=t=>(p[0]+(q[0]-p[0])*t).toFixed(1)+' '+(p[1]+(q[1]-p[1])*t).toFixed(1);return 'M'+f(s)+'L'+f(e);};
  const ink=on?'#3A2A1A':'#A98F68',fill=on?'#E8B23E':'#F3E7C8',ln=(d,c,w,cap)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="'+cap+'" stroke-linejoin="round" fill="none"/>';
  let all='M'+[0,2,4,1,3].map(k=>P(k).map(v=>v.toFixed(1)).join(' ')).join('L')+'Z',h='';
  if(on)h+='<path d="'+all+'" fill="#FFE9A6"/>';
  h+=ln(all,ink,9,'round')+ln(all,fill,5,'round');
  for(let k=0;k<5;k++)h+=ln(seg(k,.29,.47),ink,9,'butt')+ln(seg(k,.27,.49),fill,5,'butt');
  return '<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"'+(on?' style="filter:drop-shadow(0 0 6px #F2C14E)"':'')+'>'+h+'</svg>';
}
const stars=document.createElement('div');stars.id='day-stars';stars.setAttribute('role','img');stars.style.cssText='display:flex;justify-content:center;gap:18px;margin:10px 0 2px';$('wk-n').before(stars);$('wk-n').style.fontSize='26px';
const road=document.createElement('button');road.type='button';road.id='road-go';road.style.cssText='display:block;width:100%;min-height:48px;border:0;background:none;color:inherit;font:inherit;line-height:1.45;padding:0;cursor:pointer';$('wk-k').hidden=true;$('wk-k').after(road);
$('wk-h').textContent='每日練習';
document.querySelectorAll('#v-practice .wk-tip,#wk-day').forEach(e=>{e.style.display='none';});
$('dy-h').closest('section').style.display='none';   /* 動態樂譜是教室的影片，開放版不放 */
const is3=document.createElement('button');is3.type='button';is3.className='btn alt';is3.id='isle3-go';is3.textContent='走進 3D 島';is3.onclick=()=>{stopBlow();isle3dEnter(1);};$('game-open').after(is3);
const go=document.createElement('button');go.type='button';go.className='btn';go.id='goal-go';go.innerHTML='<svg><use href="#n-ocarina"/></svg><span></span>';go.onclick=()=>{if(!OLM_OCA.hole||!D.load().st){stopBlow();location.href='today.html';return;}const x=D.daily().find(x=>!x.done);if(x)open(x);else $('free-go').click();};
$('wk-k').closest('.live').after(go);   /* 放在清單上面：手機畫面短也看得到 */
const css=document.createElement('style');css.textContent='#tip-box{padding:4px 14px 14px;font-size:17px;line-height:1.5}#tip-box p{margin:0 0 10px}#tip-box .row{display:grid;grid-template-columns:1fr 1fr;gap:8px}#tip-box .btn{min-height:48px;font-size:17px;padding:6px 8px;margin:0 0 8px;width:100%}#tip-box .jp{font-size:26px;font-weight:700;text-align:center}#tip-box .jp span{display:inline-block;position:relative;padding:6px 1px 4px}#tip-box .jp .hi::before{content:"";position:absolute;top:2px;left:50%;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:currentColor}#tip-box .jp .un{border-bottom:2px solid currentColor;padding-bottom:0}';css.textContent+='.cell.cur::before{content:"";position:absolute;inset:2%;border-radius:50%;-webkit-backdrop-filter:grayscale(var(--dim,1)) brightness(calc(1 - .45*var(--dim,1)));backdrop-filter:grayscale(var(--dim,1)) brightness(calc(1 - .45*var(--dim,1)));-webkit-mask-image:radial-gradient(closest-side,#000 72%,transparent);mask-image:radial-gradient(closest-side,#000 72%,transparent)}';document.head.append(css);

/* 三顆星全亮＝島亮起一點（12/24 使用者選 2A）。和星星罐是同一個進度：每天多給 BONUS 顆，罐子滿 40 就能點亮；地圖上下一座島的顏色跟著變亮 */
const BONUS=2,isle=document.createElement('div');isle.id='day-isle';isle.hidden=true;isle.style.textAlign='center';isle.innerHTML='<p style="margin:2px 0 8px;font-size:17px"></p><button type="button" class="btn alt" style="min-height:48px;margin:0 auto;width:auto;padding:0 28px">去看看島</button>';isle.lastChild.onclick=()=>window.go('map');$('wk-n').after(isle);
$('wk-jar-t').closest('.meter').style.display='none';   /* 星星罐在地圖頁看就好 */
function glow(){const d=D.load();if(d.n.glow)return;OLMSave.patch('olm_day_v1',o=>{o.d=d.d;o.n=Object.assign({},d.n,{glow:1});});OLMSave.patch(OLMSave.K.TEST,o=>{o.jar=(o.jar|0)+BONUS;});syncJar();}
function light(){const c=document.querySelector('.cell.cur'),j=Math.min(NEED,OLMSave.read(OLMSave.K.TEST).jar|0);if(c)c.style.setProperty('--dim',(1-j/NEED).toFixed(2));}

/* 小知識的聲音：輕柔的笛音，照歌曲的記譜（音:拍）播；一次只播一段 */
const PC={1:0,2:2,3:4,4:5,5:7,6:9,7:11};let ac=null,out=null;
function hush(){if(out){try{out.disconnect();}catch(e){}out=null;}}
function sound(p,o){
  try{if(navigator.audioSession)navigator.audioSession.type='playback';}catch(e){}   /* iPhone 靜音開關 */
  ac=ac||new (window.AudioContext||window.webkitAudioContext)();if(ac.state==='suspended')ac.resume();
  hush();out=ac.createGain();out.gain.value=.3;out.connect(ac.destination);
  let t=ac.currentTime+.06;const beat=60/(o&&o.b||90);
  p.trim().split(/\s+/).forEach(x=>{const m=/^([#b]?)([0-7])('?)(,?):([\d.]+)$/.exec(x);if(!m)return;const d=m[5]*beat;
    if(m[2]!=='0'){const k=72+PC[m[2]]+(m[1]==='#'?1:m[1]==='b'?-1:0)+(m[3]?12:0)-(m[4]?12:0),f=440*Math.pow(2,(k-69+((o&&o.c)||0)/100)/12),g=ac.createGain();
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(1,t+.03);g.gain.setValueAtTime(1,t+Math.max(.04,d-.09));g.gain.linearRampToValueAtTime(0,t+d-.03);g.connect(out);
      [[1,1],[2,.12]].forEach(v=>{const w=ac.createOscillator(),h=ac.createGain();w.frequency.value=f*v[0];h.gain.value=v[1];w.connect(h);h.connect(g);w.start(t);w.stop(t+d);});}
    t+=d;});
}
/* 簡譜：上面的點、底線自己畫，不靠組合字 */
function jp(s){const p=document.createElement('p');p.className='jp';for(const c of s){const l=p.lastChild;if(c==='\u0307'&&l)l.classList.add('hi');else if(c==='\u0332'&&l)l.classList.add('un');else{const e=document.createElement('span');e.textContent=c===' '?'\u00a0':c;p.append(e);}}return p;}
function tipBox(x){
  const t=x.tip,d=document.createElement('div');d.id='tip-box';
  const P=s=>{const p=document.createElement('p');p.textContent=s;d.append(p);return p;},B=(s,f,to)=>{const b=document.createElement('button');b.type='button';b.className='btn alt';b.textContent=s;b.onclick=f;(to||d).append(b);return b;};
  if(t.s)d.append(jp(t.s));P(t.d);P(t.q).style.fontWeight='700';
  if(t.play)B('先聽一次',()=>sound(t.play));
  const hear=document.createElement('div'),pick=document.createElement('div');hear.className=pick.className='row';
  if(t.a.some(a=>a.p)){t.a.forEach(a=>B('聽'+a.t,()=>sound(a.p,a),hear));d.append(hear);}
  if(said)P(said).setAttribute('role','status');
  if(!x.done||!said){P('選一個答案').style.margin='4px 0 6px';t.a.forEach((a,i)=>B(a.t,()=>{const r=D.answerTip(i);hush();if(!x.done&&window.Sfx)(r.right?Sfx.ok:Sfx.bad)();said=r.right?'答對了！':r.again?'差一點，再聽一次，再選一次。':'答案是「'+t.a[r.ok].t+'」，記住就好。';draw();},pick));d.append(pick);}
  return d;
}
function open(x){
  if(x.tip){show=!show;if(!show){hush();said=null;}draw();if(show)$('tip-box').scrollIntoView({block:'center',behavior:'smooth'});return;}
  stopBlow();try{sessionStorage.setItem('olm_why',JSON.stringify({id:x.id,t:x.note?x.note.d:x.name+'：'+D.STAGES[(D.load().st||1)-1].goal}));}catch(e){}   /* 練習頁上方會寫 */
  location.href='song-practice.html?song='+x.id+'&free=1&day='+x.kind;
}
function draw(){
  const L=D.daily();if(L.every(x=>x.done))glow();
  const st=D.load().st||1,c=L.filter(x=>x.done).length,nx=L.find(x=>!x.done);
  const me=D.site(st),up=D.prog(st).done&&D.after(st);road.innerHTML='<b></b><br><span></span>';road.firstChild.textContent=up?'第 '+me+' 站過關了！':'第 '+me+' 站，共 '+D.ROAD.length+' 站：'+D.ROAD[me-1].name;road.lastChild.textContent=up?'前往下一站：'+D.STAGES[up-1].name+' ›':'目標：'+D.ROAD[me-1].can+' ›';road.onclick=()=>{if(up){D.setStage(up);draw();}else{stopBlow();location.href='today.html?map=1';}};$('wk-k').closest('.live').style.display='';stars.innerHTML=L.map((x,i)=>star(i<c)).join('');stars.setAttribute('aria-label','今天亮了 '+c+' 顆星，共 3 顆');$('wk-n').hidden=c<L.length;$('wk-n').textContent='完成今日任務';isle.hidden=c<L.length;if(!isle.hidden){const I=ISLES.find(x=>x.n===NEXT),j=Math.min(NEED,OLMSave.read(OLMSave.K.TEST).jar|0);isle.firstChild.textContent=!I?'十二座島都亮了':j>=NEED?I.name+'可以點亮了！':I.name+'又亮了一點（'+j+' / '+NEED+'）';}
  go.style.display=nx?'':'none';   /* 三顆都亮了：下面就有「自己選歌吹」，不重複放 */
  if(nx)go.lastChild.textContent=!OLM_OCA.hole||!D.load().st?'先選你的陶笛':nx.tip?'看今天的小知識':c||nx.n?'繼續今天的練習':'開始今天的練習';
  const ul=$('wk-tasks');ul.innerHTML='';ul.setAttribute('aria-label','今天的三項練習');
  L.forEach(x=>{const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.className='wk-item'+(x.done?' done':'');
    b.innerHTML='<span class="r1"><span class="nm"></span><span class="pg"></span></span><span class="sub"></span>';
    b.querySelector('.nm').textContent=(x.done?'☑ ':'☐ ')+x.name;b.querySelector('.pg').textContent=x.done?'':x.need>1?'吹 '+x.n+' / '+x.need+' 遍':'';
    const s=b.querySelector('.sub');s.textContent=x.sub;s.style.fontSize='15px';if(x.tip)b.setAttribute('aria-expanded',String(show));
    b.onclick=()=>open(x);li.append(b);if(x.tip&&show)li.append(tipBox(x));ul.append(li);});
}
const _r=window.renderProgress;window.renderProgress=function(){_r.apply(this,arguments);draw();light();};
draw();light();window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
})();
