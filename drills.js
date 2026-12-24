/* 陶笛失落地圖｜開放版的練習題（drills.js，全域 OLM_DRILLS）：運指、運舌、長音，階段 1～4
   題目自行編寫，不是教材。登錄進 OLM_SONGS.SONGS（記譜格式同 songs-core.js），樂譜頁 song-practice.html 直接能吹。
   載入順序：songs-core.js → drills.js。全部在 1～高音 3 之間，6 孔也吹得到（tools/test/today.js 會檢查）。
   kind：long／tongue 是引導練習，吹完就算、不打分數；scale 會判音準和拍子，用來過關。 */
(function(g){
'use strict';
const S=g.OLM_SONGS.SONGS;
const q=s=>s.split('|').map(b=>b.trim().split(/\s+/).map(t=>t.includes(':')?t:t+':1').join(' '));   /* 沒寫拍數＝1 拍 */
const h=s=>s.split('|').map(b=>b.trim().split(/\s+/).map(t=>t.includes(':')?t:t+':0.5').join(' ')); /* 沒寫拍數＝半拍 */
const KIND={scale:'運指',tongue:'運舌',long:'長音',song:'歌曲吹奏'};   /* 前三種合稱「基本訓練」（12/24 使用者定的名稱），一天只練一種 */
const STAGES=[
  {name:'把音吹穩',goal:'把 1 到 5 吹穩',songs:['gmary','gjoy']},
  {name:'吹到高音 1',goal:'從 1 吹到高音 1',songs:['gstar','gjoy']},
  {name:'學會 ♯4 和 ♭7',goal:'多學兩個音',songs:['xmaryd','xstarf']},
  {name:'吹上高音 3',goal:'高音吹得上去，也吹得準',songs:['xstarg','xjoyg','pwind']}];   /* 地圖第 3 站；後來才補，所以排在陣列第 4 個 */
/* 學習地圖（today.html）的四站，由上往下走。st＝對應上面第幾個 STAGES；0＝還沒有題目，地圖標「準備中」、不能點開始。
   站號（ROAD 的順序）和 st 分開：存檔 olm_day_v1 的 st、p 用的是 st，不要改號。補好題目後，把 0 改成新的 st。 */
const ROAD=[
  {st:1,name:'把音吹穩',train:['運指：1232、2343、3454、4565','運舌：一拍一個「tu」','長音：1 到 5，每個音吹 4 拍'],why:'氣穩了，音才會準',can:'吹完〈瑪莉有隻小綿羊〉'},
  {st:2,name:'吹到高音 1',train:['運指：從 1 一路換到高音 1','運舌：吹快一點的「tu」','長音：1 到高音 1，每個音吹 4 拍'],why:'會這 8 個音，很多老歌就能吹',can:'吹完〈小星星〉'},
  {st:4,name:'吹上高音 3',train:['運指：爬到高音 3，再練跳音','運舌：高音也吹清楚','長音：高音 1 到 3，每個音吹 4 拍'],why:'高音要多給一點氣，不然會偏低',can:'吹完〈望春風〉'},
  {st:3,name:'學會 ♯4 和 ♭7',train:['運指：在熟悉的音裡加進 ♯4、♭7','運舌：♯4 和 ♭7 也吹清楚','長音：♯4 和 ♭7 各吹 4 拍'],why:'多會這兩個音，能吹的歌更多',can:'同一首歌，換個高低也會吹'}];
const site=st=>ROAD.findIndex(r=>r.st===st)+1;   /* 階段 st 是地圖第幾站 */
const after=st=>ROAD.slice(site(st)).map(r=>r.st).find(x=>x)||0;   /* 照地圖順序的下一個階段；0＝後面都還在準備中 */
const D=[
  ['long',1,'一個音吹 4 拍',60,q('1:4|2:4|3:4|4:4|5:4|4:4|2:4|1:4')],
  ['long',1,'由高到低吹 4 拍',60,q('5:4|4:4|3:4|2:4|1:4|3:4|5:4|1:4')],
  ['tongue',1,'一拍一個「tu」',60,q('1 1 1 1|2 2 2 2|3 3 3 3|4 4 4 4|5 5 5 5|3 3 2 2|1 1 1:2')],
  ['tongue',1,'兩個一組',60,q('1 1 2 2|3 3 4 4|5 5 5:2|5 5 4 4|3 3 2 2|1 1 1:2')],
  ['scale',1,'1232 往上走',60,q("1 2 3 2|2 3 4 3|3 4 5 4|4 5 6 5|5:4")],
  ['scale',1,'5434 往下走',60,q("5 4 3 4|4 3 2 3|3 2 1 2|1 2 3 2|1:4")],
  ['long',2,'由低到高吹 4 拍',60,q("1:4|2:4|3:4|4:4|5:4|6:4|7:4|1':4")],
  ['long',2,'由高到低吹 4 拍',60,q("1':4|7:4|6:4|5:4|4:4|3:4|2:4|1:4")],
  ['tongue',2,'吹快一點的「tu」',60,h("1 1 1 1 1:1 1:1|2 2 2 2 2:1 2:1|3 3 3 3 3:1 3:1|5 5 5 5 5:1 5:1|1' 1' 1' 1' 1':1 1':1|5 5 3 3 1:2")],
  ['tongue',2,'一邊換音，一邊「tu」',60,h("1 1 2 2 3 3 4 4|5 5 6 6 7 7 1' 1'|1' 1' 7 7 6 6 5 5|4 4 3 3 2 2 1 1|1:4")],
  ['scale',2,'1232 走到高音 1',60,q("1 2 3 2|2 3 4 3|3 4 5 4|4 5 6 5|5 6 7 6|6 7 1' 7|1':4")],
  ['scale',2,'從高音 1 走回來',60,q("1' 7 6 7|7 6 5 6|6 5 4 5|5 4 3 4|4 3 2 3|3 2 1 2|1:4")],
  ['long',3,'♯4 和 ♭7 吹 4 拍',66,q('#4:4|5:4|#4:4|5:4|b7:4|6:4|b7:4|6:4')],
  ['long',3,'比一比 4 和 ♯4',66,q('4:4|#4:4|5:4|#4:4|6:4|b7:4|7:4|b7:4')],
  ['tongue',3,'♯4 也吹清楚',66,h('3 3 #4 #4 5:1 5:1|5 5 #4 #4 3:1 3:1|2 2 3 3 #4 #4 5 5|6 6 5 5 #4:1 #4:1|5:4')],
  ['tongue',3,'♭7 也吹清楚',66,h("4 4 5 5 6:1 6:1|b7 b7 6 6 5:1 5:1|6 6 b7 b7 1':1 1':1|b7 b7 5 5 6:1 5:1|4:4")],
  ['scale',3,'加進 ♯4',66,q("2 3 #4 3|3 #4 5 #4|#4 5 6 5|6 5 #4 5|5:4")],
  ['scale',3,'加進 ♭7',66,q("4 5 6 5|5 6 b7 6|6 b7 1' b7|1' b7 6 5|4:4")],
  ['long',4,'高音 1 到 3 吹 4 拍',66,q("1':4|2':4|1':4|2':4|3':4|2':4|3':4|1':4")],
  ['long',4,'從低音連到高音',66,q("5:4|1':4|6:4|2':4|7:4|3':4|2':4|1':4")],
  ['tongue',4,'高音也吹清楚',66,h("1' 1' 1' 1' 1':1 1':1|2' 2' 2' 2' 2':1 2':1|3' 3' 3' 3' 3':1 3':1|3' 3' 2' 2' 1':1 1':1|5 5 1' 1' 2' 2' 3' 3'|1':4")],
  ['tongue',4,'先吹短，再吹滿',66,h("5 0 6 0 7 0 1' 0|5:1 6:1 7:1 1':1|1' 0 2' 0 3' 0 2' 0|1':1 2':1 3':1 2':1|1':4")],
  ['scale',4,'5676 走到高音 3',66,q("5 6 7 6|6 7 1' 7|7 1' 2' 1'|1' 2' 3' 2'|1':4")],
  ['scale',4,'從低音跳到高音',66,q("1 3 1 5|1 1':2 1|2 4 2 6|2 2':2 2|3 5 3 7|3 3':2 3|1' 5 3 5|1:4")]];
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

/* 樂理小知識：一天一個概念，照站走；精靈說一句話，再答一題（12/24 使用者定）。旋律片段取自這一站的歌。
   t 標題、s 譜上的樣子（可空）、d 白話一兩句、q 題目、play 題目要先放的聲音（可沒有）、a 兩個選項、ok 正確的是第幾個（0 或 1）。
   選項：t 文字、p 聲音（可沒有；記譜格式同 songs-core.js）、c 故意吹偏幾音分、b 每分鐘拍數（沒寫＝90）。
   答題用 answerTip(i)：答錯可以再聽一次、再選一次，第二次不管對錯都算完成，不扣分。 */
const TIPS={
  1:[{t:'數字就是音',s:'1 2 3',d:'1 是 Do，2 是 Re，3 是 Mi，照著往上數。',q:'〈瑪莉有隻小綿羊〉第一個音是 3，唱什麼？',a:[{t:'Mi',p:'3:2'},{t:'Sol',p:'5:2'}],ok:0},
     {t:'一拍有多長',s:'V',d:'腳往下踩，再抬起來，就是一拍，畫成一個 V。',q:'哪一個音比較長？',a:[{t:'第一個',p:'3:1'},{t:'第二個',p:'3:2'}],ok:1},
     {t:'數字後面的橫線',s:'5 －',d:'多一條橫線，就多吹一拍。5 － 要吹兩拍。',q:'3 － 要吹幾拍？',play:'3:2',a:[{t:'一拍'},{t:'兩拍'}],ok:1},
     {t:'0 是休息',s:'0',d:'看到 0 就不吹，心裡照樣數一拍。',q:'哪一段中間有休息？',a:[{t:'第一段',p:'3:1 0:1 1:1 2:1'},{t:'第二段',p:'3:1 2:1 1:1 2:1'}],ok:0},
     {t:'譜上的直線',s:'｜',d:'直線把拍子分成一格一格，一格叫一小節。',q:'一小節四拍。3 3 3 － 剛好一小節嗎？',play:'3:1 3:1 3:2',a:[{t:'剛好'},{t:'還少一拍'}],ok:0}],
  2:[{t:'數字上面的點',s:'1̇',d:'上面有點，就是高音。同樣是 Do，聽起來高一層。',q:'哪一個是高音 1？',a:[{t:'第一個',p:'1:2'},{t:'第二個',p:"1':2"}],ok:1},
     {t:'數字下面的底線',s:'5̲ 5̲',d:'有一條底線，只吹半拍。兩個合起來剛好一拍。',q:'哪一段是半拍的音？',a:[{t:'第一段',p:'5:0.5 5:0.5 5:0.5 5:0.5'},{t:'第二段',p:'5:1 5:1 5:1 5:1'}],ok:0},
     {t:'開頭的 4/4',s:'4/4',d:'上面的 4，是說每一小節有四拍。',q:'〈小星星〉是 4/4 拍，1 1 5 5 是幾小節？',play:'1:1 1:1 5:1 5:1',a:[{t:'一小節'},{t:'兩小節'}],ok:0},
     {t:'數字右邊的點',s:'5·',d:'多吹一半的長度。一拍的音加了點，就吹一拍半。',q:'〈快樂頌〉裡，加了點的 3 接半拍的 2，一共幾拍？',play:'3:1.5 2:0.5',a:[{t:'三拍'},{t:'兩拍'}],ok:1},
     {t:'兩個一樣的音，中間有弧線',s:'5⌒5',d:'連成一個長音吹，第二個音不用再「tu」。',q:'哪一個連成了一個長音？',a:[{t:'第一個',p:'5:1 5:1'},{t:'第二個',p:'5:2'}],ok:1}],
  4:[{t:'高音為什麼會偏低',s:'3̇',d:'陶笛吹得越輕，音越低。高音的氣不夠，聽起來就偏低。',q:'先聽準的高音 3，再選出一樣準的。',play:"3':2",a:[{t:'第一個',p:"3':2",c:-60},{t:'第二個',p:"3':2"}],ok:1},
     {t:'哪裡可以換氣',s:'',d:'一句吹完再換氣。換在句子中間，歌聽起來會斷掉。',q:'哪一段換氣換得順？',a:[{t:'第一段',p:"5:1 5:1 2':1 2':1 3':1 3':1 2':1.5 0:0.5 1':1 1':1 7:1 7:1"},{t:'第二段',p:"5:1 5:1 2':0.5 0:0.5 2':1 3':1 3':0.5 0:0.5 2':2 1':1 1':1 7:1 7:1"}],ok:0},
     {t:'3/4 拍',s:'3/4',d:'每一小節有三拍，第一拍重一點，像在跳圓舞曲。',q:'哪一段是「一二三、一二三」？',a:[{t:'第一段',p:'1:1 5:1 5:1 1:1 5:1 5:1'},{t:'第二段',p:'1:1 5:1 5:1 5:1 1:1 5:1 5:1 5:1'}],ok:0},
     {t:'♩＝60 是速度',s:'♩＝60',d:'一分鐘 60 拍，剛好一秒一拍。數字越大，吹得越快。',q:'哪一段比較快？',a:[{t:'第一段',p:"5:1 5:1 2':1 2':1",b:60},{t:'第二段',p:"5:1 5:1 2':1 2':1",b:110}],ok:1},
     {t:'音和音的距離',s:'1 → 5',d:'兩個數字差越多，跳得越遠。跳之前，先想好那個音。',q:'哪一段跳得比較遠？',a:[{t:'第一段',p:"5:1 2':1"},{t:'第二段',p:'5:1 6:1'}],ok:0}],
  3:[{t:'♯ 是升高一點',s:'♯4',d:'比原來的音高半個音。♯4 就在 4 和 5 的中間。',q:'哪一個比較高？',a:[{t:'4',p:'4:2'},{t:'♯4',p:'#4:2'}],ok:1},
     {t:'♭ 是降低一點',s:'♭7',d:'比原來的音低半個音。♭7 就在 6 和 7 的中間。',q:'哪一個比較低？',a:[{t:'♭7',p:'b7:2'},{t:'7',p:'7:2'}],ok:0},
     {t:'半個音是多少',s:'3 4',d:'3 到 4、7 到高音 1，本來就只差半個音。',q:'哪兩個音靠得比較近？',a:[{t:'3 和 4',p:'3:1 4:1'},{t:'4 和 5',p:'4:1 5:1'}],ok:0},
     {t:'同一首歌，換個高低',s:'',d:'每個音一起往上搬，歌還是同一首，這叫移調。',q:'這兩段是同一首歌嗎？',play:"1:1 1:1 5:1 5:1 6:1 6:1 5:2 0:1 4:1 4:1 1':1 1':1 2':1 2':1 1':2",a:[{t:'不是'},{t:'是，只是比較高'}],ok:1},
     {t:'1＝C 是什麼',s:'1＝C',d:'把 C 這個音當成 Do。換成 1＝G，就從 G 開始當 Do。',q:'譜上寫 1＝G，Do 從哪個音開始？',a:[{t:'C'},{t:'G'}],ok:1}]};

/* 每日練習：一天三項（12/24 使用者定）＝基本訓練（運指 → 運舌 → 長音，一天輪一種）、歌曲吹奏、樂理小知識。
   存 olm_day_v1：st 目前階段、len 5／15 分鐘、d 日期、n 今天各項次數（tip＝看過小知識）、b 基本訓練輪到第幾天、tp 小知識第幾個、p 各階段過關紀錄。
   換日時，前一天有吹基本訓練才輪下一種，有看小知識才換下一個，所以停幾天也不會跳過。
   畫面請用 daily()：固定回傳三項，done＝這一項完成。plan() 只有要吹的兩項。 */
const BASE=['scale','tongue','long'],KEY='olm_day_v1',LEN={5:{base:2,song:2},15:{base:6,song:6}},NEED=2,GUIDE=2;
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
const base=o=>BASE[(o.b|0)%BASE.length];
function load(){
  const o=g.OLMSave.read(KEY);o.st=o.st>=1&&o.st<=STAGES.length?o.st|0:0;o.len=LEN[o.len]?+o.len:5;
  if(o.d!==today()||!o.n){const n=o.n||{};if(n[base(o)])o.b=(o.b|0)+1;if(n.tip)o.tp=(o.tp|0)+1;o.d=today();o.n={};}
  o.p=o.p&&typeof o.p==='object'?o.p:{};return o;}
function save(o){g.OLMSave.patch(KEY,d=>{Object.assign(d,o);});}
function setStage(n){const o=load();o.st=n;o.n={};o.b=0;o.tp=0;save(o);}
function setLen(n){const o=load();o.len=n;save(o);}
/* 今天吹哪一題：基本訓練每輪完三種換另一題，同一天重複吹時兩題輪流；歌曲一天一首，隔天換 */
function pick(kind){const o=load(),st=o.st||1;
  if(kind==='song'){const a=STAGES[st-1].songs;return a[(o.b|0)%a.length];}
  const a=LIST.filter(s=>s.drill===kind&&s.stage===st).map(s=>s.id);return a[((o.n[kind]|0)+((o.b|0)/BASE.length|0))%a.length];}
function plan(){const o=load(),k=base(o),L=LEN[o.len];return [{kind:k,name:'基本訓練・'+KIND[k],id:pick(k),n:o.n[k]|0,need:L.base},{kind:'song',name:KIND.song,id:pick('song'),n:o.n.song|0,need:L.song}];}
function next(){return plan().find(x=>x.n<x.need)||null;}
function tip(){const o=load(),a=TIPS[o.st||1];return Object.assign({done:!!o.n.tip},a[(o.tp|0)%a.length]);}
function readTip(){const o=load();o.n.tip=1;save(o);}
/* 答小知識：i＝選第幾個。right 答對、again 可以再聽一次再選、ok 正確的是第幾個 */
function answerTip(i){const t=tip(),o=load(),right=i===t.ok,again=!right&&!o.n.tq;if(again)o.n.tq=1;else o.n.tip=1;save(o);return {right,again,ok:t.ok};}
function daily(){const [b,s]=plan(),t=tip(),T=x=>S[x.id].title;return [
  {key:'base',name:'基本訓練',sub:KIND[b.kind]+'：'+T(b),kind:b.kind,id:b.id,n:b.n,need:b.need,done:b.n>=b.need},
  {key:'song',name:'歌曲吹奏',sub:T(s),kind:'song',id:s.id,n:s.n,need:s.need,done:s.n>=s.need},
  {key:'tip',name:'樂理小知識',sub:t.t,tip:t,n:t.done?1:0,need:1,done:t.done}];}
function prog(st){const p=load().p[st]||{},v={long:Math.min(GUIDE,p.long|0),tongue:Math.min(GUIDE,p.tongue|0),scale:p.ok?NEED:Math.min(NEED,p.scale|0)};v.done=v.long>=GUIDE&&v.tongue>=GUIDE&&v.scale>=NEED;return v;}
/* 吹完一題。r＝{pitch,beat} 正確比例（0～1）。過關：運舌、長音各吹完 2 次，運指累計 2 次音準 8 成、拍子 7 成（不用連續）。每天 5 分鐘，大約三天一站 */
function record(kind,r){
  const o=load(),st=o.st||1,was=prog(st).done,p=o.p[st]=o.p[st]||{},i=BASE.indexOf(kind);
  if(i>=0&&base(o)!==kind)o.b=(o.b|0)-(o.b|0)%BASE.length+i;   /* 吹到一半跨日，或從舊網址進來：以正在吹的這一種為準 */
  o.n[kind]=(o.n[kind]|0)+1;
  let good=null;
  if(kind==='scale'){good=r.pitch>=.8&&r.beat>=.7;p.scale=Math.min(NEED,(p.scale|0)+(good?1:0));if(p.scale>=NEED)p.ok=1;}
  else if(kind!=='song')p[kind]=(p[kind]|0)+1;
  save(o);return {good,up:!was&&prog(st).done,st};
}
g.OLM_DRILLS={KIND,BASE,STAGES,ROAD,TIPS,site,after,LIST,LEN,NEED,GUIDE,load,setStage,setLen,pick,plan,daily,tip,readTip,answerTip,next,prog,record};
})(typeof window!=='undefined'?window:globalThis);
