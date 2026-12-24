/* 開放版首頁預覽（12/24）：index.html?player=1&home=2 才載入。
   使用者要「用原本的介面」：版面、按鈕、底部導覽全部沿用學生版的練習頁，只把「本週任務」那張卡的內容換成目標曲、進度、今天練什麼；不加新的樣式。
   預覽階段：目標曲固定用望春風、進度數字是示範，練習按鈕會真的開啟題目。確認後再接上真的進度。 */
(function(){
'use strict';
if(!PLAYER)return;
const GOAL='望春風',NEED_N=3,L=[
  {n:'長音吹滿 3 拍',id:'xl1a',k:'long',c:3},
  {n:'半拍吐音',id:'xt2a',k:'tongue',c:3},
  {n:'高音 2 吹穩',id:'xl4a',k:'long',c:1},
  {n:'比較大的音跳',id:'xs4b',k:'scale',c:0}];
const ok=L.filter(x=>x.c>=NEED_N).length,now=L.findIndex(x=>x.c<NEED_N);
const open=x=>{stopBlow();location.href='song-practice.html?song='+x.id+'&free=1&day='+x.k;};
$('wk-h').textContent='每日練習';
document.querySelectorAll('#v-practice .wk-tip,#wk-day').forEach(e=>{e.style.display='none';});
$('dy-h').closest('section').style.display='none';   /* 動態樂譜是教室的影片，開放版不放 */
const go=document.createElement('button');go.type='button';go.className='btn';go.id='goal-go';go.innerHTML='<svg><use href="#n-ocarina"/></svg><span>開始今天的練習</span>';go.onclick=()=>open(L[now<0?0:now]);
$('wk-k').closest('.live').after(go);   /* 放在清單上面：手機畫面短也看得到 */
function draw(){
  $('wk-k').textContent='目標曲「'+GOAL+'」';$('wk-k').closest('.live').style.display='';$('wk-n').textContent='會了 '+ok+' / '+L.length+' 項';
  const ul=$('wk-tasks');ul.innerHTML='';ul.setAttribute('aria-label','這首歌要會的基本功');
  L.forEach((x,i)=>{const li=document.createElement('li'),b=document.createElement('button'),d=x.c>=NEED_N;b.type='button';b.className='wk-item'+(d?' done':'');
    b.innerHTML='<span class="r1"><span class="nm"></span><span class="pg"></span></span><span class="sub"></span><span class="track"><i></i></span>';
    b.querySelector('.nm').textContent=(d?'☑ ':'☐ ')+x.n;b.querySelector('.pg').textContent=x.c+'／'+NEED_N;
    b.querySelector('.sub').textContent=d?'會了':i===now?'今天練這個':'下一項';b.querySelector('.track i').style.width=x.c/NEED_N*100+'%';
    b.onclick=()=>open(x);li.append(b);ul.append(li);});
}
const _r=window.renderProgress;window.renderProgress=function(){_r.apply(this,arguments);draw();};
draw();
})();
