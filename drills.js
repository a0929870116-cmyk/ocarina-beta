/* 陶笛失落地圖｜開放版的練習題（drills.js，全域 OLM_DRILLS）：長音、吐音、音階與升降音，階段 1～3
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
  {name:'第一組升降音',goal:'學會 ♯4 和 ♭7',songs:['xmaryd','xstarf']}];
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
  ['scale',3,'F 調音階（♭7）',72,q("4 5 6 b7|1' 2' 1' b7|6 b7 1' b7|6 5 4 5|4:4")]];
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
g.OLM_DRILLS={KIND,STAGES,LIST,LEN,NEED,GUIDE,load,setStage,setLen,pick,plan,next,prog,record};
})(typeof window!=='undefined'?window:globalThis);
