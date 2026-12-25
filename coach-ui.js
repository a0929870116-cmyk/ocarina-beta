/* 陪練畫面（coach-ui.js，全域 OLM_COACH_UI(kind, back)）：雙吐 T K T K、三吐 T T K、腹振音。內容與規則在 coach.js，這裡只有畫面。
   精靈示範一小節，玩家接著吹一小節，然後選「再一次」或「下一步」。不判對錯，只說聽到什麼。速度直接選 BPM（12/25 使用者）。
   放在 today.html 的 #vCoach；第一次進來會有一句說明，標題旁的燈泡可以重看。 */
(function(g){
'use strict';
const C=g.OLM_COACH,O=g.OLM_OCA,$=id=>document.getElementById(id);
let box=null,back=null,ctx=null,stream=null,an=null,buf=null,run=0,raf=0,dem=null,s=null,did=false;
const css=document.createElement('style');css.textContent='.co-h{display:flex;align-items:center;justify-content:space-between;gap:10px}.co-h h1{flex:1}.co-elf{display:flex;align-items:center;gap:12px}.co-elf img{height:64px;flex:none}.co-elf small{display:block;font-size:15px;color:var(--ink-2)}.co-elf b{display:block;font-size:19px;line-height:1.35}.co-say{margin:2px 0 0;font-size:16px;line-height:1.5}'
  +'.co-turn{margin:0 0 10px;text-align:center;font-size:20px;font-weight:700;min-height:32px}.co-turn.me{color:var(--green)}.co-b{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}.co-b>div{min-height:92px;border:2px solid var(--ink-2);border-radius:8px;background:#FFF8E2;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px}.co-b>div.on{border-color:var(--ink);box-shadow:inset 0 0 0 3px var(--gold)}.co-b .sy{display:grid;grid-auto-flow:column;gap:2px 8px;font-size:23px;font-weight:700;line-height:1.2}.co-b .q .sy{grid-auto-flow:row;grid-template-columns:auto auto}.co-b .sy i{font-style:normal;color:#A98F68}.co-b .sy i.lit{color:var(--ink)}.co-b .nt{font-size:15px;color:var(--ink-2)}'
  +'.co-w{display:block;width:100%;height:auto;border:2px solid var(--ink-2);border-radius:8px;background:#FFF8E2}.co-m{margin:12px 0 0;min-height:52px;text-align:center;font-size:17px;font-weight:700;line-height:1.5}.co-m.bad{color:#9A4A12}.co-g{display:grid;grid-template-columns:1fr 1fr;gap:10px}.co-sp{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 14px;font-size:17px;font-weight:700}.co-sp select{font:inherit;min-height:48px;padding:4px 12px;border:2px solid var(--ink-2);border-radius:8px;background:#FFF8E2;color:var(--ink)}.co-end{display:block;margin:12px auto 0;min-height:44px;border:0;background:none;color:var(--ink-2);font-size:16px;text-decoration:underline;text-underline-offset:4px}';
document.head.append(css);
const sfx=(b,f,c)=>{b.type='button';b.dataset.nosfx='';if(c)b.className=c;b.onclick=f;return b;},el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e;};

const quiet=on=>{try{if(g.parent!==g)g.parent.postMessage({type:'practice',on},'*');}catch(e){}};   /* 陪練時請外殼停掉背景音樂 */
function off(){run++;cancelAnimationFrame(raf);if(dem){dem.stop();dem=null;}}
function close(){off();if(stream)stream.getTracks().forEach(t=>t.stop());stream=an=null;if(ctx)ctx.close().catch(()=>{});ctx=null;}
addEventListener('pagehide',close);document.addEventListener('visibilitychange',()=>{if(document.hidden&&box&&!box.hidden){close();if(s)draw();}});

g.OLM_COACH_UI=function(kind,done){
  box=$('vCoach');back=done;if(!O.hole){O.pick(()=>g.OLM_COACH_UI(kind,done));return;}
  s=C.start(kind);if(!s){done();return;}did=false;draw();g.OLM_TODAY_VIEW('vCoach');quiet(true);
  const t=OLMSave.read('olm_elf_v1').tips;if(!(t&&t.coach))tip();
};
function tip(){OLMSave.patch('olm_elf_v1',o=>{o.tips=o.tips||{};o.tips.coach=1;});
  O.sheet('陪練怎麼用',(b,shut)=>{const d=el('div');d.innerHTML='<svg viewBox="0 0 300 92" style="display:block;width:100%" aria-hidden="true"><image href="assets/tour/elf.webp" x="6" y="8" width="70" height="76"/><g fill="none" stroke="#3A2A1A" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M88 30q10 16 0 32M99 22q16 24 0 48"/><path d="M126 46h36m-11-11 11 11-11 11" stroke="#C8963A" stroke-width="4"/></g><svg x="182" y="4" width="112" height="84" viewBox="0 0 160 104">'+O.ART[12].replace(/^<svg[^>]*>|<\/svg>$/g,'')+'</svg></svg>';b.append(d,el('p','','精靈先吹一小節，換你跟著吹。'));b.append(O.btn('知道了',shut,'go'));});}

const WX=t=>12+t/4*296;   /* 起伏圖：橫的是 4 拍 */
function wave(){let d='';for(let i=0;i<=120;i++){const t=i/30;d+=(i?'L':'M')+WX(t).toFixed(1)+' '+(46-20*Math.sin(2*Math.PI*s.wave*t)).toFixed(1);}
  return '<svg class="co-w" viewBox="0 0 320 92" role="img" aria-label="四拍裡，氣多氣少的起伏">'+[1,2,3].map(i=>'<path d="M'+WX(i)+' 8v76" stroke="#DCC796" stroke-width="1.500"/>').join('')+'<path d="'+d+'" fill="none" stroke="#C8963A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path id="co-me" fill="none" stroke="#2E5B46" stroke-width="3.500" stroke-linecap="round" stroke-linejoin="round"/><circle id="co-dot" r="8" cx="'+WX(0)+'" cy="46" fill="#2E5B46" stroke="#F9F0D6" stroke-width="2.500"/></svg>';}
const DEG=n=>(n.includes("'")?'高音 ':'')+n.replace("'",'');
function draw(msg,bad){
  box.innerHTML='';const h=el('div','co-h');h.append(el('h1','',s.name));const lp=O.how(document.createElement('button'));lp.type='button';lp.onclick=()=>{off();draw();tip();};h.append(lp);box.append(h);
  const c1=el('div','card co-elf');c1.innerHTML='<img src="assets/tour/elf.webp" alt="陶笛精靈"><div><small></small><b></b><p class="co-say"></p></div>';c1.querySelector('small').textContent='第 '+s.step+' 步，共 '+s.total+' 步';c1.querySelector('b').textContent=s.t;c1.querySelector('p').textContent=s.say;box.append(c1);
  const c2=el('div','card'),tn=el('p','co-turn');tn.id='co-turn';tn.setAttribute('role','status');tn.textContent=s.blow?s.wave?'吹'+DEG(s.note):s.hits.some(x=>x.n!==s.note)?'跟著數字換音':'吹 '+DEG(s.note):'放下陶笛，用嘴巴念';c2.append(tn);
  if(s.wave){const w=el('div');w.innerHTML=wave();c2.append(w);}
  else{const w=el('div','co-b');for(let b=0;b<4;b++){const H=s.hits.filter(x=>Math.floor(x.b+1e-6)===b),d=el('div',H.length>3?'q':''),y=el('span','sy');H.forEach(x=>{const i=el('i','lit',x.sy);i.dataset.b=x.b;y.append(i);});d.append(y);if(s.blow&&s.hits.some(x=>x.n!==s.note))d.append(el('span','nt',DEG(H[0].n)));w.append(d);}c2.append(w);}
  const m=el('p','co-m'+(bad?' bad':''),msg||'');m.id='co-msg';m.setAttribute('role','status');c2.append(m);box.append(c2);
  const sp=el('label','co-sp','速度（BPM）'),se=el('select');se.id='co-bpm';s.speeds.forEach(n=>se.add(new Option(n,n,false,n===s.bpm)));se.onchange=()=>{off();s=C.setBpm(+se.value);draw();$('co-bpm').focus();};sp.append(se);box.append(sp);
  const gr=el('div','co-g');gr.id='co-go';
  if(!s.round&&!msg){gr.style.gridTemplateColumns='1fr';gr.append(sfx(el('button','','開始'),go,'main'));}
  else gr.append(sfx(el('button','','再一次'),()=>{s=C.choose('again');go();},s.last?'main':'sub'),sfx(el('button','',s.last?'練完了':'下一步'),()=>{if(s.last){ask();return;}s=C.choose('next');draw();scrollTo(0,0);},s.last?'sub':'main'));
  [...gr.children].forEach(b=>{b.style.margin=0;b.style.minHeight='58px';});box.append(gr);
  if(did&&!s.last)box.append(sfx(el('button','','今天練到這裡'),ask,'co-end'));
}
function ask(){off();O.sheet('今天吹得順嗎？',(b,shut)=>{const w=el('div','oc-g k2');[['順',true],['還不順',false]].forEach(x=>w.append(O.btn(x[0],()=>{const i=C.end(x[1]);shut();close();fin(i,x[1]);})));b.append(w,el('p','','三個日子都覺得順，這一課就完成。'));});}
function fin(i,ok){const f=()=>{quiet(false);back();};s=null;O.sheet(i.done?i.name+'學會了！':'今天的陪練完成',(b,shut)=>{const p=el('p','',i.done?'以後想練，隨時可以回來。':ok?'覺得順的日子：'+i.days+'／'+i.need+' 天。':'沒關係，下次從這一步、這個速度開始。');b.append(p,O.btn('好',()=>shut(),'go'));},f);}

async function mic(){
  if(an&&stream&&stream.active){if(ctx.state!=='running')await ctx.resume();return;}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia)throw {name:'SecurityError'};
  stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});if(!ctx){stream.getTracks().forEach(t=>t.stop());stream=null;throw {name:'Closed'};}
  if(ctx.state!=='running')await ctx.resume();an=ctx.createAnalyser();an.fftSize=2048;buf=new Float32Array(2048);ctx.createMediaStreamSource(stream).connect(an);
}
async function go(){
  off();const me=run;draw(' ');$('co-msg').textContent='';const gr=$('co-go');gr.innerHTML='';gr.style.gridTemplateColumns='1fr';const st=sfx(el('button','','停'),()=>{off();draw();},'sub');st.style.margin=0;gr.append(st);$('co-bpm').disabled=true;
  try{if(navigator.audioSession)navigator.audioSession.type=s.blow?'play-and-record':'playback';}catch(e){}
  if(!ctx)ctx=new (g.AudioContext||g.webkitAudioContext)();if(ctx.state!=='running')ctx.resume();
  if(s.blow){try{await mic();}catch(e){if(me!==run)return;draw(e&&e.name==='NotAllowedError'?'麥克風沒打開。到瀏覽器的網站設定，把麥克風改成「允許」。':'找不到麥克風，或是被別的 App 用著。',true);return;}}
  if(me!==run)return;
  const lat=(ctx.outputLatency||0)+(ctx.baseLatency||0),bt=60/s.bpm,t0=ctx.currentTime+.35,D=C.demo(ctx,t0),t1=t0+D.len,F=[];dem=D;did=true;
  const lit=[...box.querySelectorAll('.sy i')],cell=[...box.querySelectorAll('.co-b>div')],dot=$('co-dot'),tn=$('co-turn');let who='';
  (function loop(){
    if(me!==run)return;raf=requestAnimationFrame(loop);const now=ctx.currentTime-lat,p=(now-t0)/bt,mine=p>=4,q=mine?p-4:p;
    const w=p<0?'pre':mine?'me':'elf';if(w!==who){who=w;tn.textContent=w==='pre'?'準備':w==='elf'?'聽精靈':'換你';tn.className='co-turn'+(mine?' me':'');}
    if(q>=0&&q<4){lit.forEach(i=>i.classList.toggle('lit',+i.dataset.b<=q+.02));cell.forEach((c,i)=>c.classList.toggle('on',i===Math.floor(q)));if(dot){dot.setAttribute('cx',WX(q));dot.setAttribute('cy',46-20*Math.sin(2*Math.PI*s.wave*q));}}
    if(mine&&an&&s.blow){an.getFloatTimeDomainData(buf);let e=0;for(let i=1024;i<2048;i++)e+=buf[i]*buf[i];const r=Math.sqrt(e/1024),h=r>=.02?O.detect(buf,ctx.sampleRate):null;F.push({t:ctx.currentTime-t1,rms:r,m:h&&h.clarity>=.8?69+12*Math.log2(h.hz/440)-O.off:null});}
    if(q>=4.15&&mine){off();const R=C.listen(F);s=C.choose('again');draw(s.blow?R.text:'念得順，就到下一步。',!R.heard);const l=$('co-me');if(l&&R.line.length>4)l.setAttribute('d',R.line.filter(x=>x.t>=0&&x.t<=4*bt).map((x,i)=>(i?'L':'M')+Math.min(308,WX(Math.max(0,x.t/bt))).toFixed(1)+' '+(46-x.c*.55).toFixed(1)).join(''));$('co-go').scrollIntoView({block:'end',behavior:'smooth'});}
  })();
}
g.OLM_COACH_UI.close=close;
})(window);
