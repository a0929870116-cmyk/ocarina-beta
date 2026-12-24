/* player-home.js：玩家入口的首頁（只在 index.html?player=1 進來時出現，由 game-test.html 載入）
   第一次打開的人只要看懂一件事：按大按鈕開始吹。由上到下：下一座島（目標）→ 每日練習（主要按鈕）→ 自己選歌 → 學習地圖的位置 → 3D 島、星空試煉。
   沿用 game-test.html 的全域：$、go、stopBlow、JAR、NEED、NEXT、B2、OPEN、FIX、ISLES。畫在練習分頁（#v-practice），學生版不執行。 */
(function(){
'use strict';
if(!PLAYER)return;
const D=OLM_DRILLS,O=OLM_OCA,K=OLM_KNOT,v=$('v-practice');
const css=document.createElement('style');
css.textContent=`
.ph-goal{display:grid;grid-template-columns:104px 1fr;gap:14px;align-items:center}
.ph-isle{aspect-ratio:auto!important;width:104px!important;height:112px;border:3px solid var(--ink);border-radius:8px;box-shadow:inset 0 0 0 2px var(--gold);background-size:312px 552px!important;overflow:hidden}
.ph-goal h2{font-size:23px}.ph-goal .meter{margin-top:8px}.ph-goal p{font-size:15px;color:var(--ink-2)}
.ph-main,.ph-sub{width:100%;display:flex;align-items:center;gap:12px;text-align:left;border:3px solid var(--ink);border-radius:8px;cursor:pointer;color:#3A2A1A;touch-action:manipulation}
.ph-main{min-height:84px;padding:10px 16px;background:#E8BC58;box-shadow:0 4px 0 var(--shadow),inset 0 0 0 2px #C8963A}
.ph-sub{min-height:62px;padding:8px 16px;background:var(--vellum);color:var(--ink);box-shadow:0 3px 0 var(--shadow)}
.ph-main:active,.ph-sub:active,.ph-tile:active{transform:translateY(2px)}
.ph-main svg{flex:none;width:50px;height:50px}.ph-sub svg{flex:none;width:34px;height:34px;margin:0 8px}
.ph-main span,.ph-sub span{flex:1;min-width:0;font-family:var(--font-head);font-size:25px;line-height:1.3}.ph-sub span{font-size:20px}
.ph-main small,.ph-sub small{display:block;font-family:var(--font-body);font-size:14.5px;line-height:1.45}.ph-sub small{color:var(--ink-2);font-size:13.5px}
.ph-main i,.ph-road i{flex:none;font-style:normal;font-size:24px;line-height:1}
.ph-steps{display:grid;grid-template-columns:1fr 16px 1fr 16px 1fr;align-items:center;text-align:center;font-size:14px;line-height:1.4}
.ph-steps svg{display:block;width:46px;height:46px;margin:0 auto 2px}.ph-steps b{color:var(--gold);font-size:20px;font-weight:400}
.ph-road{width:100%;display:grid;grid-template-columns:1fr auto;gap:2px 10px;align-items:center;text-align:left;border:0;border-top:3px double var(--gold);background:none;padding:12px 0 0;cursor:pointer;min-height:64px}
.ph-road span{font-family:var(--font-head);font-size:19px;line-height:1.3}.ph-road em{font-style:normal;font-size:14px;color:var(--ink-2)}.ph-road svg{grid-column:1/-1;display:block;width:100%;height:auto}
.ph-play{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.ph-tile{border:3px solid var(--ink);border-radius:8px;background:var(--vellum);padding:0 0 8px;overflow:hidden;cursor:pointer;text-align:center;font-family:var(--font-head);font-size:19px;line-height:1.35;box-shadow:0 3px 0 var(--shadow)}
.ph-tile img,.ph-tile svg{display:block;width:100%;height:92px;object-fit:cover;border-bottom:3px solid var(--ink);margin-bottom:6px;background:#28335A}
.ph-tile small{display:block;font-family:var(--font-body);font-size:13px;color:var(--ink-2)}`;
document.head.appendChild(css);

/* 收起學生版的練習頁內容；遊樂場的全螢幕框要留著 */
const old=[...v.children];v.append($('game-box'));old.forEach(e=>{e.style.display='none';});

const S='fill="none" stroke="#3A2A1A" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
const NOTE='<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"><path d="M7 4h15a3 3 0 0 1 3 3v21H10a3 3 0 0 1-3-3z"/><path d="M11.500 9h9M11.500 13h9" stroke="#C8963A"/><path d="M14 23v-6l5-1.500v6"/><circle cx="12.500" cy="23.200" r="1.700" fill="currentColor"/><circle cx="17.500" cy="21.700" r="1.700" fill="currentColor"/></svg>';
const box=document.createElement('section');box.className='page card';box.id='ph';
box.innerHTML='<div class="ph-goal"><div class="ph-isle" id="ph-isle" role="img"></div><div><p id="ph-k"></p><h2 id="ph-t"></h2><div class="meter"><div class="row"><span>星星糖</span><span class="num" id="ph-n"></span></div><div class="track"><i id="ph-bar"></i></div></div></div></div>'
  +'<button type="button" class="ph-main" id="day-go"><svg viewBox="0 0 32 32" aria-hidden="true"><use href="#n-ocarina"/></svg><span>每日練習<small id="ph-day"></small></span><i aria-hidden="true">›</i></button>'
  +'<button type="button" class="ph-sub" id="ph-pick">'+NOTE+'<span>自己選歌<small>想吹哪首，就吹哪首</small></span></button>'
  +'<div class="ph-steps" id="ph-steps" role="img" aria-label="吹一遍，拿到星星糖，集滿就點亮一座島">'
    +'<div><svg viewBox="0 0 32 32"><use href="#n-ocarina"/></svg>吹一遍</div><b aria-hidden="true">›</b>'
    +'<div><svg viewBox="0 0 46 46" '+S+'><path d="M14 12h18v5c5 3 7 7 7 13 0 7-6 10-16 10S7 37 7 30c0-6 2-10 7-13z" fill="#F9F0D6"/><path d="M12 7h22v5H12z" fill="#C8963A"/><g fill="#E8BC58"><path d="M17 25l1.800 3.700 4 .6-2.900 2.800.7 4-3.600-1.900-3.600 1.900.7-4-2.900-2.800 4-.6zM29 21l1.800 3.700 4 .6-2.900 2.800.7 4-3.600-1.900-3.600 1.900.7-4-2.900-2.800 4-.6z"/></g></svg>拿星星糖</div><b aria-hidden="true">›</b>'
    +'<div><svg viewBox="0 0 46 46" '+S+'><path d="M5 25c6-5 30-5 36 0-3 5-8 6-10 11-2 4-5 7-8 7s-6-3-8-7c-2-5-7-6-10-11z" fill="#B98A4E"/><path d="M5 25c6-6 30-6 36 0-8 5-28 5-36 0z" fill="#7FA05A"/><path d="M23 3l2.700 5.500 6 .9-4.300 4.200 1 6-5.400-2.800-5.400 2.800 1-6-4.300-4.200 6-.9z" fill="#E8BC58"/></svg>點亮島</div></div>'
  +'<button type="button" class="ph-road" id="ph-road"><span id="ph-st"></span><em>學習地圖 ›</em><svg id="ph-rope" viewBox="0 -2 320 48" aria-hidden="true"></svg></button>';
const play=document.createElement('section');play.className='page card';play.setAttribute('aria-labelledby','ph-ph');
play.innerHTML='<div class="sec-head" style="margin:0"><h2 id="ph-ph">不吹也能玩</h2><span class="rule"></span><svg class="tri" aria-hidden="true"><use href="#i-tri"/></svg></div>'
  +'<div class="ph-play"><button type="button" class="ph-tile" id="ph-3d"><img src="isle3d/cover1.jpg" alt="" loading="lazy">3D 島<small>走進島上找關卡</small></button>'
  +'<button type="button" class="ph-tile" id="ph-arc"><svg viewBox="0 0 160 92" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="160" height="92" fill="#28335A"/><g fill="#FFD66B"><circle cx="18" cy="18" r="1.500"/><circle cx="142" cy="14" r="2"/><circle cx="132" cy="70" r="1.500"/><circle cx="26" cy="74" r="2"/><circle cx="52" cy="10" r="1.200"/></g><circle cx="80" cy="46" r="32" fill="#F9F0D6" stroke="#3A2A1A" stroke-width="2.500"/><circle cx="80" cy="46" r="27" fill="none" stroke="#C8963A" stroke-width="2"/>'+K.tri(80,46,1.45,'#2E5B46',2.4)+'</svg>星空試煉<small>小遊戲練耳朵和指法</small></button></div>';
v.prepend(box,play);

function draw(){
  const o=D.load(),I=ISLES.findIndex(x=>x.n===NEXT),i=I<0?0:I,c=i%3,r=i/3|0,left=Math.max(0,NEED-JAR);
  const pic=$('ph-isle');pic.style.backgroundPosition=(-c*104+0)+'px '+(-(5+r*123+3))+'px';pic.setAttribute('aria-label',NEXT?ISLES[i].name:'十二座島');
  $('ph-k').textContent=!NEXT?'十二座島':B2?'下一座要修好的島':'下一座要點亮的島';$('ph-t').textContent=NEXT?ISLES[i].name:B2?'全都修好了':'全都亮了';
  $('ph-n').textContent=JAR+' / '+NEED;$('ph-bar').style.width=Math.min(100,JAR/NEED*100)+'%';
  const nx=o.st&&O.hole?D.next():null;
  $('ph-day').textContent=!O.hole?'先選陶笛，從第一個音開始':!o.st?'選好程度就開始':nx?(D.plan().some(x=>x.n)?'接著練：':'先練：')+nx.name:'今天練完了，明天繼續';
  $('ph-steps').hidden=OPEN>0||B2;$('ph-steps').style.display=OPEN>0||B2?'none':'';
  {const n=D.ROAD.length,me=D.site(o.st||1);$('ph-st').textContent=(o.st?'':'從這裡開始：')+'第 '+me+' 站・'+D.ROAD[me-1].name;
    const at=t=>[20+t*56,22+Math.sin(t*Math.PI/2)*5];let s=K.rope(at,n-1,me-1,{amp:4.5,turns:3,w:2.6});
    for(let k=0;k<n;k++){const p=at(k),x=D.ROAD[k].st;s+=K.medal(p[0],p[1],12,k+1===me?'now':x&&D.prog(x).done?'done':x?'next':'soon',String(k+1));}
    $('ph-rope').innerHTML=s;}
}
const leave=u=>{stopBlow();location.href=u;};
$('day-go').onclick=()=>leave('today.html');$('ph-pick').onclick=()=>leave('pick-song.html');$('ph-road').onclick=()=>leave('today.html?map=1');
$('ph-3d').onclick=()=>{stopBlow();isle3dEnter(1);};$('ph-arc').onclick=()=>$('game-open').click();
/* 導覽列：吹奏放第一個，地圖叫「星空地圖」，和「學習地圖」分開 */
const nav=$('nav-in'),q=k=>nav.querySelector('[data-go="'+k+'"]');
q('practice').lastChild.textContent='吹奏';q('map').lastChild.textContent='星空地圖';nav.prepend(q('practice'));
const _r=window.renderProgress;window.renderProgress=function(){_r.apply(this,arguments);draw();};
draw();window.addEventListener('pageshow',e=>{if(e.persisted){OLM_WK.reload();location.reload();}});
})();
