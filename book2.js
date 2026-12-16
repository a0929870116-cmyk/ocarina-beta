/* book2.js：第二冊《歌之書》（12/16）。由 game-test.html 最後載入，沿用它的全域：B2、B2Q、FIX、FPEND、NEXT、JAR、NEED、ISLES、IMG、$、sheet、go、show、toast。
   規則：看完禁書 → book=2；星星罐 30 顆＝修好一座島（照 1→12 順序），罐內每 6 顆完成一步（共 5 步）；修好給金幣 30、寫一頁歌頁。
   文案為 Claude 草稿，☐ 待 Gemini 潤飾；設備圖 assets/book2/d{n}.webp 還沒有時，用程式畫的示意圖。 */
(function(){
  if(typeof B2==='undefined')return;
  const DATA={
    1:{who:'星星學校的小星星',dev:'石圈教室的水晶夜燈',wish:'石圈教室的水晶夜燈壞了，晚上沒辦法上課。',done:'石圈教室亮起來了，小星星們圍成一圈，唱起搖籃曲。'},
    2:{who:'守夜的長耳兔',dev:'湖心的月光水晶燈',wish:'湖心的月光水晶燈不亮，湖面找不到月亮。',done:'月光灑回湖面，月亮的倒影又出現了。'},
    3:{who:'彩虹裁縫師',dev:'水晶織布機',wish:'織彩帶的水晶織布機卡住了，彩虹織不出來。',done:'彩帶又掛滿了小屋，雨停以後，彩虹出來了。'},
    4:{who:'雲朵孩子',dev:'雲朵旋轉木馬',wish:'雲朵旋轉木馬停住了，大家都笑不出來。',done:'木馬轉起來了，雲朵孩子圍成一圈，咯咯地笑。'},
    5:{who:'鹿角精怪',dev:'水晶水車',wish:'水晶水車不轉了，河水流得好慢。',done:'水車轉起來，河水嘩啦啦，螢火蟲合唱團也回來了。'},
    6:{who:'餐館老闆',dev:'小餐館的水晶爐灶',wish:'小餐館的水晶爐灶點不著火，煮不了湯。',done:'爐灶點著了，湯咕嘟咕嘟，冒出香香的味道。'},
    7:{who:'燈塔守護者',dev:'燈塔頂的大水晶燈',wish:'燈塔頂的大水晶燈不亮了，船找不到回家的路。',done:'燈塔的光又轉起來，船一艘一艘回到家。'},
    8:{who:'貝殼收音機店主',dev:'貝殼收音機的水晶電台',wish:'水晶電台沒有聲音了，全村的貝殼收音機都安安靜靜。',done:'全村的貝殼收音機，又響起了歌聲。'},
    9:{who:'園丁精靈',dev:'音符噴泉',wish:'音符噴泉不噴水了，花朵都垂下頭。',done:'噴泉噴出一串音符，拱門開滿了音符花。'},
    10:{who:'冰原精怪',dev:'極光水晶柱',wish:'冰雕廣場的極光水晶柱暗掉了，冰雕都看不見了。',done:'極光又照亮了冰雕，大家一起開口唱歌。'},
    11:{who:'雪山羊',dev:'星空階梯的水晶燈',wish:'星空階梯的水晶燈熄了，走到一半就看不見路。',done:'階梯一階一階亮起來，一路亮到城堡。'},
    12:{who:'圖書館的小蝙蝠',dev:'流光圖書館的水晶書燈',wish:'圖書館的水晶書燈熄了，書都看不清楚。',done:'書燈亮起來了，《歌之書》被放回圖書館正中央。'}
  };
  const STEPS=['找出壞掉的地方','清乾淨、換零件','裝上能量水晶','試唱一次','全島亮燈'];
  const PER=NEED/STEPS.length;   /* 30 顆 ÷ 5 步＝每步 6 顆 */
  const nm=n=>{const I=ISLES.find(x=>x.n===n);return I?I.name:'';};
  const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  /* 樣式（沿用遊戲的羊皮紙色票） */
  const st=document.createElement('style');
  st.textContent=
    '.b2-wish{display:flex;gap:10px;align-items:flex-start;margin-top:12px}'
   +'.b2-who{flex:none;width:48px;height:48px;border-radius:50%;background:var(--green);display:grid;place-items:center}'
   +'.b2-say{flex:1;background:var(--vellum);border:2px solid var(--ink);border-radius:12px;padding:8px 12px;font-size:16px;line-height:1.55}'
   +'.b2-say small{display:block;font-size:13px;color:var(--ink-2)}'
   +'.b2-dev{margin-top:14px;border:3px solid var(--gold);border-radius:14px;background:#16204a;color:#f4ecd8;padding:12px;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center}'
   +'.b2-dev img,.b2-dev svg.art{width:min(100%,240px);height:auto;aspect-ratio:1;object-fit:contain}'
   +'.b2-dev b{font-family:var(--font-head);font-size:20px;color:#7fe0ef;font-weight:700}'
   +'.b2-dev small{font-size:14px;color:#c4cbe8}'
   +'.b2-steps{list-style:none;margin:14px 0 0;padding:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}'
   +'.b2-steps li{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:13px;line-height:1.3;text-align:center;color:var(--ink-2)}'
   +'.b2-steps i{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:700;border:2px solid var(--line);background:var(--vellum)}'
   +'.b2-steps li.done{color:var(--ink)}.b2-steps li.done i{background:var(--gold-hi);border-color:var(--ink);color:#3A2A1A}'
   +'.b2-steps li.now{color:var(--ink);font-weight:700}.b2-steps li.now i{background:#7fe0ef;border-color:var(--ink);color:#1d2340}'
   +'.b2-act{margin-top:14px;display:flex;flex-direction:column;gap:8px}'
   +'.b2-book{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:12px;padding:12px;border-radius:12px;background:var(--vellum);border:2px solid var(--gold)}'
   +'.b2-pg{aspect-ratio:3/4;border-radius:8px;border:1.5px dashed var(--line);background:transparent;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:4px;font:inherit;font-size:13px;line-height:1.3;color:var(--ink-2);text-align:center}'
   +'.b2-pg.on{border:2px solid var(--gold);background:var(--vellum-2);color:var(--ink);cursor:pointer;box-shadow:0 2px 0 var(--shadow)}'
   +'.b2-pg svg{width:26px;height:26px}'
   +'.cell .b2b{position:absolute;top:8%;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:12px;font-weight:700;padding:0 8px;border-radius:999px;background:rgba(20,16,40,.78);color:#ffe08a;border:1.5px solid #e8c36a}'
   +'.cell.b2todo{filter:saturate(.45) brightness(.8)}';
  document.head.appendChild(st);

  /* 設備示意圖（沒有正式圖時用）：水晶＋裂痕；修好了就發光 */
  function devArt(n,fixed){
    return '<svg class="art" viewBox="0 0 220 220" role="img" aria-label="'+esc(DATA[n].dev)+(fixed?'，已修好':'，壞掉了')+'">'
      +'<ellipse cx="110" cy="200" rx="78" ry="9" fill="#0a1230"/>'
      +'<rect x="58" y="150" width="104" height="48" rx="10" fill="#3b4778"/><rect x="58" y="150" width="104" height="10" rx="5" fill="#56639a"/>'
      +'<path d="M80 150V64c0-9 7-16 16-16h28c9 0 16 7 16 16v86" fill="none" stroke="#e8b64c" stroke-width="6"/>'
      +(fixed?'<circle cx="110" cy="96" r="58" fill="#7fe0ef" opacity=".25"/>':'')
      +'<path d="M110 62l22 34-22 34-22-34z" fill="'+(fixed?'#9ff0fa':'#5a7f96')+'"/><path d="M110 62l22 34-22 34z" fill="'+(fixed?'#4cc3dc':'#3e5a70')+'"/>'
      +(fixed?'':'<path d="M100 80l9 9-6 11 7 8" stroke="#0e1736" stroke-width="2.5" fill="none" stroke-linecap="round"/>')
      +'<circle cx="80" cy="176" r="5" fill="#e8b64c"/><circle cx="140" cy="176" r="5" fill="#e8b64c"/>'
      +'</svg>';
  }
  function devImg(n,fixed){   /* 有正式圖（Gemini）就用圖，載不到就退回示意圖 */
    return '<img src="assets/book2/d'+n+(fixed?'_ok':'')+'.webp" alt="'+esc(DATA[n].dev)+'" onerror="this.outerHTML=window.__b2art('+n+','+(fixed?1:0)+')">';
  }
  window.__b2art=(n,f)=>devArt(n,!!f);
  const whoIcon='<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="12" r="7" fill="#14231B"/><path d="M5 32c0-8 5-13 12-13s12 5 12 13z" fill="#14231B"/><circle cx="14.5" cy="12" r="1.6" fill="#E8BC58"/><circle cx="19.5" cy="12" r="1.6" fill="#E8BC58"/></svg>';

  /* ===== 修理頁 ===== */
  let FN=0;
  function openFix(n){FN=n;go('fix');}
  function renderFix(){
    const n=FN||NEXT||12, D=DATA[n], fixed=n<=FIX;
    $('fix-h').textContent='第 '+n+' 島・'+nm(n);
    const done=fixed?5:Math.min(4,Math.floor(JAR/PER)), cur=fixed?-1:done;
    const steps=STEPS.map((t,i)=>{const c=fixed||i<done?'done':i===cur?'now':'';return '<li class="'+c+'"><i>'+(c==='done'?'✓':i+1)+'</i>'+t+'</li>';}).join('');
    const left=fixed?0:Math.ceil((done+1)*PER-JAR);
    $('fix-body').innerHTML=
      '<div class="b2-wish"><div class="b2-who">'+whoIcon+'</div><p class="b2-say"><small>'+esc(D.who)+'</small>'+esc(fixed?D.done:D.wish)+'</p></div>'
     +'<div class="b2-dev">'+devImg(n,fixed)+'<b>'+(fixed?'修好了！':'第 '+(cur+1)+' 步：'+STEPS[cur])+'</b><small>'+(fixed?esc(D.dev)+'又亮起來了':'再 '+left+' 顆星星糖，就能完成這一步')+'</small></div>'
     +'<ol class="b2-steps" aria-label="修理步驟">'+steps+'</ol>'
     +(fixed?'':'<div class="meter" style="margin-top:14px"><div class="row"><span>星星罐</span><span class="num">'+JAR+' / '+NEED+'</span></div><div class="track"><i style="width:'+(JAR/NEED*100)+'%"></i></div></div>')
     +'<div class="b2-act">'+(fixed?'<button type="button" class="btn" id="b2-sp">看這一頁歌頁</button>':'<button type="button" class="btn" id="b2-go">去吹本週任務</button>')
     +'<button type="button" class="btn alt" id="b2-bk">打開歌之書</button></div>';
    const g=$('b2-go');if(g)g.onclick=()=>go('practice');
    const sp=$('b2-sp');if(sp)sp.onclick=()=>songPage(n);
    $('b2-bk').onclick=()=>go('songs');
  }

  /* ===== 歌之書 ===== */
  const note='<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M12 22V8l12-3v14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="9" cy="22" r="3.5" fill="currentColor"/><circle cx="21" cy="19" r="3.5" fill="currentColor"/></svg>';
  function renderSongs(){
    $('songs-cnt').textContent=FIX+' / 12';
    let h='<p style="margin:10px 0 0">每修好一座島，島民就把自己的歌寫成一頁。寫滿 12 頁，大家就能一起唱大合唱。</p><div class="b2-book">';
    for(let n=1;n<=12;n++){
      h+=n<=FIX?'<button type="button" class="b2-pg on" data-n="'+n+'" style="color:var(--gold)">'+note+'<span style="color:var(--ink);font-weight:700">第 '+n+' 頁</span><span style="color:var(--ink)">'+nm(n)+'</span></button>'
               :'<div class="b2-pg">'+note+'<span>第 '+n+' 頁</span><span>'+(n===NEXT?'修理中':'還沒寫')+'</span></div>';
    }
    h+='</div>'+(FIX>=12?'<p style="margin:12px 0 0;font-weight:700">十二頁都寫好了！大合唱就快開始了。</p>':'');
    $('songs-body').innerHTML=h;
    $('songs-body').querySelectorAll('.b2-pg.on').forEach(b=>b.onclick=()=>songPage(+b.dataset.n));
  }
  function songPage(n){
    sheet(IMG['s04'],'歌之書・第 '+n+' 頁',nm(n)+'的歌',DATA[n].who+'唱起了自己的歌：'+DATA[n].done,'翻閱日記',()=>openIsle(n));
  }

  /* ===== 地圖：疊上第二冊狀態，點島改成修理 ===== */
  function decorateMap(){
    const cs=document.querySelectorAll('#cells .cell');
    ISLES.forEach((I,i)=>{const c=cs[i];if(!c)return;
      c.classList.remove('cur','fog','b2todo');c.classList.add('lit');
      c.querySelector('.q')&&c.querySelector('.q').remove();
      const nmEl=c.querySelector('.nm');if(nmEl)nmEl.textContent=I.name;
      const tag=I.n<=FIX?'修好了':I.n===NEXT?'修理中':'';
      if(I.n===NEXT)c.classList.add('cur');else if(I.n>FIX)c.classList.add('b2todo');
      if(tag){const b=document.createElement('span');b.className='b2b';b.textContent=tag;c.appendChild(b);}
    });
    const cnt=document.querySelector('#v-map .sec-head .cnt');if(cnt)cnt.textContent='修好 '+FIX+' / 12';
    const lg=document.querySelector('#v-map .legend');if(lg)lg.innerHTML='<span><i style="background:#FFD66B"></i>修好了</span><span><i style="background:#9a9a9a"></i>水晶設備還壞著</span>';
    const q=document.querySelector('#v-map .quick');
    if(q&&!$('q-songs')){const b=document.createElement('button');b.type='button';b.id='q-songs';
      b.innerHTML='<svg aria-hidden="true"><use href="#n-book"/></svg>歌之書<small class="num">'+FIX+' / 12</small>';
      b.onclick=()=>go('songs');q.style.gridTemplateColumns='repeat(2,minmax(0,1fr))';q.appendChild(b);}
  }
  /* 第一次進第二冊（看完禁書按「回地圖」後） */
  window.B2Enter=function(){
    sheet(IMG['s04'],'新的一冊','《歌之書》','禁書最後幾頁還空著。紫星星說：「這幾頁要寫上每座島自己的歌，大合唱才唱得起來。可是星星停了好久，島上靠能量水晶運轉的設備都壞了，大家忙著修，沒有心情唱。」一起去幫島民修好吧！','出發',()=>location.reload());
  };

  /* 包住 show：切到修理頁、歌之書時才畫內容 */
  const _show=show;
  window.show=show=function(v){_show(v);try{if(B2&&v==='fix')renderFix();if(B2&&v==='songs')renderSongs();}catch(e){}};

  if(!B2){   /* 第一冊：修理頁、歌之書不開放 */
    const h=location.hash.slice(1);if(h==='fix'||h==='songs')go('map');
    return;
  }
  decorateMap();
  window.openSheet=function(I){
    const k='第 '+I.n+' 島';
    if(I.n<=FIX)sheet(IMG['s04'],k,I.name+'・修好了',DATA[I.n].done,'看修理紀錄',()=>openFix(I.n),'翻閱日記',()=>openIsle(I.n));
    else if(I.n===NEXT)sheet(IMG['s07'],k,I.name,DATA[I.n].wish+' 再 '+(NEED-JAR)+' 顆星星糖就能修好。','前往修理',()=>openFix(I.n),'翻閱日記',()=>openIsle(I.n));
    else sheet(IMG['s12'],k,I.name,'要先修好前面的島。','翻閱日記',()=>openIsle(I.n));
  };

  const h=location.hash.slice(1);if(h==='fix'||h==='songs')show(h);
  if(B2Q>=0)toast('第二冊預覽：已修好 '+FIX+' 座，不存檔');
  if(FPEND.length){
    const a=FPEND[0],b=FPEND[FPEND.length-1];
    setTimeout(()=>sheet(IMG['s04'],a===b?'第 '+a+' 島':'第 '+a+'～'+b+' 島',(a===b?nm(a):'這幾座島')+'修好了！',
      (a===b?DATA[a].done+' ':'')+'島民把自己的歌寫進了《歌之書》，還送上謝禮金幣 '+(30*FPEND.length)+'。','看歌之書',()=>go('songs')),500);
  }
})();
