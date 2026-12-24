/* 陶笛失落地圖｜開放版的練習題（drills.js，全域 OLM_DRILLS）：長音、吐音、音階與升降音，階段 1～4
   題目自行編寫，不是教材。登錄進 OLM_SONGS.SONGS（記譜格式同 songs-core.js），樂譜頁 song-practice.html 直接能吹。
   載入順序：songs-core.js → drills.js。全部在 1～高音 3 之間，6 孔也吹得到（tools/test/today.js 會檢查）。
   kind：long／tongue 是引導練習，吹完就算、不打分數；scale 會判音準和拍子，用來過關。 */
(function(g){
'use strict';
const S=g.OLM_SONGS.SONGS;
const q=s=>s.split('|').map(b=>b.trim().split(/\s+/).map(t=>t.includes(':')?t:t+':1').join(' '));   /* 沒寫拍數＝1 拍 */
const h=s=>s.split('|').map(b=>b.trim().split(/\s+/).map(t=>t.includes(':')?t:t+':0.5').join(' ')); /* 沒寫拍數＝半拍 */
const KIND={long:'長音',tongue:'吐音',scale:'音階與升降音',song:'歌曲'};
const STAGES=[
  {name:'吹穩',goal:'把 1 到 5 吹穩',songs:['gmary','gjoy']},
  {name:'一個八度',goal:'從 1 吹到高音 1',songs:['gstar','gjoy']},
  {name:'第一組升降音',goal:'學會 ♯4 和 ♭7',songs:['xmaryd','xstarf']},
  {name:'高音與音跳',goal:'吹到高音 3，跳上去也準',songs:['xstarg','xjoyg','pwind']}];   /* 地圖第 3 站；後來才補，所以排在陣列第 4 個 */
/* 學習地圖（today.html）的六站，由上往下走。st＝對應上面第幾個 STAGES；0＝還沒有題目，地圖標「準備中」、不能點開始。
   站號（ROAD 的順序）和 st 分開：存檔 olm_day_v1 的 st、p 用的是 st，不要改號。補好題目後，把 0 改成新的 st。 */
const ROAD=[
  {st:1,name:'吹穩',train:['1 到 5，每個音吹 4 拍','一拍一個「tu」'],why:'氣穩了，音才會準',can:'吹完一首只有五個音的歌'},
  {st:2,name:'一個八度',train:['1 到高音 1，每個音吹 8 拍','半拍一個「tu」'],why:'很多老歌用一個八度就能吹',can:'從 1 吹到高音 1，中間不斷'},
  {st:4,name:'高音與音跳',train:['高音 1 到高音 3','三度到八度的跳音'],why:'高音要多一點氣，也最容易偏低',can:'跳到高音，第一下就準'},
  {st:3,name:'第一組升降音',train:['♯4 和 ♭7，每個音吹 8 拍','G 調和 F 調音階'],why:'多兩個音，就能吹更多調的歌',can:'同一首歌換調吹'},
  {st:0,name:'全部半音',train:['半音階','每個音吹 12 拍'],why:'歌裡出現升降記號也不怕',can:'從 1 一格一格吹到高音 1'},
  {st:0,name:'速度與表現',train:['十六分音符','吹出強弱'],why:'吹得快也清楚，歌才有感情',can:'吹完一首快歌，並做出強弱'}];
const site=st=>ROAD.findIndex(r=>r.st===st)+1;   /* 階段 st 是地圖第幾站 */
const after=st=>ROAD.slice(site(st)).map(r=>r.st).find(x=>x)||0;   /* 照地圖順序的下一個階段；0＝後面都還在準備中 */
const D=[
  ['long',1,'一個音吹 4 拍',60,q('1:4|2:4|3:4|4:4|5:4|4:4|2:4|1:4')],
  ['long',1,'由高到低吹 4 拍',60,q('5:4|4:4|3:4|2:4|1:4|3:4|5:4|1:4')],
  ['tongue',1,'一拍一個「tu」',60,q('1 1 1 1|2 2 2 2|3 3 3 3|4 4 4 4|5 5 5 5|3 3 2 2|1 1 1:2')],
  ['tongue',1,'兩個一組',60,q('1 1 2 2|3 3 4 4|5 5 5:2|5 5 4 4|3 3 2 2|1 1 1:2')],
  ['scale',1,'1 到 5 來回',60,q('1 2 3 4|5 4 3 2|1 2 3 4|5 4 3 2|1:4')],
  ['scale',1,'三個音往上爬',60,q('1 2 3 1|2 3 4 2|3 4 5 3|5 4 3 2|1:4')],
  ['long',2,'一個音吹 8 拍',60,q("1:4~|1:4|3:4~|3:4|5:4~|5:4|1':4~|1':4")],
  ['long',2,'高音也吹 8 拍',60,q("5:4~|5:4|6:4~|6:4|7:4~|7:4|1':4~|1':4")],
  ['tongue',2,'半拍一個「tu」',60,h("1 1 1 1 1:1 1:1|2 2 2 2 2:1 2:1|3 3 3 3 3:1 3:1|5 5 5 5 5:1 5:1|1' 1' 1' 1' 1':1 1':1|5 5 3 3 1:2")],
  ['tongue',2,'邊換音邊吐',60,h("1 1 2 2 3 3 4 4|5 5 6 6 7 7 1' 1'|1' 1' 7 7 6 6 5 5|4 4 3 3 2 2 1 1|1:4")],
  ['scale',2,'一個八度',60,q("1 2 3 4|5 6 7 1'|1' 7 6 5|4 3 2 1|1:4")],
  ['scale',2,'隔一個音跳',60,q("1 3 2 4|3 5 4 6|5 7 6 1'|1' 6 7 5|6 4 5 3|4 2 3 1|1:4")],
  ['long',3,'♯4 和 ♭7 吹 8 拍',72,q('#4:4~|#4:4|5:4~|5:4|b7:4~|b7:4|6:4~|6:4')],
  ['long',3,'比一比 4 和 ♯4',72,q('4:4|#4:4|5:4|#4:4|6:4|b7:4|7:4|b7:4')],
  ['tongue',3,'♯4 也吐清楚',72,h('3 3 #4 #4 5:1 5:1|5 5 #4 #4 3:1 3:1|2 2 3 3 #4 #4 5 5|6 6 5 5 #4:1 #4:1|5:4')],
  ['tongue',3,'♭7 也吐清楚',72,h("4 4 5 5 6:1 6:1|b7 b7 6 6 5:1 5:1|6 6 b7 b7 1':1 1':1|b7 b7 5 5 6:1 5:1|4:4")],
  ['scale',3,'G 調音階（♯4）',72,q("5 #4 5 6|7 1' 2' 1'|7 6 5 #4|3 #4 5 #4|5:4")],
  ['scale',3,'F 調音階（♭7）',72,q("4 5 6 b7|1' 2' 1' b7|6 b7 1' b7|6 5 4 5|4:4")],
  ['long',4,'高音 1 到 3 吹 8 拍',66,q("1':4~|1':4|2':4~|2':4|3':4~|3':4|1':4~|1':4")],
  ['long',4,'從低音連到高音',66,q("5:4|1':4|6:4|2':4|7:4|3':4|2':4|1':4")],
  ['tongue',4,'高音也吐清楚',66,h("1' 1' 1' 1' 1':1 1':1|2' 2' 2' 2' 2':1 2':1|3' 3' 3' 3' 3':1 3':1|3' 3' 2' 2' 1':1 1':1|5 5 1' 1' 2' 2' 3' 3'|1':4")],
  ['tongue',4,'先吹短，再吹滿',66,h("5 0 6 0 7 0 1' 0|5:1 6:1 7:1 1':1|1' 0 2' 0 3' 0 2' 0|1':1 2':1 3':1 2':1|1':4")],
  ['scale',4,'爬到高音 3',66,q("1 2 3 4|5 6 7 1'|2' 3' 2' 1'|7 6 5 4|3 2 1:2")],
  ['scale',4,'三度、五度、八度跳',66,q("1 3 1 5|1 1':2 1|2 4 2 6|2 2':2 2|3 5 3 7|3 3':2 3|1' 5 3 5|1:4")]];
const LIST=D.map((d,i)=>{
  const n=D.slice(0,i).filter(x=>x[0]===d[0]&&x[1]===d[1]).length,id='x'+d[0][0]+d[1]+'ab'[n],b=d[4];
  S[id]={id,title:d[2],ts:[4,4],tempo:d[3],bars:b,drill:d[0],stage:d[1],presets:[['全部',1,b.length]]};
  return S[id];
});
/* 熟悉的歌換個調：練升降音不枯燥 */
S.xmaryd={id:'xmaryd',title:'瑪莉有隻小綿羊（♯4 版）',ts:[4,4],tempo:90,drill:'song',stage:3,presets:[['第一句',1,4],['全曲',1,8]].map(p=>['（'+p[0]+'）',p[1],p[2]]),
  bars:q('#4 3 2 3|#4 #4 #4:2|3 3 3:2|#4 6 6:2|#4 3 2 3|#4 #4 #4 #4|3 3 #4 3|2:4')};
S.xstarf={id:'xstarf',title:'小星星（♭7 版）',ts:[4,4],tempo:90,drill:'song',stage:3,presets:[['（第一句）',1,4],['（全曲）',1,12]],
  bars:q("4 4 1' 1'|2' 2' 1':2|b7 b7 6 6|5 5 4:2|1' 1' b7 b7|6 6 5:2|1' 1' b7 b7|6 6 5:2|4 4 1' 1'|2' 2' 1':2|b7 b7 6 6|5 5 4:2")};

/* 熟悉的歌搬到高音區：只用 1～高音 3 的本位音，沒有升降音 */
S.xstarg={id:'xstarg',title:'小星星（高音版）',ts:[4,4],tempo:80,drill:'song',stage:4,presets:[['（第一句）',1,4],['（全曲）',1,12]],
  bars:q("5 5 2' 2'|3' 3' 2':2|1' 1' 7 7|6 6 5:2|2' 2' 1' 1'|7 7 6:2|2' 2' 1' 1'|7 7 6:2|5 5 2' 2'|3' 3' 2':2|1' 1' 7 7|6 6 5:2")};
S.xjoyg={id:'xjoyg',title:'快樂頌（高音版）',ts:[4,4],tempo:80,drill:'song',stage:4,presets:[['（第一句）',1,4],['（全曲）',1,16]],
  bars:q("7 7 1' 2'|2' 1' 7 6|5 5 6 7|7:1.5 6:0.5 6:2|7 7 1' 2'|2' 1' 7 6|5 5 6 7|6:1.5 5:0.5 5:2|6 6 7 5|6 7:0.5 1':0.5 7 5|6 7:0.5 1':0.5 7 6|5 6 2':2|7 7 1' 2'|2' 1' 7 6|5 5 6 7|6:1.5 5:0.5 5:2")};

/* 每天的練習單與進度（存 olm_day_v1）：st 目前階段、len 5／15 分鐘、d 日期、n 今天各項次數、p 各階段過關紀錄 */
const KEY='olm_day_v1',LEN={5:{long:1,tongue:1,scale:1,song:1},15:{long:3,tongue:3,scale:3,song:4}},NEED=2,GUIDE=3;
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
function load(){const o=g.OLMSave.read(KEY);o.st=o.st>=1&&o.st<=STAGES.length?o.st|0:0;o.len=LEN[o.len]?+o.len:15;if(o.d!==today()||!o.n){o.d=today();o.n={};}o.p=o.p&&typeof o.p==='object'?o.p:{};return o;}
function save(o){g.OLMSave.patch(KEY,d=>{Object.assign(d,o);});}
function setStage(n){const o=load();o.st=n;o.n={};save(o);}
function setLen(n){const o=load();o.len=n;save(o);}
/* 這一項接下來要吹哪一題：同一項輪流換題 */
function pick(kind){const o=load(),st=o.st||1,a=kind==='song'?STAGES[st-1].songs:LIST.filter(s=>s.drill===kind&&s.stage===st).map(s=>s.id);return a[((o.n[kind]|0)+(o.t|0))%a.length];}
function plan(){const o=load();return Object.keys(KIND).map(k=>({kind:k,name:KIND[k],id:pick(k),n:o.n[k]|0,need:LEN[o.len][k]}));}
function next(){return plan().find(x=>x.n<x.need)||null;}
function prog(st){const p=load().p[st]||{};return {long:Math.min(GUIDE,p.long|0),tongue:Math.min(GUIDE,p.tongue|0),scale:Math.min(NEED,p.scale|0),done:(p.long|0)>=GUIDE&&(p.tongue|0)>=GUIDE&&!!p.ok};}
/* 吹完一題。r＝{pitch,beat} 正確比例（0～1）。過關：長音、吐音各吹完 3 次，音階連續 2 次音準 9 成、拍子 8 成 */
function record(kind,r){
  const o=load(),st=o.st||1,was=prog(st).done,p=o.p[st]=o.p[st]||{};
  o.n[kind]=(o.n[kind]|0)+1;if(plan().every(x=>(x.kind===kind?o.n[kind]:x.n)>=x.need)&&!o.n.all){o.n.all=1;o.t=(o.t|0)+1;}
  let good=null;
  if(kind==='scale'){good=r.pitch>=.9&&r.beat>=.8;p.scale=good?(p.scale|0)+1:(p.ok?NEED:0);if(p.scale>=NEED)p.ok=1;}
  else if(kind!=='song')p[kind]=(p[kind]|0)+1;
  save(o);return {good,up:!was&&prog(st).done,st};
}
g.OLM_DRILLS={KIND,STAGES,ROAD,site,after,LIST,LEN,NEED,GUIDE,load,setStage,setLen,pick,plan,next,prog,record};
})(typeof window!=='undefined'?window:globalThis);
