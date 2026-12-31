/* 裝成 App 與自動換新版（app-install.js） */
const L=require('./lib'),fs=require('fs'),path=require('path'),assert=require('assert');const {T}=L;
/* 假裝伺服器重新部署：v.lm＝檔案時間，v.mark＝新版記號 */
async function deploy(p){const v={lm:new Date('2026-12-30T10:00:00Z'),mark:'舊版',loads:0};
  await p.context().route(u=>/\/index\.html$/.test(u.pathname)&&!/isle3d|train|staff|open/.test(u.pathname),r=>{const head=r.request().method()==='HEAD';if(r.request().isNavigationRequest())v.loads++;
    return r.fulfill({contentType:'text/html;charset=utf-8',headers:{'last-modified':v.lm.toUTCString(),'cache-control':'max-age=600'},body:head?'':fs.readFileSync(path.join(L.ROOT,'index.html'),'utf8')+'<i id="mk">'+v.mark+'</i>'});});
  v.next=m=>{v.lm=new Date(+v.lm+3600000);v.mark=m;};return v;}
let skip=0;const back=p=>p.evaluate(k=>{const n=Date.now;Date.now=()=>n()+k*120000;document.dispatchEvent(new Event("visibilitychange"));Date.now=n;},++skip);   /* 每次假裝又過了 2 分鐘 */
const mk=p=>p.textContent('#mk');
exports.tests=(b,site,cloud)=>{const R=String(Date.now()).slice(-5),ph=()=>L.phone(b,site,cloud,{ctx:{timezoneId:Intl.DateTimeFormat().resolvedOptions().timeZone||'UTC'}});   /* document.lastModified 用電腦真正的時區，模擬時區會對不上 */
return {
'App：可以安裝，圖示讀得到':async()=>{const p=await ph();await p.goto(site.url+'/index.html');const c=await p.context().newCDPSession(p);
  const m=await c.send('Page.getAppManifest');assert.deepEqual(m.errors,[]);const j=JSON.parse(m.data);for(const i of j.icons)assert(fs.existsSync(path.join(L.ROOT,i.src)),i.src);
  const e=(await c.send('Page.getInstallabilityErrors')).installabilityErrors.filter(x=>x.errorId!=='in-incognito');assert.deepEqual(e,[]);assert.deepEqual(p.errs,[]);},
'App：玩家入口沒有安裝按鈕':async()=>{const p=await ph();await p.goto(site.url+'/index.html?player=1');assert.equal(await p.locator('#apbtn').count(),0);assert.equal(await p.locator('link[rel=manifest]').count(),0);assert.deepEqual(p.errs,[]);},
'App：停在首頁，切回來自動換新版且只換一次':async()=>{const p=await ph(),v=await deploy(p);await p.goto(site.url+'/index.html');assert.equal(await mk(p),'舊版');
  await back(p);await T(800);assert.equal(v.loads,1,'沒有新版不能重載');v.next('新版');await back(p);await p.waitForFunction(()=>document.querySelector('#mk')&&document.querySelector('#mk').textContent==='新版',null,{timeout:15000});
  await back(p);await T(1500);assert.equal(v.loads,2);assert.deepEqual(p.errs,[]);},
'App：遊戲中按更新，進度還在；練習中不打擾':async()=>{const p=await ph(),v=await deploy(p);await L.register(p,'裝'+R);await L.setSave(p,{coins:77});
  const go=u=>p.evaluate(u=>{document.querySelector('#gamefr').contentWindow.location.href=u;},u);
  await go('weekly-practice.html');await p.waitForFunction(()=>/weekly/.test(document.querySelector('#gamefr').contentWindow.location.pathname)&&document.querySelector('#gamefr').contentDocument.readyState==='complete');
  v.next('新版');await back(p);await T(1000);assert.equal(await p.locator('#apnew').count(),0,'練習中不能跳提示');
  await go('game-test.html?n=x');await p.click('#apnew',{timeout:20000});await p.waitForFunction(()=>document.querySelector('#mk')&&document.querySelector('#mk').textContent==='新版',null,{timeout:20000});
  await p.click('[data-do=resume]');await L.inGame(p);assert.equal((await L.getSave(p)).coins,77);assert.deepEqual(p.errs.filter(x=>!x.includes('待老師指派任務')),[]);},
};};
