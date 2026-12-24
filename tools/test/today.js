/* 每日練習（today.html，開放版）：選陶笛與調性、練習題音域、練習單、過關、吹完先講一件該改的事 */
const L=require('./lib');const assert=require('assert');const prac=require('./practice');
exports.tests=(b,site,cloud)=>{
const ph=()=>L.phone(b,site,cloud,{init:prac.flute}).then(async p=>{await p.route(/song-practice\.html/,async r=>{const x=await r.fetch();await r.fulfill({response:x,body:(await x.text()).replace('run={bpm,','run=window.__run={ctx,bpm,')});});return p;});
const fr=p=>p.frames().find(f=>f.parentFrame()===p.mainFrame());
const enter=async p=>{await p.goto(p.base+'/index.html?player=1&home=1');await p.click('#enter');await L.inGame(p);};
const at=async(p,u)=>{await p.waitForFunction(u=>{const w=document.querySelector('#gamefr').contentWindow;return w.location.href.includes(u)&&w.document.readyState==='complete';},u);return fr(p);};
const load=async(p,u)=>{await p.evaluate(u=>{document.querySelector('#gamefr').contentWindow.location.href=u;},u);return at(p,u);};
const click=(f,s)=>f.evaluate(s=>document.querySelector(s).click(),s);
/* 吹一遍：off＝陶笛比 C5 高幾個半音，cents＝故意吹偏 */
const blow=async(f,off,cents=0)=>{await f.evaluate(()=>{const s=document.querySelector('#psSpd');s.value=100;s.dispatchEvent(new Event('input'));const m=document.querySelector('#psMode');m.value='solo';m.dispatchEvent(new Event('change'));document.querySelector('#goBtn').click();});await f.waitForSelector('#stopBtn:not([hidden])');
  await f.evaluate(([off,cents])=>{const r=__run,d=__fc.currentTime-r.ctx.currentTime;r.R.events.forEach(e=>{const t=r.S+e.beat*r.beat+d;__o.frequency.setValueAtTime(440*Math.pow(2,(e.midi+off+cents/100-69)/12),t);__g.gain.setValueAtTime(.4,t);__g.gain.setValueAtTime(0,t+e.dur*r.beat-.06);});},[off,cents]);
  await f.waitForSelector('#resCard:not([hidden])',{timeout:90000});return f.evaluate(()=>({p:document.querySelector('#sPitch').textContent,head:document.querySelector('#fixHead').textContent,how:document.querySelector('#fixHow').textContent,next:document.querySelector('#dayNext').textContent}));};
const setup=(f,hole,off,st)=>f.evaluate(([hole,off,st])=>{OLM_OCA.set({hole,off});OLM_DRILLS.setStage(st);OLM_DRILLS.setLen(15);},[hole,off,st]);
return {
'學習地圖：四站、現在的位置，換站會記住':async()=>{const p=await ph();await enter(p);let f=fr(p);await click(f,'#ph-road');f=await at(p,'map=1');assert.equal(await f.isVisible('#vMap'),true);assert.equal(await f.locator('.lm button').count(),4);assert.deepEqual(await f.evaluate(()=>[...document.querySelectorAll('.lm button,.lm .end')].sort((a,b)=>a.getBoundingClientRect().top-b.getBoundingClientRect().top).map(b=>b.dataset.site||'終點')),['1','2','3','4','終點']);assert.match(await f.textContent('.lm button:has(.here)'),/把音吹穩/);
  await setup(f,12,0,2);f=await load(p,'today.html?map=1&b');assert.match(await f.textContent('.lm button:has(.here)'),/吹到高音 1/);await click(f,'[data-site="4"]');await click(f,'#site .main');assert.equal(await f.isVisible('#vDay'),true);assert.match(await f.textContent('#stT'),/第 4 站・學會 ♯4 和 ♭7/);assert.equal(await f.evaluate(()=>OLM_DRILLS.load().st),3);assert.deepEqual(p.errs,[]);},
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
  await click(f,'#ocaOk');await click(f,'[data-st="1"]');assert.equal(await f.isVisible('#vDay'),true);assert.match(await f.textContent('#ocaBtn'),/12 孔・高音 G 調/);assert.equal(await f.locator('.item').count(),2);
  assert.doesNotMatch(await f.evaluate(()=>document.body.innerText),/老師|任務|本週/);assert.deepEqual(p.errs,[]);},
'每日練習：一天三項、每項吹完一次就亮星，基本訓練一天輪一種，停練不跳過，六個練習天過一站':async()=>{const p=await ph();await enter(p);const f=await load(p,'today.html');await setup(f,6,0,1);
  const r=await f.evaluate(()=>{const D=OLM_DRILLS,out=[],T=Date;let day=0;const F=function(...a){return a.length?new T(...a):new T(T.now()+day*864e5);};F.now=T.now;F.UTC=T.UTC;Date=F;D.setLen(5);
    for(day=0;day<7;day++){const s=D.daily()[1].id;let c=0;if(day!==1){let n;while(n=D.next()){D.record(n.kind,{pitch:0,beat:0});c++;}D.record(D.plan()[0].kind,{pitch:0,beat:0});}const a=D.daily();out.push([a.length,a[0].kind,s,a[2].sub,a.map(x=>+x.done).join(''),c,D.prog(1).done]);if(day!==1)D.readTip();}
    Date=T;return out;});
  assert.deepEqual(r.map(x=>x[1]),['scale','tongue','tongue','long','scale','tongue','long']);assert.ok(r.every(x=>x[0]===3));assert.deepEqual(r.map(x=>x[4]),['110','000','110','110','110','110','110']);assert.deepEqual(r.map(x=>x[5]),[2,0,2,2,2,2,2]);assert.notEqual(r[0][2],r[1][2]);assert.equal(r[1][3],r[2][3]);assert.deepEqual(r.map(x=>x[6]),[false,false,false,false,false,false,true]);assert.deepEqual(p.errs,[]);},
'每日練習：小知識每題都有兩個選項、聲音讀得懂；答錯再選一次就完成，不扣分':async()=>{const p=await ph();await enter(p);const f=await load(p,'today.html');await setup(f,6,0,1);
  const r=await f.evaluate(()=>{const D=OLM_DRILLS,P=OLM_SONGS.parseTok,bad=[];let n=0;Object.values(D.TIPS).forEach(l=>l.forEach(t=>{n++;const snd=[t.play,...t.a.map(x=>x.p)].filter(Boolean);snd.forEach(s=>s.split(' ').forEach(P));if(t.a.length!==2||!(t.ok===0||t.ok===1)||!t.q||!t.d||t.a[0].p&&!t.a[1].p)bad.push(t.t);}));
    const w=1-D.tip().ok,a=D.answerTip(w),m=D.tip().done,b=D.answerTip(w);return {n,bad,a,m,b,done:D.daily()[2].done,jar:OLMSave.read('olm_test_v1').jar|0};});
  assert.equal(r.n,20);assert.deepEqual(r.bad,[]);assert.equal(r.a.again,true);assert.equal(r.m,false);assert.equal(r.b.again,false);assert.equal(r.done,true);assert.deepEqual(p.errs,[]);},
'小筆記：三個不同的日子都錯才收、一天練一次、不連兩天、每次換排法、吹對 2 次劃掉、3 次沒過先放下；收音不穩和整首偏不記':async()=>{const p=await ph();await enter(p);const f=await load(p,'today.html');await setup(f,6,0,1);
  const r=await f.evaluate(()=>{const D=OLM_DRILLS,out={},T=Date;let day=0;const F=function(...a){return a.length?new T(...a):new T(T.now()+day*864e5);};F.now=T.now;F.UTC=T.UTC;Date=F;D.setLen(5);
    const ev=id=>OLM_SONGS.build(id,1,OLM_SONGS.SONGS[id].bars.length).events,ok=e=>({e,pitch:'ok',cents:0,timing:'ok',terr:0,short:false,miss:false});
    const play=(id,bad)=>D.observe(ev(id).map(e=>Object.assign(ok(e),bad&&bad(e))),id),low=m=>e=>e.midi===m?{pitch:'low',cents:-55}:null,miss={miss:true,pitch:'miss',terr:null,timing:null},names=()=>D.notes().on.map(x=>x.key);
    for(;day<5;day++){play('gjoy',()=>({pitch:'low',cents:-55}));play('gjoy',()=>({timing:'late',terr:.4}));play('gjoy',e=>e.i%2?miss:null);}out.none=names();
    for(let i=0;i<5;i++)play('gmary',low(76));out.oneDay=names();day++;play('gmary',low(76));day++;play('gmary');day++;play('gmary',low(76));out.back=names();day++;play('gmary',low(76));out.three=names();out.sameDay=D.daily()[0].kind;
    const go=(n,bad)=>{const l=[];for(let i=0;i<n;i++){day++;const x=D.daily()[0];if(x.kind!=='note'){l.push('-');D.record(x.kind,{});continue;}l.push('N');out.sub=out.sub||x.sub;out.note=out.note||x.note;(out.need=out.need||[]).push(x.need);(out.v=out.v||[]).push(OLM_SONGS.SONGS.xnote.bars.join('|'));play('xnote',bad);D.record('note',{});if(D.next()&&D.next().kind==='note')l.push('!');}return l.join('');};
    out.fail=go(8,low(76));out.rest=D.notes().on[0];out.wait=go(9);out.win=go(16);out.end=D.notes();
    const mk=[['mv',e=>e.midi===79?miss:null,'gmary'],['sh',e=>e.dur>=1.5?{short:true}:null,'gmary'],['ea',e=>e.i%3===1?{timing:'early',terr:-.35}:null,'gjoy']];
    out.kinds=mk.map(m=>{for(let i=0;i<3;i++){day++;play(m[2],m[1]);}const ks=names();day++;const t=D.daily()[0].sub,b=ev('xnote').every(e=>e.midi>=72&&e.midi<=88);ks.forEach(D.dropNote);day++;return [m[0],ks.some(x=>x.startsWith(m[0])),t,b];});
    Date=T;return out;});
  assert.deepEqual(r.none,[]);assert.deepEqual(r.oneDay,[]);assert.deepEqual(r.back,[]);assert.deepEqual(r.three,['lo:3']);assert.equal(r.sameDay==='note',false);assert.match(r.sub,/你最近 3 常偏低，今天練這個/);assert.match(r.note.d,/可能是/);
  assert.equal(r.fail,'N-N-N---');assert.equal(r.rest.rest,true);assert.equal(r.wait,'---------');assert.equal((r.win.match(/N/g)||[]).length,2);assert.doesNotMatch(r.fail+r.win,/NN|!/);assert.ok(r.need.every(x=>x===1));assert.equal(new Set(r.v.slice(0,3)).size,3);assert.equal(r.end.on.length,0);assert.equal(r.end.won.length,1);
  r.kinds.forEach(k=>{assert.ok(k[1]&&k[3],JSON.stringify(k));assert.match(k[2],/今天練這個/);});assert.deepEqual(p.errs,[]);},
'小筆記：真的吹一遍題目，判得準、次數有算':async()=>{const p=await ph();await enter(p);let f=await load(p,'today.html');await setup(f,12,0,1);await f.evaluate(()=>{const d=new Date(),t=Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5;OLMSave.patch('olm_day_v1',o=>{o.d='x';o.n={};o.nb={'mv:3>5':{h:3,on:1,ok:0,due:t,c:{m:'5',p:'3',x:''}}};});});
  f=await load(p,'today.html?n=1');assert.match(await f.textContent('#items'),/小筆記/);await click(f,'.item');f=await at(p,'song=xnote');const s=await blow(f,0);assert.match(s.p,/^(\d+)／\1$/);assert.match(s.next,/下一項：歌曲吹奏/);assert.equal(await f.evaluate(()=>OLM_DRILLS.notes().on[0].ok),1);assert.deepEqual(p.errs,[]);},
'每日練習：練習題都在 6 孔音域內，拍數正確':async()=>{const p=await ph();await enter(p);const f=await load(p,'today.html');const bad=await f.evaluate(()=>{const o=[],S=OLM_SONGS.SONGS,ids=OLM_DRILLS.LIST.map(x=>x.id);OLM_DRILLS.STAGES.forEach(s=>ids.push(...s.songs));ids.forEach(i=>{const s=S[i];if(!s||s.bars.length>16){o.push(i);return;}s.presets.forEach(q=>OLM_SONGS.build(i,q[1],q[2]).events.forEach(e=>{if(e.midi<72||e.midi>88)o.push(i+e.midi);}));});return o;});assert.deepEqual(bad,[]);},
'每日練習：G 調陶笛吹音階判得準，次數有算，接到下一題':async()=>{const p=await ph();await enter(p);let f=await load(p,'today.html');await setup(f,12,7,1);f=await load(p,'song-practice.html?song=xs1a&free=1&day=scale');const s=await blow(f,7);
  assert.match(s.p,/^(\d+)／\1$/);assert.match(s.head,/都對了/);assert.match(s.next,/再來一次（1／2）/);assert.equal(await f.evaluate(()=>OLM_DRILLS.prog(1).scale),1);assert.equal(await f.evaluate(()=>OLMSave.read('olm_test_v1').jar),2);
  await click(f,'#dayNext');f=await at(p,'song=xs1b');assert.deepEqual(p.errs,[]);},
'每日練習：吹偏高會說氣放輕，按「只練這裡」只剩 2 小節，不重複算次數':async()=>{const p=await ph();await enter(p);let f=await load(p,'today.html');await setup(f,6,0,1);f=await load(p,'song-practice.html?song=xs1a&free=1&day=scale');const s=await blow(f,0,55);
  assert.match(s.head,/偏高/);assert.match(s.how,/放輕/);assert.equal(await f.evaluate(()=>OLM_DRILLS.prog(1).scale),1);await click(f,'#fixGo');assert.equal(await f.evaluate(()=>__sp.cfg.to-__sp.cfg.from),1);
  const t=await blow(f,0);assert.match(t.head,/都對了/);assert.equal(await f.evaluate(()=>OLM_DRILLS.load().n.scale),1);await click(f,'#fixGo');assert.deepEqual(await f.evaluate(()=>[__sp.cfg.from,__sp.cfg.to]),[1,5]);assert.deepEqual(p.errs,[]);},
'每日練習：低音 C 只能單獨吹奏，也判得準；過關後可以進下一階段':async()=>{const p=await ph();await enter(p);let f=await load(p,'today.html');await setup(f,12,-12,1);await f.evaluate(()=>{OLMSave.patch('olm_day_v1',o=>{o.p=o.p||{};o.p[o.st]={long:2,tongue:2,scale:1};});});
  f=await load(p,'song-practice.html?song=xs1b&free=1&day=scale');assert.deepEqual(await f.evaluate(()=>[...document.querySelector('#psMode').options].map(o=>o.value)),['listen','solo']);const s=await blow(f,-12);assert.match(s.p,/^(\d+)／\1$/);assert.match(s.next,/過關/);
  f=await load(p,'today.html?z=1');await click(f,'#upGo');assert.match(await f.textContent('#stT'),/第 2 站/);assert.deepEqual(p.errs,[]);},
'每日練習：第 3 站的高音和音跳判得準，過關照地圖順序接到第 3、4 站':async()=>{const p=await ph();await enter(p);let f=await load(p,'today.html');await setup(f,6,0,2);
  const done=n=>f.evaluate(n=>{OLMSave.patch('olm_day_v1',o=>{o.p=o.p||{};o.p[o.st]={long:2,tongue:2,scale:n};});},n);
  await done(2);f=await load(p,'today.html?z=1');assert.match(await f.textContent('#upGo'),/吹上高音 3/);await click(f,'#upGo');assert.match(await f.textContent('#stT'),/第 3 站・吹上高音 3/);
  await done(1);f=await load(p,'song-practice.html?song=xs4b&free=1&day=scale');const s=await blow(f,0);assert.match(s.p,/^(\d+)／\1$/);assert.match(s.next,/第 3 站過關/);
  f=await load(p,'today.html?z=2');assert.match(await f.textContent('#upGo'),/學會 ♯4 和 ♭7/);await click(f,'#upGo');assert.match(await f.textContent('#stT'),/第 4 站/);assert.deepEqual(p.errs,[]);},
'每日練習：6 孔會標出吹不到的歌；學生打不開這頁':async()=>{const p=await ph();await enter(p);let f=await load(p,'today.html');await setup(f,6,0,1);f=await load(p,'pick-song.html');assert.match(await f.textContent('[data-id=pgreen]'),/需要 12 孔/);assert.doesNotMatch(await f.textContent('[data-id=pgrace]'),/需要/);
  await L.register(p,'學'+String(Date.now()).slice(-5));await p.evaluate(()=>{document.querySelector('#gamefr').contentWindow.location.href='today.html';});await at(p,'pick-song.html');assert.deepEqual(p.errs,[]);},
};};
