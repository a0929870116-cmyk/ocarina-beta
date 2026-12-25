/* 開放版首頁（12/24）：index.html?player=1 就是這一頁；舊的首頁留在 &home=1。
   使用者要「用原本的介面」：版面、按鈕、底部導覽全部沿用學生版的練習頁，只把「本週任務」那張卡的內容換掉；不加新的樣式。
   使用者 12/24 定：每日練習不超過 3 個＝基本訓練（運指、運舌、長音，一天一種）、歌曲吹奏、樂理小知識（一個概念）。
   三顆星是真的：正式吹完一遍、答過小知識就亮，隔天重來。內容與規則都在 drills.js 的 daily()。小知識＝一句話＋答一題（12/24 使用者選 1B）；沒練的日子不扣、不顯示連續天數（3A）。 */
(function(){
'use strict';
if(!PLAYER)return;
const D=OLM_DRILLS;const B=OLM_OCA.B;OLM_OCA.noAdv();document.documentElement.dataset.theme='light';   /* 練習頁、選歌頁只有淺色，深色模式的手機也統一 */

/* 凱爾特編織星：一筆畫五角星，線條一上一下交織；練完一項亮一顆 */
function star(on,draw){   /* draw＝剛練完：線自己繞一圈編起來 */
  const P=k=>{const a=(-90+72*k)*Math.PI/180;return [32+Math.cos(a)*26,34+Math.sin(a)*26];},seg=(k,s,e)=>{const p=P(k),q=P(k+2),f=t=>(p[0]+(q[0]-p[0])*t).toFixed(1)+' '+(p[1]+(q[1]-p[1])*t).toFixed(1);return 'M'+f(s)+'L'+f(e);};
  const ink=on?'#3A2A1A':'#A98F68',fill=on?'#E8B23E':'#F3E7C8',ln=(d,c,w,cap)=>'<path d="'+d+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="'+cap+'" stroke-linejoin="round" fill="none"/>';
  let all='M'+[0,2,4,1,3].map(k=>P(k).map(v=>v.toFixed(1)).join(' ')).join('L')+'Z',h='';
  if(on)h+='<path d="'+all+'" fill="#FFE9A6"/>';
  h+=(ln(all,ink,9,'round')+ln(all,fill,5,'round')).replace(/<path /g,draw?'<path class="sdraw" pathLength="1" ':'<path ');if(draw)h+='<g class="sknot">';
  for(let k=0;k<5;k++)h+=ln(seg(k,.29,.47),ink,9,'butt')+ln(seg(k,.27,.49),fill,5,'butt');
  if(draw)h+='</g>';
  return '<svg viewBox="0 0 64 64" width="60" height="60" aria-hidden="true"'+(draw?' class="slit"':'')+(on?' style="filter:drop-shadow(0 0 6px #F2C14E)"':'')+'>'+h+'</svg>';
}
const stars=document.createElement('div');stars.id='day-stars';stars.setAttribute('role','img');stars.style.cssText='display:flex;justify-content:center;gap:18px;margin:10px 0 2px';$('wk-n').before(stars);$('wk-n').style.fontSize='26px';
const road=document.createElement('button');road.type='button';road.id='road-go';road.style.cssText='display:block;width:100%;min-height:48px;border:0;background:none;color:inherit;font:inherit;line-height:1.45;padding:0;cursor:pointer';$('wk-k').hidden=true;$('wk-k').after(road);
$('wk-h').textContent='每日任務';
document.querySelectorAll('#v-practice .wk-tip,#wk-day').forEach(e=>{e.style.display='none';});
$('dy-h').closest('section').style.display='none';   /* 動態樂譜是教室的影片，開放版不放 */
/* 每日練習頁只留三項（使用者 12/24：「按鍵超過3個」）。選歌、學習羅盤在底部分頁；星空試煉、3D 島、飛行船、商店在星空地圖頁 */
const pv=$('v-practice');pv.append($('game-box'));$('game-open').closest('section').style.display='none';$('free-go').style.display='none';
const css=document.createElement('style');css.textContent='#day-go{display:flex;align-items:center;gap:12px;width:100%;min-height:68px;margin:0 0 16px;padding:8px 16px;border:3px solid var(--ink);border-radius:8px;background:var(--green);color:var(--green-fg);font:inherit;text-align:left;cursor:pointer;box-shadow:inset 0 0 0 3px var(--green),inset 0 0 0 4.5px var(--gold),0 4px 0 var(--shadow)}#day-go .s3{display:flex;gap:2px;flex:none}#day-go .s3 svg{width:32px;height:32px}#day-go .t{flex:1;min-width:0}#day-go b{display:block;font-size:19px;line-height:1.3}#day-go small{display:block;font-size:15px}#day-go i{font-style:normal;font-size:26px}.jp{font-size:28px;font-weight:700;text-align:center}.jp span{display:inline-block;position:relative;padding:6px 1px 4px}.jp .hi::before{content:"";position:absolute;top:2px;left:50%;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:currentColor}.jp .un{border-bottom:2px solid currentColor;padding-bottom:0}'
  +'#wk-tasks .wk-item.nx{background:var(--green);color:var(--green-fg);border-color:var(--ink)}#wk-tasks .wk-item.nx .sub,#wk-tasks .wk-item.nx .pg{color:inherit}.sdraw{stroke-dasharray:1;animation:sdraw .8s ease-in-out both}.sknot{animation:sin .3s .7s both}.slit{animation:spop .5s .75s ease-out}@keyframes sdraw{from{stroke-dashoffset:1}to{stroke-dashoffset:0}}@keyframes sin{from{opacity:0}}@keyframes spop{40%{transform:scale(1.22)}}@media (prefers-reduced-motion:reduce){.sdraw,.sknot,.slit{animation:none}}.cell .nm,.quick button small,.pl-who small,header small{font-size:13px!important}#road-go{text-wrap:balance}#wk-tasks .nm{font-family:var(--font-body);font-weight:700}#wk-tasks .r1{align-items:center}#wk-tasks .pg{font-size:16px}#wk-tasks .nm{display:flex;align-items:center;gap:8px}#wk-tasks .nm svg{width:26px;height:26px;flex:none}#more-play{display:grid;grid-template-columns:1fr 1fr;gap:10px}#more-play button{padding:0;border:2.5px solid var(--ink);border-radius:8px;background:var(--vellum);overflow:hidden;font-weight:700;font-size:18px;line-height:46px;color:inherit;box-shadow:0 3px 0 var(--shadow);cursor:pointer}#more-play button:active{transform:translateY(2px)}#more-play img{display:block;width:100%;aspect-ratio:27/16;object-fit:cover;border-bottom:2.5px solid var(--ink)}#elf{display:none!important}#nav-in button[hidden]{display:none}';css.textContent+='.cell.cur::before{content:"";position:absolute;inset:2%;border-radius:50%;-webkit-backdrop-filter:grayscale(var(--dim,1)) brightness(calc(1 - .45*var(--dim,1)));backdrop-filter:grayscale(var(--dim,1)) brightness(calc(1 - .45*var(--dim,1)));-webkit-mask-image:radial-gradient(closest-side,#000 72%,transparent);mask-image:radial-gradient(closest-side,#000 72%,transparent)}';document.head.append(css);

/* 三顆星全亮＝島亮起一點（12/24 使用者選 2A）。和星星罐是同一個進度：每天多給 BONUS 顆，罐子滿 40 就能點亮；地圖上下一座島的顏色跟著變亮 */
const BONUS=2,isle=document.createElement('div');isle.id='day-isle';isle.hidden=true;isle.style.textAlign='center';isle.innerHTML='<div style="width:118px;height:118px;margin:6px auto 8px;border:3px solid var(--gold);border-radius:50%;overflow:hidden"><div class="ph-isle" id="day-pic" aria-hidden="true"></div></div><p style="margin:2px 0 8px;font-size:17px"></p><button type="button" style="border:0;background:none;color:inherit;font:inherit;font-weight:700;text-decoration:underline;text-underline-offset:4px;min-height:44px;padding:0 14px;cursor:pointer">去看看島</button>';isle.lastChild.onclick=()=>window.go('map');$('wk-n').after(isle);
$('wk-jar-t').closest('.meter').style.display='none';   /* 星星罐在地圖頁看就好 */
function glow(){const d=D.load();if(d.n.glow)return;OLMSave.patch('olm_day_v1',o=>{o.d=d.d;o.n=Object.assign({},d.n,{glow:1});});OLMSave.patch(OLMSave.K.TEST,o=>{o.jar=(o.jar|0)+BONUS;});syncJar();}
/* 三顆全亮：看得到下一座島從剛才的亮度，慢慢亮起一點 */
const CALM=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
function pic(up){
  const c=[...document.querySelectorAll('#cells .cell')],i=c.findIndex(x=>x.classList.contains('cur')),e=$('day-pic');if(i<0){e.parentNode.style.display='none';return;}
  const j=Math.min(NEED,OLMSave.read(OLMSave.K.TEST).jar|0),W=112,k=W*3/900,f=n=>'grayscale('+(1-n/NEED).toFixed(2)+') brightness('+(.9+.15*n/NEED).toFixed(2)+')';
  e.style.cssText='width:'+W+'px;height:'+W+'px;aspect-ratio:auto;background-size:'+W*3+'px auto;background-position:'+(-W*(i%3))+'px '+(-(22+354*Math.floor(i/3))*k)+'px;filter:'+f(j);
  if(up&&!CALM&&e.animate)e.animate([{filter:f(Math.max(0,j-8)),transform:'scale(.94)'},{filter:'grayscale(0) brightness(1.35)',transform:'scale(1.05)',offset:.55},{filter:f(j),transform:'none'}],{duration:1500,delay:900,easing:'ease-in-out',fill:'backwards'});
}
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
/* 小知識：跳出視窗。點選項＝播聲音並選起來，再按「就選這個」；沒有聲音的題目，點了就作答 */
const PLAYI='<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" style="flex:none;width:22px;height:22px;margin:0"><path d="M7 4.500v15l12-7.500z" fill="#C8963A" stroke="#3A2A1A" stroke-width="1.800" stroke-linejoin="round"/></svg>';
function tipOpen(){
  const t=D.tip(),done0=D.daily()[2].done;
  OLM_OCA.sheet(t.t,(b,close)=>{
    const P=x=>{const p=document.createElement('p');p.textContent=x;b.append(p);return p;},snd=t.a.some(a=>a.p);let sel=-1,over=false;
    if(t.s)b.append(jp(t.s));P(t.d);P(t.q).style.fontWeight='700';
    if(t.play){const p=OLM_OCA.btn('聽題目',()=>sound(t.play));p.style.marginBottom='12px';b.append(p);}
    const g=document.createElement('div');g.className='oc-g k2';b.append(g);
    const msg=P('');msg.id='tip-msg';msg.setAttribute('role','status');msg.style.cssText='font-weight:700;min-height:1.5em';
    const ok=OLM_OCA.btn('就選這個',()=>{if(over){close();return;}if(sel>=0)answer(sel);},'go');ok.id='tip-ok';ok.disabled=true;ok.hidden=!snd;b.append(ok);
    const L=t.a.map((a,i)=>{const x=OLM_OCA.btn('',()=>{if(a.p)sound(a.p,a);if(over)return;sel=i;L.forEach((y,k)=>y.setAttribute('aria-pressed',String(k===i)));if(snd)ok.disabled=false;else answer(i);});if(a.p){x.innerHTML=PLAYI+'<span></span>';x.lastChild.textContent=a.t;x.setAttribute('aria-label','聽'+a.t);x.style.cssText='display:flex;align-items:center;justify-content:center;gap:8px';}else x.textContent=a.t;x.dataset.a=i;g.append(x);return x;});
    function answer(i){
      const r=D.answerTip(i);if(!done0&&window.Sfx)(r.right?Sfx.ok:Sfx.bad)();
      if(r.again){msg.textContent=snd?'差一點，點 ▶ 再聽，再選一次。':'差一點，再選一次。';sel=-1;ok.disabled=true;L.forEach(y=>y.setAttribute('aria-pressed','false'));return;}
      over=true;msg.textContent=r.right?'答對了！':'答案是「'+t.a[r.ok].t+'」，記住就好。';ok.hidden=ok.disabled=false;ok.textContent='完成';draw();
    }
  },hush);
}
/* 第一次：在同一頁先選陶笛，再選從哪裡開始 */
function level(then){OLM_OCA.sheet('想從哪裡開始？',(b,close)=>{const g=document.createElement('div');g.className='oc-g';[[1,'剛開始學','從 1 到 5 練起'],[2,'會吹幾首歌','從 1 吹到高音 1'],[3,'常常在吹','加練 ♯4 和 ♭7']].forEach(v=>{const x=OLM_OCA.btn(v[1]+'<br><span style="font-weight:500;font-size:15px">'+v[2]+'</span>',()=>{D.setStage(v[0]);close();draw();then();});x.dataset.st=v[0];g.append(x);});b.append(g);const p=document.createElement('p');p.textContent='不用怕選錯，之後在學習羅盤可以改。';p.style.cssText='margin:12px 0 0;font-size:15px';b.append(p);});}
function open(x){
  if(x.tip){tipOpen();return;}
  if(!OLM_OCA.hole){stopBlow();OLM_OCA.pick(()=>{if(D.load().st)start(x.key);else level(()=>start(x.key));});return;}
  if(!D.load().st){level(()=>start(x.key));return;}
  start(x.key);
}
function start(key){
  const x=D.daily().find(x=>x.key===key);
  if(x.kind==='coach'){leave('today.html?coach='+x.coach);return;}   /* 進階：腹振音、雙吐、三吐的陪練 */
  stopBlow();try{sessionStorage.setItem('olm_why',JSON.stringify({id:x.id,t:x.why||''}));}catch(e){}   /* 練習頁上方會寫 */
  location.href='song-practice.html?song='+x.id+'&free=1&day='+x.kind+'&b='+B;
}
/* 底部分頁：練習、歌曲、學習羅盤、星空地圖。商店、飛行船沒有拿掉，移到星空地圖頁下面 */
const nav=$('nav-in'),nb=k=>nav.querySelector('[data-go="'+k+'"]'),leave=u=>{stopBlow();location.href=u+(u.includes('?')?'&':'?')+'b='+B;};
const tab=(id,t,ic,f)=>{const b=document.createElement('button');b.type='button';b.id=id;b.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+ic+'</svg>'+t;b.onclick=f;return b;};
nb('shop').hidden=nb('ship').hidden=true;nb('map').lastChild.textContent='星空地圖';nb('practice').querySelector('svg').outerHTML='<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+OLM_OCA.ICON+'</svg>';nav.style.gridTemplateColumns='repeat(4,minmax(0,1fr))';
nb('practice').lastChild.textContent='每日任務';nav.prepend(nb('map'),nb('practice'),tab('nav-song','歌曲','<path d="M12 25V8l14-3v17"/><path d="M12 12l14-3" stroke="#C8963A"/><ellipse cx="8.500" cy="25" rx="3.800" ry="3"/><ellipse cx="22.500" cy="22" rx="3.800" ry="3"/>',()=>leave('pick-song.html')),
  tab('nav-road','學習羅盤',OLM_OCA.CMP,()=>leave('today.html?map=1')));
/* 星空地圖最上面：今天完成幾項，一按就進每日任務（12/25 使用者：一打開先看到星空地圖） */
const dg=document.createElement('button');dg.type='button';dg.id='day-go';dg.innerHTML='<span class="s3" aria-hidden="true"></span><span class="t"><b>每日任務</b><small></small></span><i aria-hidden="true">›</i>';dg.onclick=()=>window.go('practice');$('v-map').querySelector('section').before(dg);
const mp=document.createElement('section');mp.className='page card';mp.innerHTML='<div class="sec-head" style="margin:0"><h2>到處走走</h2><span class="rule"></span><svg class="tri" aria-hidden="true"><use href="#i-tri"/></svg></div><div id="more-play"></div>';$('v-map').append(mp);
[['飛行船','assets/player/ship.webp',()=>window.go('ship')],['3D 島','isle3d/cover1.jpg',()=>{stopBlow();isle3dEnter(1);}],['星空試煉','assets/player/sky.webp',()=>{window.go('practice');$('game-open').click();}],['商店','assets/player/shop.webp',()=>window.go('shop')]].forEach(v=>{const b=document.createElement('button');b.type='button';b.innerHTML='<img src="'+v[1]+'" alt="" loading="lazy">'+v[0];b.onclick=v[2];$('more-play').append(b);});
const _s=window.show;window.show=function(v){_s.apply(this,arguments);if(v==='ship'||v==='shop')nb('map').setAttribute('aria-current','page');};

/* 哪幾顆是「剛剛」亮的：和這個分頁上次看到的比，只演一次 */
let FR=[],frT=0;
function fresh(L){
  const now={d:D.load().d,k:L.filter(x=>x.done).map(x=>x.key)};let old=null;try{old=JSON.parse(sessionStorage.getItem('olm_lit')||'null');sessionStorage.setItem('olm_lit',JSON.stringify(now));}catch(e){}
  const f=old&&old.d===now.d?now.k.filter(k=>!old.k.includes(k)):[];
  if(f.length){FR=f;frT=Date.now();}
  return Date.now()-frT<1500?FR:[];   /* 一打開會連畫兩次，第二次也要照演 */
}
/* 每日任務上方的一行小字：今天約幾分鐘、這星期練了幾天（星期一起算）。只算有練的日子，不提連續、不提醒沒練 */
const mins=()=>D.load().len===15?15:5,wk0=()=>{const d=new Date();d.setHours(12,0,0,0);return Math.round(d/864e5)-(d.getDay()+6)%7;},today=()=>{const d=new Date();d.setHours(12,0,0,0);return Math.round(d/864e5);};
function week(L){
  const t=today();let w=(OLMSave.read('olm_p2_v1').wd||[]).filter(x=>x>=wk0());
  if(L.some(x=>x.done)&&!w.includes(t)){w=w.concat(t);OLMSave.patch('olm_p2_v1',o=>{o.wd=w;});}
  return w.length;
}
const wkl=document.createElement('p');wkl.id='day-wk';wkl.style.cssText='margin:8px 0 0;font-size:15px;color:var(--ink-2);text-align:center';stars.after(wkl);
function draw(){
  const L=D.daily(),wn=week(L);wkl.textContent=(L.every(x=>x.done)?'':'今天約 '+mins()+' 分鐘')+(wn?(L.every(x=>x.done)?'':'・')+'這星期練了 '+wn+' 天':'');if(L.every(x=>x.done))glow();
  const F=fresh(L);
  dg.querySelector('.s3').innerHTML=L.map(x=>star(x.done)).join('');dg.querySelector('small').textContent=L.every(x=>x.done)?'今天完成了':'今天完成 '+L.filter(x=>x.done).length+'／3 項';
  const st=D.load().st||1,c=L.filter(x=>x.done).length,nx=L.find(x=>!x.done);
  const me=D.site(st),up=D.prog(st).done&&D.after(st);road.innerHTML='<b></b><br><span></span>';road.firstChild.textContent=up?'第 '+me+' 站過關了！':'第 '+me+' 站，共 '+D.ROAD.length+' 站：'+D.ROAD[me-1].name;road.lastChild.textContent=up?'前往下一站：'+D.STAGES[up-1].name+' ›':'目標：'+D.ROAD[me-1].can+' ›';road.onclick=()=>{if(up){D.setStage(up);draw();}else{stopBlow();leave('today.html?map=1');}};$('wk-k').closest('.live').style.display='';stars.innerHTML=L.map((x,i)=>star(i<c,i<c&&i>=c-F.length)).join('');stars.setAttribute('aria-label','今天亮了 '+c+' 顆星，共 3 顆');$('wk-n').hidden=c<L.length;$('wk-n').textContent='完成今日任務';isle.hidden=c<L.length;if(!isle.hidden){const I=ISLES.find(x=>x.n===NEXT),j=Math.min(NEED,OLMSave.read(OLMSave.K.TEST).jar|0);isle.querySelector('p').textContent=!I?'十二座島都亮了':j>=NEED?I.name+'可以點亮了！':I.name+'又亮了一點（'+j+' / '+NEED+'）';pic(F.length>0);}
  const ul=$('wk-tasks');ul.innerHTML='';ul.setAttribute('aria-label','今天的三項練習');
  L.forEach(x=>{const li=document.createElement('li'),b=document.createElement('button');b.type='button';b.className='wk-item'+(x.done?' done':x===nx?' nx':'');
    b.innerHTML='<span class="r1"><span class="nm"></span><span class="pg"></span></span><span class="sub"></span>';
    const nm=b.querySelector('.nm');nm.innerHTML=star(x.done,F.includes(x.key));nm.append(x.name+(x.done?'（完成）':''));b.querySelector('.pg').textContent=x.done?'':x.need>1&&x.n?'吹 '+x.n+' / '+x.need+' 遍':x===nx?'開始 ›':'';
    const s=b.querySelector('.sub');s.textContent=x.sub.replace('：第',' 第');s.style.fontSize='15px';if(x===nx)b.setAttribute('aria-current','step');
    b.onclick=()=>open(x);li.append(b);ul.append(li);});
}
const _r=window.renderProgress;window.renderProgress=function(){_r.apply(this,arguments);draw();light();};
/* 精靈帶路（12/25 使用者：「開放頁點進去也要有精靈的使用導覽」）：第一次打開自動出現一次，可略過；之後按標題旁的燈泡重看 */
const lamp=OLM_OCA.how(document.createElement('button'));lamp.type='button';lamp.id='tour-go';$('map-h').parentNode.querySelector('.tri').replaceWith(lamp);
const lamp2=OLM_OCA.how(document.createElement('button'));lamp2.type='button';lamp2.id='tour-go2';$('wk-h').parentNode.querySelector('.tri').replaceWith(lamp2);
function tour(){
  try{sessionStorage.setItem('olm_htour','1');}catch(e){}OLMSave.patch('olm_elf_v1',o=>{o.tips=o.tips||{};o.tips.open=1;});
  if($('v-map').hidden)window.go('map');
  OLMTour.walk([
    {el:()=>document.querySelector('#v-map .atlas'),t:'嗨！這是星空地圖，\n練習會點亮每一座島。'},
    {el:()=>$('day-go'),t:'每天三項，從這裡開始。\n練完一項亮一顆星。'},
    {el:()=>$('nav-road'),fixed:1,t:'學習羅盤看得到進度，\n也能測測你的程度。'},
    {el:()=>lamp,t:'忘記怎麼用，\n點燈泡再看一次。'}]);
}
lamp.onclick=lamp2.onclick=tour;
const _go=window.show;window.show=function(v){_go.apply(this,arguments);if(v==='map')first();};
function first(){let s=1;try{s=sessionStorage.getItem('olm_htour');}catch(e){}const t=OLMSave.read('olm_elf_v1').tips;if(!s&&!(t&&t.open)&&!$('v-map').hidden)setTimeout(()=>{if(!$('v-map').hidden)tour();},400);}
draw();light();first();window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
})();
