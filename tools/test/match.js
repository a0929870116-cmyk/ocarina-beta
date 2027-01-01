/* 指法對對碰（match/）：兩種難度都能玩到底、三種陶笛都有圖、答錯不消除、星星糖 */
const assert=require('assert');
exports.tests=(b,site)=>{
const open=async(u,vp,seed)=>{const c=await b.newContext({viewport:vp||{width:390,height:844},timezoneId:'Asia/Taipei'}),p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
  await p.route(/^https:/,r=>r.abort());await p.goto(site.url+'/save-core.js');await p.evaluate(s=>{for(const k in s)localStorage[k]=s[k];},Object.assign({olm_set_match_seen:'1'},seed||{}));await p.goto(site.url+u);return p;};
const idle=p=>p.waitForFunction(()=>!olmMatch.busy||!document.getElementById('end').hidden,null,{timeout:30000});
const pair=(p,same)=>p.evaluate(same=>{const L=olmMatch.cards.filter(c=>!c.gone),f=L.find(c=>c.k==='f'),n=L.find(c=>c.k==='n'&&(c.m===f.m)===same);if(!n)return 0;f.el.click();n.el.click();return 1;},same);
const play=async p=>{for(let i=0;i<60;i++){await idle(p);if(await p.isVisible('#end'))return;await pair(p,true);}throw Error('沒有玩到底');};
return {
'指法對對碰：共用的指法圖三種陶笛都只有圖形，沒有字':async()=>{const p=await open('/match/index.html');
  assert.deepEqual(await p.evaluate(()=>[6,12,99].map(h=>{let n=0,bad=0;for(let m=69;m<92;m++){const v=OLM_FING.svg(h,m,1,72);if(v){n++;if(/<text|undefined|NaN/.test(v))bad++;}}return [n>15,bad];})),[[true,0],[true,0],[true,0]]);},
'指法對對碰：12 孔 21 個音（含升降音）逐孔核對，每個孔按不按都和 fingering.js 的表一樣':async()=>{const F=require('fs').readFileSync(require('path').join(__dirname,'../../fingering.js'),'utf8'),T=eval('('+F.match(/const F12=(\{[^}]*\})/)[1]+')');
  const p=await open('/match/index.html?hole=12');const R=await p.evaluate(()=>Array.from({length:21},(_,i)=>i+69).map(m=>{const d=document.createElement('div');d.innerHTML=olmMatch.face('f',m);return [m,[...d.querySelectorAll('circle')].map(c=>c.getAttribute('fill')==='#3A2A1A'?'1':'0').join('')];}));
  for(const [m,x] of R){const f=T[m];assert.equal(x,[...f.slice(0,4)].reverse().join('')+f.slice(4,8)+f.slice(10,12)+f.slice(8,10),m);}},
'指法對對碰：時間條走完倒數 3、2、1 才蓋牌，蓋住還是能配':async()=>{const p=await open('/match/index.html');await p.click('#go');
  await p.waitForTimeout(11000);assert.equal(await p.evaluate(()=>olmMatch.cards.some(c=>c.down)),false);await p.waitForSelector('.count');await p.waitForFunction(()=>olmMatch.shut&&olmMatch.cards.every(c=>c.down),null,{timeout:8000});await p.waitForTimeout(300);await p.evaluate(()=>{const c=olmMatch.cards.find(c=>c.down);olmMatch.cards.find(x=>x.k!==c.k&&x.m===c.m).el.click();c.el.click();});await idle(p);assert.equal(await p.evaluate(()=>olmMatch.cards.filter(c=>c.gone).length),2);assert.deepEqual(p.errs,[]);},
'指法對對碰：困難 8 張，配錯會換位置':async()=>{const p=await open('/match/index.html?lv=2');await p.click('#go');await p.waitForTimeout(300);await idle(p);const seq=()=>p.evaluate(()=>[...document.querySelectorAll('#board .card')].map(e=>e.dataset.k+e.dataset.m).join());
  const s0=await seq();await pair(p,false);await p.waitForTimeout(300);await idle(p);assert.notEqual(await seq(),s0);assert.equal(await p.evaluate(()=>document.querySelectorAll('#board .card').length),8);assert.deepEqual(p.errs,[]);},
'指法對對碰：簡單，答錯不消除，玩完給星星糖':async()=>{const p=await open('/match/index.html');await p.click('#go');
  assert.equal(await p.evaluate(()=>olmMatch.cards.length),6);await pair(p,false);await idle(p);assert.equal(await p.evaluate(()=>olmMatch.cards.filter(c=>c.gone).length),0);
  if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/m1.png'});await play(p);assert.match(await p.textContent('#candy'),/星星糖 \+2/);assert.equal(await p.evaluate(()=>document.querySelectorAll('#won svg').length),2);assert.equal(await p.evaluate(()=>OLMSave.read('olm_test_v1').jar|0),2);if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+'/mend.png'});assert.deepEqual(p.errs,[]);},
'指法對對碰：困難，蓋著的牌不報答案':async()=>{const p=await open('/match/index.html',{width:1280,height:720});await p.click('#lv [data-v="2"]');await p.click('#go');await p.waitForTimeout(300);await idle(p);
  assert.deepEqual(await p.evaluate(()=>[...new Set([...document.querySelectorAll('#board .card')].map(x=>x.getAttribute('aria-label')))].sort()),['指法牌，蓋著','數字牌，蓋著'].sort());
  await pair(p,false);await idle(p);assert.equal(await p.evaluate(()=>olmMatch.cards.every(c=>c.down)),true);await play(p);assert.deepEqual(p.errs,[]);},
'指法對對碰：三種陶笛每個音都有圖，文字不出框':async()=>{for(const h of [6,12,99])for(const vp of [{width:360,height:640},{width:844,height:390}]){const p=await open('/match/index.html?embed=1&lv=2&hole='+h,vp);
  assert(await p.evaluate(()=>[72,74,76,77,79,81,83,84,86,88,89].every(m=>OLM_FING.svg(+new URLSearchParams(location.search).get('hole'),m))));assert.equal(await p.evaluate(()=>document.querySelectorAll('#board .face.f svg').length),4);assert.equal(await p.evaluate(()=>document.querySelectorAll('#board text').length),0);
  await p.waitForTimeout(1500);assert(await p.evaluate(()=>[...document.querySelectorAll('#board .card')].every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&r.width>60&&r.height>50;})),h+' '+vp.width);assert(await p.evaluate(()=>{const s=document.getElementById('say').getBoundingClientRect();return [...document.querySelectorAll('#board .card')].every(e=>{const r=e.getBoundingClientRect();return r.left>=s.right||r.bottom<=s.top+2;});}),'說話框被牌擋住 '+vp.width);assert.deepEqual(p.errs,[]);await p.context().close();}},
};};
