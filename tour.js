/* tour.js：新手導覽（陶笛精靈帶路），全域 OLMTour
   用在：game-test.html（地圖、練習、商店、飛行船）、weekly-practice.html、song-practice.html
   流程：地圖打招呼 → 按「練習」→ 點一個任務 →（樂譜頁）按「開始吹奏」→ 回來後認識星星罐。
         商店、飛行船等第一次進去時才各說一句。
   誰會看到：登入的新學生（還沒開島、沒有星星糖、沒有練習紀錄）。課堂／訪客、第二冊、已經玩過的學生不會自動出現；
             點地圖上的精靈，泡泡裡的「重看新手導覽」可以再看一次。
   存檔：永久紀錄放 olm_elf_v1（已會上雲）→ tour：'wait' 等老師指派任務／'done' 看完／'skip' 略過；tips：{shop,ship}。
         換頁用的暫時步驟放 sessionStorage.olm_tour（'jar'＝回來後介紹星星罐）。
   預覽：game-test.html?tour=1 一定會播，不寫入永久紀錄。 */
(function(g){
'use strict';
if(g.OLMTour)return;
var KEY='olm_elf_v1',SS='olm_tour',PV='olm_tour_pv',d=document;
var TXT={
  hi:'嗨！我是陶笛精靈。\n這是星空地圖，\n12 座島等你點亮！',
  nav:'先去練習一下吧！\n點「練習」出發。',
  task:'這是本週的任務，\n挑一個按下去吧！',
  wait:'任務還在路上喔，\n等老師排好任務，\n我再帶你去練習！',
  go:'陶笛拿好了嗎？\n按「開始吹奏」，\n倒數完就照譜吹。',
  jar:'練習拿到的星星糖，\n通通收進星星罐，\n滿 {N} 顆就{ACT}一座島！',
  end:'太棒啦，你學會了！\n想重看就回地圖，\n隨時點我都可以。',
  shop:'這裡能幫我換新衣！\n開島拿到的金幣，\n可以買喜歡的道具。',
  ship:'這是我們的飛行船！\n收集水晶碎片，\n就能提煉升級。',
  pnav:'先去吹首歌吧！\n點「吹歌」出發。',
  ptask:'從今天練習開始，\n我教你選陶笛！',
  next:'下一步',ok:'知道了',skip:'略過導覽',look:'我先看樂譜',again:'重看新手導覽'
};
function ss(k,v){try{if(v===undefined)return sessionStorage.getItem(k);if(v===null)sessionStorage.removeItem(k);else sessionStorage.setItem(k,v);}catch(e){}return null;}
var Q=new URLSearchParams(location.search),onGame=!!d.getElementById('v-map')||/game-test/.test(location.pathname);
if(onGame&&!ss(SS)){ss(PV,Q.get('tour')==='1'?'1':null);['seen','shop','ship'].forEach(function(k){ss('olm_tour_'+k,null);});}
function preview(){return ss(PV)==='1';}
function rec(){return g.OLMSave?OLMSave.read(KEY):{};}
function mark(v){if(preview())return;OLMSave.patch(KEY,function(o){o.tour=v;});}
function $(i){return d.getElementById(i);}

/* ===== 畫面：四片遮罩圍出要按的地方（手指真的按到原本的按鈕，麥克風權限才不會被擋）＋金框＋精靈泡泡 ===== */
var ui=null,cur=null,raf=0,focus0=null;
function build(){
  if(ui)return;
  var st=d.createElement('style');
  st.textContent='.tr{position:fixed;inset:0;z-index:900;pointer-events:none;font-family:inherit}.tr[hidden]{display:none}'
  +'.tr-m{position:fixed;background:rgba(24,16,8,.62);pointer-events:auto;touch-action:none}'
  +'.tr-r{position:fixed;border:3px solid #E8BC58;border-radius:14px;box-shadow:0 0 0 2px #3A2A1A,0 0 18px 4px rgba(232,188,88,.6);pointer-events:none;animation:trp 1.4s ease-in-out infinite}'
  +'.tr-b{position:fixed;left:50%;width:min(340px,calc(100vw - 28px));transform:translateX(-50%);box-sizing:border-box;pointer-events:auto;background:#F9F0D6;color:#3A2A1A;border:2.5px solid #3A2A1A;outline:1.5px solid #C8963A;outline-offset:-8px;border-radius:16px;padding:16px 16px 12px;box-shadow:0 4px 0 rgba(24,16,8,.5)}'
  +'.tr-t{display:flex;gap:12px;align-items:center}.tr-t img{flex:none;width:58px;height:72px;object-fit:contain}'
  +'.tr-t p{margin:0;font-size:17px;line-height:1.6;font-weight:500;white-space:pre-line;min-width:0}'
  +'.tr-f{display:flex;align-items:center;gap:8px;margin-top:10px;min-height:44px}'
  +'.tr-d{display:flex;gap:6px;flex:1}.tr-d i{width:7px;height:7px;border-radius:50%;background:#D9C494}.tr-d i.on{background:#2E5B46}'
  +'.tr-f button{font:inherit;font-size:16px;min-height:44px;border-radius:12px;cursor:pointer;white-space:nowrap}'
  +'.tr-s{background:none;border:0;color:#6E5337;padding:0 8px;text-decoration:underline;text-underline-offset:3px}'
  +'.tr-n{background:#2E5B46;color:#F6E7B4;border:2px solid #3A2A1A;padding:0 20px}'
  +'.tr button:focus-visible{outline:3px solid #C8963A;outline-offset:2px}'
  +'.tr .tr-b:focus,.tr .tr-b:focus-visible{outline:1.5px solid #C8963A;outline-offset:-8px}'
  +'@keyframes trp{50%{box-shadow:0 0 0 2px #3A2A1A,0 0 26px 9px rgba(232,188,88,.85)}}'
  +'.elf-b .tr-again{display:block;margin-top:4px;padding:8px 0 2px;border:0;background:none;color:inherit;font:inherit;font-size:14px;font-weight:500;text-decoration:underline;text-underline-offset:3px;cursor:pointer}'
  +'@media (prefers-reduced-motion:reduce){.tr-r{animation:none}}';
  d.head.appendChild(st);
  ui=d.createElement('div');ui.className='tr';ui.hidden=true;
  ui.innerHTML='<div class="tr-m"></div><div class="tr-m"></div><div class="tr-m"></div><div class="tr-m"></div><div class="tr-r"></div>'
    +'<div class="tr-b" role="dialog" aria-modal="true" aria-labelledby="tr-p" tabindex="-1"><div class="tr-t"><img src="assets/tour/elf.webp" alt=""><p id="tr-p"></p></div>'
    +'<div class="tr-f"><span class="tr-d" aria-hidden="true"></span><button type="button" class="tr-s"></button><button type="button" class="tr-n"></button></div></div>';
  d.body.appendChild(ui);
  ui.querySelector('.tr-n').addEventListener('click',function(){var c=cur;if(c&&c.next)c.next();});
  ui.querySelector('.tr-s').addEventListener('click',function(){var c=cur;if(c&&c.skip)c.skip();});
  d.addEventListener('keydown',function(e){if(!cur)return;if(e.key==='Escape'){e.preventDefault();(cur.skip||cur.next)();}});
}
function box(el,x,y,w,h){el.style.left=x+'px';el.style.top=y+'px';el.style.width=Math.max(0,w)+'px';el.style.height=Math.max(0,h)+'px';}
/* 每一格都重新量位置：樂譜晚載入、手機網址列收合、轉向時框才不會跑掉 */
function place(){
  if(!cur)return;
  var W=d.documentElement.clientWidth,H=g.innerHeight,m=ui.querySelectorAll('.tr-m'),r=ui.querySelector('.tr-r'),b=ui.querySelector('.tr-b'),bh=b.offsetHeight,t=cur.el;
  if(t){
    var a=t.getBoundingClientRect(),p=6,x=Math.max(3,a.left-p),y=Math.max(3,a.top-p),x2=Math.min(W-3,a.right+p),y2=Math.min(H-3,a.bottom+p);
    var q=4,ix=x+q,iy=y+q,ix2=x2-q,iy2=y2-q;   /* 遮罩往框內縮一點，圓角外才不會露白 */
    box(m[0],0,0,W,iy);box(m[1],0,iy2,W,H-iy2);box(m[2],0,iy,ix,iy2-iy);box(m[3],ix2,iy,W-ix2,iy2-iy);
    r.hidden=false;box(r,x,y,x2-x,y2-y);r.style.boxSizing='border-box';
    var top=(H-y2>=bh+28)?y2+14:(y>=bh+28?y-bh-14:Math.max(14,H-bh-14));
    b.style.top=top+'px';
  }else{box(m[0],0,0,W,H);for(var i=1;i<4;i++)box(m[i],0,0,0,0);r.hidden=true;b.style.top=Math.max(14,(H-bh)/2)+'px';}
  raf=requestAnimationFrame(place);
}
/* o：{el 打亮的元件, t 文字, i 第幾步(0~4), next 按鈕動作, n 按鈕字, skip, s 略過鈕的字} */
function step(o){
  build();close(true);cur=o;
  if(!focus0)focus0=d.activeElement;
  ui.querySelector('p').textContent=o.t;
  var n=ui.querySelector('.tr-n'),s=ui.querySelector('.tr-s'),dd=ui.querySelector('.tr-d');
  n.hidden=!o.next;n.style.display=o.next?'':'none';n.textContent=o.n||TXT.next;
  s.style.display=o.skip?'':'none';s.textContent=o.s||TXT.skip;
  dd.innerHTML=o.i==null?'':[0,1,2,3,4].slice(0,o.of||5).map(function(k){return '<i'+(k===o.i?' class="on"':'')+'></i>';}).join('');
  if(o.el&&o.scroll)[0,150,500].forEach(function(ms){   /* 返回上一頁時瀏覽器會晚一點才還原捲動位置，所以多對準幾次 */
    if(!ms)o.el.scrollIntoView({block:'center'});else setTimeout(function(){if(cur===o)o.el.scrollIntoView({block:'center'});},ms);});
  ui.hidden=false;place();
  try{(o.next?n:ui.querySelector('.tr-b')).focus({preventScroll:true});}catch(e){}
}
function close(keep){cancelAnimationFrame(raf);cur=null;if(ui)ui.hidden=true;if(!keep&&focus0){try{focus0.focus({preventScroll:true});}catch(e){}focus0=null;}}
function quit(){ss(SS,null);mark('skip');close();}

/* ===== 遊戲頁 ===== */
var running=false;
function book2(){return typeof B2!=='undefined'&&!!B2;}   /* 正式站還沒有第二冊，沒有 B2 這個變數 */
function isClass(){return Q.get('class')==='1';}
function played(){   /* 已經玩過的學生：不自動出現 */
  var s=OLMSave.read('olm_test_v1'),P=OLM_WK.reload(),k;
  if((s.open|0)>0||(s.jar|0)>0||s.book===2)return true;
  for(k in P.part||{})if(P.part[k]>0)return true;
  for(k in P.tasks||{})if(P.tasks[k]>0)return true;
  return false;
}
function hushElf(){try{clearTimeout(ELF.t);$('elf-b').hidden=true;}catch(e){}}
function stepHi(){running=true;hushElf();
  step({t:TXT.hi,i:0,el:d.querySelector('#v-map .atlas'),next:stepNav,skip:end});}
function player(){return !!(OLMSave.player&&OLMSave.player());}   /* 玩家入口：首頁（player-home.js）打開就看得懂，不播導覽，只留商店、飛行船第一次的一句話 */
function stepNav(){step({t:TXT.nav,i:1,el:d.querySelector('.nav [data-go="practice"]'),skip:end});}
function stepTask(){
  var el=d.querySelector('#wk-tasks .wk-item');
  if(!el){step({t:TXT.wait,i:2,el:d.querySelector('#wk-tasks'),scroll:1,n:TXT.ok,next:function(){running=false;mark('wait');close();}});return;}
  running=true;ss(SS,'go');
  step({t:TXT.task,i:2,el:el,scroll:1,skip:end});
}
function stepJar(v){
  running=true;ss(SS,null);mark('done');hushElf();
  var el=v==='practice'?$('wk-jar-t').closest('.meter'):$('jar-h').closest('section');
  step({t:TXT.jar.replace('{N}',NEED).replace('{ACT}',book2()?'修好':'開啟'),i:4,el:el,scroll:1,next:function(){
    step({t:TXT.end,n:TXT.ok,next:function(){running=false;close();}});}});
}
function end(){running=false;quit();}
function tip(v){
  var r=rec();if(!r.tour&&!preview()&&!player())return;
  if(book2()||(r.tips&&r.tips[v]))return;
  if(preview()){if(ss('olm_tour_'+v))return;ss('olm_tour_'+v,'1');}
  else OLMSave.patch(KEY,function(o){o.tips=o.tips||{};o.tips[v]=1;});
  step({t:TXT[v],n:TXT.ok,next:function(){close();}});
}
/* game-test.html 每次換頁籤時呼叫 */
function onShow(v){
  if(isClass()||!g.OLM_WK)return;
  if(player()){if(v==='shop'||v==='ship')tip(v);return;}
  if(v==='map'||v==='practice'){
    if(ss(SS)==='jar'){stepJar(v);return;}
    if(ss(SS)==='go'&&!running)ss(SS,null);   /* 點了任務卻沒走到樂譜頁：重新來 */
  }
  if(running){if(v==='practice')stepTask();else if(cur&&v!=='map')end();return;}
  var t=rec().tour;
  if(v==='shop'||v==='ship'){tip(v);return;}
  if(v==='practice'&&t==='wait'&&!preview()){if(d.querySelector('#wk-tasks .wk-item'))stepTask();return;}
  if(v==='map'&&(preview()?!ss('olm_tour_seen'):(!t&&!book2()&&!played()))){if(preview())ss('olm_tour_seen','1');stepHi();}
}
function replay(){hushElf();if($('v-map').hidden)go('map');stepHi();}
/* 精靈泡泡裡的「重看新手導覽」：精靈每次說話都會重寫泡泡文字，所以說完再補上 */
function addAgain(b){
  if(isClass()||player()||!b)return;build();
  var x=d.createElement('button');x.type='button';x.className='tr-again';x.textContent=TXT.again;
  x.addEventListener('click',function(e){e.stopPropagation();replay();});b.appendChild(x);
}

/* ===== 樂譜頁（基本指法、歌曲）===== */
function sheet(){
  var go=$('goBtn');if(!go||ss(SS)!=='go')return;
  function leave(){ss(SS,'jar');close();}
  go.addEventListener('click',function(){if(cur)leave();},true);
  step({t:TXT.go,i:3,el:go,scroll:1,skip:leave,s:TXT.look});
}
g.addEventListener('load',function(){if(!onGame)sheet();});
/* 手機按「返回」時，瀏覽器可能直接拿出暫存的舊畫面（不會重新載入） */
g.addEventListener('pageshow',function(e){if(e.persisted&&onGame){running=false;close();onShow($('v-practice').hidden?'map':'practice');}});

/* 開放版首頁的導覽（player-home2.js 給內容）：list＝[{el(), t}]；看完或略過都算看過，之後按燈泡再看 */
function walk(list,done){
  var i=0,at=null;function off(){if(at)at.removeEventListener('click',fin,true);at=null;}
  function fin(){off();close();if(done)done();}
  (function show(){var x=list[i],last=i===list.length-1,el=x.el();
    off();at=el;if(el)el.addEventListener('click',fin,true);   /* 直接按了亮起來的地方：導覽讓開，照原本的按鈕走 */
    step({t:x.t,el:el,i:i,of:list.length,scroll:!x.fixed,n:last?TXT.ok:TXT.next,next:function(){if(last)fin();else{i++;show();}},skip:last?null:fin});})();
}
g.OLMTour={onShow:onShow,walk:walk,replay:replay,addAgain:addAgain,TXT:TXT};
})(window);
