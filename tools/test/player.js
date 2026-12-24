/* 玩家入口（index.html?player=1）：不登入、進度和學生分開、吹自選歌拿星星糖開島、不出現教材與每週任務 */
const L=require('./lib');const {T}=L;const assert=require('assert');const prac=require('./practice');
exports.tests=(b,site,cloud)=>{const R=String(Date.now()).slice(-5);
const ph=()=>L.phone(b,site,cloud,{init:prac.flute}).then(async p=>{await p.route(/song-practice\.html/,async r=>{const x=await r.fetch();await r.fulfill({response:x,body:(await x.text()).replace('run={bpm,','run=window.__run={ctx,bpm,')});});return p;});
const fr=p=>p.frames().find(f=>f.parentFrame()===p.mainFrame());
const enter=async p=>{await p.goto(p.base+'/index.html?player=1');await p.click('#enter');await L.inGame(p);};
const load=async(p,u)=>{await p.evaluate(u=>{document.querySelector('#gamefr').contentWindow.location.href=u;},u);await p.waitForFunction(u=>{const w=document.querySelector('#gamefr').contentWindow;return w.location.href.includes(u)&&w.document.readyState==='complete';},u);return fr(p);};
const blow=async(f,oct=0)=>{await f.evaluate(()=>{const s=document.querySelector('#psMode');s.value='solo';s.dispatchEvent(new Event('change'));document.querySelector('#goBtn').click();});await f.waitForSelector('#stopBtn:not([hidden])');
  await f.evaluate(oct=>{const r=__run,off=__fc.currentTime-r.ctx.currentTime;r.R.events.forEach(e=>{const t=r.S+e.beat*r.beat+off;__o.frequency.setValueAtTime(440*Math.pow(2,(e.midi+oct-69)/12),t);__g.gain.setValueAtTime(.4,t);__g.gain.setValueAtTime(0,t+e.dur*r.beat-.06);});},oct);
  await f.waitForSelector('#resCard:not([hidden])',{timeout:90000});return f.evaluate(()=>({v:document.querySelector('#verdict').textContent,p:document.querySelector('#sPitch').textContent,jar:OLMSave.read('olm_test_v1').jar|0}));};
return {
'玩家：打開就在吹奏首頁，飛行船和 3D 島都進得去，不會寫到學生存檔':async()=>{const p=await ph();await enter(p);let f=fr(p);assert.equal(await f.isVisible('#ph'),true);assert.equal(await f.isVisible('.tr'),false);assert.match(await f.textContent('#ph-t'),/星光草原/);
  await f.click('.nav [data-go="ship"]');assert.equal(await f.isVisible('#v-ship'),true);const s=p.frames().find(x=>x.url().includes('ship-workshop'));await s.waitForSelector('.gift');assert.match(await s.textContent('.gift'),/每拿 8 顆星星糖/);assert.doesNotMatch(await s.evaluate(()=>document.body.innerText),/每週|任務/);
  f=await load(p,'game-test.html?n=x#practice');await f.evaluate(()=>document.querySelector('#ph-3d').click());await p.waitForFunction(()=>{const w=document.querySelector('#gamefr').contentWindow;return w.location.href.includes('isle3d/index.html')&&w.document.readyState==='complete';});await T(4000);
  assert.equal(await p.evaluate(()=>Object.keys(localStorage).some(k=>/^olm_(test|elf|wk)/.test(k)&&k!=='olm_elf_v1')),false);assert.deepEqual(p.errs,[]);},
'玩家：每 8 顆星星糖掉 1 顆水晶碎片，零頭留著':async()=>{const p=await ph();await enter(p);const r=await fr(p).evaluate(()=>{const a=OLM_WK.recordFree('gstar',60),b=OLM_WK.recordFree('gstar',60);return [a.candy,a.gem,b.gem,b.gemName,OLMSave.read(OLMSave.K.SHIP).el.stardust,OLM_WK.P.pc];});assert.deepEqual(r,[5,0,1,'星塵',1,2]);},
'學生：沒有開放版的外觀、首頁和看譜小教室':async()=>{const p=await ph();await L.register(p,'原'+R);let f=fr(p);assert.equal(await f.isVisible('#v-map'),true);assert.equal(await f.locator('#ph').count(),0);assert.deepEqual(await f.evaluate(()=>[...document.querySelectorAll('.nav button')].filter(b=>b.offsetWidth).map(b=>b.textContent)),['地圖','練習','商店','飛行船']);
  f=await load(p,'song-practice.html?song=gstar&free=1');assert.deepEqual(await f.evaluate(()=>[document.documentElement.className,document.querySelectorAll('.nl,.pl-bar,#nlBtn').length,document.querySelector('#goBtn').textContent]),['',0,'🎤 開始吹奏']);assert.deepEqual(p.errs,[]);},
'玩家：同一支手機的學生存檔不會被動到，也不上雲':async()=>{const p=await ph();await L.register(p,'玩'+R);await L.setSave(p,{open:3,jar:7,coins:55});await L.flush(p);
  const snap=()=>p.evaluate(()=>JSON.stringify(Object.keys(localStorage).filter(k=>k.indexOf('olmp:')).sort().map(k=>[k,localStorage[k]])));
  await p.goto('about:blank');await p.goto(p.base+'/index.html');const before=await snap(),w=cloud.docs&&JSON.stringify(Object.entries(cloud.docs).filter(x=>JSON.stringify(x).includes('玩'+R)));
  await enter(p);let f=fr(p);assert.equal(await f.evaluate(()=>OPEN),0,'玩家從 0 座島開始');await L.setSave(p,{jar:40});f=await load(p,'game-test.html?n=x');assert.equal(await f.evaluate(()=>OPEN),1);assert.equal((await L.getSave(p)).coins,30);
  assert.equal(await snap(),before);assert.equal(JSON.stringify(Object.entries(cloud.docs).filter(x=>JSON.stringify(x).includes('玩'+R))),w);
  await enter(p);assert.equal(await fr(p).evaluate(()=>OPEN),1,'重開後玩家進度還在');
  await L.resume(p);assert.deepEqual(await fr(p).evaluate(()=>[OPEN,OLMSave.read('olm_test_v1').jar]),[3,7],'學生回來進度不變');assert.deepEqual(p.errs,[]);},
'玩家：看不到教材、每週任務、登入畫面':async()=>{const p=await ph();await p.goto(p.base+'/save-core.js');await p.evaluate(()=>{localStorage.olm_songs_v1=JSON.stringify({docs:[{id:'s1u01',title:'教材歌',tsNum:4,tsDen:4,bars:['1:4'],published:true}]});});
  await p.goto(p.base+'/index.html?player=1#login');assert.equal(await p.isHidden('#sheet'),true);await enter(p);let f=fr(p);await f.evaluate(()=>{document.querySelectorAll('.tr').forEach(e=>e.remove());go('practice');});
  const txt=await f.evaluate(()=>document.body.innerText);assert.doesNotMatch(txt,/本週|每週|老師|任務|課堂|王小明/);
  f=await load(p,'pick-song.html');assert.deepEqual(await f.evaluate(()=>[...document.querySelectorAll('.song')].map(b=>b.dataset.id)),['gstar','gmary','pwind','pgrace','pgreen','gjoy']);
  assert.equal(await f.evaluate(()=>!!OLM_SONGS.SONGS.s1u01),false);assert.doesNotMatch(await f.evaluate(()=>document.body.innerText),/今天|老師|任務/);
  const bad=await f.evaluate(()=>{const S=OLM_SONGS.SONGS,o=[];for(const i in S){const n=S[i].bars.length;for(const q of S[i].presets){const r=OLM_SONGS.build(i,q[1],q[2]);if(q[2]>n||q[2]-q[1]>15||r.events.some(e=>e.midi<69||e.midi>89))o.push(i+q[0]);}}return o;});assert.deepEqual(bad,[],'音域 A4～F6、每段最多 16 小節');assert.deepEqual(p.errs,[]);},
'玩家：吹完奇異恩典拿星星糖，罐滿開第 1 座島':async()=>{const p=await ph();await enter(p);await L.setSave(p,{jar:37});let f=await load(p,'song-practice.html?song=pgrace&free=1');
  await f.evaluate(()=>{const s=document.querySelector('#psSpd');s.value=100;s.dispatchEvent(new Event('input'));});const s=await blow(f);
  assert.match(s.v,/\+4 星星糖。星星罐滿了/);assert.equal(s.jar,41);assert.match(s.p,/^(\d+)／\1$/);
  f=await load(p,'game-test.html?n=x');assert.deepEqual(await f.evaluate(()=>[OPEN,JAR,COINS_NOW()]),[1,1,30]);await f.waitForSelector('.open-ov:not([hidden])');assert.deepEqual(p.errs,[]);},
'玩家：高音 C 陶笛（高八度）也判得準':async()=>{const p=await ph();await enter(p);let f=await load(p,'song-practice.html?song=gmary&from=1&to=4&free=1');await f.evaluate(()=>{OLM_OCA.set({hole:12,off:12});});f=await load(p,'song-practice.html?song=gmary&from=1&to=4&free=1&x=1');await f.evaluate(()=>{const s=document.querySelector('#psSpd');s.value=100;s.dispatchEvent(new Event('input'));});const s=await blow(f,12);assert.match(s.p,/^(\d+)／\1$/);assert.equal(s.jar,1);},
'玩家：沒吹不給糖；從玩家入口回到學生首頁，登入照舊':async()=>{const p=await ph();await enter(p);const f=await load(p,'song-practice.html?song=gstar&from=1&to=1&free=1');await f.evaluate(()=>{const s=document.querySelector('#psMode');s.value='solo';s.dispatchEvent(new Event('change'));document.querySelector('#goBtn').click();});await f.waitForSelector('#resCard:not([hidden])',{timeout:30000});assert.equal(await f.evaluate(()=>OLMSave.read('olm_test_v1').jar|0),0);
  await L.register(p,'回'+R);assert.equal(await fr(p).evaluate(()=>OLMSave.player()),false);assert.equal(await p.evaluate(()=>!!sessionStorage.olm_live_sid),true);},
};};
