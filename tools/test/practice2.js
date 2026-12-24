/* 開放版練習頁預覽（home=2）：慢練等你吹對、正式吹不停、一次看兩行 */
const L=require('./lib'),assert=require('assert'),{T}=L;const {flute}=require('./practice');
exports.tests=(b,site,cloud)=>{
const open=async u=>{const p=await L.phone(b,site,cloud,{init:flute});await p.addInitScript(()=>{sessionStorage.setItem('olm_player','1');sessionStorage.setItem('olm_home','2');if(!window.__nomic)sessionStorage.setItem('olm_mic','1');});await p.goto(p.base+'/song-practice.html?free=1&'+u);return p;};
const solo=p=>p.evaluate(()=>{const e=document.querySelector('#psMode');e.value='solo';e.dispatchEvent(new Event('change'));});
return {
'玩家新練習頁：慢練吹錯會等，吹對才往下，不算次數':async()=>{const p=await open('song=gstar&from=1&to=2');assert.equal(await p.getAttribute('[data-p=slow]','aria-pressed'),'true');await p.click('#goBtn');await p.waitForFunction(()=>__sp.run&&__sp.run.slow&&window.__g);
  await p.evaluate(()=>{__o.frequency.value=440*Math.pow(2,(__sp.R.events[0].midi+2-69)/12);__g.gain.value=.4;});await T(1800);assert.equal(await p.evaluate(()=>__sp.run.k),0,'吹錯要停在原地');assert.equal(await p.evaluate(()=>!!__sp.run.hard[0]),true);
  await p.evaluate(()=>{let k=-1,t=0;setInterval(()=>{const r=__sp.run;if(!r){__g.gain.value=0;return;}if(r.k!==k){k=r.k;t=performance.now()+130;__g.gain.value=0;return;}if(performance.now()<t)return;__o.frequency.value=440*Math.pow(2,(__sp.R.events[k].midi-69)/12);__g.gain.value=.4;},25);});
  await p.waitForSelector('#resCard:not([hidden])',{timeout:30000});assert.match(await p.textContent('#verdict'),/慢練完成/);assert.match(await p.textContent('#fixHead'),/最容易吹錯/);assert.equal(await p.evaluate(()=>OLMSave.read('olm_test_v1').jar|0),0);assert.equal(await p.isVisible('#goBtn'),true);assert.deepEqual(p.errs,[]);},
'玩家新練習頁：同一個音連吹，沒斷開不會往下':async()=>{const p=await open('song=gstar&from=1&to=1');await p.click('#goBtn');await p.waitForFunction(()=>__sp.run&&__sp.run.slow&&window.__g);await p.evaluate(()=>{__o.frequency.value=440*Math.pow(2,(__sp.R.events[0].midi-69)/12);__g.gain.value=.4;});
  await p.waitForFunction(()=>__sp.run.k===1);await T(1800);assert.equal(await p.evaluate(()=>__sp.run.k),1);await p.waitForSelector('#p2skip:not([hidden])',{timeout:12000});await p.click('#p2skip');assert.equal(await p.evaluate(()=>__sp.run.k),2);await p.click('#stopBtn');assert.equal(await p.isVisible('#goBtn'),true);},
'玩家新練習頁：正式吹不停，吹過就上色，換行，吹完算次數':async()=>{const p=await open('song=gstar&from=1&to=6');await p.click('[data-p=real]');await solo(p);await p.click('#goBtn');await p.waitForFunction(()=>__sp.run&&__sp.run.S&&window.__fc);
  await p.evaluate(()=>{const r=__sp.run,off=__fc.currentTime-__sp.ctx.currentTime;__sp.R.events.forEach(e=>{const t=r.S+e.beat*r.beat+off;__o.frequency.setValueAtTime(440*Math.pow(2,(e.midi-69)/12),t);__g.gain.setValueAtTime(.4,t);__g.gain.setValueAtTime(0,t+e.dur*r.beat-.06);});});
  await p.waitForFunction(()=>__sp.run.pk>=3,null,{timeout:20000});assert.match(await p.evaluate(()=>__sp.R.notes[0].num.getAttribute('fill')),/green|amber/);assert.equal(await p.isVisible('#gauge'),false,'吹奏中不放指針');
  await p.waitForSelector('#resCard:not([hidden])',{timeout:45000});assert.ok(await p.evaluate(()=>document.querySelector('#p2v').scrollTop)>50,'要換到後面的行');assert.match(await p.textContent('#verdict'),/吹完一遍|全部都對/);assert.ok(await p.evaluate(()=>OLMSave.read('olm_test_v1').jar)>0);assert.deepEqual(p.errs,[]);},
'玩家新練習頁：V 的數量等於拍數，半拍半個，精靈每首歌只說一句':async()=>{const want={gstar:[2,/2 個 V/],gmary:[4,/4 個 V/],gjoy:[1.5,/1\.5 個 V/],pgrace:[.5,/1 個 V/],pwind:[3,/休息/],pgreen:[3,/3 個 V/]};
  for(const id in want){const p=await open('song='+id);const r=await p.evaluate(()=>{const c={};document.querySelectorAll('[data-v]').forEach(e=>{c[e.dataset.v]=(c[e.dataset.v]||0)+1;});return {bad:__sp.R.notes.filter(n=>c[n.i]!==n.dur*2).length,rest:__sp.R.notes.filter(n=>n.rest).every(n=>document.querySelector('[data-v="'+n.i+'"]').getAttribute('stroke-dasharray')!=='none'),t:document.querySelector('#p2elf b').textContent,has:__sp.R.events.map(e=>e.dur),les:!!document.querySelector('.nl-dim,#nl')};});
    assert.equal(r.bad,0,id);assert.equal(r.rest,true,id);assert.match(r.t,want[id][1],id);assert.ok(r.has.includes(want[id][0]),id);assert.equal(r.t.split('。').length,2,'只有一句');
    await p.click('[data-p=real]');assert.equal(await p.locator('[data-v]').count(),0,'正式吹預設收起');assert.deepEqual(p.errs,[]);await p.close();}},
'玩家新首頁：練完一項亮一顆星，三顆就完成今日任務，隔天重來':async()=>{const p=await L.phone(b,site,cloud,{init:flute});await p.addInitScript(()=>{sessionStorage.setItem('olm_player','1');sessionStorage.setItem('olm_home','2');if(!window.__nomic)sessionStorage.setItem('olm_mic','1');});await p.goto(p.base+'/game-test.html#practice');
  await p.evaluate(()=>{OLM_OCA.set({hole:12,off:0});OLM_DRILLS.setStage(1);});await p.reload();const lit=()=>p.getAttribute('#day-stars','aria-label');assert.match(await lit(),/亮了 0 /);assert.equal(await p.locator('#wk-tasks .wk-item').count(),3);
  const rec=i=>p.evaluate(i=>{const x=OLM_DRILLS.daily()[i];for(let k=x.n;k<x.need;k++)OLM_DRILLS.record(x.kind,{pitch:1,beat:1});},i);
  await rec(0);await p.reload();assert.match(await lit(),/亮了 1 /);assert.equal(await p.isVisible('#wk-n'),false);
  await rec(1);await p.reload();assert.match(await lit(),/亮了 2 /);await p.click('#goal-go');
  const ok=await p.evaluate(()=>OLM_DRILLS.tip().ok),ans=i=>p.locator('#tip-box .row').last().locator('button').nth(i).click();
  await ans(1-ok);assert.match(await p.textContent('#tip-box [role=status]'),/再選一次/);assert.match(await lit(),/亮了 2 /);
  await ans(ok);assert.match(await p.textContent('#tip-box [role=status]'),/答對了/);assert.match(await lit(),/亮了 3 /);assert.equal(await p.textContent('#wk-n'),'完成今日任務');
  await p.reload();assert.match(await lit(),/亮了 3 /);await p.evaluate(()=>OLMSave.patch('olm_day_v1',o=>{o.d='2020-1-1';}));await p.reload();assert.match(await lit(),/亮了 0 /);assert.deepEqual(p.errs,[]);},
'玩家新首頁：第一次先選陶笛，選完回到首頁；選歌用下拉選單、點開選難度':async()=>{const p=await L.phone(b,site,cloud,{init:flute});await p.goto(p.base+'/index.html?player=1');await p.click('#enter');await L.inGame(p);const fr=()=>p.frames().find(f=>f.parentFrame()===p.mainFrame());let f=fr();
  await f.waitForSelector('#goal-go:visible');assert.match(await f.textContent('#goal-go'),/先選你的陶笛/);await f.evaluate(()=>{OLM_OCA.set({hole:12,off:0});OLM_DRILLS.setStage(1);});
  await p.evaluate(()=>{document.querySelector('#gamefr').contentWindow.location.href='pick-song.html';});await p.waitForFunction(()=>{const w=document.querySelector('#gamefr').contentWindow;return /pick-song/.test(w.location.href)&&w.document.querySelector('#cat');});f=fr();
  assert.equal(await f.locator('.song').count(),15);assert.equal(await f.locator('.ver').count(),0);await f.selectOption('#cat','xmas');assert.equal(await f.locator('.song').count(),2);
  await f.click('.song >> nth=1');assert.equal(await f.locator('.ver').count(),2);await f.click('.ver >> nth=0');await f.waitForURL(/song=psilent_e/);await f.waitForSelector('#p2v');
  /* 第一次按開始：先試音，不會被擋住 */
  await f.click('#goBtn');assert.match(await f.textContent('#p2n'),/先吹一個音/);await f.click('#goBtn');await f.waitForSelector('#stopBtn:not([hidden])');assert.deepEqual(p.errs,[]);},
'玩家新練習頁：卡住可以跳過，跳過不算錯，練三次就請他換下一個；三顆星島亮一點':async()=>{const p=await open('song=gmary&from=1&to=2');
  for(let k=0;k<3;k++){await p.click('#goBtn');await p.waitForFunction(()=>__sp.run&&__sp.run.slow);if(!k){assert.equal(await p.isVisible('#p2skip'),false);await p.waitForSelector('#p2skip:visible',{timeout:12000});assert.match(await p.textContent('#p2tip'),/沒聽清楚/);}
    const n=await p.evaluate(()=>__sp.R.events.length);for(let i=0;i<n;i++)await p.evaluate(()=>document.querySelector('#p2skip').click());await p.waitForSelector('#resCard:not([hidden])');assert.match(await p.textContent('#fixHead'),/跳過了/);assert.equal(await p.isVisible('#dayNext'),k===2);}
  await p.evaluate(()=>{const D=OLM_DRILLS;D.answerTip(D.tip().ok);D.daily().slice(0,2).forEach(x=>{for(let k=0;k<x.need;k++)D.record(x.kind,{pitch:1,beat:1});});});
  await p.goto(p.base+'/game-test.html#practice');const jar=()=>p.evaluate(()=>OLMSave.read('olm_test_v1').jar|0);assert.match(await p.textContent('#day-isle'),/又亮了一點/);const j=await jar();assert.ok(j>=2);await p.reload();assert.equal(await jar(),j);
  await p.click('#day-isle button');assert.equal(await p.isVisible('#v-map'),true);assert.deepEqual(p.errs,[]);},
'玩家新練習頁：試音和聽示範，學生版不受影響':async()=>{const p=await open('song=xl4a&day=long');await p.click('#p2t');await p.waitForFunction(()=>window.__g);await p.evaluate(()=>{__o.frequency.value=440*Math.pow(2,(72-69)/12);__g.gain.value=.4;});await p.waitForFunction(()=>/很準/.test(document.querySelector('#p2n').textContent));await p.click('#p2l');await p.waitForFunction(()=>__sp.run&&__sp.run.listen);await p.click('#stopBtn');
  const q=await L.phone(b,site,cloud,{init:flute});await q.goto(q.base+'/song-practice.html?song=gstar&free=1');assert.equal(await q.locator('#p2v').count(),0);assert.deepEqual(q.errs,[]);assert.deepEqual(p.errs,[]);},
};};
