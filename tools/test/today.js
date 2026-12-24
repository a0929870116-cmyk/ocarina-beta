/* 每日練習（today.html，開放版）：選陶笛與調性、練習題音域、練習單、過關、吹完先講一件該改的事 */
const L=require('./lib');const assert=require('assert');const prac=require('./practice');
exports.tests=(b,site,cloud)=>{
const ph=()=>L.phone(b,site,cloud,{init:prac.flute}).then(async p=>{await p.route(/song-practice\.html/,async r=>{const x=await r.fetch();await r.fulfill({response:x,body:(await x.text()).replace('run={bpm,','run=window.__run={ctx,bpm,')});});return p;});
const fr=p=>p.frames().find(f=>f.parentFrame()===p.mainFrame());
const enter=async p=>{await p.goto(p.base+'/index.html?player=1');await p.click('#enter');await L.inGame(p);};
const at=async(p,u)=>{await p.waitForFunction(u=>{const w=document.querySelector('#gamefr').contentWindow;return w.location.href.includes(u)&&w.document.readyState==='complete';},u);return fr(p);};
const load=async(p,u)=>{await p.evaluate(u=>{document.querySelector('#gamefr').contentWindow.location.href=u;},u);return at(p,u);};
const click=(f,s)=>f.evaluate(s=>document.querySelector(s).click(),s);
/* 吹一遍：off＝陶笛比 C5 高幾個半音，cents＝故意吹偏 */
const blow=async(f,off,cents=0)=>{await f.evaluate(()=>{const s=document.querySelector('#psSpd');s.value=100;s.dispatchEvent(new Event('input'));const m=document.querySelector('#psMode');m.value='solo';m.dispatchEvent(new Event('change'));document.querySelector('#goBtn').click();});await f.waitForSelector('#stopBtn:not([hidden])');
  await f.evaluate(([off,cents])=>{const r=__run,d=__fc.currentTime-r.ctx.currentTime;r.R.events.forEach(e=>{const t=r.S+e.beat*r.beat+d;__o.frequency.setValueAtTime(440*Math.pow(2,(e.midi+off+cents/100-69)/12),t);__g.gain.setValueAtTime(.4,t);__g.gain.setValueAtTime(0,t+e.dur*r.beat-.06);});},[off,cents]);
  await f.waitForSelector('#resCard:not([hidden])',{timeout:90000});return f.evaluate(()=>({p:document.querySelector('#sPitch').textContent,head:document.querySelector('#fixHead').textContent,how:document.querySelector('#fixHow').textContent,next:document.querySelector('#dayNext').textContent}));};
const setup=(f,hole,off,st)=>f.evaluate(([hole,off,st])=>{OLM_OCA.set({hole,off});OLM_DRILLS.setStage(st);},[hole,off,st]);
return {
'學習地圖：六站、現在的位置、準備中的站沒有開始鈕，換站會記住':async()=>{const p=await ph();await enter(p);let f=fr(p);await click(f,'#ph-road');f=await at(p,'map=1');assert.equal(await f.isVisible('#vMap'),true);assert.equal(await f.locator('.lm button').count(),6);assert.deepEqual(await f.evaluate(()=>[...document.querySelectorAll('.lm button,.lm .end')].sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top).map(b=>b.dataset.site||'終點')),['1','2','3','4','5','6','終點']);assert.match(await f.textContent('.lm button:has(.here)'),/吹穩/);
  await click(f,'[data-site="5"]');assert.match(await f.textContent('#site'),/全部半音.*準備中/s);assert.equal(await f.locator('#site .main').count(),0);
  await setup(f,12,0,2);f=await load(p,'today.html?map=1&b');assert.match(await f.textContent('.lm button:has(.here)'),/一個八度/);await click(f,'[data-site="4"]');await click(f,'#site .main');assert.equal(await f.isVisible('#vDay'),true);assert.match(await f.textContent('#stT'),/第 4 站・第一組升降音/);assert.equal(await f.evaluate(()=>OLM_DRILLS.load().st),3);assert.deepEqual(p.errs,[]);},
'看譜小教室：列出這首歌的音長，第一次才自動打開，練習題只教沒看過的':async()=>{const p=await ph();await enter(p);let f=await load(p,'song-practice.html?song=pwind&free=1');assert.equal(await f.isVisible('.nl'),true);
  assert.deepEqual(await f.evaluate(()=>[...document.querySelectorAll('.nl li button')].map(b=>b.dataset.k)),['n3','n2','n1.5','n1','n0.5','r1']);assert.match(await f.textContent('.nl [data-k="n1.5"]'),/1 拍半/);
  await click(f,'.nl li button');await f.waitForFunction(()=>parseFloat(document.querySelector('.nl li em').style.width)>5);await click(f,'.nl .g');assert.equal(await f.locator('.nl').count(),0);
  f=await load(p,'song-practice.html?song=pwind&free=1&x=2');assert.equal(await f.locator('.nl').count(),0);await click(f,'#nlBtn');assert.equal(await f.isVisible('.nl'),true);
  f=await load(p,'song-practice.html?song=xs1a&free=1&day=scale');assert.equal(await f.locator('.nl').count(),1,'4 拍還沒看過');await click(f,'.nl .g');f=await load(p,'song-practice.html?song=xs1b&free=1&day=scale');assert.equal(await f.locator('.nl').count(),0);
  const bad=await f.evaluate(()=>{const o=[];for(const i in OLM_SONGS.SONGS){const s=OLM_SONGS.SONGS[i],R=OLM_SONGS.build(i,1,s.bars.length);OLM_LESSON.items(R).forEach(t=>{if(/NaN|undefined/.test(OLM_LESSON.say(t)))o.push(i);});}return o;});assert.deepEqual(bad,[]);assert.deepEqual(p.errs,[]);},
'每日練習：第一次進來，吹 Do 判斷出 G 調，選程度後看到練習單':async()=>{const p=await ph();await enter(p);await fr(p).evaluate(()=>{document.querySelectorAll('.tr').forEach(e=>e.remove());go('practice');document.querySelector('#day-go').click();});const f=await at(p,'today.html');
  assert.equal(await f.isVisible('#vOca'),true);assert.equal(await f.isDisabled('#ocaOk'),true);await click(f,'[data-hole="12"]');await click(f,'#hearBtn');await f.waitForFunction(()=>window.__o);
  await f.evaluate(()=>{__o.frequency.value=783.99;__g.gain.value=.4;});await f.waitForFunction(()=>/聽到了/.test(document.querySelector('#hearMsg').textContent),null,{timeout:15000});
  assert.match(await f.textContent('#hearMsg'),/高音 ?G/);assert.equal(await f.evaluate(()=>__st.getTracks()[0].readyState),'ended','判斷完就關麥克風');
  await click(f,'#hearBtn');await f.waitForTimeout(300);await f.evaluate(()=>{__o.frequency.value=440;__g.gain.value=.4;});await f.waitForFunction(()=>/中音 ?C/.test(document.querySelector('#hearMsg').textContent),null,{timeout:15000});   /* 小孔也按住：A4 → 仍判成 C 調 */
  await click(f,'[data-off="7"]');
  await click(f,'#ocaOk');await click(f,'[data-st="1"]');assert.equal(await f.isVisible('#vDay'),true);assert.match(await f.textContent('#ocaBtn'),/12 孔・高音 G 調/);assert.equal(await f.locator('.item').count(),4);
  assert.doesNotMatch(await f.evaluate(()=>document.body.innerText),/老師|任務|本週/);assert.deepEqual(p.errs,[]);},
'每日練習：練習題都在 6 孔音域內，拍數正確':async()=>{const p=await ph();await enter(p);const f=await load(p,'today.html');const bad=await f.evaluate(()=>{const o=[],S=OLM_SONGS.SONGS,ids=OLM_DRILLS.LIST.map(x=>x.id);OLM_DRILLS.STAGES.forEach(s=>ids.push(...s.songs));ids.forEach(i=>{const s=S[i];if(!s||s.bars.length>16){o.push(i);return;}s.presets.forEach(q=>OLM_SONGS.build(i,q[1],q[2]).events.forEach(e=>{if(e.midi<72||e.midi>88)o.push(i+e.midi);}));});return o;});assert.deepEqual(bad,[]);},
'每日練習：G 調陶笛吹音階判得準，次數有算，接到下一題':async()=>{const p=await ph();await enter(p);let f=await load(p,'today.html');await setup(f,12,7,1);f=await load(p,'song-practice.html?song=xs1a&free=1&day=scale');const s=await blow(f,7);
  assert.match(s.p,/^(\d+)／\1$/);assert.match(s.head,/都對了/);assert.match(s.next,/再來一次（1／3）/);assert.equal(await f.evaluate(()=>OLM_DRILLS.prog(1).scale),1);assert.equal(await f.evaluate(()=>OLMSave.read('olm_test_v1').jar),2);
  await click(f,'#dayNext');f=await at(p,'song=xs1b');assert.deepEqual(p.errs,[]);},
'每日練習：吹偏高會說氣放輕，按「只練這裡」只剩 2 小節，不重複算次數':async()=>{const p=await ph();await enter(p);let f=await load(p,'today.html');await setup(f,6,0,1);f=await load(p,'song-practice.html?song=xs1a&free=1&day=scale');const s=await blow(f,0,55);
  assert.match(s.head,/偏高/);assert.match(s.how,/放輕/);assert.equal(await f.evaluate(()=>OLM_DRILLS.prog(1).scale),0);await click(f,'#fixGo');assert.equal(await f.evaluate(()=>__sp.cfg.to-__sp.cfg.from),1);
  const t=await blow(f,0);assert.match(t.head,/都對了/);assert.equal(await f.evaluate(()=>OLM_DRILLS.load().n.scale),1);await click(f,'#fixGo');assert.deepEqual(await f.evaluate(()=>[__sp.cfg.from,__sp.cfg.to]),[1,5]);assert.deepEqual(p.errs,[]);},
'每日練習：低音 C 只能單獨吹奏，也判得準；過關後可以進下一階段':async()=>{const p=await ph();await enter(p);let f=await load(p,'today.html');await setup(f,12,-12,1);await f.evaluate(()=>{const D=OLM_DRILLS;for(let i=0;i<3;i++){D.record('long',{});D.record('tongue',{});}D.record('scale',{pitch:1,beat:1});});
  f=await load(p,'song-practice.html?song=xs1b&free=1&day=scale');assert.deepEqual(await f.evaluate(()=>[...document.querySelector('#psMode').options].map(o=>o.value)),['listen','solo']);const s=await blow(f,-12);assert.match(s.p,/^(\d+)／\1$/);assert.match(s.next,/過關/);
  f=await load(p,'today.html?z=1');await click(f,'#upGo');assert.match(await f.textContent('#stT'),/第 2 站/);assert.deepEqual(p.errs,[]);},
'每日練習：第 3 站的高音和音跳判得準，過關照地圖順序接到第 3、4 站':async()=>{const p=await ph();await enter(p);let f=await load(p,'today.html');await setup(f,6,0,2);
  const done=n=>f.evaluate(n=>{const D=OLM_DRILLS;for(let i=0;i<3;i++){D.record('long',{});D.record('tongue',{});}for(let i=0;i<n;i++)D.record('scale',{pitch:1,beat:1});},n);
  await done(2);f=await load(p,'today.html?z=1');assert.match(await f.textContent('#upGo'),/高音與音跳/);await click(f,'#upGo');assert.match(await f.textContent('#stT'),/第 3 站・高音與音跳/);
  await done(1);f=await load(p,'song-practice.html?song=xs4b&free=1&day=scale');const s=await blow(f,0);assert.match(s.p,/^(\d+)／\1$/);assert.match(s.next,/第 3 站過關/);
  f=await load(p,'today.html?z=2');assert.match(await f.textContent('#upGo'),/第一組升降音/);await click(f,'#upGo');assert.match(await f.textContent('#stT'),/第 4 站/);assert.deepEqual(p.errs,[]);},
'每日練習：6 孔會標出吹不到的歌；學生打不開這頁':async()=>{const p=await ph();await enter(p);let f=await load(p,'today.html');await setup(f,6,0,1);f=await load(p,'pick-song.html');assert.match(await f.textContent('[data-id=pgreen]'),/需要 12 孔/);assert.doesNotMatch(await f.textContent('[data-id=pgrace]'),/需要/);
  await L.register(p,'學'+String(Date.now()).slice(-5));await p.evaluate(()=>{document.querySelector('#gamefr').contentWindow.location.href='today.html';});await at(p,'pick-song.html');assert.deepEqual(p.errs,[]);},
};};
