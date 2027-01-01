/* 課本出題：後台設定冊別 → 學生登入讀到那一冊 → 遊樂場照它出題。歌是測試用的假歌（不要把教材樂譜放進這個公開的 repo） */
const L=require('./lib');const {T}=L;const assert=require('assert');
const B=['1:1 2:1 3:1 5:1','3:0.5 2:0.5 1:1 2:2','5:1 3:1 2:1 1:1','1:0.5 1:0.5 2:1 3:0.5 3:0.5 5:1','5:2 3:2','2:1 3:1 5:2','3:1.5 2:0.5 1:1 0:1',"5:1 6:1 7:1 1':1","1':0.5 7:0.5 6:0.5 5:0.5 4:1 3:1",'1:1 3:1 2:1 5:1','2:0.5 1:0.5 2:0.5 3:0.5 1:2'];
const song=(title,bars)=>({title,bars,tsNum:4,tsDen:4,barBeats:4,tempo:90,published:true,levels:[]});
exports.B=B;exports.song=song;
exports.tests=(b,site,cloud)=>{const R=String(Date.now()).slice(-5);
const fr=p=>p.frames().find(f=>f.parentFrame()===p.mainFrame());
async function pg(p){await p.evaluate(()=>{const w=document.querySelector('#gamefr').contentWindow;w.__old=1;w.location.href='ocarina-playground.html';});await p.waitForFunction(()=>{const w=document.querySelector('#gamefr').contentWindow;return !w.__old&&w.OLMBook&&w.document.readyState==='complete';});return fr(p);}
return {
'課本出題：照學生的冊別出題，換冊、取消、換人都正確':async()=>{
  cloud.docs['songs/x1u01']=song('甲歌',B);cloud.docs['songs/x1d01']=song('乙歌',B.map(x=>x.replace(/^1:1 2/,'2:1 2')));cloud.docs['songs/x1u02']=Object.assign(song('草稿',B),{published:false});
  const p=await L.phone(b,site,cloud);await L.register(p,'課'+R);const sid=await p.evaluate(()=>sessionStorage.olm_live_sid);
  const none=await (await pg(p)).evaluate(()=>[OLMBook.get(),OLMBook.onsets(4),OLMBook.cards(),OLMBook.melodies(3,[0,1,2,4])]);assert.deepEqual(none,[null,null,null,null],'沒設定就用原本題目');
  const use=async book=>{cloud.docs['tasks/'+sid]={tasks:[],book};await p.evaluate(()=>OLMTasks.refresh());await T(500);return (await pg(p)).evaluate(()=>{const g=OLMBook.get(),m=OLMBook.melodies(3,[0,1,2,4]);return {g,src:m&&[...new Set(m.map(x=>x.src.slice(0,4)))],easy:m&&m.every(x=>x.m.every(k=>[0,1,2,4].includes(k))),c:(OLMBook.cards()||[]).length,o:(OLMBook.onsets(4)||[]).length};});};
  let r=await use({id:'x1u',name:'X 上',songs:['x1u01','x1u02']});assert.equal(r.g.name,'X 上');assert.deepEqual(r.src,['「甲歌」']);assert.ok(r.easy&&r.c>=6&&r.o===3);
  r=await use({id:'x1d',name:'X 下',songs:['x1d01']});assert.deepEqual([r.g.name,r.src],['X 下',['「乙歌」']]);
  /* 四款遊戲都用示範模式跑一下，不能有程式錯誤 */
  for(const n of ['回音森林','節奏鼓手','節奏工坊','修好走音的歌']){const f=await pg(p);await f.evaluate(n=>__og.openGame(__og.GAMES.find(g=>g.name.startsWith(n)),true),n);await T(process.env.SHOT?7000:3000);if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/book-'+n+'.png'});}
  /* 回音森林：鳥唱的每一句都是那一冊裡真的有的 */
  {const f=await pg(p);const o=await f.evaluate(async()=>{const heard=[],api=__og.api,t0=api.tone;api.tone=(i,d)=>{heard.push(i);};__og.openGame(__og.GAMES.find(g=>g.id==='echo'),false);document.querySelector('#go').click();await new Promise(r=>setTimeout(r,7000));api.tone=t0;return {heard,ok:OLMBook.melodies(2,[0,1,2,4,5],1).some(x=>x.m.join()===heard.join())};});assert.equal(o.heard.length,2);assert(o.ok,'不是課本的樂句：'+o.heard);}
  assert.deepEqual(p.errs,[]);
  r=await use(null);assert.equal(r.g,null);
  await use({id:'x1u',name:'X 上',songs:['x1u01']});await p.evaluate(()=>OLMTasks.detach());assert.equal(await p.evaluate(()=>localStorage.olm_book_v1),undefined,'換人登入要清掉');},
'後台：套用課本不動任務，改任務、清任務不動課本':async()=>{const p=await L.phone(b,site,cloud,{ctx:{viewport:{width:1100,height:900},isMobile:false}});
  await p.goto(p.base+'/save-core.js');await p.evaluate(s=>{const t=[{id:'basic-1-1',type:'drill',name:'基本指法 1-1',T:5}];
    localStorage.olm_admin_v1=JSON.stringify({students:[{id:'a',name:'小安',note:'週三班',start:'2026-12-01'},{id:'b',name:'小貝',note:'週三班',start:'2026-12-01'},{id:'c',name:'小西',note:'週五班',start:'2026-12-01'}],tasks:{a:{tasks:t,updated:'2026-12-20T00:00:00Z'}},logs:[]});
    localStorage.olm_admin_songs_v1=JSON.stringify([Object.assign({id:'s4u01',book:'s4u'},s),Object.assign({id:'s4d01',book:'s4d'},s)]);},song('假歌',B));
  await p.goto(p.base+'/admin.html?local=1');await p.click('#nav [data-t=assign]');await p.waitForSelector('#bo-sel option[value=s4u]:not([disabled])',{state:'attached',timeout:8000});
  const db=()=>p.evaluate(()=>JSON.parse(localStorage.olm_admin_v1).tasks);
  await p.fill('#as-q','週三');await p.click('#as-all');await p.selectOption('#bo-sel','s4u');await p.click('#bo-save');await p.waitForSelector('#bo-msg.ok');
  let d=await db();assert.deepEqual([d.a.book.id,d.b.book.songs,d.c,d.a.tasks.length],['s4u',['s4u01'],undefined,1]);
  if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/book-admin.png'});
  await p.click('#as-save');await p.waitForSelector('#as-msg.ok');d=await db();assert.deepEqual([d.a.book.id,d.b.book.id,d.b.tasks.length],['s4u','s4u',1]);
  await p.evaluate(()=>OLMAdmin.clearTasks(['a']));d=await db();assert.deepEqual([d.a.book.id,d.a.tasks],['s4u',[]]);
  await p.evaluate(()=>OLMAdmin.setBook(['a'],null));d=await db();assert.equal(d.a,undefined);assert.deepEqual(p.errs,[]);}
};};
