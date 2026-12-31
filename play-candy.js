/* play-candy.js：陶笛遊樂場的星星糖（12/31）
   要改數字只改 CFG。頁面：ocarina-playground.html、train/、staff/、class-mode.html；載入順序在 save-core.js 之後。
   紀錄存在 olm_arcade_v1.cd：{d 日期, n 今天幾顆, g 各遊戲今天給過幾次}
   - 玩完一次 +each，同一款一天給 times 次（一班輪流玩，12/31 使用者定）；一天最多 day 顆；拿滿還能繼續玩。
   - 在家和課堂規則一樣，沒有每週上限（12/31 使用者決定）；不佔每週練習的 20 顆。
   - 課堂：和抽任務卡一起算在 classDay 之內。
   - 玩家入口（公開版）不給，那邊有自己的規則。 */
(function(g){
  if(g.OLMPlay||!g.OLMSave)return;
  var CFG={each:2,times:3,day:12,classDay:24,jarMax:79};
  var S=g.OLMSave,CLS='olm_class_v1';
  function key(d){return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
  function today(){return key(new Date());}
  function classUsed(){var c=S.read(CLS);return c.day===today()?(c.used|0):0;}   /* 抽任務卡拿的，不含遊樂場 */
  function isClass(){
    try{if(sessionStorage.getItem('olm_class')==='1'||new URLSearchParams(location.search).get('class')==='1')return true;}catch(e){}
    return S.read(CLS).day===today();
  }
  function box(){
    var c=S.read(S.K.ARC).cd;c=c&&typeof c==='object'?c:{};
    var t=today();
    return {d:t,n:c.d===t?c.n|0:0,g:c.d===t&&c.g&&typeof c.g==='object'?Object.assign({},c.g):{}};
  }
  /* 今天的狀況：left＝今天還能拿幾顆 */
  function info(){
    var c=box(),cls=isClass(),day=CFG.day-c.n,lim=cls?CFG.classDay-classUsed()-c.n:day;
    return {on:!(S.player&&S.player()),cls:cls,today:c.n,day:CFG.day,left:Math.max(0,Math.min(day,lim)),games:c.g};
  }
  /* 玩完一款。回傳 null（不適用）或 {got, why:'again'|'day'|'', cls} */
  function give(id){
    var i=info();if(!i.on)return null;
    if((i.games[id]|0)>=CFG.times)return {got:0,why:i.left?'again':'day',cls:i.cls};
    var n=Math.min(CFG.each,i.left);if(n<=0)return {got:0,why:'day',cls:i.cls};
    S.patch(S.K.ARC,function(a){var c=box();c.n+=n;c.g[id]=(c.g[id]|0)+1;a.cd=c;});
    S.patch(S.K.TEST,function(t){t.jar=Math.min(Math.max(CFG.jarMax,t.jar|0),(t.jar|0)+n);});
    return {got:n,why:'',cls:i.cls};
  }
  function text(r){
    if(!r)return '';
    if(r.got)return '星星糖 +'+r.got+(r.cls?'，放進全班星星罐':'，放進星星罐');
    return {again:'這款拿滿 '+CFG.times+' 次，換別款再拿',day:'今天星星糖拿滿了，還能玩喔'}[r.why];
  }
  var ICON='<svg viewBox="0 0 32 32" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3.5L19.6 11.4L28 12.4L21.8 18.2L23.5 26.6L16 22.4L8.5 26.6L10.2 18.2L4 12.4L12.4 11.4Z" fill="#E8BC58" stroke="#3A2A1A" stroke-width="2"/></svg>';
  /* 小火車、五線譜用：拿到星星糖才在上方出現一下；沒拿到就不打擾 */
  function toast(r){
    if(!r||!r.got)return;
    var e=document.createElement('div');e.id='playCandy';e.setAttribute('role','status');
    e.style.cssText='position:fixed;left:50%;top:max(72px,15vh);transform:translateX(-50%);z-index:30;display:flex;align-items:center;gap:8px;padding:8px 18px 8px 12px;background:#F4ECD8;color:#3B2F24;border:1.5px solid #B8925A;border-radius:999px;box-shadow:0 6px 18px #1b1f4a55;font-size:17px;line-height:1.4;white-space:nowrap;pointer-events:none';
    e.innerHTML=ICON+'<span></span>';e.firstChild.style.cssText='width:26px;height:26px;flex:none';e.lastChild.textContent=text(r);
    var o=document.getElementById(e.id);if(o)o.remove();
    document.body.appendChild(e);setTimeout(function(){e.remove();},4200);
  }
  g.OLMPlay={CFG:CFG,info:info,give:give,text:text,toast:toast,ICON:ICON,
    can:function(id){var i=info();return i.on&&i.left>0&&(i.games[id]|0)<CFG.times;},   /* 這款今天還拿得到嗎 */
    done:function(id){toast(give(id));},
    reset:function(){S.patch(S.K.ARC,function(a){delete a.cd;});}};
})(window);
