/* 陶笛失落地圖｜存檔上雲（cloud-sync.js，全域 OLMSync）
   只由 index.html 載入（遊戲各頁在它的 iframe 裡，共用同一個 localStorage）。
   做法：localStorage 仍是遊戲平常讀寫的地方；登入後這裡負責
     ① attach：決定用雲端還是這支手機的存檔（誰比較新、這支手機屬於誰），必要時把雲端存檔拉進 localStorage
     ② 之後每隔幾秒檢查 save-core.js 記的 olm_sync_ts（最後修改時間），有改就整包推到 Firestore saves/<key>；別台裝置存過就先比對，不直接蓋掉
     ③ detach：換人登入前先推完，成功才清掉這支手機上的存檔（避免兄弟姊妹共用手機看到彼此的進度）
   雲端文件：saves/{key} = { data:{ 存檔鍵: 原始字串 }, ts: 最後修改毫秒 }（規則見 firestore.rules）。
   手機上的記號：olm_owner（這份存檔屬於哪位學生 key）、olm_sync_ts、olm_sync_base、olm_sync_dev、olm_backup_sync（被換掉的舊存檔備份，只留一份）。
   訪客模式不呼叫 attach，只存手機。
   錯誤：attach 只有「這支手機屬於別人、又連不上雲端」時才丟 Error（code:'net'）；其他情況盡量用手機上的存檔繼續玩，背景重試。 */
(function(g){
'use strict';
/* 要上雲的鍵。新增存檔鍵時要記得加在這裡。
   不上雲：olm_save_ver／olm_backup*／olm_sync*／olm_owner（內部記號）、olm_admin_v1（後台）、ocarina_pin／ocarina_mic_off（這支手機的設定） */
var KEYS=['olm_test_v1','olm_ship_v1','olm_wk_v2','olm_arcade_v1','olm_sfx_off','olm_elf_v1','ocarina_playground_v1','olm_class_v1','olm_lab_v1','olm_cabin_v1'];
var TS='olm_sync_ts',OWNER='olm_owner',BACKUP='olm_backup_sync';
/* 12/23：BASE＝這支手機上次和雲端對齊時，雲端的 ts；DEV＝這支手機的隨機代號，跟著存檔一起上傳（data 裡），用來認出「上次是這支手機寫的」（含同手機的另一個分頁、回應沒收到的情形）。
   雲端的 ts 不是 BASE、也不是這支手機寫的 → 別台裝置在這之後存過，不能直接蓋掉（見 push、settle）。 */
var BASE='olm_sync_base',DEV='olm_sync_dev';
var MAX=900000;          /* Firestore 單一文件上限約 1MB，超過就不上傳 */
var TICK=6000;           /* 每 6 秒檢查一次有沒有要上傳 */
var WAKE=60000;          /* 切回畫面時，距離上次連上雲端超過這麼久，就先看別台有沒有新進度 */
var LIMIT=15000;         /* 一次上傳最多等這麼久 */

var ctx=null,timer=null,lastPushed=0,busy=null,state='idle',seenAt=0;

function ls(){return g.localStorage;}
function get(k){try{return ls().getItem(k);}catch(e){return null;}}
function set(k,v){try{ls().setItem(k,v);return true;}catch(e){return false;}}
function del(k){try{ls().removeItem(k);}catch(e){}}
function E(code,msg){var e=new Error(msg||code);e.code=code;return e;}
function isDenied(e){return !!e&&(e.code==='permission-denied'||e.code==='firestore/permission-denied');}
function localTs(){return parseInt(get(TS),10)||0;}
function hasLocal(){return KEYS.some(function(k){return get(k)!==null;});}
function base(){var v=get(BASE);return v===null?null:(parseInt(v,10)||0);}   /* null＝12/23 以前的存檔，還沒記過 */
function dev(){var v=get(DEV);if(!v){v=Math.random().toString(36).slice(2,12);set(DEV,v);}return v;}
function own(cloud){return !!(cloud&&cloud.data&&cloud.data[DEV]===dev());}
function aligned(ts){set(BASE,String(ts));seenAt=Date.now();state='ok';}

function snapshot(){var d={};KEYS.forEach(function(k){var v=get(k);if(v!==null)d[k]=v;});return d;}
function wipe(){KEYS.forEach(del);}
function apply(data,ts){
  function put(){wipe();return KEYS.every(function(k){return !(data&&typeof data[k]==='string')||set(k,data[k]);});}
  if(!put()){del(BACKUP);put();}   /* 手機空間不夠：先丟掉舊備份再放一次 */
  set(TS,String(ts||0));
}
/* 被換掉的那一份留在手機上（只留最近一份） */
function backup(owner,ts,b,data){set(BACKUP,JSON.stringify({t:Date.now(),owner:owner||'',ts:ts,base:b,data:data}));}
function backupLocal(){if(hasLocal())backup(get(OWNER),localTs(),base(),snapshot());}
function readBackup(){try{return JSON.parse(get(BACKUP)||'null')||{};}catch(e){return {};}}

/* 這份存檔走到哪裡：開島、修島、星星罐換算成分數。開島門檻 1/1 降為 15／24 顆，這裡仍用 40：只用來比先後，一座島要比一罐糖重，舊存檔（0 島 39 顆）才不會蓋掉新開的島 */
function score(d){
  try{var o=JSON.parse((d||{}).olm_test_v1||'{}')||{};return (o.open|0)*40+(o.fix|0)*30+(o.jar|0);}catch(e){return 0;}
}
/* 別台存過、這支手機也有還沒上傳的：留走得比較遠的那份（一樣遠就用雲端的），另一份備份。回傳 true＝換成雲端的 */
function settle(cloud){
  var c=cloud.ts||0;
  if(score(snapshot())>score(cloud.data)){
    backup(ctx.sid,c,c,cloud.data);
    if(localTs()<=c)set(TS,String(c+1));
    aligned(c);return false;
  }
  backupLocal();take(cloud);return true;
}
function take(cloud){apply(cloud.data,cloud.ts);aligned(cloud.ts||0);lastPushed=localTs();}
/* 遊戲進行中存檔被換掉：請首頁重新載入遊戲畫面，免得畫面上的舊數字又寫回去 */
function changed(){if(api.onChange)try{api.onChange();}catch(e){}}
function hold(){try{return !!(api.isBusy&&api.isBusy());}catch(e){return false;}}

function ref(){return ctx.sdk.doc(ctx.db,'saves',ctx.sid);}
function late(p){return Promise.race([p,new Promise(function(r,no){setTimeout(function(){no(E('net'));},LIMIT);})]);}

/* 把目前手機上的存檔整包推上去。先讀雲端再寫（交易），別台存過就不蓋；沒網路會馬上失敗，不會排隊等到以後才寫。 */
function push(){
  if(!ctx)return Promise.resolve(false);
  if(busy)return busy.then(function(ok){return ok?push():false;});   /* 上一次送的是舊的：送完再看有沒有新的 */
  var ts=localTs();
  if(ts&&ts===lastPushed)return Promise.resolve(true);
  if(!ts){set(TS,String(ts=Date.now()));}
  var data=snapshot();data[DEV]=dev();var size=JSON.stringify(data).length;
  if(size>MAX){state='toobig';return Promise.resolve(false);}
  var c=ctx;
  busy=late(c.sdk.runTransaction(c.db,function(t){
    return t.get(ref()).then(function(snap){
      var cloud=snap.exists()?snap.data():null,cts=(cloud&&cloud.ts)||0;
      var b=base(),me=own(cloud);
      if(cloud&&(cts===ts||cts>ts&&me))return null;   /* 已經在雲端了（同一支手機的另一個分頁送的） */
      if(cloud&&cloud.data&&!me&&(b===null?cts>ts:cts!==b))return cloud;
      t.set(ref(),{data:data,ts:ts});return null;
    });
  })).then(function(other){
    if(ctx!==c)return false;
    if(!other){lastPushed=ts;if(!(base()>ts))aligned(ts);state='ok';return true;}
    if(hold()){state='wait';return false;}   /* 正在練習：等離開練習頁再處理 */
    if(settle(other)){changed();return true;}
    busy=null;return push();   /* 這支手機的走得比較遠：再送一次 */
  }).catch(function(e){
    state=isDenied(e)?'denied':'offline';return false;
  }).then(function(r){busy=null;return r;});
  return busy;
}
function tick(){
  if(!ctx||busy)return;
  var ts=localTs();
  if(ts&&ts!==lastPushed)push();
}
/* 切回畫面：別台有新進度就換過來 */
function wake(){
  if(!ctx||busy||Date.now()-seenAt<WAKE)return;
  var c=ctx;
  c.sdk.getDoc(ref()).then(function(snap){
    if(ctx!==c||busy)return;
    var cloud=snap.exists()?snap.data():null,cts=(cloud&&cloud.ts)||0;
    if(!cloud||!cloud.data||cts===base()||cts===localTs()||own(cloud)){seenAt=Date.now();return;}
    if(hold())return;
    if(localTs()===base()){take(cloud);changed();}
    else if(settle(cloud))changed();
  },function(){});
}
function onHide(){tick();}
function onVis(){if(g.document.visibilityState==='hidden')onHide();else wake();}

function start(){
  stop();
  timer=setInterval(tick,TICK);
  g.addEventListener('pagehide',onHide);
  g.addEventListener('storage',tick);
  g.document.addEventListener('visibilitychange',onVis);
}
function stop(){
  if(timer){clearInterval(timer);timer=null;}
  g.removeEventListener('pagehide',onHide);
  g.removeEventListener('storage',tick);
  g.document.removeEventListener('visibilitychange',onVis);
}

var api={
  KEYS:KEYS,
  state:function(){return state;},
  /* svc：OLMStudent.service() 的結果；me：{sid,name}。回傳 {mode}：pulled／pushed／kept／fresh／offline */
  attach:function(svc,me){
    ctx={sdk:svc.sdk,db:svc.db,sid:me.sid};lastPushed=0;busy=null;
    var sid=me.sid,owner=get(OWNER),mine=(owner===sid);
    return ctx.sdk.getDoc(ref()).then(function(snap){
      var cloud=snap.exists()?snap.data():null,old=readBackup();
      var mode,c=(cloud&&cloud.ts)||0,b=mine?base():null;
      if(cloud&&cloud.data){
        if(mine&&localTs()>c){                                              /* 這支手機有還沒上傳的（離線時玩的） */
          if(b===null||b===c||own(cloud))mode='pushed';
          else mode=settle(cloud)?'pulled':'pushed';                         /* 別台也玩過 */
        }
        else if(mine){
          if(b!==null&&localTs()!==b&&b!==c&&localTs()!==c&&!own(cloud))mode=settle(cloud)?'pulled':'pushed';
          else{take(cloud);mode='pulled';}
        }
        else if(old.owner===sid&&old.data&&old.base===c&&old.ts>c){          /* 他上次在這支手機玩的還沒上傳，就換別人登入了：拿回來 */
          var keep=old;backupLocal();apply(keep.data,keep.ts);mode='pushed';
        }
        else{backupLocal();take(cloud);mode='pulled';}
        if(mode==='pushed')aligned(c);
      }else{
        if(mine||(!owner&&hasLocal())){mode='pushed';}                       /* 雲端還沒有：第一次登入，沿用這支手機上的訪客／舊進度 */
        else{backupLocal();wipe();set(TS,'0');mode='fresh';}               /* 這支手機屬於別人：從頭開始 */
        aligned(0);
      }
      set(OWNER,sid);
      state='ok';start();
      if(mode==='pushed')return push().then(function(){return {mode:mode};});
      return {mode:mode};
    },function(e){
      if(mine){state='offline';start();return {mode:'offline'};}            /* 連不上雲端，但這份本來就是他的：先玩，背景再試 */
      ctx=null;throw E(isDenied(e)?'denied':'net');
    });
  },
  /* 換人登入前：推完才清掉這支手機上的存檔。回傳 true＝已清；false＝沒推成（沒清，也不該換人） */
  detach:function(clearLocal){
    if(!ctx){stop();return Promise.resolve(true);}
    var done=function(ok){
      if(!ok)return false;
      stop();ctx=null;
      if(clearLocal){wipe();[OWNER,TS,BASE].forEach(del);}
      state='idle';return true;
    };
    if(localTs()===lastPushed||!hasLocal())return Promise.resolve(done(true));
    return push().then(done);
  },
  /* 首頁設定：onChange＝存檔被別台的新進度換掉，要重新載入遊戲畫面；isBusy＝正在練習，先不要換 */
  onChange:null,isBusy:null,
  /* 手動立刻推一次（測試用） */
  flush:function(){return push();}
};
g.OLMSync=api;
})(window);
