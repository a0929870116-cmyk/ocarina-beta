/* 共用：本機網站＋雲端（預設模擬；EMU=1 用 Firebase 模擬器）＋手機尺寸瀏覽器 */
const http=require('http'),fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const ROOT=path.resolve(process.env.SITE||path.join(__dirname,'..','..'));
const EMU=process.env.EMU==='1',SDK=process.env.SDK_DIR||'';
const MIME={'.html':'text/html;charset=utf-8','.js':'text/javascript;charset=utf-8','.css':'text/css;charset=utf-8','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.mp4':'video/mp4','.json':'application/json'};
function serve(){return new Promise(r=>{const s=http.createServer((q,a)=>{
  const p=path.join(ROOT,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));
  if(!p.startsWith(ROOT)||!fs.existsSync(p)||fs.statSync(p).isDirectory()){a.writeHead(404);a.end();return;}
  a.writeHead(200,{'content-type':MIME[path.extname(p)]||'application/octet-stream'});fs.createReadStream(p).pipe(a);
}).listen(0,'127.0.0.1',()=>r({url:'http://127.0.0.1:'+s.address().port,close:()=>s.close()}));});}

/* 模擬雲端：所有「手機」共用一份；斷線時寫入會一直等（和真的 Firestore 一樣），讀取會失敗 */
function Cloud(){this.docs={};this.users={};this.writes=0;}
const FAKE={
'firebase-app.js':`export const initializeApp=(c,n)=>({n});`,
'firebase-auth.js':`const K='fake_auth',E=c=>Object.assign(new Error(c),{code:c});
const net=()=>{if(!navigator.onLine)throw E('auth/network-request-failed');};
export const getAuth=()=>({});export const connectAuthEmulator=()=>{};
const put=u=>{localStorage.setItem(K,JSON.stringify(u));return {user:u};};
export async function createUserWithEmailAndPassword(a,e,p){net();const r=await __cloud({op:'reg',e,p});if(r.err)throw E(r.err);return put(r);}
export async function signInWithEmailAndPassword(a,e,p){net();const r=await __cloud({op:'login',e,p});if(r.err)throw E(r.err);return put(r);}
export async function signOut(){localStorage.removeItem(K);}
export async function deleteUser(u){await __cloud({op:'del',e:u.email});localStorage.removeItem(K);}
export function onAuthStateChanged(a,f){const u=JSON.parse(localStorage.getItem(K)||'null');setTimeout(()=>f(u),0);return ()=>{};}`,
'firebase-firestore.js':`const E=c=>Object.assign(new Error(c),{code:c});
const wait=()=>new Promise(r=>{if(navigator.onLine)r();else addEventListener('online',()=>r(),{once:true});});
const snap=r=>({exists:()=>r.d!==undefined&&r.d!==null,data:()=>r.d});
const email=()=>(JSON.parse(localStorage.getItem('fake_auth')||'null')||{}).email||'';
export const getFirestore=()=>({});
export const doc=(d,c,i)=>({p:c+'/'+i});
const call=async m=>{const r=await __cloud(Object.assign(m,{by:email()}));if(r.err)throw E(r.err);return r;};
export async function getDoc(r){if(!navigator.onLine)throw E('unavailable');return snap(await call({op:'get',p:r.p}));}
export async function setDoc(r,d){await wait();await call({op:'set',p:r.p,d});}
export async function updateDoc(r,d){await wait();await call({op:'upd',p:r.p,d});}
export async function runTransaction(db,fn){if(!navigator.onLine)throw E('unavailable');
  const w=[];let seen={};const t={async get(r){const x=await call({op:'get',p:r.p});seen[r.p]=x.v;return snap(x);},set(r,d){w.push({p:r.p,d});return t;}};
  const out=await fn(t);if(w.length)await call({op:'commit',seen,w});return out;}`};
Cloud.prototype.handle=function(m){
  const D=this.docs,key=String(m.by||'').split('@')[0].split('-')[0],id=(m.p||'').split('/');
  const V=this.ver=this.ver||{},put=(p,d)=>{D[p]=JSON.parse(JSON.stringify(d));V[p]=(V[p]||0)+1;this.writes++;};
  const denied={err:'permission-denied'};
  switch(m.op){
    case 'reg':if(this.users[m.e])return {err:'auth/email-already-in-use'};this.users[m.e]={p:m.p,uid:'u'+Object.keys(this.users).length};return {uid:this.users[m.e].uid,email:m.e};
    case 'login':{const u=this.users[m.e];return u&&u.p===m.p?{uid:u.uid,email:m.e}:{err:'auth/invalid-credential'};}
    case 'del':delete this.users[m.e];return {};
    case 'get':if(id[0]!=='gens'&&id[0]!=='songs'&&id[1]!==key)return denied;if(id[0]==='songs'&&!(D[m.p]&&key))return denied;return {d:D[m.p],v:V[m.p]||0};
    case 'set':if(id[0]==='students'&&(D[m.p]||m.d.name.length>12))return denied;if(id[0]==='logs'?m.d.sid!==key||D[m.p]:id[1]!==key)return denied;put(m.p,m.d);return {};
    case 'upd':if(!D[m.p]||id[1]!==key||D[m.p].uid)return denied;put(m.p,Object.assign({},D[m.p],m.d));return {};
    case 'commit':for(const p in m.seen)if((V[p]||0)!==m.seen[p])return {err:'aborted'};for(const w of m.w){if(w.p.split('/')[1]!==key)return denied;put(w.p,w.d);}return {};
  }return {err:'bad'};
};
/* 開一支「手機」 */
async function phone(browser,site,cloud,opt={}){
  const c=await browser.newContext(Object.assign({viewport:{width:390,height:844},hasTouch:true,isMobile:true,locale:'zh-TW',timezoneId:'Asia/Taipei',permissions:opt.mic===false?[]:['microphone']},opt.ctx||{}));
  if(!EMU)await c.exposeFunction('__cloud',m=>cloud.handle(m));
  await c.route(u=>!u.href.startsWith(site.url)&&!/^(data|blob):/.test(u.href),r=>{
    const u=new URL(r.request().url()),f=path.basename(u.pathname);
    if(u.hostname==='127.0.0.1')return r.continue();
    if(u.hostname==='www.gstatic.com'){
      const body=EMU?fs.readFileSync(path.join(SDK,f),'utf8'):FAKE[f];
      return body?r.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body}):r.abort();}
    return r.abort();});
  if(EMU)await c.route('**/student-auth.js*',r=>r.fulfill({contentType:'text/javascript;charset=utf-8',body:fs.readFileSync(path.join(ROOT,'student-auth.js'),'utf8')
    .replace('return make(sdk,m[1].getAuth(app),m[2].getFirestore(app));',"const A=m[1].getAuth(app),D=m[2].getFirestore(app);m[1].connectAuthEmulator(A,'http://127.0.0.1:9099',{disableWarnings:true});m[2].connectFirestoreEmulator(D,'127.0.0.1',8085);return make(sdk,A,D);")}));
  if(opt.seen!==false)await c.addInitScript(()=>{try{localStorage.setItem('olm_intro_seen','1');const o=JSON.parse(localStorage.getItem('olm_elf_v1')||'{}');}catch(e){}});
  if(opt.init)await c.addInitScript(opt.init);
  const p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(String(e)));
  p.base=site.url;return p;
}
const T=ms=>new Promise(r=>setTimeout(r,ms));
async function form(p,v){await p.goto('about:blank');await p.goto(p.base+'/index.html#'+v);await p.waitForSelector('#sheet form');}
async function inGame(p){await p.waitForFunction(()=>{const f=document.querySelector('#gamefr');return !f.hidden&&f.contentWindow.OLM_WK&&f.contentDocument.readyState==='complete';},null,{timeout:20000});}
async function register(p,n,pw='1234'){await form(p,'register');await p.fill('#n2',n);await p.fill('#p2',pw);await p.fill('#p3',pw);await p.check('#ack');await p.click('#sheet .btn[type=submit]');await inGame(p);}
async function login(p,n,pw='1234'){await form(p,'login');await p.fill('#n',n);await p.fill('#p',pw);await p.click('#sheet .btn[type=submit]');await inGame(p);}
async function resume(p){await p.goto('about:blank');await p.goto(p.base+'/index.html#login');await p.click('[data-do=resume]');await inGame(p);}
const setSave=(p,o)=>p.evaluate(o=>{document.querySelector('#gamefr').contentWindow.OLMSave.patch('olm_test_v1',o);},o);
const getSave=p=>p.evaluate(()=>OLMSave.read('olm_test_v1'));
const flush=p=>p.evaluate(()=>OLMSync.flush());
module.exports={serve,Cloud,phone,T,form,inGame,register,login,resume,setSave,getSave,flush,chromium,EMU,ROOT};
