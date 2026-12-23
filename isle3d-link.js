/* isle3d-link.js：2D 地圖 → 3D 島「登島逛逛」（12/23）。由 game-test.html 最後載入，沿用全域：OPEN、OPEN_Q、B2Q、openSheet、sheet。
   島開了、而且有 3D 版（LINKED）才出現：地圖上島名旁有「3D」小標，點島後面板多一顆「登島逛逛」。3D 頁面在 isle3d/。 */
(function(){
  'use strict';
  const LINKED=[1,2];   /* 已接的 3D 島；要加第 2、3 島時，isle3d/link.js 的 MAX 一起改 */
  const LIVE=/\/ocarina-test\//.test(location.pathname);   /* 正式站：第二冊「修好它」的 3D 演出還沒開放，島維持第一冊的樣子；要開放就拿掉（isle3d/link.js 也有一個） */
  const can=n=>n<=OPEN&&LINKED.includes(n);
  const go2=document.getElementById('sh-go2'),cells=document.getElementById('cells');
  if(!go2||!cells)return;

  const st=document.createElement('style');
  st.textContent='.sheet .btn:focus-visible{outline:2px solid var(--gold);outline-offset:2px}.i3-row{display:flex;gap:10px}.i3-row .btn{flex:1 1 0;min-width:0;min-height:56px!important;padding:4px 8px;font-size:19px!important;white-space:nowrap}.i3-row .i3-go{flex-grow:1.7;display:flex;align-items:center;justify-content:center;gap:10px}.i3-go img{flex:none;width:54px;height:38px;object-fit:cover;border-radius:6px;border:2px solid var(--gold)}'
   +'.i3-tag{display:inline-block;margin-left:5px;padding:0 5px;border-radius:5px;background:var(--gold);color:#3A2A1A;font-size:.82em;line-height:1.35;text-shadow:none}';
  document.head.appendChild(st);

  const b=document.createElement('button');b.type='button';b.className='btn alt i3-go';b.id='sh-isle3d';b.hidden=true;
  b.innerHTML='<img src="isle3d/cover1.jpg" alt="" loading="lazy"><span>登島逛逛</span>';
  /* 「登島逛逛」和「關閉」排同一排；沒有 3D 的島只剩「關閉」，照舊佔滿整排 */
  const cl=document.getElementById('sh-close'),row=document.createElement('div');row.className='i3-row';cl.before(row);row.append(b,cl);
  function enter(n){
    const p=new URLSearchParams({v:10,isle:n,open:OPEN,back:location.search});
    if(OPEN_Q||B2Q>=0)p.set('pv','1');   /* 預覽網址只看畫面，3D 進度也不存 */
    if(!LIVE&&B2&&window.IslandGrow)p.set('lv',n<=FIX?1+IslandGrow.stage(n):0);   /* 第二冊：0 還壞著、1 剛修好、2 長草、3 開花、4 亮燈（見 isle3d/grow.js） */
    location.href='isle3d/index.html?'+p;
  }

  window.isle3dGo=n=>!LIVE&&n===1&&can(n)&&B2?()=>enter(n):null;   /* 給 book2.js「修好了」彈窗用；修好的 3D 演出目前只有第 1 島（grow.js），其他島回傳 null */

  /* 其他彈窗共用同一個面板：每次先收起來，只有點到有 3D 的島才打開 */
  const _sheet=window.sheet;
  window.sheet=function(){b.hidden=true;return _sheet.apply(this,arguments);};
  const _open=window.openSheet;
  window.openSheet=function(I){
    _open(I);b.hidden=!can(I.n);
    if(!b.hidden){b.querySelector('img').src='isle3d/cover'+I.n+'.jpg';b.onclick=()=>enter(I.n);}
  };

  ISLES.forEach((I,i)=>{const nm=can(I.n)&&cells.children[i]&&cells.children[i].querySelector('.nm');
    if(nm){const t=document.createElement('span');t.className='i3-tag';t.textContent='3D';nm.appendChild(t);}});
})();
