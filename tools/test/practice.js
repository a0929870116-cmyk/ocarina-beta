const L=require('./lib');const {T}=L;const assert=require('assert');
exports.args=['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required','--use-gl=angle','--use-angle=swiftshader'];
/* 假麥克風：用振盪器當陶笛，window.__blow(頻率, 開始, 長度) */
const flute=()=>{const M=navigator.mediaDevices;if(!M)return;window.__locks=0;
  try{Object.defineProperty(navigator,'wakeLock',{value:{request:async()=>{window.__locks++;return {release:async()=>{window.__locks--;}};}}});}catch(e){}
  M.getUserMedia=async()=>{if(window.top.__deny)throw Object.assign(new Error('no'),{name:'NotAllowedError'});
    const c=window.__fc=new AudioContext(),d=c.createMediaStreamDestination(),g=c.createGain(),o=c.createOscillator();g.gain.value=0;o.connect(g);g.connect(d);o.start();window.__o=o;window.__g=g;window.__st=d.stream;return d.stream;};};
exports.flute=flute;
exports.tests=(b,site,cloud)=>{const R=String(Date.now()).slice(-5),ph=()=>L.phone(b,site,cloud,{init:flute}).then(async p=>{await p.route(/(song|weekly)-practice\.html/,async r=>{const x=await r.fetch();await r.fulfill({response:x,body:(await x.text()).replace('run={bpm,','run=window.__run={ctx,bpm,')});});return p;});
const fr=p=>p.frames().find(f=>f.parentFrame()===p.mainFrame());
async function open(p,url){
  if(url.includes('task='))await p.evaluate(()=>{const sid=sessionStorage.getItem('olm_live_sid');localStorage.setItem('olm_tasks_v1',JSON.stringify({sid,tasks:[{id:'basic-1-1',type:'drill',name:'基本指法 1-1',T:20}]}));});   /* 老師指派的任務 */
 await p.evaluate(u=>{document.querySelector('#gamefr').contentWindow.location.href=u;},url);await p.waitForFunction(u=>{const w=document.querySelector('#gamefr').contentWindow;return w.location.href.includes(u.split('?')[0])&&w.document.readyState==='complete';},url);return fr(p);}
const tours=f=>f.evaluate(()=>{document.querySelectorAll('.tour,#tour,.ot,#ot').forEach(e=>e.remove());});
const go=f=>f.evaluate(()=>document.querySelector('#goBtn').click());
return {
'吹完一遍，有算次數和星星糖':async()=>{const p=await ph();await L.register(p,'吹'+R);let f=await open(p,'song-practice.html?song=gstar&from=1&to=2&free=1');
  await f.evaluate(()=>{const s=document.querySelector('#psMode');s.value='solo';s.dispatchEvent(new Event('change'));});await go(f);await f.waitForSelector('#stopBtn:not([hidden])');assert.equal(await f.evaluate('window.__locks'),1,'練習中螢幕保持亮');
  await f.evaluate(`(()=>{const r=__run,off=__fc.currentTime-r.ctx.currentTime;r.R.events.forEach(e=>{const t=r.S+e.beat*r.beat+off;__o.frequency.setValueAtTime(440*Math.pow(2,(e.midi-69)/12),t);__g.gain.setValueAtTime(.4,t);__g.gain.setValueAtTime(0,t+e.dur*r.beat-.06);});})()`);
  await f.waitForSelector('#resCard:not([hidden])',{timeout:30000});const s=await f.evaluate(()=>({v:document.querySelector('#verdict').textContent,jar:OLMSave.read('olm_test_v1').jar,locks:window.__locks}));
  assert.match(s.v,/吹完一遍|全部都對/);assert.equal(s.jar,1);assert.equal(s.locks,0);assert.deepEqual(p.errs,[]);},
...Object.fromEntries([['歌曲','song-practice.html?song=gstar&from=1&to=2&free=1'],['基本指法','weekly-practice.html?task=basic-1-1']].map(([n,u])=>['音不準：偏低說氣、漏氣說手指、吹準不說，判定不變（'+n+'）',async()=>{const p=await ph();await L.register(p,'準'+n+R);
  for(const [k,want] of [['low',/大多偏低/],['leak',/第 1 小節第 3 個音偏高/],['ok',null]]){
    const f=await open(p,u);await f.evaluate(()=>{const s=document.querySelector('#psMode');s.value='solo';s.dispatchEvent(new Event('change'));});await T(300);await go(f);await f.waitForSelector('#stopBtn:not([hidden])');
    await f.evaluate(k=>{const r=__run,off=__fc.currentTime-r.ctx.currentTime,E=r.R?r.R.events:__wk.NOTES;E.forEach((e,i)=>{const t=r.S+e.beat*r.beat+off,c=k==='low'?-55:k==='leak'?(i===2?(e.midi===76?55:85):-20):0;__o.frequency.setValueAtTime(440*Math.pow(2,(e.midi+c/100-69)/12),t);__g.gain.setValueAtTime(.4,t);__g.gain.setValueAtTime(0,t+e.dur*r.beat-.06);});},k);
    await f.waitForSelector('#resCard:not([hidden])',{timeout:60000});const x=await f.evaluate(()=>({show:!document.querySelector('#fixBox').hidden,h:document.querySelector('#fixHead').textContent,w:document.querySelector('#fixHow').textContent,p:document.querySelector('#sPitch').textContent,go:!!document.querySelector('#fixGo')&&!document.querySelector('#fixGo').hidden}));
    if(process.env.SHOT){await T(900);await p.screenshot({path:process.env.SHOT+'/'+u.slice(0,4)+'-'+k+'.png'});}
    if(want)assert.ok(await f.evaluate(async()=>{await new Promise(r=>setTimeout(r,900));const r=document.querySelector('#fixBox').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight;}),'那一句要在畫面裡');assert.equal(x.show,!!want,u+k+JSON.stringify(x));assert.equal(x.go,false);if(want){assert.match(x.h,want);assert.match(x.w,k==='low'?/氣多送/:/手指可能/);}
    assert.equal(parseInt(x.p),k==='low'?0:k==='leak'?+x.p.split('／')[1]-1:+x.p.split('／')[1],u+k+x.p);}
  assert.deepEqual(p.errs,[]);}])),
'學生版舞台：吹奏中只留譜、島、停止；吹完先說一件事，看每個音才全部列出':async()=>{const p=await ph();await L.register(p,'島'+R);const f=await open(p,'song-practice.html?song=gstar&from=1&to=2&free=1');const vis=s=>f.isVisible(s);
  assert.equal(await f.textContent('#goBtn'),'開始吹');assert.equal(await vis('#setBox'),false);await f.click('.stg-act button:last-child');assert.equal(await vis('#setBox'),true);await f.click('.stg-sheet .btn');
  await f.evaluate(()=>{const s=document.querySelector('#psMode');s.value='solo';s.dispatchEvent(new Event('change'));});await go(f);await f.waitForSelector('#stopBtn:not([hidden])');assert.deepEqual([await vis('#stgScene'),await vis('#back'),await vis('.stg-act')],[true,false,false]);
  await f.evaluate(`(()=>{const r=__run,off=__fc.currentTime-r.ctx.currentTime;r.R.events.forEach((e,i)=>{const t=r.S+e.beat*r.beat+off;__o.frequency.setValueAtTime(440*Math.pow(2,(e.midi+(i===2||i===4?-1.6:0)-69)/12),t);__g.gain.setValueAtTime(.4,t);__g.gain.setValueAtTime(0,t+e.dur*r.beat-.06);});})()`);
  /* 正在吹的數字放大，但不能用 transform：iPhone Safari 會把它畫到別的地方（12/27 實測） */
  assert.deepEqual(await (await f.waitForFunction(()=>{const e=[...document.querySelectorAll('#score text[data-fs]')].find(e=>+e.getAttribute('font-size')>+e.dataset.fs);return e&&[getComputedStyle(e).transform,document.querySelector('#scoreCard').offsetHeight>document.querySelector('#stgScene').offsetHeight];},null,{timeout:20000})).jsonValue(),['none',true]);
  await f.waitForSelector('#resCard:not([hidden])',{timeout:30000});await T(500);assert.ok(await f.locator('.stg-sfs .sf').count()===0);assert.equal(await f.evaluate(()=>document.querySelectorAll('#score text[fill="var(--amber)"],#score text[fill="var(--ruby)"]').length>0),true);
  assert.deepEqual([await vis('#allCard'),await vis('#goBtn'),await vis('#stgScene')],[false,true,true]);assert.match(await f.textContent('.stg-jar'),/＋1.*1／40/);await f.click('.stg-act button:last-child');assert.equal(await vis('#errList'),true);assert.deepEqual(p.errs,[]);},
'沒聲音時不算次數':async()=>{const p=await ph();await L.register(p,'靜'+R);const f=await open(p,'song-practice.html?song=gstar&from=1&to=1&free=1');await f.evaluate(()=>{const s=document.querySelector('#psMode');s.value='solo';s.dispatchEvent(new Event('change'));});await go(f);await f.waitForSelector('#resCard:not([hidden])',{timeout:30000});
  assert.match(await f.textContent('#verdict'),/不算次數/);assert.equal(await f.evaluate(()=>OLMSave.read('olm_test_v1').jar|0),0);},
'麥克風被拒絕，有說明而且可以再試':async()=>{const p=await ph();await L.register(p,'拒'+R);for(const u of ['song-practice.html?song=gstar&free=1','weekly-practice.html?task=basic-1-1']){const f=await open(p,u);await p.evaluate(()=>{window.__deny=true;});await go(f);await f.waitForSelector('#errMsg:not([hidden])');assert.match(await f.textContent('#errMsg'),/麥克風被拒絕/);
  await p.evaluate(()=>{window.__deny=false;});assert.equal(await f.evaluate(()=>document.querySelector('#goBtn').disabled),false);await go(f);await f.waitForSelector('#stopBtn:not([hidden])');}},
'練習中切出去再回來，可以重新開始':async()=>{const p=await ph();await L.register(p,'切'+R);for(const u of ['song-practice.html?song=gstar&free=1','weekly-practice.html?task=basic-1-1']){const f=await open(p,u);await go(f);await f.waitForSelector('#stopBtn:not([hidden])');
  await f.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));});assert.equal(await f.evaluate(()=>document.querySelector('#stopBtn').hidden),true);assert.equal(await f.evaluate(()=>__st.getTracks()[0].readyState),'ended');assert.equal(await f.evaluate('window.__locks'),0);
  await f.evaluate(()=>{delete document.hidden;});await go(f);await f.waitForSelector('#stopBtn:not([hidden])');}assert.deepEqual(p.errs,[]);},
'星空試煉切出去會關掉收音':async()=>{const p=await ph();await L.register(p,'星'+R);const f=await open(p,'ocarina-playground.html');await f.evaluate(()=>document.querySelector('#micBtn').click());await f.waitForFunction(()=>document.querySelector('#micBtn').getAttribute('aria-pressed')==='true');await f.evaluate(()=>{Object.defineProperty(document,'hidden',{value:true,configurable:true});document.dispatchEvent(new Event('visibilitychange'));});assert.equal(await f.evaluate(()=>document.querySelector('#micBtn').getAttribute('aria-pressed')),'false');assert.deepEqual(p.errs,[]);},
'進出 3D 島，2D 存檔不變，回來能收音':async()=>{const p=await ph();await L.register(p,'島'+R);await L.setSave(p,{open:2,jar:5,coins:60});let f=await open(p,'game-test.html?n=x');const before=await L.getSave(p);
  f=await open(p,'isle3d/index.html?v=10&isle=1&open=2&back=');await T(6000);const st=await f.evaluate(()=>navigator.mediaDevices.getUserMedia({audio:true}).then(()=>1));
  await p.evaluate(()=>{const w=document.querySelector('#gamefr').contentWindow;w.location.href='../game-test.html#map';});await T(2500);assert.deepEqual(await L.getSave(p),before);
  f=await open(p,'song-practice.html?song=gstar&free=1');await go(f);await f.waitForSelector('#stopBtn:not([hidden])');assert.equal(await p.evaluate(()=>!!OLMSave.read('olm_test_v1').open),true);assert.deepEqual(p.errs,[]);},
'登入學生：3D 島過關和小關卡都給星星糖，回地圖罐子有變，換手機也在':async()=>{const n='糖'+R,p=await ph();await L.register(p,n);await L.setSave(p,{open:1,jar:5,coins:60});let f=await open(p,'game-test.html?n=x');
  await T(1500);await L.inGame(p);f=fr(p);await f.evaluate(()=>{openSheet(ISLES.find(I=>I.n===1));setTimeout(()=>document.getElementById('sh-isle3d').click(),50);});await p.waitForFunction(()=>{const w=document.querySelector('#gamefr').contentWindow;return /isle3d/.test(w.location.pathname)&&w.game&&!w.document.getElementById('go').disabled;},null,{timeout:40000});
  f=p.frames().find(f=>/isle3d/.test(f.url()));assert.ok(!/pv=1/.test(f.url()));
  await f.evaluate(()=>{game.halt();document.getElementById('go').onclick();const z={star:0,miss:false,perfect:true,replay:false,list:['song']};game.award(z);game.win(0);game.award(Object.assign({},z,{replay:true}));ISLE3D.candy('isle1-fur');});await T(1200);
  assert.equal(await p.evaluate(()=>OLMSave.read('olm_test_v1').jar),11);
  await f.evaluate(()=>{setTimeout(()=>document.querySelector('.home3').click(),50);});await p.waitForFunction(()=>{const w=document.querySelector('#gamefr').contentWindow;return /game-test/.test(w.location.pathname)&&w.OLM_WK&&w.document.readyState==='complete';},null,{timeout:30000});
  assert.equal(await p.evaluate(()=>document.querySelector('#gamefr').contentDocument.getElementById('jar-n').textContent),'11');
  await L.flush(p);const q=await ph();await L.login(q,n);assert.equal(await q.evaluate(()=>OLMSave.read('olm_test_v1').jar),11);assert.deepEqual(p.errs,[]);},
'每個頁面都打得開、沒有程式錯誤':async()=>{const p=await ph();await L.register(p,'頁'+R);await L.setSave(p,{open:12,book:2,fix:2,jar:4,coins:90});for(const u of ['game-test.html?n=x','game-test.html?n=x&class=1','pick-song.html','cabin.html','ship-workshop.html','bio-lab.html','class-mode.html','ocarina-playground.html','train/index.html','song-practice.html?song=gjoy']){await open(p,u);await T(700);assert.deepEqual(p.errs,[],u+' '+p.errs);}},
};};
