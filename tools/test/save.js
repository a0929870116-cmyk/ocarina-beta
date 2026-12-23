const L=require('./lib');const {T}=L;const assert=require('assert');
const J=(p,f,a)=>p.evaluate(f,a);
exports.tests=(b,site,cloud)=>{const R=String(Date.now()).slice(-5),ph=o=>L.phone(b,site,cloud,o);
const coins=async p=>(await L.getSave(p)).coins;
return {
'換手機，進度跟著走':async()=>{const A=await ph();await L.register(A,'甲'+R);await L.setSave(A,{coins:50});await L.flush(A);const B=await ph();await L.login(B,'甲'+R);assert.equal(await coins(B),50);assert.deepEqual([A.errs,B.errs],[[],[]]);},
'舊手機一直開著，不會蓋掉新手機的進度':async()=>{const A=await ph();await L.register(A,'乙'+R);await L.setSave(A,{coins:10,jar:3});await L.flush(A);const B=await ph();await L.login(B,'乙'+R);await L.setSave(B,{coins:200,jar:9});await L.flush(B);
  await L.setSave(A,{succ:1});await L.flush(A);await T(800);assert.equal(await coins(A),200,'A 要換成新的');await L.inGame(A);
  const C=await ph();await L.login(C,'乙'+R);assert.equal(await coins(C),200);},
'兩台都玩過，留走得比較遠的':async()=>{const A=await ph();await L.register(A,'庚'+R);await L.setSave(A,{jar:3});await L.flush(A);const B=await ph();await L.login(B,'庚'+R);await L.setSave(B,{jar:5});await L.flush(B);
  await L.setSave(A,{jar:20});await L.flush(A);const C=await ph();await L.login(C,'庚'+R);assert.equal((await L.getSave(C)).jar,20);const bk=await J(A,()=>JSON.parse(localStorage.olm_backup_sync));assert.equal(JSON.parse(bk.data.olm_test_v1).jar,5);},
'切回畫面時換成別台的新進度':async()=>{const A=await ph();await L.register(A,'辛'+R);await L.setSave(A,{coins:1});await L.flush(A);const B=await ph();await L.login(B,'辛'+R);await L.setSave(B,{coins:77});await L.flush(B);
  await J(A,()=>{const n=Date.now;Date.now=()=>n()+120000;document.dispatchEvent(new Event('visibilitychange'));});await T(2500);assert.equal(await coins(A),77);},
'正在練習時不換頁，離開後才處理':async()=>{const A=await ph();await L.register(A,'壬'+R);await L.setSave(A,{coins:1});await L.flush(A);const B=await ph();await L.login(B,'壬'+R);await L.setSave(B,{coins:88});await L.flush(B);
  await J(A,()=>{const w=document.querySelector('#gamefr').contentWindow;w.location.href='weekly-practice.html';});await A.waitForFunction(()=>/weekly/.test(document.querySelector('#gamefr').contentWindow.location.pathname)&&document.querySelector('#gamefr').contentWindow.OLM_WK);
  await L.setSave(A,{succ:2});assert.equal(await L.flush(A),false);assert.equal(await coins(A),1);assert.equal(await J(A,()=>OLMSync.state()),'wait');
  await J(A,()=>{document.querySelector('#gamefr').contentWindow.location.href='game-test.html?n=x';});await T(1500);await L.flush(A);await T(500);assert.equal(await coins(A),88);},
'離線玩，連上後補存':async()=>{const A=await ph();await L.register(A,'癸'+R);await A.context().setOffline(true);await L.setSave(A,{coins:31});assert.equal(await L.flush(A),false);await A.context().setOffline(false);await T(1500);
  let ok=false;for(let i=0;i<12&&!ok;i++){ok=await L.flush(A);if(!ok)await T(1000);}assert(ok);const B=await ph();await L.login(B,'癸'+R);assert.equal(await coins(B),31);},
'離線時按換人登入，會說明而且不清掉進度':async()=>{const A=await ph();await L.register(A,'丙'+R);await A.context().setOffline(true);await L.setSave(A,{coins:7});const r=await J(A,()=>Promise.race([OLMSync.detach(true),new Promise(r=>setTimeout(()=>r('卡住'),17000))]));assert.equal(r,false);assert.equal(await coins(A),7);},
'換人登入，兩個人的進度不會混在一起':async()=>{const A=await ph();await L.register(A,'子'+R);await L.setSave(A,{coins:66});await L.form(A,'login');await A.click('[data-do=resume]');await L.inGame(A);await L.flush(A);
  await L.register(A,'丑'+R);assert.equal(await coins(A),undefined);await L.login(A,'子'+R);assert.equal(await coins(A),66);},
'離線玩完換弟弟登入，哥哥回來進度還在':async()=>{const A=await ph();await L.register(A,'丁'+R);await L.setSave(A,{coins:5});await L.flush(A);await A.context().setOffline(true);await L.setSave(A,{coins:99});const Z=await A.context().newPage();Z.base=A.base;await A.close();await Z.context().setOffline(false);
  await L.register(Z,'戊'+R);assert.equal(await coins(Z),undefined);await L.login(Z,'丁'+R);assert.equal(await coins(Z),99);},
'訪客不會動到學生的存檔':async()=>{const A=await ph();await L.register(A,'寅'+R);await L.setSave(A,{coins:12});await L.flush(A);await L.form(A,'login');await A.click('#sheet [data-v=guest]');await A.click('[data-guest]');await L.inGame(A);await L.setSave(A,{coins:999});
  assert.equal(JSON.parse(await J(A,()=>localStorage.olm_test_v1)).coins,12);},
'同一支手機開兩個分頁':async()=>{const A=await ph();await L.register(A,'卯'+R);await L.setSave(A,{coins:4});await L.flush(A);const B=await A.context().newPage();B.base=A.base;await L.form(B,'login');await B.click('[data-do=resume]');await L.inGame(B);
  await L.setSave(B,{coins:15});await L.flush(B);await L.setSave(A,{succ:3});await L.flush(A);const s=await L.getSave(A);assert.deepEqual([s.coins,s.succ],[15,3]);assert.equal(await J(A,()=>localStorage.olm_backup_sync),undefined);},
'舊版存檔升級':async()=>{const A=await ph();await A.goto(A.base+'/save-core.js');await J(A,()=>{localStorage.olm_test_v1='{"coins":44,"jar":7,"open":2}';localStorage.olm_ship_v1='{"claimed":1,"el":{"stardust":3}}';localStorage.olm_weekly_v1='壞掉';});await L.register(A,'辰'+R);const s=await L.getSave(A);assert.deepEqual([s.coins,s.jar,s.open],[44,7,2]);assert.equal(await J(A,()=>OLMSave.read('olm_ship_v1').el.stardust),3);},
'存檔內容壞掉也打得開':async()=>{const A=await ph();await A.goto(A.base+'/save-core.js');await J(A,()=>{localStorage.olm_test_v1='{壞';localStorage.olm_wk_v2='[]';localStorage.olm_elf_v1='null';});await L.register(A,'巳'+R);assert.deepEqual(A.errs,[]);},
'新學生從 0 顆星星糖開始':async()=>{const A=await ph();await L.register(A,'己'+R);const j=await J(A,()=>{const w=document.querySelector('#gamefr').contentWindow;w.OLM_WK.recordFree('gstar');return w.OLMSave.read('olm_test_v1').jar;});assert.equal(j,1);},
'名字太長、同名、密碼錯都有說明':async()=>{const A=await ph(),reg=async(n,pw)=>{await L.form(A,'register');await A.fill('#n2',n);await A.fill('#p2',pw);await A.fill('#p3',pw);await A.check('#ack');await A.click('#sheet .btn[type=submit]');};
  await reg('一二三四五六七八九十一二三','1234');await A.waitForSelector('#fmsg .msg');assert.match(await A.textContent('#fmsg'),/名字太長/);
  await reg('午'+R,'1234');await L.inGame(A);const B=await ph();for(const pw of ['9999','1234']){await L.form(B,'register');await B.fill('#n2','午'+R);await B.fill('#p2',pw);await B.fill('#p3',pw);await B.check('#ack');await B.click('#sheet .btn[type=submit]');await B.waitForSelector('#fmsg .msg');assert.match(await B.textContent('#fmsg'),/已有人使用/);}
  await L.form(B,'login');await B.fill('#n','午'+R);await B.fill('#p','0000');await B.click('#sheet .btn[type=submit]');await B.waitForSelector('#fmsg .msg');assert.match(await B.textContent('#fmsg'),/名字或密碼不對/);},
'建帳號建到一半斷線，再按一次就接著建好':async()=>{const A=await ph();await L.form(A,'login');await J(A,async n=>{const s=await OLMStudent.service(),k=await OLMStudent.keyOf(n);await s.sdk.createUserWithEmailAndPassword(s.auth,OLMStudent.emailOf(k,0),'1234'+OLMStudent.PAD);await s.logout();},'未'+R);await L.register(A,'未'+R);assert.deepEqual(A.errs,[]);},
};};
