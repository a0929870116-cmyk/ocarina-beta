/* 學生版吹奏舞台（12/27，play-stage.js，全域 OLM_STG）：weekly-practice.html、song-practice.html 共用。
   吹之前：一張譜＋一顆按鈕，設定收進「設定」。吹奏中：以樂譜為主，放得下幾行就放幾行（2～4），島縮小放下面，吹準的音變成星星飛過去。
   譜下面一條是現在的音準：光點偏高往上、偏低往下，停在綠色裡就是準（綠色範圍＝判分的容許值）。
   吹完：先看到島亮了多少，再只說一件要改的事；其他收在「看每個音」。
   只管畫面：判分、次數、星星糖都在原本的頁面和 wk-core.js。開放版（玩家）不使用。
   島的圖 assets/scene：i{島號}b.webp 原色、i{島號}a.webp 還沒亮的月光藍、sky.webp 夜空；由使用者的 12 島星空地圖裁出。
   顏色由下往上回來的高度＝星星罐的比例，和獎勵規則無關。 */
(function(g){
'use strict';
const d=document,$=id=>d.getElementById(id),$$=s=>d.querySelector(s),CALM=g.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
const RH=106;   /* 樂譜一行的高度，和兩頁的 ROW_H 相同 */
const T={wait:n=>n===3?'吹完 3 次，這關就過了':'再吹 '+n+' 次，這關就過了',done:'這關過了！想吹還可以再吹',free:'選一段，吹吹看',freeStar:'吹完一首，就有星星糖',
  once:n=>'吹完第 '+n+' 次！',full:'全部都對！',one:'吹完一遍！',miss:'再試一次',good:'音準和拍子都對了',
  jar:'星星罐滿了！',go:'開始吹',again:n=>'吹第 '+n+' 次',more:'再吹一次',next:'下一個任務',map:'回地圖',lit:'去點亮島',fix:'去修好島',listen:'聽示範',set:'設定',all:'看每個音',less:'收起來',swap:'換一首',close:'好了',hi:'偏高',mid:'準',lo:'偏低',tip:'光點停在綠色裡，<br>就是吹準了'};
let o=null,cur=null,hits=0,hit=[],before=null,row0=-1,vbFull='',rows=1,see=2,paintFn=null;

const css=`
html{background:#F0E3C2}
/* 只有 .wrap 會捲：整頁捲的話，iPhone 會把內容透到最上面的時間列後面 */
.stg{background:#F0E3C2;padding:0;height:100%;overflow:hidden}
.stg::before{content:"";position:fixed;z-index:5;left:0;right:0;top:0;height:calc(14px + env(safe-area-inset-top));background:var(--braid) 0 100%/28px 14px repeat-x #F0E3C2}
.stg .wrap{display:flex;flex-direction:column;box-sizing:border-box;position:fixed;left:0;right:0;top:calc(14px + env(safe-area-inset-top));bottom:0;padding:8px 8px 0;overflow:hidden auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}
.stg .wrap>*{flex:none}
.stg .card{border-radius:10px}
.stg #taskCard,.stg #protoNote,.stg #scoreH,.stg #resCard>h2,.stg #resCard .sum,.stg #liveBox,.stg #legend{display:none!important}
.stg #allCard .sum{display:flex!important}.stg.stg-all #legend{display:flex!important}
.stg #back{align-self:flex-start;min-width:44px;min-height:44px;margin:0 0 0 -4px;padding:0 6px;font-size:16px;position:absolute;left:14px}
.stg h1{font:400 25px/1.3 Iansui,'Noto Sans TC',sans-serif;margin:0 0 0 74px;min-height:44px;display:flex;align-items:center;padding-right:8px}
.stg-say{display:flex;align-items:center;gap:10px;margin:4px 10px 10px;min-height:44px;font-size:17px;font-weight:700;line-height:1.35}
.stg-say img,.stg #fixBox img,.stg-tip img{height:44px;width:auto;flex:none}.stg-say span:first-of-type{flex:1}
.stg-st{display:flex;gap:2px;flex:none}.stg-st svg{width:26px;height:26px;display:block}
.stg #scoreCard{background:#FBF3DC;border:3px solid var(--ink);box-shadow:0 3px 0 #3A2A1A33;padding:14px 7px 8px;margin:0 0 12px;position:relative}
.stg #scoreCard::before{content:"";position:absolute;inset:4px;border:1.5px solid var(--gold);border-radius:5px;pointer-events:none;background:radial-gradient(circle at 5px 5px,var(--gold) 0 3px,transparent 4px),radial-gradient(circle at calc(100% - 5px) 5px,var(--gold) 0 3px,transparent 4px),radial-gradient(circle at 5px calc(100% - 5px),var(--gold) 0 3px,transparent 4px),radial-gradient(circle at calc(100% - 5px) calc(100% - 5px),var(--gold) 0 3px,transparent 4px)}
.stg #scoreCard .segs{margin:4px 8px 6px;position:relative}.stg .segs button{border-width:1.5px}.stg .segs button[aria-pressed=false]{background:none}
.stg .score rect{rx:8px}
.stg #ctlCard{background:linear-gradient(#F0E3C200,#F0E3C2 16px);border:0;box-shadow:none;border-radius:0;margin:auto -8px 0;padding:16px 24px calc(8px + env(safe-area-inset-bottom));position:sticky;bottom:0;z-index:4}
.stg .btn{border-radius:12px;box-shadow:0 3px 0 #3A2A1A44}
.stg #goBtn,.stg #stgNext{min-height:62px;font:400 23px/1.2 Iansui,'Noto Sans TC',sans-serif}
.stg #stopBtn,.stg #goBtn.sub{min-height:52px;font:700 17px/1.2 'Noto Sans TC',sans-serif;background:none;border:2px solid var(--ink-2);box-shadow:none;margin-top:0!important}
.stg #goBtn.sub{margin-top:10px!important}
.stg-act{display:grid;grid-template-columns:1fr 1.5px 1fr;align-items:center;margin-top:4px}.stg-act i{height:22px;background:#C8963A}
.stg-act button{min-height:48px;border:0;background:none;font:700 17px/1.2 'Noto Sans TC',sans-serif;color:var(--ink);cursor:pointer}
.stg-scene{position:relative;overflow:hidden;background:#1F284F url(assets/scene/sky.webp) center/760px 420px;border:3px solid var(--ink);border-radius:10px;box-shadow:0 3px 0 #3A2A1A33;display:none}
.stg-scene::after{content:"";position:absolute;inset:0;border-radius:7px;box-shadow:inset 0 0 0 4px #FBF3DC,inset 0 0 0 5.5px #C8963A;pointer-events:none}
.stg-isle{position:absolute;left:50%;top:50%;height:96%;aspect-ratio:520/534;transform:translate(-50%,-50%)}
.stg-isle div{position:absolute;inset:0;background:center/100% 100% no-repeat}
.stg-isle .on{-webkit-mask-image:linear-gradient(transparent 46%,#000 54%);mask-image:linear-gradient(transparent 46%,#000 54%);-webkit-mask-size:100% 210%;mask-size:100% 210%;transition:-webkit-mask-position 1.6s ease-in-out,mask-position 1.6s ease-in-out}
.stg-isle.hi{animation:stgp .5s ease-out}@keyframes stgp{40%{transform:translate(-50%,-50%) scale(1.03)}}
.stg-elf{position:absolute;left:5%;bottom:7%;height:30%;max-height:76px}
.stg-scene .sf{position:absolute;width:15px;height:15px;margin:-7px 0 0 -7px}
.stg-fly{position:fixed;z-index:9;width:26px;height:26px;margin:-13px 0 0 -13px;pointer-events:none}
.stg #count,.stg #live{position:relative}
.stg-cd{position:absolute;z-index:2;left:50%;top:50%;transform:translate(-50%,-50%);min-width:176px;padding:10px 20px 12px;border-radius:12px;background:#FBF3DCF2;border:2px solid var(--ink);text-align:center}
.stg-cd .count{font:400 52px/1.1 Iansui,'Noto Sans TC',sans-serif;min-height:0}.stg-cd .live{font-size:17px;font-weight:700;color:var(--ink);min-height:0;white-space:nowrap}
.stg-cd .live:empty{display:none}
.stg-jar{position:absolute;z-index:2;left:14px;top:14px;display:none;align-items:center;gap:6px;height:40px;padding:0 14px 0 10px;border-radius:20px;background:#FBF3DC;border:2px solid var(--ink);font-size:17px;font-weight:700}.stg-jar svg{width:22px;height:22px}
.stg-jar small{font-size:15px;color:var(--ink-2);font-weight:500;margin-left:4px}
/* 吹奏中 */
.stg-play #back,.stg-play h1,.stg-play .stg-say,.stg-play .segs,.stg-play .stg-act,.stg-play #inapp,.stg-play #mockNote{display:none!important}
.stg-play .wrap{overflow:hidden}
.stg-play .stg-scene{display:block;flex:1 1 124px;min-height:52px;max-height:150px}.stg-play:not(.stg-hear) #scoreCard{margin-bottom:10px}.stg-play.stg-hear .stg-scene{min-height:96px}
.stg-play #scoreCard{margin-top:auto}.stg-play #ctlCard{margin-top:0;margin-bottom:auto}
.stg-play .stg-elf{height:46%}.stg-play .stg-cd{padding:4px 18px 8px}.stg-play .stg-cd .count{font-size:42px}
/* 現在的音準 */
.stg-pit{display:none;position:relative;height:78px;margin:0 0 10px;box-sizing:border-box;background:#FBF3DC;border:3px solid var(--ink);border-radius:10px;box-shadow:0 3px 0 #3A2A1A33;overflow:hidden}
.stg-play:not(.stg-hear) .stg-pit{display:block}
.stg-pit .zn{position:absolute;left:0;right:0;top:32%;height:36%;background:#CADDBC;transition:background .15s}.stg-pit[data-s=in] .zn{background:#A9CC9B}
.stg-pit>span{position:absolute;left:12px;transform:translateY(-50%);font-size:15px;font-weight:700;line-height:1;color:var(--ink-2)}.stg-pit .zn+span{color:var(--green)}
.stg-pit canvas{position:absolute;left:58px;top:0;width:calc(100% - 58px);height:100%}
.stg-pit p{display:none;margin:0;font-size:17px;font-weight:700;line-height:1.4}
.stg-play:not(.stg-hear) .stg-pit.cd{display:flex;align-items:center;justify-content:center;gap:18px}
.stg-pit.cd>.zn,.stg-pit.cd>span,.stg-pit.cd>canvas{display:none}.stg-pit.cd p{display:block}
.stg-play .stg-pit .stg-cd{position:static;transform:none;min-width:0;padding:0 18px 0 0;border:0;border-right:1.5px solid var(--gold);border-radius:0;background:none}
/* 吹完 */
.stg-res .stg-scene{display:block;height:clamp(170px,33vh,270px);margin-bottom:10px;order:1}
.stg-res .stg-hd{order:2}.stg-res #scoreCard{order:3}.stg-res #resCard{order:4}.stg-res #ctlCard{order:5}
.stg-res #back,.stg-res h1,.stg-res .stg-say,.stg-res .segs,.stg-res .stg-elf{display:none!important}
.stg-res .stg-jar{display:flex}
.stg-hd{display:none;align-items:center;justify-content:space-between;margin:0 10px 8px;font:400 26px/1.3 Iansui,'Noto Sans TC',sans-serif}.stg-hd .stg-st svg{width:32px;height:32px}
.stg-res .stg-hd{display:flex}
.stg-res #scoreCard{margin-bottom:10px}.stg-miss #scoreCard{display:none}
.stg #resCard{background:none;border:0;box-shadow:none;padding:0 10px;margin:0 0 6px}
.stg #verdict{font-size:15px;font-weight:500;text-align:left;color:var(--ink-2)!important;margin:0 0 6px}.stg #verdict.mute{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0}
.stg-miss #verdict{font-size:17px;font-weight:700;color:var(--ink)!important}
.stg #fixBox,.stg-tip{display:grid;grid-template-columns:auto 1fr;column-gap:12px;align-items:center;border:0;background:none;padding:0;margin:0;text-align:left}
.stg #fixBox img{grid-row:1/3}.stg #fixHead,.stg-tip b{font-size:17px;font-weight:700;line-height:1.35;align-self:end}.stg #fixHow{font-size:17px;line-height:1.35;align-self:start;margin:0!important}
#allCard{display:none;order:9;background:#FBF3DC;border:2px solid var(--ink-2);border-radius:10px;padding:14px 12px;margin:6px 0 14px}
.stg-all #allCard{display:block}.stg-all #ctlCard{position:static}
#allCard .stat{display:block;margin-top:10px}#allCard .stat span{display:block}
/* 設定 */
.stg-sheet{position:fixed;z-index:20;inset:0;display:none;align-items:flex-end;background:#2A1D10B0}.stg-sheet.on{display:flex}
.stg-sheet>div{box-sizing:border-box;width:min(100% - 20px,480px);max-height:90vh;overflow:auto;margin:0 auto calc(10px + env(safe-area-inset-bottom));padding:18px 20px 20px;background:#FBF3DC;border:3px solid var(--ink);border-radius:12px;box-shadow:inset 0 0 0 4px #FBF3DC,inset 0 0 0 5.5px #C8963A}
.stg-sheet h2{font:400 23px/1.3 Iansui,'Noto Sans TC',sans-serif;margin:0}.stg-sheet .btn{margin-top:16px;font:400 21px/1.2 Iansui,'Noto Sans TC',sans-serif}
.stg [hidden]{display:none!important}
`;
/* 編織星（和開放版首頁同一顆）；c＝亮的 */
function knot(on){const P=k=>{const a=(-90+72*k)*Math.PI/180;return[32+Math.cos(a)*26,34+Math.sin(a)*26];},seg=(k,s,e)=>{const p=P(k),q=P(k+2),f=t=>(p[0]+(q[0]-p[0])*t).toFixed(1)+' '+(p[1]+(q[1]-p[1])*t).toFixed(1);return 'M'+f(s)+'L'+f(e);};
  const ink=on?'#3A2A1A':'#A08759',fill=on?'#E8B23E':'#FBF3DC',ln=(p,c,w,cap)=>'<path d="'+p+'" stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="'+cap+'" stroke-linejoin="round" fill="none"/>',all='M'+[0,2,4,1,3].map(k=>P(k).map(v=>v.toFixed(1)).join(' ')).join('L')+'Z';
  let h=(on?'<path d="'+all+'" fill="#FFE9A6"/>':'')+ln(all,ink,9,'round')+ln(all,fill,5,'round');for(let k=0;k<5;k++)h+=ln(seg(k,.29,.47),ink,9,'butt')+ln(seg(k,.27,.49),fill,5,'butt');
  return '<svg viewBox="0 0 64 64" aria-hidden="true">'+h+'</svg>';}
const STAR=(f,s)=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.500l2.900 6.200 6.700.8-5 4.600 1.400 6.700L12 17.400l-6 3.400 1.400-6.700-5-4.600 6.700-.8z" fill="'+f+'"'+(s?' stroke="'+s+'" stroke-width="1.800" stroke-linejoin="round"':'')+'/></svg>';
const ELF='<img src="assets/tour/elf.webp" alt="">';
const stars=n=>[0,1,2].map(i=>knot(i<n)).join('');
const mk=(cls,html,tag)=>{const e=d.createElement(tag||'div');e.className=cls;e.innerHTML=html||'';return e;};

/* 正在點亮（第二冊：正在修）的島和星星罐 */
function isle(){
  const s=OLMSave.read(OLMSave.K.TEST),b2=s.book===2&&(s.open|0)>=12,done=b2?s.fix|0:s.open|0,need=b2?30:OLM_WK.NEED_STAR,jar=s.jar|0;
  return {n:Math.min(12,done+1),b2,need,jar,p:done>=12?1:Math.min(1,jar/need),end:done>=12};
}
let isleEl=null;
function showIsle(I,p){
  if(isleEl.dataset.n!==String(I.n)){isleEl.dataset.n=I.n;isleEl.innerHTML='<div style="background-image:url(assets/scene/i'+I.n+'a.webp)"></div><div class="on" style="background-image:url(assets/scene/i'+I.n+'b.webp)"></div>';}
  const v='0 '+Math.max(0,Math.min(1,p))*100+'%';const e=isleEl.lastChild;   /* 遮罩是兩倍高：0％＝全暗、100％＝全亮 */
  e.style.webkitMaskPosition=e.style.maskPosition=v;
}

function mount(opt){
  o=opt;const st=mk('',css,'style');d.head.append(st);
  const l=d.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?family=Iansui&family=Noto+Sans+TC:wght@400;500;700&display=swap';d.head.append(l);
  d.documentElement.style.setProperty('--braid',BRAID);d.body.classList.add('stg');
  const wrap=$$('.wrap'),sc=$('score').closest('.card'),ctl=$('ctlCard');sc.id='scoreCard';sc.querySelector('h2').id=sc.querySelector('h2').id||'scoreH';sc.querySelector('h2').hidden=true;
  $$('h1').textContent=o.title;$('back').textContent=o.free?'← 換歌':'← 返回';
  const say=mk('stg-say',ELF+'<span></span><span class="stg-st"></span>');say.id='stgSay';wrap.insertBefore(say,sc);
  const scene=mk('stg-scene','<div class="stg-isle"></div><img class="stg-elf" src="assets/tour/elf.webp" alt=""><div class="stg-sfs"></div><div class="stg-cd"></div><div class="stg-jar"></div>');scene.id='stgScene';sc.after(scene);
  pit=mk('stg-pit','<div class="zn"></div><span style="top:50%">'+T.mid+'</span><span style="top:17%">'+T.hi+'</span><span style="top:83%">'+T.lo+'</span><canvas></canvas><p>'+T.tip+'</p>');pit.id='stgPit';pit.setAttribute('aria-hidden','true');sc.after(pit);
  scene.setAttribute('aria-hidden','true');isleEl=scene.firstChild;
  $$('.stg-cd').append($('count'),$('live'));
  const hd=mk('stg-hd','<span></span><span class="stg-st"></span>');hd.id='stgHd';scene.after(hd);
  /* 吹完：一句話在按鈕上面，其他收起來 */
  const res=$('resCard');hd.after(res);$('fixBox').insertAdjacentHTML('afterbegin',ELF);
  const tip=mk('stg-tip',ELF+'<b></b>');tip.id='stgTip';tip.hidden=true;res.append(tip);
  const all=mk('','','section');all.id='allCard';ctl.after(all);all.append(res.querySelector('.sum'),$('offTxt'));if($('fbTxt'))all.append($('fbTxt'));all.append($('errList'),$$('#taskCard .stat'));
  /* 設定收進視窗 */
  const sh=mk('stg-sheet','<div role="dialog" aria-label="設定"><h2>'+T.set+'</h2></div>');sh.id='stgSheet';d.body.append(sh);
  const box=sh.firstChild,ok=mk('btn',T.close,'button');ok.type='button';box.append($('setBox'),ctl.querySelector('.adv'),ok);
  const close=()=>sh.classList.remove('on');ok.onclick=close;sh.onclick=e=>{if(e.target===sh)close();};
  ctl.querySelectorAll('.hint').forEach(e=>{e.hidden=true;});
  const act=mk('stg-act','<button type="button"></button><i></i><button type="button"></button>');ctl.append(act);
  const nx=mk('btn','','button');nx.type='button';nx.id='stgNext';nx.hidden=true;$('goBtn').before(nx);
  OLM_SET.noListen();idle();
}
function acts(a,b){const [x,,y]=$$('.stg-act').children;x.textContent=a[0];x.onclick=a[1];y.textContent=b[0];y.onclick=b[1];}
function say(){const n=o.count(),t=o.free?(o.candyOn()?T.freeStar:T.free):n>=3?T.done:T.wait(3-n);$('stgSay').children[1].textContent=t;$('stgSay').children[2].innerHTML=stars(n);}
function crop(r,n){   /* 只看第 r 行起的 n 行 */
  const s=$('score');if(r===row0)return;row0=r;const w=vbFull.split(' ')[2];s.setAttribute('viewBox',r<0?vbFull:'0 '+(r*RH+6)+' '+w+' '+(n*RH+(n===1?6:10)));
}
/* 換曲子、換段落後重新量樂譜 */
function redraw(){vbFull=$('score').getAttribute('viewBox');row0=-1;rows=Math.max(1,Math.round((vbFull.split(' ')[3]-22)/RH));if(!d.body.classList.contains('stg-play'))idle();}
function idle(){
  d.body.classList.remove('stg-play','stg-res','stg-all','stg-miss');if(vbFull){row0=-2;crop(-1);}
  $('stgNext').hidden=true;$('goBtn').classList.remove('sub');goText();say();
  acts([T.listen,()=>OLM_SET.listenOnce(()=>$('goBtn').click())],[T.set,()=>$('stgSheet').classList.add('on')]);
}
function goText(t){if(!d.body.classList.contains('stg-res')||t)$('goBtn').textContent=t||T.go;}

function begin(r){
  if(!vbFull)redraw();cur=null;hits=0;hit=[];before=isle();showIsle(before,before.p);
  d.body.classList.remove('stg-res','stg-all','stg-miss');d.body.classList.add('stg-play');d.body.classList.toggle('stg-hear',!!r.listen);pitOn(!r.listen);$$('.stg-sfs').innerHTML='';$$('.stg-cd').hidden=false;$('stopBtn').textContent=r.listen?'停止':'先停下來';
  $('stgNext').hidden=true;$('goBtn').classList.remove('sub');row0=-2;$$('.wrap').scrollTop=0;see=fit();crop(rows>see?0:-1,see);
}
/* 扣掉上下和島最少要的高度，剩下的放得下幾行譜 */
function fit(){
  const s=$('score'),h=s.getBoundingClientRect(),px=h.width/vbFull.split(' ')[2]*RH,w=$$('.wrap');
  const left=w.clientHeight-parseFloat(getComputedStyle(w).paddingTop)-$('ctlCard').offsetHeight-($('scoreCard').offsetHeight-h.height)-(pit.offsetHeight?pit.offsetHeight+72:108);   /* 島 52（聽示範 96）＋間隔；譜優先，島讓位 */
  for(let n=4;n>2;n--)if((n>=rows?+vbFull.split(' ')[3]:n*RH+10)/RH*px<=left)return n;
  return 2;
}
/* 正在吹的數字放大：直接改字級，不用 transform（iPhone Safari 會把縮放的 SVG 文字畫到別的地方） */
function big(n,on){
  if(!n||n.rest)return;
  const e=n.num;if(!e.dataset.fs)e.dataset.fs=e.getAttribute('font-size');
  const f=+e.dataset.fs;e.setAttribute('font-size',on?f*1.32:f);e.setAttribute('dy',on?f*.26:0);
}
const rowOf=n=>Math.round((n.top-30)/RH);
/* 換到下一個該吹的音：上一個吹準了就變綠、送一顆星星 */
function at(n){
  if(n===cur)return;$$('.stg-cd').hidden=true;pit.classList.remove('cd');
  if(cur){big(cur,0);const a=hit.sort((x,y)=>x-y);if(a.length>=4&&Math.abs(a[a.length>>1])<=o.tol()){o.paint(cur,'var(--green)','');fly(cur);}}
  lamp(false);cur=n;hit=[];if(P){P.wait=0;pit.dataset.s='';if(!n||n.rest)P.live=false;}if(!n)return;
  big(n,1);
  if(rows>see)crop(Math.min(rowOf(n),rows-see),see);
}
/* 現在的音準：光點上下＝偏高偏低，不寫數字。範圍內照比例，超出後越遠越擠，才不會跑出框 */
let pit=null,P=null;
const ZN=.36,BK=['#2E5B46','#C0701F'],lamp=on=>{if(cur)cur.hl.setAttribute('fill',on?'#A9CC9B':'var(--gold-hi)');};   /* 吹準時，現在這個音的底色也變綠 */
function yOf(c){const t=o.tol(),a=Math.abs(c),v=a<=t?ZN*a/t:ZN+(.76-ZN)*(1-Math.exp((t-a)/90));return c<0?v:-v;}   /* -1 最上面、1 最下面 */
function pitOn(on){
  if(P)cancelAnimationFrame(P.raf);
  P=null;pit.classList.toggle('cd',on);pit.dataset.s='off';if(on)pit.prepend($$('.stg-cd'));else $('stgScene').append($$('.stg-cd'));
  if(on)P={c:0,to:0,live:false,lit:0,al:.3,t:0,wait:0,tr:[],cv:pit.querySelector('canvas'),raf:requestAnimationFrame(pitDraw)};
}
function pitDraw(now){
  if(!P)return;P.raf=requestAnimationFrame(pitDraw);
  const dt=Math.min(.1,P.t?(now-P.t)/1000:0),W=P.cv.clientWidth,H=P.cv.clientHeight,q=Math.min(3,g.devicePixelRatio||1);P.t=now;if(!W)return;
  if(P.cv.width!==Math.round(W*q)){P.cv.width=Math.round(W*q);P.cv.height=Math.round(H*q);}
  if(P.live)P.c+=(P.to-P.c)*(1-Math.exp(-dt/.09));   /* 慢慢滑過去，不抖；沒聲音就停在原地變淡 */
  const ok=P.live&&Math.abs(P.c)<=o.tol(),st=!P.live?'off':ok?'in':P.c>0?'hi':'lo';
  if(st!==pit.dataset.s){pit.dataset.s=st;lamp(ok);}
  P.al+=((P.live?1:.3)-P.al)*(1-Math.exp(-dt/.12));P.lit+=((ok?1:0)-P.lit)*(1-Math.exp(-dt/.08));
  const k=P.cv.getContext('2d'),x=W*.66,y=H/2*(1+yOf(P.c));k.setTransform(q,0,0,q,0,0);k.clearRect(0,0,W,H);
  P.tr.forEach(e=>{e.x-=dt*46;});P.tr=P.tr.filter(e=>e.x>0);if(!CALM)P.tr.push({x,y,ok,on:P.live});
  k.lineWidth=4;k.lineCap='round';
  for(let i=1;i<P.tr.length;i++){const a=P.tr[i-1],b=P.tr[i];if(!a.on||!b.on)continue;k.globalAlpha=.5*b.x/x;k.strokeStyle=BK[b.ok?0:1];k.beginPath();k.moveTo(a.x,a.y);k.lineTo(b.x,b.y);k.stroke();}
  if(P.lit>.02){k.globalAlpha=P.lit*P.al*.75;k.fillStyle='#FFE08A';k.beginPath();k.arc(x,y,17,0,7);k.fill();}
  k.globalAlpha=P.al;k.fillStyle=P.live?BK[ok?0:1]:'#6B5138';k.strokeStyle='#FBF3DC';k.lineWidth=2.5;k.beginPath();k.arc(x,y,10,0,7);k.fill();k.stroke();k.globalAlpha=1;
}
/* 剛換音的前 0.08 秒不跟，避免上一個音的尾巴讓光點亂跳 */
function pitch(n,c){if(!cur||n!==cur)return;hit.push(c);if(!P)return;const t=performance.now();if(!P.wait)P.wait=t+80;if(t>=P.wait){P.to=c;P.live=true;}}
function quiet(){if(P)P.live=false;}
function fly(n){
  const S=$('stgScene').getBoundingClientRect(),a=n.num.getBoundingClientRect(),k=hits++,ang=k*2.4,rad=.30+.13*((k*7)%5)/5;
  let y=.47+Math.sin(ang)*rad;const x=.5+Math.cos(ang)*rad*1.02,top=S.top+10;if(x<.27&&y>.4)y=.14+.04*(k%4);   /* 不落在精靈身上 */
  const put=()=>{if(k>=40)return;const e=mk('sf',STAR('#FFDF8A'));e.style.cssText='left:'+x*100+'%;top:'+y*100+'%;opacity:'+(.65+.35*((k*3)%4)/3);$$('.stg-sfs').append(e);};
  if(CALM||!Element.prototype.animate)return put();
  const f=mk('stg-fly',STAR('#E8BC58','#3A2A1A'));f.style.left=a.left+a.width/2+'px';f.style.top=top+'px';d.body.append(f);
  const dx=S.left+S.width*x-a.left-a.width/2,dy=S.top+S.height*y-top;   /* 從島的上緣出發，不飛過樂譜 */
  f.animate([{transform:'none'},{transform:'translate('+dx*.35+'px,-4px) scale(1.1)',offset:.3},{transform:'translate('+dx+'px,'+dy+'px) scale(.6)'}],{duration:750,easing:'ease-in'}).onfinish=()=>{f.remove();put();isleEl.classList.remove('hi');void isleEl.offsetWidth;isleEl.classList.add('hi');};
}
function end(){pitOn(false);lamp(false);big(cur,0);cur=null;d.body.classList.remove('stg-play');if(!d.body.classList.contains('stg-res'))idle();else if(paintFn)paintFn();}

/* r：{counted,perfect,note（要改的那個音，可無）,paint(all)} */
function result(r){
  const I=isle(),n=o.count(),add=I.jar-before.jar,b=d.body.classList;b.add('stg-res');b.toggle('stg-miss',!r.counted);
  $('stgHd').children[0].textContent=!r.counted?T.miss:r.perfect?T.full:o.free?T.one:n<=3?T.once(o.runs()):T.one;$('stgHd').children[1].innerHTML=stars(n);
  $$('.stg-jar').innerHTML=STAR('#E8BC58','#3A2A1A')+(add>0?'<span>＋'+add+'</span>':'')+(I.end?'':'<small>'+Math.min(I.jar,I.need)+'／'+I.need+'</small>');
  const v=$('verdict'),full=I.jar>=I.need&&!I.end;v.classList.toggle('mute',r.counted&&!/今天|明天|水晶/.test(v.textContent));
  const tip=$('stgTip'),h=!$('fixBox').hidden,li=$('errList').querySelector('li[data-i]');tip.hidden=h||!r.counted;
  tip.lastChild.textContent=li?li.querySelector('b').textContent.replace(/（.*/,'')+'，'+li.querySelector('.tag').textContent:T.good;
  let all=false;paintFn=()=>r.paint(all);
  const one=()=>{row0=-2;crop(rows>1?(r.note?rowOf(r.note):0):-1,1);};
  $$('.stg-sfs').innerHTML='';showIsle(before,before.p);setTimeout(()=>showIsle(I,I.p),CALM?0:350);
  setTimeout(()=>{   /* 收音區收起來、設定解鎖之後才換按鈕文字 */
    if(!b.contains('stg-res'))return;one();
    const left=!o.free&&OLM_WK.TASKS.find(t=>!OLM_WK.taskDone(OLM_WK.P,t)),done=!o.free&&n>=3,nx=$('stgNext'),map=()=>o.go('game-test.html#map');
    nx.hidden=!(full||done);if(!nx.hidden){nx.textContent=full?(I.b2?T.fix:T.lit):left?T.next:T.map;nx.onclick=full||!left?map:()=>o.go(OLM_WK.taskUrl(left));}
    if(full){$('stgHd').children[0].textContent=T.jar;}
    $('goBtn').classList.toggle('sub',!nx.hidden);goText(!r.counted||o.free||done?T.more:T.again(n+1));
    const tog=()=>{all=!all;b.toggle('stg-all',all);paintFn();if(all){row0=-2;crop(-1);}else one();$$('.stg-act').lastChild.textContent=all?T.less:T.all;if(all)$('scoreCard').scrollIntoView({behavior:CALM?'auto':'smooth'});};
    acts(o.free?[T.swap,()=>$('back').click()]:[T.map,map],[T.all,tog]);$$('.wrap').scrollTop=0;
  },0);
}
const BRAID=`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='28' height='14' fill='none'%3E%3Cg stroke='%23EFE1BF' stroke-width='5.500'%3E%3Cpath d='M0 7C7-1 7-1 14 7s7 8 14 0'/%3E%3C/g%3E%3Cpath d='M0 7C7-1 7-1 14 7s7 8 14 0' stroke='%232E5B46' stroke-width='2.800'/%3E%3Cpath d='M0 7c7 8 7 8 14 0s7-8 14 0' stroke='%23EFE1BF' stroke-width='5.500'/%3E%3Cpath d='M0 7c7 8 7 8 14 0s7-8 14 0' stroke='%23C8963A' stroke-width='2.800'/%3E%3Cpath d='M0 7Q2 4.700 4 3M24 11Q26 9.500 28 7' stroke='%23EFE1BF' stroke-width='5.500'/%3E%3Cpath d='M0 7Q2 4.700 4 3M24 11Q26 9.500 28 7' stroke='%232E5B46' stroke-width='2.800'/%3E%3C/svg%3E")`;
g.OLM_STG={mount,redraw,begin,at,pitch,quiet,end,result,goText,get on(){return !!o;}};
})(window);
