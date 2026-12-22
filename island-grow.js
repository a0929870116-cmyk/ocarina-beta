/* island-grow.js：第二冊「修好的島慢慢長大」（12/22）。由 game-test.html 在 book2.js 之後載入，沿用全域：B2、B2Q、FIX、ISLES、OLMSave、SVK。
   階段 0 剛修好／1 長草／2 開花／3 亮燈＝「島之歌最好的章（銅1 銀2 金3）」和「之後又修好幾座島」取較高者，每次用現有存檔算，不另外存階段。
   圖：assets/grow/i{島號}_{階段}.webp（Gemini 繪，邊緣已羽化），位置＝地圖原圖 1536×2720 的座標。
   使用解說：地圖圖例旁「島怎麼長大的？」；第一次有修好的島時自動出現一次（olm_elf_v1.tips.grow，會上雲）。?b2=N 預覽不寫存檔。 */
(function(){
  'use strict';
  if(typeof B2==='undefined'||!B2)return;
  const X=[16,535,1060],Y=[[90,560],[665,560],[1290,570],[1900,620]],MW=1536,MH=2720,MED={'銅':1,'銀':2,'金':3};
  const NAME=['','長草','開花','亮燈'],MEDAL=['','銅章','銀章','金章'];
  const src=(n,s)=>'assets/grow/i'+n+'_'+s+'.webp';
  function stage(n){
    if(n>FIX)return 0;
    let m=0;try{const b=((OLMSave.read(SVK)||{}).sg||{})[n];m=(b&&MED[b.r])||0;}catch(e){}
    return Math.min(3,Math.max(m,FIX-n));
  }
  function status(n){   /* 點島時的說明：現在長到哪、下一階怎麼來 */
    const s=stage(n);if(s===3)return '燈都亮了，這座島已經是最漂亮的樣子。';
    const need=s+1-(FIX-n),can=FIX+need<=12;
    return ['剛修好，正準備長大。','長草了。','開滿花了。'][s]+(can?'再修好 '+need+' 座島或拿':'挑戰島之歌拿')+MEDAL[s+1]+'，就會'+NAME[s+1]+'。';
  }

  const st=document.createElement('style');
  st.textContent='.gw{position:absolute;inset:0;pointer-events:none}.gw img{position:absolute;display:block;transition:opacity .8s}'
   +'.sheet-row img.gw-pic{width:112px;max-height:none;border-radius:10px;background:#1c2656;border:2px solid var(--gold)}'
   +'.gw-q{font:inherit;font-size:14px;min-height:44px;margin-left:auto;padding:0 4px;border:0;background:none;color:var(--green);text-decoration:underline;text-underline-offset:3px;cursor:pointer}'
   +'#v-map .legend.gw-l{align-items:center}'
   +'.gw-3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:0;padding:0;list-style:none;text-align:center;font-size:16px}'
   +'.gw-3 img{display:block;width:100%;aspect-ratio:470/560;border-radius:10px;background:#1c2656;border:2px solid var(--gold);margin-bottom:4px;box-sizing:border-box}'
   +'.gw-t{margin:0;font-size:16px;line-height:1.6}'
   +'@media (prefers-reduced-motion:reduce){.gw img{transition:none}}';
  document.head.appendChild(st);

  /* 地圖：在底圖和島名之間疊上長大的島 */
  const atlas=document.querySelector('#v-map .atlas'),cellsEl=document.getElementById('cells');
  if(!atlas||!cellsEl)return;
  const layer=document.createElement('div');layer.className='gw';layer.setAttribute('aria-hidden','true');atlas.insertBefore(layer,cellsEl);
  const pics={};
  function draw(){
    ISLES.forEach((I,i)=>{
      const n=I.n,s=stage(n);let im=pics[n];
      if(!s){if(im){im.remove();delete pics[n];}return;}
      if(im&&im.dataset.s===String(s))return;
      if(!im){im=pics[n]=document.createElement('img');im.alt='';const r=Y[Math.floor(i/3)];
        im.style.cssText='left:'+X[i%3]/MW*100+'%;top:'+r[0]/MH*100+'%;width:'+470/MW*100+'%;height:'+r[1]/MH*100+'%;opacity:0';
        im.onload=()=>{im.style.opacity=1;};im.onerror=()=>{im.style.opacity=0;};   /* 圖載不到就看原本的地圖 */
        layer.appendChild(im);}
      im.dataset.s=s;im.src=src(n,s);
    });
  }

  /* 使用解說 */
  let help=null,back=null;
  function closeHelp(){help.hidden=true;if(back)try{back.focus({preventScroll:true});}catch(e){}}
  function openHelp(){
    if(!help){
      help=document.createElement('div');help.id='gw-help';
      help.innerHTML='<div class="scrim"></div><div class="sheet scroll" role="dialog" aria-modal="true" aria-labelledby="gw-h"><div class="sheet-in"><h3 id="gw-h">島會慢慢長大</h3>'
       +'<ul class="gw-3">'+[1,2,3].map(s=>'<li><img src="'+src(1,s)+'" alt="">'+NAME[s]+'</li>').join('')+'</ul>'
       +'<p class="gw-t">修好的島會慢慢長大：先長草，再開花，最後亮燈。</p>'
       +'<p class="gw-t">方法一：每多修好一座島，原本修好的島就長大一階。</p>'
       +'<p class="gw-t">方法二：挑戰島之歌，銅章長草，銀章開花，金章亮燈。</p>'
       +'<p class="gw-t">取比較好的那種算，長大後就不會再變回去。</p>'
       +'<button type="button" class="btn">知道了</button></div></div>';
      document.body.appendChild(help);
      help.querySelector('.scrim').onclick=help.querySelector('.btn').onclick=closeHelp;
      help.addEventListener('keydown',e=>{if(e.key==='Escape')closeHelp();});
    }
    back=document.activeElement;help.hidden=false;help.querySelector('.btn').focus({preventScroll:true});
  }
  const lg=document.querySelector('#v-map .legend');
  if(lg){const b=document.createElement('button');b.type='button';b.className='gw-q';b.textContent='島怎麼長大的？';b.onclick=openHelp;lg.classList.add('gw-l');lg.appendChild(b);}
  function firstTime(){
    if(FIX<1||document.getElementById('v-map').hidden||!document.getElementById('layer').hidden)return;
    try{
      if(B2Q>=0){if(sessionStorage.getItem('olm_grow_pv'))return;sessionStorage.setItem('olm_grow_pv','1');}
      else{const r=OLMSave.read('olm_elf_v1')||{};if(r.tips&&r.tips.grow)return;OLMSave.patch('olm_elf_v1',o=>{o.tips=o.tips||{};o.tips.grow=1;});}
    }catch(e){return;}
    openHelp();
  }

  /* 點修好的島：小圖換成它現在的樣子，說明加上長大進度 */
  const _open=window.openSheet;
  window.openSheet=function(I){
    _open(I);
    const im=document.getElementById('sh-img'),s=stage(I.n);im.classList.toggle('gw-pic',s>0);
    if(I.n<=FIX){if(s)im.src=src(I.n,s);const t=document.getElementById('sh-text');t.textContent=t.textContent+' '+status(I.n);}
  };
  const _sheet=window.sheet;   /* 其他彈窗沿用原本的小圖樣式 */
  if(typeof _sheet==='function')window.sheet=function(){document.getElementById('sh-img').classList.remove('gw-pic');return _sheet.apply(this,arguments);};
  const _show=window.show;     /* 挑戰完島之歌回到地圖時，重算一次 */
  window.show=function(v){const r=_show.apply(this,arguments);if(v==='map'){draw();setTimeout(firstTime,900);}return r;};

  draw();setTimeout(firstTime,1200);
})();
