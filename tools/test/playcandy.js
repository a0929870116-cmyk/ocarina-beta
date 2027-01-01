/* 遊樂場星星糖（play-candy.js）：規則、結算畫面、小火車、課堂 */
const L=require('./lib'),assert=require('assert');
exports.tests=(b,site)=>{
const open=async(u,seed)=>{const c=await b.newContext({viewport:{width:390,height:844},hasTouch:true,timezoneId:'Asia/Taipei'}),p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(/^https:/,r=>r.abort());await p.goto(site.url+'/save-core.js');await p.evaluate(s=>{for(const k in s)localStorage[k]=JSON.stringify(s[k]);},seed||{});await p.goto(site.url+u);return p;};
const jar=p=>p.evaluate(()=>OLMSave.read('olm_test_v1').jar|0),give=(p,a)=>p.evaluate(a=>a.map(x=>{const r=OLMPlay.give(x);return r.got||r.why;}),a);
const day=p=>p.evaluate(()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();});
/* 往後撥 n 天 */
const later=(p,n)=>p.evaluate(n=>{const D=Date,o=n*864e5;window.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+o);}static now(){return D.now()+o;}};},n);
return {
'遊樂場星星糖：同一款一天三次、一天 12 顆，隔天重算':async()=>{const p=await open('/ocarina-playground.html',{olm_test_v1:{jar:5}});
  assert.deepEqual(await give(p,['fall','fall','fall','fall','fly','train','train','ninja','fall']),[2,2,2,'again',2,2,2,'day','day']);assert.equal(await jar(p),17);
  for(let i=0;i<3;i++){await later(p,1);assert.deepEqual(await give(p,['a','a','a','b','b','b','c']),[2,2,2,2,2,2,'day']);}assert.deepEqual(p.errs,[]);},
'遊樂場星星糖：課堂和抽卡合計 24 顆':async()=>{const p=await open('/class-mode.html');const d=await day(p);
  await p.evaluate(d=>{OLMSave.write('olm_class_v1',{size:20,day:d,n:5,used:19,phase:'idle',ts:Date.now(),intro:1});OLMSave.patch('olm_arcade_v1',{cd:{d:'x',n:0,g:{}}});},d);await p.reload();
  assert.deepEqual(await give(p,['fall','fly','ear','echo']),[2,2,1,'day']);await p.evaluate(()=>meters());assert.equal(await p.textContent('#mCandyT'),'24／24');
  await p.evaluate(()=>giveDrop({candy:4,candyBonus:0,cry:0,cryBonus:0,title:'x',kind:'card'}));assert.equal(await jar(p),5);assert.deepEqual(p.errs,[]);},
'遊樂場星星糖：結算畫面給三次，示範不給，公開版不給':async()=>{const p=await open('/ocarina-playground.html');if(await p.isVisible('#gguest'))await p.click('#gguest');
  const end=demo=>p.evaluate(demo=>{const O=__og,g=O.GAMES.find(x=>x.id==='echo');O.openGame(g,demo);document.querySelector(demo?'#seeDemo':'#go')?.click();O.getCur().state='run';O.api.finish({stars:1,wrong:9,stats:[]});return document.querySelector('#ov').textContent;},demo);
  assert(!/星星糖/.test(await end(true)));assert.match(await end(false),/星星糖 \+2，放進星星罐/);for(const n of [2,3])assert.match(await end(false),/\+2/);assert.match(await end(false),/換別款/);assert.equal(await jar(p),6);if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/end.png'});
  await p.evaluate(()=>__og.goHub());assert.match(await p.getAttribute('#pcandy span','aria-label'),/拿到 6 顆/);if(process.env.SHOT){await p.waitForTimeout(700);await p.screenshot({path:process.env.SHOT+'/hub.png'});}assert.deepEqual(p.errs,[]);
  if(await p.evaluate(()=>!!OLMSave.player))assert.equal(await p.evaluate(()=>{sessionStorage.setItem('olm_player','1');return OLMPlay.give('fly');}),null);},
'遊樂場選單：每款都打得開、課堂都能直接開、回來停在原位':async()=>{const p=await open('/ocarina-playground.html');
  const tab=i=>p.click(`#cats button:nth-child(${i+1})`),ids=[];
  for(let i=0;i<6;i++){await tab(i);ids.push(...await p.$$eval('#cards .pg',(L,i)=>L.map(e=>[e.dataset.id,e.getAttribute('href')||'',i]),i));}
  assert.equal(ids.length,18);assert.equal(new Set(ids.map(x=>x[0])).size,18);
  const all=await p.evaluate(()=>__og.GAMES.map(g=>g.id)),menu=ids.filter(x=>!x[1]).map(x=>x[0]);assert.deepEqual([...menu].sort(),[...all].sort(),'遊戲都要在選單裡');
  for(const u of ids.filter(x=>x[1]))assert.equal((await p.request.get(site.url+'/'+u[1])).status(),200,u[1]);
  for(const x of ids.filter(x=>!x[1])){await tab(x[2]);await p.click(`[data-id="${x[0]}"]`);assert(await p.isVisible('#go'),x[0]);await p.click('#back');assert(await p.isVisible(`[data-id="${x[0]}"]`),'回到同一類');}
  for(const [id,n] of [['ear','回音森林'],['dictate','回音森林'],['staff','音符忍者'],['sprint','指法拼圖']]){await p.goto(site.url+'/ocarina-playground.html?class=1&game='+id);assert.equal(await p.textContent('#gtitle'),n);}
  const arc=eval(require('fs').readFileSync(require('path').join(__dirname,'../../class-mode.html'),'utf8').match(/const ARC_GAMES=(\[\[.*?\]\]);/)[1]);for(const g of arc)assert(all.includes(g[0]),'抽得到但沒有：'+g[0]);
  for(const id of all){await p.goto(site.url+'/ocarina-playground.html?class=1&game='+id);assert(await p.isVisible('#go'),'課堂 '+id);}
  for(const t of ['goat','bat','ice']){await p.goto(site.url+'/ocarina-playground.html');await tab(ids.find(x=>x[0]===t)[2]);await p.click(`[data-id="${t}"]`,{noWaitAfter:true});await p.waitForURL('**/try/'+t+'/**',{waitUntil:'domcontentloaded'});await p.click('a[href*="ocarina-playground"]',{noWaitAfter:true});await p.waitForURL('**/ocarina-playground.html',{waitUntil:'domcontentloaded'});assert(await p.evaluate(()=>!!window.OLMPlay));}
  await tab(1);await p.click('[data-id="isle6"]',{noWaitAfter:true});await p.waitForURL('**/isle3d/index.html?isle=6&go=1',{waitUntil:'domcontentloaded'});await p.waitForFunction(()=>[...document.querySelectorAll('button')].some(b=>b.textContent.includes('回遊樂場')),null,{timeout:30000});await p.evaluate(()=>{[...document.querySelectorAll('button')].find(b=>b.textContent.includes('回遊樂場')).click();});await p.waitForURL('**/ocarina-playground.html',{waitUntil:'domcontentloaded'});assert(await p.isVisible('[data-id="isle6"]'),'回來停在同一類');
  assert.deepEqual(p.errs,[]);},
'遊樂場難度：預設簡單；困難時瀑布會加快、回音森林限時、指法拼圖時間到換下一題':async()=>{
  const go=async(id,hard,demo)=>{const p=await open('/ocarina-playground.html');
    await p.evaluate(([id,hard,demo])=>{const O=__og;O.openGame(O.GAMES.find(g=>g.id===id),false);if(id==='fall')Math.random=()=>0;   /* 兩次同一首 */
      const lv=[...document.querySelectorAll('[data-k="lv"] .chip')];if(!lv[0].classList.contains('on'))throw Error(id+' 預設不是簡單');if(hard)lv[1].click();document.querySelector(demo?'#seeDemo':'#go').click();},[id,hard,demo]);
    await p.waitForFunction(()=>__og.getCur().state==='run');   /* 等 3、2、1 數完 */
    if(process.env.SHOT){await L.T(id==='fall'?4500:3500);await p.screenshot({path:process.env.SHOT+'/h-'+id+(hard?1:0)+'.png'});}return p;};
  /* 瀑布：示範照拍子彈，挑戰也要能全中，而且比較早結束 */
  const run=p=>p.evaluate(()=>{const c=__og.getCur();let t=0;while(c.state!=='end'&&t<300){c.update(.02);t+=.02;}return {t,miss:[...document.querySelectorAll('.res div')].find(x=>/漏掉/.test(x.textContent)).textContent};});
  const [f0,f1]=await Promise.all([go('fall',0,1),go('fall',1,1)]),a=await run(f0),b1=await run(f1);assert.ok(b1.t<a.t*.9,a.t+' '+b1.t);assert.match(b1.miss,/^0/);
  /* 回音森林：都不吹，挑戰會時間到；一般會一直等 */
  const wait=p=>p.evaluate(()=>{const c=__og.getCur();for(let t=0;t<25;t+=.05)c.update(.05);return document.querySelector('#gatebtn')?.textContent||'';});
  const [e0,e1]=await Promise.all([go('echo',0),go('echo',1)]);assert.equal(await wait(e0),'');assert.match(await wait(e1),/再聽一次/);
  const [g0,g1]=await Promise.all([go('finger',0),go('finger',1)]);assert.equal(await wait(g0),'');assert.match(await wait(g1),/下一題/);
  /* 蓋孔的挑戰：全部放到時間到也能走到成績 */
  const g2=await open('/ocarina-playground.html');const r=await g2.evaluate(()=>{const O=__og;O.openGame(O.GAMES.find(g=>g.id==='finger'),false);const c=O.getCur();document.querySelector('[data-k="lv"] [data-v="1"]').click();document.querySelector('#go').click();
    for(let i=0;i<12000&&c.state!=='end';i++){c.update(.05);document.querySelector('#gatebtn')?.click();}return document.querySelector('.res')?.textContent||'';});assert.match(r,/0\/10/);
  for(const p of [f0,f1,e0,e1,g0,g1,g2])assert.deepEqual(p.errs,[]);},
'遊樂場開始畫面：每款最多兩組、每組兩顆；困難都能開始；陶笛選過會記住':async()=>{const p=await open('/ocarina-playground.html');
  const ids=await p.evaluate(()=>__og.GAMES.map(g=>g.id).filter(i=>i!=='tube'));assert.equal(ids.length,11);
  for(const id of ids){const r=await p.evaluate(id=>{const O=__og;O.openGame(O.GAMES.find(g=>g.id===id),false);const q=x=>[...document.querySelectorAll(x)];return {g:q('#ov .pair').map(x=>x.children.length),t:document.querySelector('#ov p').textContent,f:q('#pad .fg').length,lv:q('[data-k="lv"]').length,m:document.querySelector('#mode').hidden,sc:document.querySelector('#score').textContent,w:q('#ov .chip').some(c=>c.scrollWidth>c.clientWidth)};},id);
    assert(r.g.length<=2&&r.g.every(n=>n===2)&&r.lv===1&&r.m&&!r.f&&!r.w&&r.t.length<=20&&r.sc==='',id+JSON.stringify(r));
    if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/in-'+id+'.png'});
    await p.click('[data-k="lv"] [data-v="1"]');for(let n=0;n<(id==='rhythm'?2:1);n++)await p.evaluate(()=>{__og.getCur().state='intro';document.querySelector('#go')?.click();const c=__og.getCur();c.state='run';for(let t=0;t<4;t+=.05)c.update(.05);});
    await p.waitForTimeout(150);if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/pl-'+id+'.png'});await p.evaluate(()=>__og.goHub());}
  /* 陶笛：複管＋困難才有 21 個音；下次預選好 */
  const keys=async hard=>{await p.evaluate(h=>{const O=__og;O.openGame(O.GAMES.find(g=>g.id==='echo'),false);if(h)document.querySelector('[data-k="lv"] [data-v="1"]').click();},hard);};
  await keys(0);await p.click('[data-k="oca"] [data-v="1"]');await p.click('#go');assert.equal(await p.locator('#pad .key').count(),8);
  await p.reload();await keys(1);assert(await p.evaluate(()=>document.querySelector('[data-k="oca"] [data-v="1"]').classList.contains('on')));await p.click('#go');assert.equal(await p.locator('#pad .key').count(),21);
  assert.deepEqual(p.errs,[]);},
'音符忍者：用按的能切開，也能改玩點位置':async()=>{const p=await open('/ocarina-playground.html?class=1&game=ninja');
  const start=async()=>{await p.click('#go');await p.waitForFunction(()=>__og.getCur().state==='run',null,{timeout:8000});};
  await start();const pad=await p.$$('#pad .key');for(let n=0;n<40&&parseInt(await p.textContent('#score'))<2;n++){const q=await pad[n%5].boundingBox();await p.mouse.move(q.x+q.width/2,q.y+q.height/2);await p.mouse.down();await p.waitForTimeout(40);await p.mouse.up();await p.waitForTimeout(160);}assert(parseInt(await p.textContent('#score'))>=2,'用按的切不開');
  await p.reload();await p.click('[data-k="way"] [data-v="1"]');assert.equal(await p.locator('#ov .pair:visible').count(),1);if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/spot0.png'});await start();
  const b=await p.locator('#cv').boundingBox(),gap=Math.min(26,b.height*.055),top=b.height*.3;const sc=()=>p.textContent('#score');const s0=await sc();
  for(let k=-2;k<=5&&await sc()===s0;k++){await p.mouse.click(b.x+b.width*.6,b.y+top+gap*4-k*gap/2);await p.waitForTimeout(900);}
  assert.equal(await sc(),'2/16');if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/spot1.png'});assert.deepEqual(p.errs,[]);},
'遊樂場：課堂停在已刪的遊戲時換成回音森林，舊練習代碼讀得對':async()=>{const p=await open('/class-mode.html');const d=await day(p);
  await p.evaluate(d=>{const k=CARDS.findIndex(c=>c.arc);OLMSave.write('olm_class_v1',{size:20,day:d,n:5,used:0,phase:'card',card:k,arcGame:'ear',ts:Date.now(),intro:1});},d);await p.reload();
  assert.equal(await p.evaluate(()=>C.arcGame),'echo');assert.match(await p.textContent('#deck'),/回音森林/);
  await p.goto(site.url+'/ocarina-playground.html');const s=await (await p.request.get(site.url+'/ocarina-playground.html')).text();assert.match(s,/CODE_IDS=\['fall','fly','ninja','dragon','echo','finger','rhythm','ear','sprint','follow','monster','fixsong','dictate','staff','rhythmlab'\]/);assert.deepEqual(p.errs,[]);},
'遊樂場星星糖：小火車四節都有人才給':async()=>{const p=await open('/train/index.html',{'olm_set_ocarina-train-make':1});await p.waitForFunction(()=>window.train&&!document.querySelector('[data-m=make]').disabled);await p.evaluate(()=>{train.halt();setInterval(()=>train.update(.05),50);});if(await p.isVisible('#ok'))await p.click('#ok');
  await p.click('[data-m=make]');await p.click('#spd [data-s="2"]');
  const sing=async()=>{await p.click('#drive');await p.waitForFunction(()=>/到站了/.test(document.getElementById('q').textContent),null,{timeout:60000});return p.textContent('#q');};
  await p.click('#who [data-k="4"]');assert.match(await sing(),/四節都有人才有星星糖/);assert.equal(await jar(p),0);
  for(const c of [2,3,4]){await p.click(`#cars button:nth-child(${c})`);await p.click('#who [data-k="4"]');}
  assert.match(await sing(),/你編的歌/);assert.equal(await jar(p),2);if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/train.png'});await sing();assert.equal(await jar(p),4);assert.deepEqual(p.errs,[]);},
'遊樂場星星糖：小火車認識乘客、闖關、自由坐也給，各自算次數':async()=>{const p=await open('/train/index.html',{'olm_set_ocarina-train-open':1,'olm_set_ocarina-train-meet':1,'olm_set_ocarina-train-quest':1});await p.waitForFunction(()=>window.train&&!document.querySelector('[data-m=meet]').disabled);await p.evaluate(()=>{train.halt();setInterval(()=>train.update(.05),50);});if(await p.isVisible('#ok'))await p.click('#ok');
  const games=()=>p.evaluate(()=>OLMSave.read('olm_arcade_v1').cd?.g||{}),end=()=>p.isVisible('#end'),S=()=>p.evaluate(()=>({q:train.S.q,solved:train.S.solved,ans:train.S.ans,t:(train.S.target||[]).map(x=>x.k),run:!!train.run}));
  await p.click('[data-m=meet]');await p.click('#drive');
  for(let q=0;q<3;q++){await p.waitForFunction(q=>train.S.q===q&&train.S.ans&&!train.S.solved,q,{timeout:30000});await p.click(`#who [data-k="${(await S()).ans}"]`);}
  await p.waitForSelector('#end:not([hidden])',{timeout:30000});assert.deepEqual(await games(),{'train-meet':1});await p.click('#homeB',{force:true}).catch(()=>{});await p.evaluate(()=>train.home());
  await p.click('[data-m=quest]');
  for(let q=0;q<3;q++){await p.waitForFunction(q=>train.S.q===q&&train.S.target&&!train.S.solved&&!train.S.seats.length,q,{timeout:30000});await p.waitForTimeout(700);await p.waitForFunction(()=>!train.run,null,{timeout:30000});for(const k of (await S()).t)await p.click(`#who [data-k="${k}"]`);await p.click('#drive');}
  await p.waitForSelector('#end:not([hidden])',{timeout:40000});assert.deepEqual(await games(),{'train-meet':1,'train-quest':1});assert.equal(await jar(p),4);
  await p.evaluate(()=>train.home());await p.click('[data-m=free]');await p.click('#who [data-k="2"]');await p.click('#spd [data-s="2"]');
  const ride=async()=>{await p.click('#drive');await p.waitForFunction(()=>/到站了/.test(document.getElementById('q').textContent),null,{timeout:40000});return p.textContent('#q');};
  assert.match(await ride(),/坐滿才有星星糖/);assert.equal(await jar(p),4);await p.click('#who [data-k="2"]');assert.match(await ride(),/唱完兩次/);assert.equal(await jar(p),6);assert.equal((await games())['train-free'],1);assert.deepEqual(p.errs,[]);},
'遊樂場星星糖：罐子滿了，關掉遊戲才開島':async()=>{const p=await open('/game-test.html?n=x#practice',{olm_test_v1:{jar:23,open:3,coins:0}});await p.waitForTimeout(500);await p.evaluate(()=>{window.__k=1;document.getElementById('game-open').click();});
  await p.waitForFunction(()=>document.getElementById('game-frame').contentWindow.OLMPlay);await p.evaluate(()=>document.getElementById('game-frame').contentWindow.OLMPlay.give('fall'));await L.T(800);
  assert.equal(await p.evaluate(()=>window.__k),1,'玩的時候不能重載');await p.evaluate(()=>closeGame());await p.waitForFunction(()=>!window.__k&&window.OLMSave&&(OLMSave.read('olm_test_v1').open|0)===4,null,{timeout:15000});assert.equal(await jar(p),1);assert.deepEqual(p.errs,[]);},
'星星糖：開島門檻第 1 座 15、之後 24，一次只開一座，剩下的留著':async()=>{
  const st=p=>p.evaluate(()=>{const s=OLMSave.read('olm_test_v1');return [s.open|0,s.jar|0,NEED,JAR,s.coins|0];}),go=async(s,w)=>{const p=await open('/game-test.html?n=x#map',{olm_test_v1:s});await p.waitForTimeout(400);assert.deepEqual(await st(p),w,JSON.stringify(s));return p;};
  let p=await go({jar:14},[0,14,15,14,0]);assert.match(await p.textContent('#jar-hint'),/再 1 顆.*第 1 座/);assert.match(await p.textContent('.jarinfo .big'),/14 \/ 15/);if(process.env.SHOT)await p.locator('#jar-h').locator('xpath=ancestor::section').screenshot({path:process.env.SHOT+'/jar.png'});
  await go({jar:15},[1,0,24,0,30]);await go({jar:23,open:1},[1,23,24,23,0]);await go({jar:30,open:5},[6,6,24,6,30]);await go({jar:20,open:12},[12,20,24,20,0]);await go({jar:24,open:11},[12,0,24,0,30]);
  await go({jar:29,open:12,book:2,fix:2},[12,29,30,29,0]);await go({jar:31,open:12,book:2,fix:2},[12,1,30,1,30]);
  p=await go({jar:39},[1,24,24,24,30]);assert.match(await p.textContent('#jar-hint'),/星星罐滿了/);if(process.env.SHOT){await p.click('.open-ov .sk');await p.screenshot({path:process.env.SHOT+'/held.png',fullPage:true});}
  const fire=o=>p.evaluate(o=>{window.__k=1;OLMSave.patch('olm_test_v1',o);window.dispatchEvent(new StorageEvent('storage',{key:'olm_test_v1'}));},o);
  await fire({coins:99});await L.T(500);assert.equal(await p.evaluate(()=>window.__k),1,'沒拿到新的糖不能連著開');
  await fire({jar:26});await p.waitForFunction(()=>!window.__k&&window.NEED===undefined&&document.getElementById('jar-n')&&(OLMSave.read('olm_test_v1').open|0)===2,null,{timeout:15000});assert.equal(await jar(p),2);
  p=await go({jar:60,open:2},[3,36,24,24,30]);await p.reload();await L.T(400);assert.deepEqual((await st(p)).slice(0,2),[4,12]);assert.deepEqual(p.errs,[]);},
};};
