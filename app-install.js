/* 裝成 App（學生版首頁）＋自動換新版。玩家入口／公開版不啟用。
   安裝：manifest.webmanifest＋assets/app/ 圖示；不用 service worker，手機不會另外留一份舊檔案，也不能離線玩。
   換新版：打開或切回來時問伺服器「這頁幾點更新的」（Last-Modified），比手上的新就換：
     停在首頁封面 → 直接重新載入；在遊戲裡 → 跳小提示，按了先存進度再換；練習、3D 島進行中與訪客不打擾。 */
(function(){
if(window.PLAYER){document.querySelectorAll('link[rel=manifest],meta[name^="apple-mobile"],link[rel=apple-touch-icon]').forEach(e=>e.remove());return;}
const ua=navigator.userAgent,touch=navigator.maxTouchPoints>1;
const APP=navigator.standalone===true||matchMedia('(display-mode: standalone)').matches;
const INAPP=/Line\/|FBAN|FBAV|Instagram/i.test(ua);
const OS=/iPhone|iPod/.test(ua)?'iphone':/iPad/.test(ua)||(/Macintosh/.test(ua)&&touch)?'ipad':/Android/.test(ua)?'android':/Macintosh/.test(ua)&&/Safari\//.test(ua)&&!/Chrome|Chromium|Edg|Firefox/.test(ua)?'macsafari':'pc';
const made=new Date(document.lastModified),two=n=>String(n).padStart(2,'0');
const VER=`${made.getMonth()+1}/${made.getDate()} ${two(made.getHours())}:${two(made.getMinutes())}`;

/* ---------- 安裝 ---------- */
const S=d=>`<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC={
  share:S('<path d="M17 19h-5v22h24V19h-5M24 29V6M16.500 13 24 6l7.500 7"/>'),
  add:S('<rect x="9" y="9" width="30" height="30" rx="7"/><path d="M24 17v14M17 24h14"/>'),
  dots:S('<g fill="currentColor" stroke="none"><circle cx="24" cy="12" r="3.200"/><circle cx="24" cy="24" r="3.200"/><circle cx="24" cy="36" r="3.200"/></g>'),
  pc:S('<rect x="6" y="9" width="36" height="24" rx="3"/><path d="M17 41h14M24 15v11M19 21.500l5 5 5-5"/>'),
  app:'<img src="assets/app/icon-192.png" alt="">'};
const STEP={
  iphone:[['share','按「分享」'],['add','加入主畫面'],['app','從圖示打開']],
  ipad:[['share','按「分享」'],['add','加入主畫面'],['app','從圖示打開']],
  macsafari:[['share','按「分享」'],['add','加入 Dock'],['app','從圖示打開']],
  android:[['dots','按右上選單'],['add','加到主畫面'],['app','從圖示打開']],
  pc:[['pc','按網址列右邊'],['add','按「安裝」'],['app','從圖示打開']]}[OS];
const TIP={iphone:'找不到「分享」，先按「⋯」。',pc:'沒看到安裝圖示，請改用 Chrome 或 Edge。'}[OS]||'';
let ask=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;});
addEventListener('appinstalled',()=>{ask=null;btn.hidden=true;if(curV==='install')show('splash');});

const css=document.createElement('style');css.textContent=`
.apbtn{margin-top:-10px;font-size:15px}
.app.sheet-open .apbtn{display:none}
.apsteps{list-style:none;margin:2px 0 0;padding:0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.apsteps li{display:flex;flex-direction:column;align-items:center;gap:8px;text-align:center;font-size:15px;line-height:1.35}
.apsteps span{width:100%;max-width:92px;aspect-ratio:1;display:flex;align-items:center;justify-content:center;border:2px solid var(--gold);border-radius:12px;background:var(--vellum-2);color:var(--green)}
.apsteps svg{width:56%;height:56%}.apsteps img{width:68%;height:68%;border-radius:22%}
.aptitle{font-family:var(--font-head);font-weight:400;font-size:22px;text-align:center}
.apver{text-align:center;font-size:13px;color:var(--ink-2)}
#apnew{position:fixed;z-index:45;left:50%;bottom:calc(84px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);min-height:48px;padding:0 20px;border:2px solid var(--gold);border-radius:24px;background:var(--green);color:var(--green-fg);font-weight:700;font-size:16px;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,.4);cursor:pointer}`;
document.head.appendChild(css);

T.install={html:`<h2 class="aptitle">裝成 App</h2>
<ol class="apsteps">${STEP.map(s=>`<li><span>${IC[s[0]]}</span>${s[1]}</li>`).join('')}</ol>
<p class="sub">第一次打開，要再登入一次。${TIP?'<br>'+TIP:''}</p>
<p class="apver">目前版本 ${VER}</p>`};
const btn=document.createElement('button');btn.type='button';btn.className='storybtn apbtn';btn.id='apbtn';btn.textContent='裝成 App';btn.hidden=APP||INAPP;
document.querySelector('.storybtn').after(btn);
btn.onclick=()=>{if(!ask){show('install');return;}const a=ask;ask=null;a.prompt();};
if(curV==='splash'&&location.hash==='#install'&&!APP)show('install');

/* 裝成 App 後，另開分頁會跑到 Safari、存檔對不上 → 收起「用整頁開啟」 */
const fr=document.getElementById('gamefr');
if(APP)fr.addEventListener('load',()=>{try{fr.contentDocument.querySelectorAll('a[target="_blank"][href^="ocarina-playground"]').forEach(a=>a.hidden=true);}catch(e){}});

/* ---------- 換新版 ---------- */
let last=0,found='',busy=false;
const mark=(k,v)=>{try{if(v===undefined)return sessionStorage.getItem(k);sessionStorage.setItem(k,v);}catch(e){return null;}};
const here=()=>location.pathname;
async function look(force){
  if(busy||(!force&&Date.now()-last<60000))return;last=Date.now();
  let lm='';try{const r=await fetch(here(),{method:'HEAD',cache:'no-store'});lm=r.ok&&r.headers.get('last-modified')||'';}catch(e){return;}
  if(!lm||!(new Date(lm)-made>2000)||mark('olm_newver')===lm)return;   /* 同一版只換一次，避免一直重新載入 */
  found=lm;offer();
}
function offer(){
  if(!found||busy)return;
  if(!inGame){if(curV==='splash'&&!introHold)swap();return;}
  let use=true;try{use=GUEST||introHold||OLMSync.isBusy();}catch(e){}
  if(use||document.getElementById('apnew'))return;
  const b=document.createElement('button');b.type='button';b.id='apnew';b.textContent='有新版本，按這裡更新';b.onclick=()=>{b.disabled=true;b.textContent='更新中…';swap();};
  document.body.appendChild(b);
}
/* 先存進度，再把主要檔案向伺服器確認一次（沒變的不重抓），最後重新載入 */
async function swap(){
  busy=true;const wait=(p,ms)=>Promise.race([Promise.resolve(p).catch(()=>{}),new Promise(r=>setTimeout(r,ms))]);
  if(inGame)await wait(OLMSync.flush(),5000);
  const u=new Set([here(),'game-test.html','weekly-practice.html','song-practice.html'].map(x=>new URL(x,location.href).href));
  const add=w=>{try{w.performance.getEntriesByType('resource').forEach(e=>{if(e.name.indexOf(location.origin)===0&&/\.(js|css)(\?|$)/.test(e.name))u.add(e.name);});}catch(e){}};
  add(window);add(fr.contentWindow);
  await wait(Promise.all([...u].map(x=>fetch(x,{cache:'no-cache'}).then(r=>r.arrayBuffer()).catch(()=>{}))),12000);
  mark('olm_newver',found);location.reload();
}
const gone=()=>{const b=document.getElementById('apnew');if(b&&!busy)b.remove();};
document.addEventListener('visibilitychange',()=>{if(!document.hidden){offer();look();}});
addEventListener('pageshow',e=>{if(e.persisted)look();});
fr.addEventListener('load',()=>{gone();offer();look();});
setInterval(()=>{if(!document.hidden)look();},600000);
look(true);
window.OLMApp={look,installed:APP,os:OS,version:VER};
})();
