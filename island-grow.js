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
  st.textContent='.gw{position:absolute;inset:0;pointer-events:none}.gw img{position:absolute;display:block;transition:opacity 1s}.gw i{position:absolute;opacity:0;background:radial-gradient(closest-side,rgba(255,232,150,.75),rgba(255,214,107,.3) 55%,transparent);animation:gwg 1.2s ease-out}@keyframes gwg{40%{opacity:1}}'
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
  /* 先畫「上次看到的樣子」，等地圖真的在畫面上、沒有彈窗擋住，再一階一階長到現在的階段。
     看過的階段記在 olm_elf_v1.grow（只管要不要播動畫）；預覽只記在這一頁。 */
  const pics={},CALM=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
  let seen=null,busy=false,timer=0;
  function loadSeen(){if(seen)return;seen={};if(B2Q<0)try{Object.assign(seen,(OLMSave.read('olm_elf_v1')||{}).grow||{});}catch(e){}}
  function saveSeen(){if(B2Q<0)try{OLMSave.patch('olm_elf_v1',o=>{o.grow=Object.assign({},seen);});}catch(e){}}
  function put(i,n,s,fade){   /* 疊上第 s 階的圖；fade＝慢慢浮現，浮現完才拿掉前一階 */
    return new Promise(ok=>{
      const old=pics[n],im=document.createElement('img'),r=Y[Math.floor(i/3)];im.alt='';
      im.style.cssText='left:'+X[i%3]/MW*100+'%;top:'+r[0]/MH*100+'%;width:'+470/MW*100+'%;height:'+r[1]/MH*100+'%;opacity:0';
      const done=()=>{if(old)old.remove();ok();};
      im.onload=()=>{if(!fade||CALM){im.style.transition='none';im.style.opacity=1;done();return;}
        im.getBoundingClientRect();im.style.opacity=1;const gl=document.createElement('i');gl.style.cssText=im.style.cssText;gl.style.opacity='';layer.appendChild(gl);setTimeout(()=>gl.remove(),1250);setTimeout(done,1000);};
      im.onerror=()=>{im.remove();if(pics[n]===im)pics[n]=old;ok();};   /* 圖載不到就看原本的地圖 */
      pics[n]=im;layer.appendChild(im);im.dataset.s=s;im.src=src(n,s);
    });
  }
  function draw(){
    loadSeen();if(busy)return;
    ISLES.forEach((I,i)=>{const n=I.n,s=Math.min(stage(n),seen[n]||0),im=pics[n];
      if(!s){if(im){im.remove();delete pics[n];}}
      else if(!im||im.dataset.s!==String(s))put(i,n,s,false);});
    clearTimeout(timer);if(ISLES.some(I=>stage(I.n)>(seen[I.n]||0)))timer=setTimeout(waitGrow,500);
  }
  function free(){   /* 地圖看得到、沒有彈窗 */
    const h=document.getElementById('gw-help'),r=atlas.getBoundingClientRect();
    return !document.getElementById('v-map').hidden&&document.getElementById('layer').hidden&&!(h&&!h.hidden)&&!document.hidden&&r.top<innerHeight*.6&&r.bottom>innerHeight*.3;
  }
  function waitGrow(){clearTimeout(timer);if(busy)return;if(!free()){timer=setTimeout(waitGrow,400);return;}grow();}
  async function grow(){
    busy=true;
    for(let s=1;s<=3;s++){
      const L=ISLES.map((I,i)=>[I.n,i]).filter(([n])=>stage(n)>=s&&(seen[n]||0)<s);
      if(!L.length)continue;
      await Promise.all(L.map(([n,i])=>put(i,n,s,true)));L.forEach(([n])=>{seen[n]=s;});
      if(!CALM)await new Promise(r=>setTimeout(r,500));
    }
    busy=false;saveSeen();
  }
  function replay(){if(busy)return;seen={};draw();}   /* 看完使用解說，從剛修好的樣子重新長一次 */

  /* 使用解說 */
  let help=null,back=null;
  function closeHelp(){help.hidden=true;if(back)try{back.focus({preventScroll:true});}catch(e){}
    try{atlas.scrollIntoView({block:'start',behavior:CALM?'auto':'smooth'});}catch(e){}replay();}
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
  window.show=function(v){const r=_show.apply(this,arguments);if(v==='map'){setTimeout(firstTime,900);draw();}return r;};

  setTimeout(firstTime,400);setTimeout(draw,450);
})();
