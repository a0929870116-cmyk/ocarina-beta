/* 陶笛失落地圖｜樂譜頁的四項設定（practice-set.js，全域 OLM_SET）：模式、速度、樂器、音量
   weekly-practice.html、song-practice.html 共用；選擇存在 olm_set_v1（只留在這支裝置、不上雲）。
   速度滑軌 50～100%：100% ＝曲子原速或老師指定的速度；沒選過時，預設最接近 ♩=60 的格子（老師有指定就用 100%）。 */
(function(g){
'use strict';
const KEY='olm_set_v1';
const MODES=[
  ['follow','跟著吹','示範旋律和伴奏陪你一起吹。'],
  ['listen','聆聽','先聽一遍，這次不用吹，也不算次數。'],
  ['solo','單獨吹奏','只有節拍聲，自己吹吹看。'],
  ['acc','跟著伴奏吹','只有伴奏，旋律交給你。']];
let o={},base=60,key='',def=100,box=null,cb=null,locked=false,once='',byBpm=false;   /* byBpm：開放版直接顯示、調整每分鐘幾拍（BPM），存檔仍存百分比 */
const q=s=>box.querySelector(s);
const num=(v,lo,hi,d)=>{v=Number(v);return v>=lo&&v<=hi?v:d;};
function load(){o=OLMSave.read(KEY);if(!MODES.some(m=>m[0]===o.mode))o.mode='follow';if(!OLM_ACC.INST.some(i=>i[0]===o.inst))o.inst='piano';o.vol=num(o.vol,10,100,60);if(!o.spd||typeof o.spd!=='object')o.spd={};}
function save(){OLMSave.patch(KEY,d=>{Object.assign(d,o);});}
function pct(){return num(o.spd[key],50,100,def);}
function bpm(){return Math.round(base*pct()/100);}
function fill(r){r.style.setProperty('--p',((r.value-r.min)/(r.max-r.min)*100)+'%');}
function render(){
  if(!box)return;
  const m=MODES.find(x=>x[0]===o.mode);
  q('#psMode').value=o.mode;q('#psInst').value=o.inst;
  const s=q('#psSpd'),v=q('#psVol');if(byBpm){s.min=Math.ceil(base/2);s.max=base;s.step=1;s.value=bpm();}else s.value=pct();v.value=o.vol;fill(s);fill(v);
  q('#psSpdT').textContent=byBpm?bpm():pct()+'%';s.setAttribute('aria-valuetext',pct()+'%，每分鐘 '+bpm()+' 拍');
  q('#psVolT').textContent=o.vol+'%';
  q('#psTip').textContent=m[2];
  box.querySelectorAll('.ps-music').forEach(e=>{e.hidden=o.mode==='solo';});
  box.querySelectorAll('select,input').forEach(e=>{e.disabled=locked||!!e.dataset.off;});
  if(cb)cb(o.mode);if(g.OLM_SET&&g.OLM_SET.onRender)g.OLM_SET.onRender();
}
function mount(el,onMode){
  box=el;cb=onMode;load();
  const css=document.createElement('style');
  css.textContent='.ps-row{display:grid;grid-template-columns:52px 1fr;align-items:center;gap:10px;margin-top:10px;font-size:15px;font-weight:700}.ps-row[hidden]{display:none}'
    +'.ps-row select{width:100%;min-height:44px;font:inherit;font-size:16px;color:var(--ink);background:#fff;border:2px solid var(--ink-2);border-radius:10px;padding:6px 12px}'
    +'.ps-sl{display:grid;grid-template-columns:1fr 46px;align-items:center;gap:8px}.ps-sl b{text-align:right;font-size:15px;font-weight:700}'
    +'.ps-sl input{-webkit-appearance:none;appearance:none;width:100%;height:44px;margin:0;background:transparent;cursor:pointer}'
    +'.ps-sl input::-webkit-slider-runnable-track{height:10px;border-radius:8px;border:2px solid var(--ink-2);background:linear-gradient(90deg,var(--green) var(--p),#fff var(--p))}'
    +'.ps-sl input::-moz-range-track{height:6px;border-radius:8px;border:2px solid var(--ink-2);background:linear-gradient(90deg,var(--green) var(--p),#fff var(--p))}'
    +'.ps-sl input::-webkit-slider-thumb{-webkit-appearance:none;width:26px;height:26px;margin-top:-10px;border-radius:50%;background:var(--gold-hi);border:2.5px solid var(--ink)}'
    +'.ps-sl input::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:var(--gold-hi);border:2.5px solid var(--ink)}'
    +'.ps-sl input:disabled,.ps-row select:disabled{opacity:.5}.ps-tip{margin:6px 0 0 62px;font-size:13px;color:var(--ink-2)}';
  document.head.appendChild(css);
  const opt=a=>a.map(x=>'<option value="'+x[0]+'">'+x[1]+'</option>').join('');
  box.innerHTML='<div class="ps-row"><label for="psMode">模式</label><select id="psMode">'+opt(MODES)+'</select></div><p class="ps-tip" id="psTip"></p>'
    +'<div class="ps-row"><label for="psSpd">速度</label><div class="ps-sl"><input type="range" id="psSpd" min="50" max="100" step="5"><b id="psSpdT"></b></div></div>'
    +'<div class="ps-row ps-music"><label for="psInst">樂器</label><select id="psInst">'+opt(OLM_ACC.INST)+'</select></div>'
    +'<div class="ps-row ps-music"><label for="psVol">音量</label><div class="ps-sl"><input type="range" id="psVol" min="10" max="100" step="5"><b id="psVolT"></b></div></div>';
  q('#psMode').addEventListener('change',e=>{o.mode=e.target.value;save();render();});
  q('#psInst').addEventListener('change',e=>{o.inst=e.target.value;save();render();});
  q('#psSpd').addEventListener('input',e=>{o.spd[key]=byBpm?+e.target.value/base*100:+e.target.value;render();});q('#psSpd').addEventListener('change',save);
  q('#psVol').addEventListener('input',e=>{o.vol=+e.target.value;render();});q('#psVol').addEventListener('change',save);
  render();
}
/* 換曲子時呼叫：k＝記住速度用的代號，tempo＝原速，teacher＝老師指定的速度（可無），start＝沒調過時的起始速度（可無，開放版運指題用） */
function song(k,tempo,teacher,start){
  key=k+(teacher?'@'+teacher:'');base=teacher||tempo||75;
  def=teacher?100:start?Math.max(50,Math.min(100,start/base*100)):Math.max(50,Math.min(100,Math.round(60/base*20)*5));
  render();
}
g.OLM_SET={useBpm(){byBpm=true;box.querySelector('label[for=psSpd]').textContent='BPM';render();},mount,song,bpm,lock(b){locked=b;render();},/* 開放版的「慢一點／正常速度」：正常＝原速；慢一點＝這首原本建議的起始速度，建議就是原速時用 75% */
  get slow(){return pct()<100;},get locked(){return locked;},setSlow(b){o.spd[key]=b?(def<100?def:75):100;save();render();},get mode(){return once||o.mode;},
  /* 學生版：「聽示範」是自己的按鈕，只聽這一次，不改選好的吹法；設定裡不放「聆聽」，以前存成聆聽的改回跟著吹 */
  noListen(){const e=q('#psMode option[value=listen]');if(e)e.remove();if(o.mode==='listen'){o.mode='follow';save();}render();},listenOnce(fn){once='listen';try{fn();}finally{once='';}},get inst(){return o.inst;},get vol(){return o.vol/100;}};
})(window);
