/* 陶笛失落地圖｜開放版的練習題（drills.js，全域 OLM_DRILLS）：運指、運舌、長音，階段 1～4
   題目自行編寫，不是教材。登錄進 OLM_SONGS.SONGS（記譜格式同 songs-core.js），樂譜頁 song-practice.html 直接能吹。
   載入順序：songs-core.js → drills.js。全部在 1～高音 3 之間，6 孔也吹得到（tools/test/today.js 會檢查）。
   kind：long／tongue 是引導練習，吹完就算、不打分數；scale 會判音準和拍子，用來過關。 */
(function(g){
'use strict';
const S=g.OLM_SONGS.SONGS;
const q=s=>s.split('|').map(b=>b.trim().split(/\s+/).map(t=>t.includes(':')?t:t+':1').join(' '));   /* 沒寫拍數＝1 拍 */
const h=s=>s.split('|').map(b=>b.trim().split(/\s+/).map(t=>t.includes(':')?t:t+':0.5').join(' ')); /* 沒寫拍數＝半拍 */
/* 運指（12/24 使用者定的吹法；12/25 使用者要看得到五關）：一站五關，一關一組音，四個音一組、一拍吹完（16 分音符），同一組吹三次，第四拍停在第一個音。r4('1232')＝1232 1232 1232 1 */
const r4=s=>s.split(' ').map(p=>{const n=p.match(/[#b]?\d'*/g).map(x=>x+':0.25').join(' ');return [n,n,n,n.split(':')[0]+':1'].join(' ');});
const nice=p=>p.match(/[#b]?\d'*/g).map(x=>x[0]==='#'?'♯'+x.slice(1):x[0]==='b'?'♭'+x.slice(1):x).join('').replace(/'/g,'\u0307');   /* 高音的點疊在數字上 */
/* 每站五組，前 NEED 組最常用、過站要練；後兩組想多練再練（12/26 使用者同意減量）。
   一組三小節：先一拍一個、順序打散，看到音就想指法（12/26 使用者：自學者卡在看到譜想指法比較慢）；再半拍；最後 16 分音符 */
const mix=p=>{const n=p.match(/[#b]?\d'*/g);return [n[2],n[0],n[1],n[0]].map(x=>x+':1').join(' ');};
/* 標題寫「用到哪些音」，不寫順序（第一小節是打散的），寫法和 player-practice2.js 的 TN() 相同 */
const used=t=>[...new Set(nice(t).match(/[♯♭]?\d\u0307*/g).map(x=>(/\u0307/.test(x)?'高音 ':'')+x.replace(/\u0307/g,'')))].join('、');
const five=(st,start,ps)=>ps.split(' ').map((p,i)=>['scale',st,'運指 '+used(p),72,[mix(p),h(Array(2).fill(p.match(/[#b]?\d'*/g).join(' ')).join(' '))[0],r4(p)[0]],start,p]);
const KIND={scale:'運指',long:'運氣',tongue:'運氣',read:'視譜',song:'歌曲吹奏'};   /* 前面都是「基本訓練」，一天只練一種。12/26 使用者：初學者只要運指、運氣（長音氣息＋吐音顆粒）、視譜（看譜＋拍子節奏） */
/* songs：這一站輪流吹的歌（_e＝簡單版）；more：過站後改吹的普通版。都選 6 孔吹得到的，一天一首 */
const STAGES=[
  {name:'把音吹穩',goal:'把 1 到 5 吹穩',songs:['gmary_e','gjoy_e','plondon_e','pjingle_e'],more:['gmary','gjoy','plondon','pjingle']},
  {name:'吹到高音 1',goal:'從 1 吹到高音 1',songs:['gstar_e','pgrace_e','prain_e','pminuet_e'],more:['gstar','pgrace','prain']},
  {name:'學會 ♯4 和 ♭7',goal:'多學兩個音',songs:['xmaryd','xstarf','pgreen_e'],more:['xmaryd','xstarf','ptell']},
  {name:'吹上高音 3',goal:'高音吹得上去，也吹得準',songs:['pwind_e','pauld_e','pscarb_e','pcanon_e'],more:['pwind','pauld','pscarb','pcanon']}];   /* 地圖第 3 站；後來才補，所以排在陣列第 4 個 */
/* 學習地圖（today.html）的四站，由上往下走。st＝對應上面第幾個 STAGES；0＝還沒有題目，地圖標「準備中」、不能點開始。
   站號（ROAD 的順序）和 st 分開：存檔 olm_day_v1 的 st、p 用的是 st，不要改號。補好題目後，把 0 改成新的 st。 */
const ROAD=[
  {st:1,name:'把音吹穩',train:['運指：1232、2343、3454、4565、5676','運舌：一拍一個「tu」','長音：1 到 5，每個音吹 4 拍'],why:'氣穩了，音才會準',can:'吹完〈瑪莉有隻小綿羊〉'},
  {st:2,name:'吹到高音 1',train:['運指：到高音 1，再一路往下走','運舌：吹快一點的「tu」','長音：1 到高音 1，每個音吹 4 拍'],why:'會這 8 個音，很多老歌就能吹',can:'吹完〈小星星〉'},
  {st:4,name:'吹上高音 3',train:['運指：高音 1 到 3，再練跳音','運舌：高音也吹清楚','長音：高音 1 到 3，每個音吹 4 拍'],why:'高音要多給一點氣，不然會偏低',can:'吹完〈望春風〉'},
  {st:3,name:'學會 ♯4 和 ♭7',train:['運指：在熟悉的音裡加進 ♯4、♭7','運舌：♯4 和 ♭7 也吹清楚','長音：♯4 和 ♭7 各吹 4 拍'],why:'多會這兩個音，能吹的歌更多',can:'同一首歌，換個高低也會吹'}];
const site=st=>ROAD.findIndex(r=>r.st===st)+1;   /* 階段 st 是地圖第幾站 */
const after=st=>ROAD.slice(site(st)).map(r=>r.st).find(x=>x)||0;   /* 照地圖順序的下一個階段；0＝後面都還在準備中 */
/* 第 6 欄 start＝起始速度（BPM）；第 4 欄是最快能調到多少。運指從慢開始，熟了自己加快；72 以內判得準，88 會漏聽 */
const D=[
  ['long',1,'一個音吹 4 拍',60,q('1:4|2:4|3:4|4:4|5:4|4:4|2:4|1:4')],
  ['long',1,'由高到低吹 4 拍',60,q('5:4|4:4|3:4|2:4|1:4|3:4|5:4|1:4')],
  ['tongue',1,'一拍一個「tu」',60,q('1 1 1 1|2 2 2 2|3 3 3 3|4 4 4 4|5 5 5 5|3 3 2 2|1 1 1:2')],
  ['tongue',1,'兩個一組',60,q('1 1 2 2|3 3 4 4|5 5 5:2|5 5 4 4|3 3 2 2|1 1 1:2')],
  ...five(1,40,"1232 2343 3454 4565 5676"),
  ['long',2,'由低到高吹 4 拍',60,q("1:4|2:4|3:4|4:4|5:4|6:4|7:4|1':4")],
  ['long',2,'由高到低吹 4 拍',60,q("1':4|7:4|6:4|5:4|4:4|3:4|2:4|1:4")],
  ['tongue',1,'一下，再兩下',60,q('5 5 5 5|5:0.5 5:0.5 5:0.5 5:0.5 5:0.5 5:0.5 5:0.5 5:0.5|5:2 0:2|3 3 3 3|3:0.5 3:0.5 3:0.5 3:0.5 3:0.5 3:0.5 3:0.5 3:0.5|3:2 0:2')],
  ['tongue',1,'吐得長，吐得短',60,q('4 4 4 4|4:0.5 0:0.5 4:0.5 0:0.5 4:0.5 0:0.5 4:0.5 0:0.5|2 2 2 2|2:0.5 0:0.5 2:0.5 0:0.5 2:0.5 0:0.5 2:0.5 0:0.5|1:4')],
  ['tongue',2,'吹快一點的「tu」',60,h("1 1 1 1 1:1 1:1|2 2 2 2 2:1 2:1|3 3 3 3 3:1 3:1|5 5 5 5 5:1 5:1|1' 1' 1' 1' 1':1 1':1|5 5 3 3 1:2")],
  ['tongue',2,'一邊換音，一邊「tu」',60,h("1 1 2 2 3 3 4 4|5 5 6 6 7 7 1' 1'|1' 1' 7 7 6 6 5 5|4 4 3 3 2 2 1 1|1:4")],
  ['tongue',2,'節奏階梯：一下、兩下、四下',60,q("5 5 5 5|"+Array(8).fill('5:0.5').join(' ')+"|"+Array(12).fill('5:0.25').join(' ')+" 5|1' 1' 1' 1'|"+Array(8).fill("1':0.5").join(' ')+"|"+Array(12).fill("1':0.25").join(' ')+" 1'")],
  ...five(2,44,"671'7 7656 6545 1'767 5434"),
  ['long',3,'♯4 和 ♭7 吹 4 拍',66,q('#4:4|5:4|#4:4|5:4|b7:4|6:4|b7:4|6:4')],
  ['long',3,'比一比 4 和 ♯4',66,q('4:4|#4:4|5:4|#4:4|6:4|b7:4|7:4|b7:4')],
  ['tongue',3,'♯4 也吹清楚',66,h('3 3 #4 #4 5:1 5:1|5 5 #4 #4 3:1 3:1|2 2 3 3 #4 #4 5 5|6 6 5 5 #4:1 #4:1|5:4')],
  ['tongue',3,'♭7 也吹清楚',66,h("4 4 5 5 6:1 6:1|b7 b7 6 6 5:1 5:1|6 6 b7 b7 1':1 1':1|b7 b7 5 5 6:1 5:1|4:4")],
  ...five(3,48,"3#45#4 56b76 6b71'b7 23#43 5#43#4"),
  ['long',4,'高音 1 到 3 吹 4 拍',66,q("1':4|2':4|1':4|2':4|3':4|2':4|3':4|1':4")],
  ['long',4,'從低音連到高音',66,q("5:4|1':4|6:4|2':4|7:4|3':4|2':4|1':4")],
  ['tongue',4,'高音也吹清楚',66,h("1' 1' 1' 1' 1':1 1':1|2' 2' 2' 2' 2':1 2':1|3' 3' 3' 3' 3':1 3':1|3' 3' 2' 2' 1':1 1':1|5 5 1' 1' 2' 2' 3' 3'|1':4")],
  ['tongue',4,'先吹短，再吹滿',66,h("5 0 6 0 7 0 1' 0|5:1 6:1 7:1 1':1|1' 0 2' 0 3' 0 2' 0|1':1 2':1 3':1 2':1|1':4")],
  ...five(4,48,"71'2'1' 1'2'3'2' 61'3'1' 3'2'1'2' 572'7")];
/* why：這一題在練什麼，一句話，提到的音一定在譜上（12/25 Muse 指出：原本顯示整站目標「從 1 吹到高音 1」，譜卻是 6 7 高音 1 7）。畫面用 daily()[i].why 或 SONGS[id].why */
const say=t=>(t.includes("'")?'高音 ':t.includes(',')?'低音 ':'')+t.replace('#','♯').replace('b','♭').replace(/[',]/g,'');
const WHY={
  xl1a:'一口氣吹滿四拍，聲音不要抖',xl1b:'從 5 往下吹，越低氣越輕',xl2a:'從 1 慢慢吹到高音 1，每個音四拍',xl2b:'從高音 1 慢慢往下吹到 1，每個音四拍',
  xl3a:'把 ♯4 和 ♭7 吹穩，旁邊放 5 和 6 來比',xl3b:'聽聽看 4 和 ♯4、7 和 ♭7 差在哪裡',xl4a:'高音 1 到高音 3，氣多給一點',xl4b:'從低一點的音跳上高音，氣跟著加快',
  xt1a:'每一拍舌頭點一下「tu」',xt1b:'同一個音點兩下，再換下一個音',xt1c:'先一拍一下，再一拍兩下',xt1d:'先吹滿，再吹短，中間留一點空',
  xt2a:'一拍兩下「tu」，每一下都要清楚',xt2b:'手指換音的時候，舌頭也不停',xt2c:'同一個音，一拍一下、兩下，再四下',
  xt3a:'吹到 ♯4 的時候，舌頭一樣點清楚',xt3b:'吹到 ♭7 的時候，舌頭一樣點清楚',xt4a:'高音 1 到高音 3，每一下都要點清楚',xt4b:'同一排音，先吹短，再吹滿'};
const whyOf=(id,pat)=>pat?('看到 '+[...new Set(pat.match(/[#b]?\d'*/g))].map(say).join('、')+'，手指馬上按對').replace('看到 高','看到高'):WHY[id];
const LIST=D.map((d,i)=>{
  const n=D.slice(0,i).filter(x=>x[0]===d[0]&&x[1]===d[1]).length,id='x'+d[0][0]+d[1]+'abcde'[n],b=d[4];
  S[id]={id,title:d[2],ts:[4,4],tempo:d[3],start:d[5],bars:b,drill:d[0],stage:d[1],pat:d[6]||'',why:whyOf(id,d[6]),presets:[['全部',1,b.length]]};
  return S[id];
});
/* 中階三課（12/26）：連音、換氣排進運氣，附點和切分排進視譜，不多一個項目。first＝這一站先吹這一題；les＝哪一課。
   slur＝弧線 [第幾小節,從第幾個音,到第幾個音]（都從 1 數，畫面畫弧線）；breath＝換氣記號 [第幾小節,第幾個音後面]；rhy.say＝精靈那一句 */
[['xu1','tongue',4,'連音：兩個一組',60,q("5 6 5 6|6 7 6 7|7 1' 7 1'|1' 7 6 5|5:4"),'弧線裡只有第一個音吐舌，後面用手指換',{first:1,les:'slur',slur:[1,2,3,4].flatMap(b=>[[b,1,2],[b,3,4]]),rhy:{bar:1,from:0,to:1,dur:1,say:'兩個音，一口氣連著吹。'}}],
  ['xu2','tongue',4,'連音：四個一組',60,h("5 6 7 1' 1' 7 6 5|6 7 1' 2' 2' 1' 7 6|1' 2' 3' 2' 1' 7 6 5|5:4"),'一條弧線四個音，氣不要停',{les:'slur',slur:[1,2,3].flatMap(b=>[[b,1,4],[b,5,8]]),rhy:{bar:1,from:0,to:3,dur:.5,say:'四個音，只吐第一個。'}}],
  ['xp1','long',3,'換氣：兩小節一口氣',72,q("5 6 7 1'|7:3 0|6 7 1' 2'|1':3 0|2' 1' b7 6|5:3 0|5 #4 5 6|5:3 0"),'一句吹完再換氣，中間不停',{first:1,les:'phrase',ph:[[1,2],[3,4],[5,6],[7,8]],breath:[[2,1],[4,1],[6,1]],rhy:{bar:2,from:0,to:0,dur:3,say:'0 的那一拍，用嘴巴快快吸飽。'}}],
  ['xp2','long',3,'換氣：沒有休息的地方',72,q("5 6 7 1'|7:4|6 7 1' 2'|1':4|2' 1' b7 6|5:4|5 #4 5 6|5:4"),'句尾的音早一點放掉，空出時間吸氣',{les:'phrase',ph:[[1,2],[3,4],[5,6],[7,8]],breath:[[2,1],[4,1],[6,1]],rhy:{bar:2,from:0,to:0,dur:4,say:'吹到第 4 拍，就提早放掉去吸氣。'}}]
].forEach(x=>{S[x[0]]=Object.assign({id:x[0],title:x[3],ts:[4,4],tempo:x[4],bars:x[5],drill:x[1],stage:x[2],pat:'',why:x[6],presets:[['全部',1,x[5].length]]},x[7]);LIST.push(S[x[0]]);});
/* 中階再四課（1/1）：三種吹法、輕重排進運氣，三連音、小調排進視譜（在下面 READ），一樣不多項目。
   art＝吹法 [第幾小節,從第幾個音,到第幾個音,'s' 短／'t' 吐得長]，弧線照用 slur；dyn＝輕重 [第幾小節,第幾個音,'<' 越來越大聲／'>' 越來越小聲]；acc＝要重一點的音 [第幾小節,第幾個音] */
[['xa1','tongue',3,'三種吹法：連、長、短',72,q("5 6 7 1'|7 6 5:2|5 6 7 1'|7 6 5:2|5 6 7 1'|7 6 5:2"),'同一句吹三次：先連著，再一個一個吹滿，最後吹短',{les:'three',slur:[[1,1,4],[2,1,3]],art:[[3,1,4,'t'],[4,1,2,'t'],[5,1,4,'s'],[6,1,2,'s']],rhy:{bar:5,from:0,to:0,dur:1,say:'先連著吹；看到 ▾，只吹半個 V。'}}],
  ['xa2','tongue',3,'三種吹法：兩個連、兩個短',72,q("5 6 7 7|1' 7 6 6|5 6 7 1'|5:4"),'前兩個連著吹，後兩個吹短',{les:'three',slur:[[1,1,2],[2,1,2],[3,1,2]],art:[[1,3,4,'s'],[2,3,4,'s'],[3,3,4,'s']],rhy:{bar:1,from:0,to:1,dur:1,say:'先連兩個，再短短兩下。'}}],
  ['xd1','long',3,'輕重：慢慢變大、慢慢變小',72,q("5:4|5:4|1':4|1':4"),'陶笛吹大聲，音會變高，所以只要大一點點',{les:'dyn',dyn:[[1,1,'<'],[2,1,'>'],[3,1,'<'],[4,1,'>']],rhy:{bar:1,from:0,to:0,dur:4,say:'氣一拍比一拍多一點點。'}}],
  ['xd2','long',3,'輕重：第一拍重一點',72,q("5 5 5 5|6 6 6 6|7 7 7 7|1':4"),'每小節第一個音重一點，後面三個輕輕的',{les:'dyn',acc:[[1,1],[2,1],[3,1]],rhy:{bar:1,from:0,to:0,dur:1,say:'重、輕、輕、輕。'}}]
].forEach(x=>{S[x[0]]=Object.assign({id:x[0],title:x[3],ts:[4,4],tempo:x[4],bars:x[5],drill:x[1],stage:x[2],pat:'',why:x[6],presets:[['全部',1,x[5].length]]},x[7]);LIST.push(S[x[0]]);});
/* 熟悉的歌換個調：練升降音不枯燥 */
S.xmaryd={id:'xmaryd',title:'瑪莉有隻小綿羊（♯4 版）',ts:[4,4],tempo:90,drill:'song',stage:3,learn:'熟悉的歌，把 ♯4 用進去',presets:[['第一句',1,4],['全曲',1,8]].map(p=>['（'+p[0]+'）',p[1],p[2]]),
  bars:q('#4 3 2 3|#4 #4 #4:2|3 3 3:2|#4 6 6:2|#4 3 2 3|#4 #4 #4 #4|3 3 #4 3|2:4')};
S.xstarf={id:'xstarf',title:'小星星（♭7 版）',ts:[4,4],tempo:90,drill:'song',stage:3,learn:'熟悉的歌，把 ♭7 用進去',presets:[['（第一句）',1,4],['（全曲）',1,12]],
  bars:q("4 4 1' 1'|2' 2' 1':2|b7 b7 6 6|5 5 4:2|1' 1' b7 b7|6 6 5:2|1' 1' b7 b7|6 6 5:2|4 4 1' 1'|2' 2' 1':2|b7 b7 6 6|5 5 4:2")};

/* ===== 測程度（12/24 使用者定：自學或上課一陣子，想知道自己目前的程度）=====
   照 ROAD 四站由簡單到難各吹 4 小節，吹不過就停；過不過看有沒有吹對音，不看拍子（自己練的人第一次看譜，慢一點很正常）。
   每站兩份題目，下次測換另一份。key＝這一站的新音，每一個至少要吹對一次。can＝吹過後告訴玩家「你已經會」。 */
const TESTS=[
  {can:'1 到 5 都吹得出來',key:[],bars:[q("1 2 3 1|3 4 5:2|5 4 3 2|1:4"),q("3 2 1 2|3 4 5:2|4 3 2 1|3 2 1:2")]},
  {can:'吹得到高音 1',key:['6','7',"1'"],bars:[q("5 6 7 1'|1' 7 6 5|3 5 6 1'|7 6 5:2"),q("1 3 5 6|7 6 7 1'|1' 6 7 5|6 7 1':2")]},
  {can:'高音 2、高音 3 吹得上去',key:["2'","3'"],bars:[q("1' 2' 3':2|3' 2' 1':2|5 1' 2' 3'|2':2 1':2"),q("5 1' 2':2|2' 3' 2' 1'|3':2 2':2|7 2' 1':2")]},
  {can:'♯4 和 ♭7 吹得出來',key:['#4','b7'],bars:[q("3 #4 5:2|5 #4 3:2|6 b7 1':2|b7 6 5:2"),q("5 #4 5:2|2 3 #4 5|6 b7 6 5|b7:2 6:2")]}];
TESTS.forEach((t,i)=>t.bars.forEach((b,v)=>{const id='xq'+(i+1)+'ab'[v];S[id]={id,title:'測程度 '+(i+1)+'／4',ts:[4,4],tempo:i?66:58,bars:b,drill:'test',stage:0,presets:[['全部',1,4]]};}));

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

/* ===== 看五線譜（12/25 使用者要加五線譜的視譜練習）=====
   併進每日第三項，和樂理小知識一天輪一次，每日還是三項。由淺入深：先認一兩個音，再一小節、兩小節，看了直接吹一次就好，不打分數。
   記譜：全部按住的 1 固定寫在「下加一線」，每種調性的陶笛都一樣（和現在的譜面、指法一致）；所以 F 調、G 調的實際音高會比譜上高，這是移調記譜。
   view:'staff'＝譜面只畫五線譜、不要顯示簡譜數字。site＝走到第幾站才出現（音域跟得上）。 */
const READ=[
  [1,'認 1 和 3','下面多一條短線的是 1，最下面那條線上的是 3。','1:2 3:2'],
  [1,'認 2','2 在 1 和 3 中間，貼在最下面那條線的下面。','1 2 3:2'],
  [1,'認 5','5 在從下面數來第二條線上。','3:2 5:2'],
  [1,'認 4','4 在最下面那一格，夾在 3 和 5 中間。','3 4 5:2'],
  [1,'1 到 5 混在一起','先找到 3 和 5，其他的從旁邊數。','5 3 4 2'],
  [1,'往上一步，數字加 1','音符往上走一步，數字就加 1；往下走就減 1。','1 2 3 4|5 4 3:2'],
  [2,'認 6 和 7','6 在從下面數來第二格，7 在正中間那條線上。','5 6 7:2'],
  [2,'認高音 1','高音 1 在從下面數來第三格。',"7 1' 5:2"],
  [2,'兩小節連著看','吹這一小節時，眼睛先看下一小節。',"1 3 5 1'|7 5 3:2"],
  [2,'跳著走','隔一條線或隔一格，數字就差 2。',"5 7 6 1'|6 4 5:2"],
  [3,'認高音 2 和高音 3','高音 2 在從下面數來第四條線，高音 3 在最上面那一格。',"1' 2' 3':2"],
  [3,'高音連著看','先看最高的音在哪裡，再開始吹。',"5 1' 2' 3'|2' 7 1':2"],
  [4,'認 ♯ 和 ♭','♯ 和 ♭ 寫在音符前面，只管這一小節裡同樣的音。','3 #4 5:2|6 b7 6:2'],
  [4,'升降音連著看','吹之前，先找出哪幾個音前面有記號。',"5 #4 5 6|b7 6 5:2"]].map((x,i)=>{
  const id='xw'+(i+1);S[id]={id,title:'看五線譜：'+x[1],ts:[4,4],tempo:50,bars:q(x[3]),drill:'read',view:'staff',stage:0,presets:[['全部',1,x[3].split('|').length]]};return {id,site:x[0],t:x[1],d:x[2]};});
/* 視譜的另一半是拍子節奏（12/26 使用者定）：看簡譜，音很少，專心數拍子。每站兩題，和看五線譜輪流出 */
[[1,'一拍、兩拍、四拍','一邊吹一邊數，兩拍數到 2，四拍數到 4。','5 5 5:2|3:2 3:2|1 1 1 1|5:4'],
  [1,'半拍兩個一組','下面有一條線的是半拍，兩個合起來一拍。','5 5 5:0.5 5:0.5 5|3:0.5 3:0.5 3 3:2|5:0.5 5:0.5 5:0.5 5:0.5 3 3|1:4'],
  [2,'休息也要數','0 是休息，不吹，心裡照樣數。',"5 0 5 0|1' 1' 1' 0|5:2 0:2|1':4"],
  [2,'短、短、長','兩個短的合起來一拍，長的要吹滿一拍。',"5:0.5 5:0.5 6 5:0.5 5:0.5 6|7 7 1':2|1':0.5 7:0.5 6 1':0.5 7:0.5 6|5:4"],
  [3,'三拍的長音','數到 3 再換下一個音。',"1':3 5|2':3 5|1' 2' 3':2|1':4"],
  [3,'四個短音一拍','下面有兩條線的，四個音吹在一拍裡。',"5:0.25 6:0.25 7:0.25 1':0.25 2' 2':2|1':0.25 7:0.25 6:0.25 5:0.25 5 5:2|5:0.25 6:0.25 7:0.25 1':0.25 2' 3':2|1':4"],
  [4,'休半拍再吹','先休息半拍，後半拍才吹。','0:0.5 5:0.5 5 0:0.5 5:0.5 5|#4:2 5:2|0:0.5 6:0.5 b7 0:0.5 6:0.5 b7|6:4'],
  [4,'一拍半接半拍','數字旁邊的點，讓一拍變成一拍半。','5:1.5 #4:0.5 5:2|6:1.5 b7:0.5 6:2|5:1.5 6:0.5 b7 6|5:4']].forEach((x,i)=>{
  const id='xr'+x[0]+'ab'[i%2];S[id]={id,title:'打拍子：'+x[1],ts:[4,4],tempo:60,bars:q(x[3]),drill:'read',stage:0,presets:[['全部',1,4]]};READ.push({id,site:x[0],t:x[1],d:x[2]});});
[['xr3c',3,'附點：一拍半接半拍','數字旁邊的點，多吹半拍，後面那個音等一下才吹。',"1':1.5 7:0.5 1':2|2':1.5 1':0.5 2':2|1':1.5 2':0.5 3' 2'|1':4"],
  ['xr4c',4,'切分：短、長、短','長的音從後半拍開始，吹滿一拍再換。','5:0.5 6 5:0.5 #4:2|6:0.5 b7 6:0.5 5:2|5:0.5 6 b7:0.5 6 5|5:4']].forEach(x=>{
  S[x[0]]={id:x[0],title:'打拍子：'+x[2],ts:[4,4],tempo:60,bars:q(x[4]),drill:'read',stage:0,les:'rhythm',first:1,presets:[['全部',1,4]]};READ.push({id:x[0],site:x[1],t:x[2],d:x[3]});});
/* 三連音、小調（1/1）：看簡譜吹。T(5 6 7)＝一拍平均三個音；trip＝三連音 [第幾小節,從第幾個音]，畫面在上面寫 3。head＝頁面標題 */
const t3=s=>q(s.replace(/T\(([^)]*)\)/g,(m,a)=>a.split(' ').map(x=>x+':'+1/3).join(' ')));
[['xr4d','三連音','同一個音，一拍三下','一拍平均分成三下，三下一樣長。',"5 T(5 5 5) 5 T(5 5 5)|6 T(6 6 6) 6 T(6 6 6)|T(5 5 5) T(6 6 6) T(7 7 7) 1'|5:4",'trip','三個音，吹在一個 V 裡。',1,1/3],
  ['xr4e','三連音','換音，一拍三下','三個音換手指，也要一樣長。',"T(5 6 7) 1' T(1' 7 6) 5|T(6 7 1') 2' T(2' 1' 7) 6|T(5 6 7) T(6 7 1') T(7 1' 2') 1'|5:4",'trip','不要前兩個快、最後一個長。',1,1/3],
  ['xr4f','小調','從 6 開始的五個音','一樣的數字，從 6 開始、停在 6，聽起來就比較憂傷。',"6 7 1' 2'|3' 2' 1' 7|6 1' 3' 1'|6:4",'minor','最後停在 6，就是小調的感覺。',4,4],
  ['xr4g','小調','從 2 走到高音 2','用上 ♭7，從 2 開始也能吹出小調。',"2 3 4 5|6 b7 1' 2'|2' 1' b7 6|5 4 3:2|2:4",'minor','先找 ♭7，手指準備好。',2,1]].forEach(x=>{
  const B=t3(x[4]),trip=[];B.forEach((b,i)=>{let k=0;b.split(' ').forEach((t,j)=>{if(t.endsWith(':'+1/3)){if(k++%3===0)trip.push([i+1,j+1]);}else k=0;});});
  S[x[0]]=Object.assign({id:x[0],title:x[1]+'：'+x[2],ts:[4,4],tempo:60,bars:B,drill:'read',stage:0,les:x[5],presets:[['全部',1,B.length]],rhy:{bar:x[7],from:0,to:0,dur:x[8],say:x[6]}},trip.length?{trip}:{});
  READ.push({id:x[0],site:4,t:x[2],d:x[3],head:x[1]});});
READ.forEach(x=>{S[x.id].why=x.d;});
/* 這一站的視譜題：拍子、五線譜輪流 */
const readList=st=>{const a=READ.filter(x=>x.site===site(st)),r=a.filter(x=>x.id[1]==='r').sort((x,y)=>(S[y.id].first|0)-(S[x.id].first|0)),w=a.filter(x=>x.id[1]==='w'),o=[];for(let i=0;i<Math.max(r.length,w.length);i++)[r[i],w[i]].forEach(x=>{if(x)o.push(x.id);});return o;};
function skipRead(){const o=load();if(base(o)==='read'&&!o.n.read&&!noteDay(o)){o.b=(o.b|0)+1;save(o);}}   /* 「今天先不看譜」：換成下一種基本訓練，過幾天再輪到 */

/* 初心者的「指法熟悉」：一次認兩三個音，慢慢吹 */
[['認 1、2、3','1:2 2:2|3:4|3:2 2:2|1:4'],['加上 4、5','3:2 4:2|5:4|5:2 4:2|3:4'],['加上 6、7、高音 1',"5:2 6:2|7:2 1':2|1':2 7:2|6:2 5:2"]].forEach((x,i)=>{const id='xf'+(i+1);S[id]={id,title:'指法：'+x[0],ts:[4,4],tempo:60,bars:q(x[1]),drill:'read',stage:0,presets:[['全部',1,4]]};});

/* ===== 學習地圖的三個階段（12/25 使用者定：初心者、進階的項目；中階和標「補」的是 Claude 補的）=====
   sites＝這一階段包含第幾站（ROAD 的順序）。lessons：每一課 name 名稱、plain 一句白話、can 練好了會怎樣、items 題目（函式，回傳歌曲代號）。
   by＝手機怎麼幫忙：note 每個音都聽得出對不對；self 聽不出來，跟著示範、自己勾選；coach 陪練，只說聽到什麼。
   soon＝還沒做，畫面標「準備中」、不能點。 */
const drillOf=(k,...st)=>()=>LIST.filter(s=>!s.les&&s.drill===k&&st.includes(s.stage)).map(s=>s.id);
const PHASES=[
  {key:'new',name:'初心者',goal:'吹得穩、看得懂，吹完第一首歌',sites:[1,2],lessons:[
    {key:'scale',name:'運指',plain:'認得每個音怎麼按，再練 1232 這樣的一小組',can:'換音時手指不打結',by:'note',items:()=>['xf1','xf2','xf3'].concat(drillOf('scale',1,2)())},
    {key:'air',name:'運氣',plain:'長音吹穩不抖，再用舌尖把每個音點清楚',can:'音吹得穩，一顆一顆分得開',by:'note',items:()=>drillOf('long',1,2)().concat(drillOf('tongue',1,2)())},
    {key:'read',name:'視譜',plain:'看懂拍子節奏，也看懂五線譜',can:'沒聽過的歌，也能看著譜吹',by:'note',items:()=>READ.filter(x=>x.site<=2).map(x=>x.id)}]},
  {key:'mid',name:'中階',goal:'高音、升降音都順，歌吹得有起伏',sites:[3,4],lessons:[
    {key:'high',name:'高音',plain:'高音 1 到高音 3，氣要多一點',can:'高音不會偏低，也不會糊在一起',by:'note',items:()=>['long','tongue','scale'].flatMap(k=>drillOf(k,4)())},
    {key:'sharp',name:'升降音',plain:'♯ 高半個音，♭ 低半個音',can:'能吹的歌變多',by:'note',items:()=>['long','tongue','scale'].flatMap(k=>drillOf(k,3)())},
    {key:'slur',name:'連音',plain:'一口氣吹好幾個音，中間不吐舌',can:'旋律聽起來像在唱歌',by:'note',items:()=>['xu1','xu2']},
    {key:'phrase',name:'換氣與樂句',plain:'一句吹完再換氣',can:'知道在哪裡吸氣，不會吹到一半沒氣',by:'note',items:()=>['xp1','xp2']},
    {key:'rhythm',name:'附點與切分',plain:'長短不一樣的節奏',can:'一拍半、後半拍都數得出來',by:'note',items:()=>['xr3c','xr4b','xr4a','xr4c']},
    {key:'read2',name:'高音和升降音的五線譜',plain:'譜上比較高的音，還有 ♯、♭',can:'看譜的範圍更大',by:'note',items:()=>READ.filter(x=>x.site>2&&x.id[1]==='w').map(x=>x.id)},
    {key:'trip',name:'三連音',plain:'一拍平均吹三下',can:'三個音一樣長，不會前快後慢',by:'note',items:()=>['xr4d','xr4e']},
    {key:'three',name:'三種吹法',plain:'同一句，連著吹、吹滿、吹短',can:'同一首歌，能吹出不同的感覺',by:'note',items:()=>['xa1','xa2']},
    {key:'dyn',name:'輕重與音準',plain:'大聲、小聲的時候，音不跑掉',can:'歌聽起來有起伏',by:'note',items:()=>['xd1','xd2']},
    {key:'minor',name:'小調音階',plain:'聽起來比較憂傷的音階',can:'遇到憂傷的老歌，手指不陌生',by:'note',items:()=>['xr4f','xr4g']}]},
  {key:'adv',name:'進階',goal:'讓歌有表情，吹出自己的味道',sites:[],lessons:[
    {key:'vib',name:'腹振音',plain:'用肚子推氣，長音像波浪一樣起伏',can:'長音聽起來有感情',by:'coach',coach:'vib'},
    {key:'dbl',name:'雙吐',plain:'T K T K 輪流，舌頭更快',can:'很快的同音也吹得清楚',by:'coach',coach:'dbl'},
    {key:'tri',name:'三吐',plain:'T T K，一拍三下',can:'三連音吹得輕鬆',by:'coach',coach:'tri'},
    {key:'grace',name:'倚音',plain:'主要的音前面，很快帶一個小音',soon:1},{key:'trill',name:'顫音',plain:'兩個相鄰的音很快輪流',soon:1},
    {key:'slide',name:'滑音',plain:'手指慢慢放開，音滑上去',soon:1},{key:'tap',name:'打音',plain:'手指很快點一下洞，把音分開',soon:1},
    {key:'apply',name:'用在一首歌裡',plain:'選一兩個地方加裝飾，不用全加',soon:1},{key:'minor2',name:'和聲、旋律小調',plain:'小調音階的另外兩種樣子',soon:1}]}];
/* 雙吐、三吐進入中階才開放（12/25 使用者定雙吐；三吐比雙吐難，跟著一起）：走完初心者兩站，或測程度測到第 3 站以上。其他課都不鎖 */
function coachOpen(k){return k==='vib'||[1,2].every(st=>prog(st).done)||(load().lv||[]).some(a=>a.site>=3);}
const LOCK='走完初心者，或用「測測我的程度」測到中階，就會打開。';
/* 給畫面照著畫：phases() → 每個階段 {n,key,name,goal,here 現在在這裡,sites:[站的資料],lessons,done,total}。
   課：{key,name,plain,can,by,soon,locked 還沒開放,lock 怎麼打開,checks,coach,items:[{id,title,url,done}],n 吹過幾題,need 幾題,done} */
function phases(){const o=load(),T=o.tk||{},co=o.co||{},me=site(o.st||1);
  return PHASES.map((P,i)=>{const L=P.lessons.map(l=>{const ids=l.items?l.items():[],items=ids.map(id=>({id,title:S[id].title,url:'song-practice.html?song='+id+'&free=1&day='+(S[id].drill==='song'?'song':S[id].drill),done:!!T[id]}));
      const days=l.coach?Math.min(3,((co[l.coach]||{}).days||[]).length):0,n=l.coach?days:l.checks?(T['ck:'+l.key]?1:0):items.filter(x=>x.done).length,need=l.coach?3:l.checks?1:items.length;
      return {key:l.key,name:l.name,plain:l.plain,can:l.can||'',by:l.by||'',soon:!!l.soon,locked:!!l.coach&&!coachOpen(l.coach),lock:l.coach&&!coachOpen(l.coach)?LOCK:'',checks:l.checks||null,coach:l.coach||'',items,n,need,unit:l.coach?'天':l.checks?'':'題',done:!l.soon&&n>=need};});
    const open=L.filter(l=>!l.soon);return {n:i+1,key:P.key,name:P.name,goal:P.goal,here:o.ph?o.ph===P.key:P.sites.includes(me),sites:P.sites.map(k=>Object.assign({site:k,here:k===me,done:prog(ROAD[k-1].st).done,goals:goals(ROAD[k-1].st)},ROAD[k-1])),lessons:L,done:open.filter(l=>l.done).length,total:open.length};});}
/* 自己勾選的課（姿勢與呼吸）：全部勾完時呼叫 */
function check(key){const o=load();o.tk=o.tk||{};o.tk['ck:'+key]=o.d;save(o);}
/* 進階陪練要不要排進每日練習：true＝基本訓練多輪到腹振音、雙吐、三吐；歌和小知識照舊 */
function setAdvanced(on){const o=load();o.ph=on?'adv':'';if(!on)o.b=0;o.n={};save(o);}
const COACH={vib:'腹振音',dbl:'雙吐',tri:'三吐'},CWHY={vib:'氣用力、放輕輪流，讓聲音有波浪',dbl:'T 和 K 輪流點，之後才吹得快',tri:'T T K 三下一組，吹三連音用'},ADV=['scale','vib','long','dbl','tongue','tri'];   /* 進階：平常的基本功和陪練一天輪一次 */

/* 每日練習：一天三項（12/24 使用者定）＝基本訓練（運指 → 運舌 → 長音，一天輪一種）、歌曲吹奏、樂理小知識。
   存 olm_day_v1：st 目前階段、len 5／15 分鐘、d 日期、n 今天各項次數（tip＝看過小知識）、b 基本訓練輪到第幾天、sg 歌曲輪到第幾首、tp 小知識第幾個、p 各階段過關紀錄。
   換日時，前一天有吹基本訓練才輪下一種，有看小知識才換下一個，所以停幾天也不會跳過。
   畫面請用 daily()：固定回傳三項，done＝這一項完成。plan() 只有要吹的兩項。 */
/* ===== 精靈的小筆記：記住常錯的地方，換成當天的基本訓練（12/24 使用者定）=====
   observe(res)：每吹完一段（song-practice.html 的 coach()）把判分結果交進來。只記判分分得出來的五種，分不出是氣還是手指，所以說明都寫「可能是」：
     hi:音／lo:音  這個音常偏高／偏低（整首一起偏，是陶笛或麥克風的關係，不記）
     mv:甲>乙      前一個音對，換到這個音卻吹錯或慢了（沒聽到的不算）
     sh            長音提早停
     ea            比拍子早吹（先扣掉整段的平均快慢；整段都慢可能是藍牙耳機延遲，不記）
   手機收音對大人來說很容易出錯（12/24 使用者：不要讓他反覆練一樣的太多次，容易放棄），所以寧可少記：
     · 沒聽到或聽成別的音超過三成，當成收音不穩，那次整個不記。
     · 同樣的錯要在 HIT 個不同的日子出現才收；中間有一天吹對就往回扣。
     · 收進來後隔天練，一天只吹一次，每次換一種排法；吹對後隔 3 天再考，WIN 次都吹對就劃掉。
     · STOP 次沒過就先放下，REST 天後才再出現。
   小筆記不連兩天出現，運指、運舌、長音才輪得到。存 olm_day_v1：nb 每種錯 {h 出現幾天,ld 上次記的日子,on,ok,due,f 沒過幾次,v 出過幾題,c 前後音}、nt 今天的題目、nd 上次練小筆記是第幾天、nw 已克服的。 */
const HIT=3,WIN=2,GAPS=[3],MAXNOTE=10,STOP=3,REST=14;
const tok=n=>(n.acc>0?'#':n.acc<0?'b':'')+n.deg+(n.oct>0?"'".repeat(n.oct):','.repeat(-n.oct));
function noteText(k){
  const [a,b]=k.split(':');
  if(a==='hi')return {t:say(b)+' 常偏高',how:'可能是氣太重，放輕一點吹。',title:'專練 '+say(b)};
  if(a==='lo')return {t:say(b)+' 常偏低',how:'可能是氣不夠，多送一點。',title:'專練 '+say(b)};
  if(a==='mv'){const [x,y]=b.split('>');return {t:say(x)+' 換到 '+say(y)+' 不太順',how:'可能是手指慢了一點，先慢慢換。',title:say(x)+' 換到 '+say(y)};}
  if(a==='sh')return {t:'長音常提早停',how:'可能是氣不夠長，先吸飽再吹。',title:'長音吹滿'};
  return {t:'常比拍子早吹',how:'可能是有點急，心裡先數拍子。',title:'跟著拍子吹'};
}
/* 看一次練習的結果 → hit：這次犯的錯 {鍵:前後音}；seen：這次有機會犯、所以能判斷有沒有改善的鍵 */
function analyze(res){
  const med=a=>a.length?a.slice().sort((x,y)=>x-y)[a.length>>1]:0,T=r=>tok(r.e.notes[0]),hit={},seen=new Set();
  const others=t=>med(res.filter(r=>!r.miss&&r.pitch!=='wrong'&&T(r)!==t).map(r=>r.cents)),off=med(res.filter(r=>r.terr!==null).map(r=>r.terr)),by={},mv={};
  let lg=0,st=0,ea=0,on=0,sc=null,ec=null;
  res.forEach((r,i)=>{
    const p=res[i-1],x=res[i+1],t=T(r),c={m:t,p:p&&T(p)!==t?T(p):'',x:x&&T(x)!==t?T(x):''};
    if(!r.miss&&r.pitch!=='wrong'){const b=by[t]=by[t]||{n:0,hi:0,lo:0,c};b.n++;if(Math.abs(r.cents-others(t))>=25){if(r.pitch==='high')b.hi++;if(r.pitch==='low')b.lo++;}}
    if(c.p&&p.pitch==='ok'&&!r.miss){   /* 沒聽到的音不算錯，可能只是手機沒收到 */
      const k='mv:'+c.p+'>'+t,b=mv[k]=mv[k]||{n:0,bad:0,c};b.n++;if(r.pitch==='wrong'||r.timing==='late'&&r.terr-off>.25)b.bad++;}
    if(r.e.dur>=1.5&&!r.miss&&r.terr!==null){lg++;if(r.short){st++;sc=sc||c;}}
    if(r.terr!==null){on++;if(r.timing==='early'&&r.terr-off<-.2){ea++;ec=ec||c;}}
  });
  Object.keys(by).forEach(t=>{const b=by[t];['hi','lo'].forEach(z=>{seen.add(z+':'+t);if(b[z]*2>=b.n&&b[z])hit[z+':'+t]=b.c;});});
  Object.keys(mv).forEach(k=>{const b=mv[k];seen.add(k);if(b.bad*2>=b.n&&b.bad)hit[k]=b.c;});
  if(lg){seen.add('sh');if(st*2>=lg)hit.sh=sc;}
  if(on>=4){seen.add('ea');if(ea>=2&&ea*5>=on)hit.ea=ec;}
  return {hit,seen};
}
let passed=null;   /* 剛吹完的小筆記有沒有吹對，record('note') 會用到 */
let last='';   /* 剛吹完哪一題 */
/* 吹完一首歌：算進有這首歌的站（簡單版、普通版算同一首）。從歌單自己選的也算 */
function credit(o,id){const k=String(id).replace(/_e$/,'');STAGES.forEach((s,i)=>{if(s.songs.concat(s.more).some(x=>x.replace(/_e$/,'')===k)){const p=o.p[i+1]=o.p[i+1]||{};p.sg=p.sg||[];if(!p.sg.includes(k))p.sg.push(k);}});}
function observe(res,song){
  last=song;const dr=(S[song]||{}).drill;if(dr==='sight'){hearSight(res,song);return;}if(dr==='read')return;
  if(res.filter(r=>!r.miss).length*2>=res.length&&STAGES.some(s=>s.songs.concat(s.more).includes(song))){const o=load();credit(o,song);save(o);}
  if((S[song]||{}).drill==='test'){hearTest(res,song);return;}   /* 測程度不記進小筆記 */
  if(res.filter(r=>r.miss||r.pitch==='wrong').length>res.length*.3){if(song==='xnote')passed=null;return;}   /* 收音不穩：不記 */
  const {hit,seen}=analyze(res),o=load(),nb=o.nb=o.nb||{},t=dn();
  if(song==='xnote'){const k=o.nt&&o.nt.k;passed=!!k&&seen.has(k)&&!hit[k];return;}
  Object.keys(hit).forEach(k=>{const e=nb[k]=nb[k]||{h:0};if(e.ld===t)return;e.ld=t;e.c=hit[k];
    if(e.on){if(e.ok&&e.due>t){e.ok=0;e.due=t+1;}return;}
    e.h++;if(e.h>=HIT&&Object.values(nb).filter(x=>x.on).length<MAXNOTE){e.on=1;e.ok=e.f=e.v=0;e.due=t+1;}});
  seen.forEach(k=>{const e=nb[k];if(e&&!e.on&&!hit[k]&&e.ld!==t){e.ld=t;if(--e.h<=0)delete nb[k];}});
  save(o);
}
/* 到期的先練；放下過的（rest）到期後照常出現 */
function dueNote(o){const t=dn(),nb=o.nb||{};if(o.nd===t-1)return null;
  return Object.keys(nb).filter(k=>nb[k].on&&nb[k].due<=t).sort((a,b)=>nb[a].due-nb[b].due||(a<b?-1:1))[0]||null;}
/* 出題：4 小節，用出錯那個地方的前後音；三種排法輪流 */
function makeNote(k,e,d){
  const c=e.c,m=c.m,p=c.p||c.x||m,x=c.x||c.p||m,z=k.slice(0,2),w=noteText(k);
  const V={
    mv:[[`${p}:2 ${m}:2`,`${p}:2 ${m}:2`,`${p}:1 ${m}:1 ${p}:1 ${m}:1`,`${p}:1 ${m}:3`],[`${p}:1 ${m}:1 ${p}:1 ${m}:1`,`${p}:2 ${m}:2`,`${m}:1 ${p}:1 ${m}:2`,`${p}:1 ${m}:3`],[`${p}:1 ${p}:1 ${m}:2`,`${m}:2 ${p}:2`,`${p}:1 ${m}:3`,`${m}:4`]],
    sh:[[`${m}:3 0:1`,`${p}:3 0:1`,`${x}:1 ${m}:3`,`${m}:4`],[`${p}:2 0:2`,`${m}:3 0:1`,`${x}:3 0:1`,`${m}:4`],[`${m}:2 ${x}:2`,`${m}:3 0:1`,`${p}:1 ${m}:3`,`${p}:4`]],
    ea:[[`${m}:1 ${m}:1 ${p}:1 ${p}:1`,`${m}:2 ${p}:2`,`${m}:1 ${x}:1 ${m}:1 ${p}:1`,`${m}:4`],[`${p}:2 ${m}:2`,`${p}:1 ${m}:1 ${p}:1 ${m}:1`,`${x}:2 ${m}:2`,`${m}:4`],[`${m}:1 ${p}:1 ${m}:2`,`${m}:1 ${x}:1 ${m}:2`,`${p}:1 ${m}:1 ${x}:1 ${m}:1`,`${m}:4`]],
    hi:[[`${m}:4`,`${p}:1 ${m}:3`,`${x}:1 ${m}:3`,`${p}:1 ${m}:1 ${x}:1 ${m}:1`],[`${p}:2 ${m}:2`,`${m}:1 ${x}:1 ${m}:2`,`${p}:1 ${m}:3`,`${m}:4`],[`${m}:2 ${p}:2`,`${m}:2 ${x}:2`,`${p}:1 ${m}:1 ${x}:1 ${m}:1`,`${m}:4`]]};
  V.lo=V.hi;const b=V[z][(e.v|0)%3];
  return {d,k,t:w.t,how:w.how,song:{id:'xnote',title:w.title,ts:[4,4],tempo:60,bars:b,drill:'note',stage:0,presets:[['全部',1,4]]}};
}
/* 小筆記一天只吹一次，吹完就結算。收音不穩（passed 是 null）不算過也不算沒過，隔兩天再來 */
function settle(o){
  if(!noteDay(o))return;
  const ps=passed,e=(o.nb||{})[o.nt.k],t=dn();passed=null;o.nd=t;
  if(!e||o.n.note!==1)return;
  e.v=(e.v|0)+1;e.ld=t;e.rest=0;o.nt.s=1;
  if(ps===null){e.due=t+2;return;}
  if(ps){e.f=0;e.ok=(e.ok|0)+1;if(e.ok>=WIN){delete o.nb[o.nt.k];o.nw=[{t:o.nt.t,d:o.d}].concat(o.nw||[]).slice(0,20);}else e.due=t+GAPS[e.ok-1];return;}
  e.ok=0;e.f=(e.f|0)+1;if(e.f>=STOP){e.f=0;e.due=t+REST;e.rest=1;}else{e.due=t+1;}
}
/* 給畫面看：on＝正在練的（ok／need＝連續吹對幾次、days＝還有幾天再考、rest＝先放下休息中）、won＝已經克服的 */
function notes(){const o=load(),t=dn();return {on:Object.keys(o.nb||{}).filter(k=>o.nb[k].on).map(k=>{const e=o.nb[k],w=noteText(k);return {key:k,t:w.t,d:w.how,ok:e.ok|0,need:WIN,days:Math.max(0,e.due-t),rest:!!e.rest&&e.due>t};}).sort((a,b)=>a.days-b.days),won:o.nw||[]};}
function dropNote(k){const o=load();if(o.nb)delete o.nb[k];if(o.nt&&o.nt.k===k)o.nt.d='';save(o);}

const BASE=['scale','long','read','scale','tongue','read'],KEY='olm_day_v1',LEN={5:{base:1,song:1},15:{base:2,song:3}},NEED=3,GUIDE=1,READN=2,SONGN=3;   /* 過站：運指 NEED 關、運氣＝長音和吐音各 GUIDE 天、視譜 READN 天、歌 SONGN 首。輪替一圈 6 天，第 7 天吹完第三組運指 */
const dn=()=>{const d=new Date();return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5;};   /* 第幾天（整數），算隔幾天用 */
const today=()=>{const d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();};
const ring=o=>o.ph!=='adv'?BASE:(o.lv||[]).some(a=>a.site>=3)||(o.p&&[1,2].every(st=>stDone(o.p[st])))?ADV:ADV.filter(k=>k!=='dbl'&&k!=='tri');
const base=o=>ring(o)[(o.b|0)%ring(o).length];
function load(){
  const o=g.OLMSave.read(KEY);let roll=false;o.st=o.st>=1&&o.st<=STAGES.length?o.st|0:0;o.len=LEN[o.len]?+o.len:5;
  if(o.d!==today()||!o.n){const n=o.n||{},was=o.d;roll=true;if(n[base(o)])o.b=(o.b|0)+1;if(n.tip)o.tp=(o.tp|0)+1;o.sg=(o.sg|0)+(n.song|0);o.d=today();o.n={};
    if(o.nt&&o.nt.d===was&&n.note&&!o.nt.s){const e=(o.nb||{})[o.nt.k];o.nd=dn()-1;if(e)e.due=dn()+2;}   /* 收音不順、按「換下一個」跳過的小筆記：不算過也不算沒過，隔天先練別的 */
    const k=dueNote(o);if(k)o.nt=makeNote(k,o.nb[k],o.d);}
  if(o.nt)S.xnote=o.nt.song;
  o.p=o.p&&typeof o.p==='object'?o.p:{};
  if(!(o.pv>=2)){o.pv=2;roll=true;Object.values(o.p).forEach(p=>{if(p.t)return;if((p.long|0)>=2&&(p.tongue|0)>=2&&(p.ok||(p.scale|0)>=2))p.t=o.d;else if(p.scale)p.L=Object.assign({},p.L,{1:o.d,2:o.d});});}   /* 12/25 過站條件加厚：以前過的站照算過 */
  if(o.pv===2){o.pv=3;roll=true;
    Object.values(o.p).forEach(p=>{if(!p.t&&(p.long|0)>=3&&(p.tongue|0)>=3&&Object.keys(p.L||{}).length>=5&&(p.sg||[]).length>=3)p.t=o.d;});   /* 照舊規則過的站，不因為多了視譜退回 */
    const rd=new Set(Object.keys(o.tk||{}).filter(k=>/^xw/.test(k)).map(k=>o.tk[k])).size;if(rd&&o.st){const p=o.p[o.st]=o.p[o.st]||{};p.read=Math.max(p.read|0,Math.min(READN,rd));}   /* 以前看過的五線譜算進現在這一站 */
    const M={2:[1,4,2,3,5],3:[4,1,5,2,3],4:[1,2,4,5,3]},T=o.tk||{},nt={};   /* 12/26 減量時把最常用的三組排到前面：舊第 k 組 → 新第 M[k-1] 組，紀錄跟著搬 */
    Object.keys(M).forEach(s=>{const p=o.p[s],id5=k=>'xs'+s+'abcde'[k-1];
      if(p&&p.L){const L={};Object.keys(p.L).forEach(k=>{L[M[s][k-1]||k]=p.L[k];});p.L=L;}
      M[s].forEach((to,i)=>{const id=id5(i+1);if(T[id])nt[id5(to)]=T[id];delete T[id];if(o.n&&o.n.lv===id&&!o.n._m){o.n.lv=id5(to);o.n._m=1;}});});
    Object.assign(T,nt);if(o.n)delete o.n._m;}
  if(roll&&o.st&&g.OLMSave.player&&g.OLMSave.player())save(o);   /* 換日就存：別的檔只改 d、n 時，輪替和小筆記才不會不見 */
  return o;}
const noteDay=o=>!!(o.nt&&o.nt.d===o.d);   /* 今天的基本訓練換成小筆記 */
function save(o){g.OLMSave.patch(KEY,d=>{Object.assign(d,o);});}
function setStage(n){const o=load();o.st=n;o.n={};o.b=o.tp=o.sg=0;save(o);}
function setLen(n){const o=load();o.len=n;save(o);}
/* 今天吹哪一題：基本訓練每輪完三種換另一題，同一天多吹時換另一題；歌曲吹完一次就換下一首 */
/* 運氣要練長音還是吐音：先補還沒練過的 */
const airNow=p=>(p.long|0)<GUIDE?'long':'tongue';
function pick(kind,back){   /* back＝1：剛吹完的那一題 */
  const o=load(),st=o.st||1;
  if(kind==='song'){const G=STAGES[st-1],a=prog(st).done?G.more:G.songs;return a[((o.sg|0)+Math.max(0,(o.n.song|0)-(back|0)))%a.length];}
  if(kind==='air')kind=airNow(o.p[st]||{});
  const a=kind==='read'?readList(st):LIST.filter(s=>s.drill===kind&&s.stage===st).sort((x,y)=>(y.first|0)-(x.first|0)).map(s=>s.id);
  if(kind==='scale'){if(back&&a.includes(o.n.lv))return o.n.lv;const p=o.p[st]||{},L=p.L||{},k=a.findIndex((x,i)=>!L[i+1]);return a[k>=0?k:(p.r|0)%a.length];}   /* 先吹還沒吹過的關，五關都吹過就從頭輪 */
  const R=ring(o),z=R.length,k=(o.b|0)%z,had=((o.b|0)/z|0)*R.filter(x=>x===kind).length+R.slice(0,k).filter(x=>x===kind).length;   /* 這一種以前輪到過幾次 */
  return a[(Math.max(0,(o.n[kind]|0)-(back|0))+had)%a.length];}
/* 五關清單給畫面：done＝吹過、now＝接下來吹的那一關、extra＝想多練再練，不擋過站、today＝今天的基本訓練就是運指、url＝直接去吹（隨時可以點任一關） */
function levels(st){const o=load();st=st||o.st||1;const L=(o.p[st]||{}).L||{},all=prog(st).passed,nx=st===(o.st||1)?pick('scale'):'';
  return LIST.filter(s=>s.drill==='scale'&&s.stage===st).map((s,i)=>({n:i+1,name:'第 '+(i+1)+' 關',extra:i>=NEED,t:nice(s.pat),full:s.bars[0]&&[1,2,3].map(()=>nice(s.pat)).join(' ')+' '+nice(s.pat.match(/[#b]?\d'*/)[0]),id:s.id,done:!!L[i+1]||all,now:s.id===nx,today:s.id===nx&&!noteDay(o)&&base(o)==='scale'&&!(o.n.scale>=needOf('scale',o)),url:'song-practice.html?song='+s.id+'&free=1&day=scale'}));}
const needOf=(k,o)=>k==='scale'?1:LEN[o.len].base;   /* 運指一天只練一組（12/25 使用者定） */
function plan(){const o=load(),k=base(o),L=LEN[o.len];return [noteDay(o)?{kind:'note',name:'基本訓練・精靈的小筆記',id:'xnote',n:o.n.note|0,need:1}:COACH[k]?{kind:'coach',name:'基本訓練・'+COACH[k],id:k,n:o.n[k]|0,need:1,coach:k}:{kind:k,name:'基本訓練・'+KIND[k],id:pick(k),n:o.n[k]|0,need:needOf(k,o)},{kind:'song',name:KIND.song,id:pick('song'),n:o.n.song|0,need:L.song}];}
function next(){return plan().find(x=>x.n<x.need)||null;}
function tip(){const o=load(),a=TIPS[o.st||1];return Object.assign({done:!!o.n.tip},a[(o.tp|0)%a.length]);}
function readTip(){const o=load();o.n.tip=1;save(o);}
/* 答小知識：i＝選第幾個。right 答對、again 可以再聽一次再選、ok 正確的是第幾個 */
function answerTip(i){const t=tip(),o=load(),right=i===t.ok,again=!right&&!o.n.tq;if(again)o.n.tq=1;else o.n.tip=1;save(o);return {right,again,ok:t.ok};}
const T0=(x,b)=>x.S+b*x.beat+(x.outLat||0);
/* 連音：看弧線裡換音的地方，音量有沒有掉下去（x.amps＝[{t,rms}]）。合成音實測：清楚的吐音掉到六成以下，連著吹的多半在八成左右。
   很輕的吐音聽不出來，所以只說「聽起來」；介於中間就不說 */
function slurSay(sg,x){
  const A=x.amps||[],md=a=>a.sort((p,q)=>p-q)[a.length>>1],v=[];
  sg.slur.forEach(([b,p,q])=>{const n=x.EV.filter(e=>e.bar===b);let k=0;const at=sg.bars[b-1].split(' ').map(t=>{const z=k;k+=g.OLM_SONGS.parseTok(t).dur;return z;});
    for(let i=p;i<q;i++){const bt=(b-x.EV[0].bar)*4+at[i],e=n.find(z=>Math.abs(z.beat-bt)<.01);if(!e)continue;
      const c=T0(x,bt),w=Math.min(.25,.35*e.dur*x.beat),F=x.frames.find(f=>f.t>c-.4*x.beat&&f.t<c+w&&f.m!=null&&Math.abs(f.m-e.midi)<=.6),t=F?F.t:null;if(t===null)continue;   /* 以真正換過去的時間為準 */
      const near=A.filter(f=>Math.abs(f.t-t)<=w).map(f=>f.rms),all=A.filter(f=>Math.abs(f.t-t)<=w*2).map(f=>f.rms);if(near.length>5)v.push(Math.min(...near)/md(all));}});
  if(v.length<4)return '';const cut=v.filter(z=>z<.62).length;
  return cut*2>=v.length?'弧線裡還聽得到斷開，氣不要停，只動手指。':cut*5<=v.length?'弧線裡聽起來都連在一起了！':'';}
/* 換氣：聽不出有沒有吸氣，只看一句中間有沒有停下來（0.25 秒以上沒聲音） */
function phraseSay(sg,x){
  let ok=0,bad=0;const b0=x.EV[0].bar;
  sg.ph.forEach(([p,q])=>{const E=x.EV.filter(e=>e.bar>=p&&e.bar<=q);if(!E.length)return;const l=E[E.length-1],s=T0(x,(p-b0)*4),z=T0(x,l.beat+l.dur*.5),F=x.frames.filter(f=>f.m!=null&&f.t>=s-.2&&f.t<=z).map(f=>f.t);
    if(F.length<(z-s)*12)return;let gap=0;for(let i=1;i<F.length;i++)gap=Math.max(gap,F[i]-F[i-1]);gap>=.25?bad++:ok++;});
  if(ok+bad<2)return '';return bad?'有 '+bad+' 句中間停了一下，撐到句尾再換氣。':'每一句中間都沒有停，一口氣吹完了！';}
const mdn=a=>a.length?a.slice().sort((p,q)=>p-q)[a.length>>1]:null;
/* 第 b 小節第 k 個音（從 1 數）對應的判分音 */
function evAt(sg,x,b,k){const a=sg.bars[b-1].split(' ').slice(0,k-1).reduce((z,t)=>z+g.OLM_SONGS.parseTok(t).dur,0),bt=(b-x.EV[0].bar)*4+a;return x.EV.find(e=>Math.abs(e.beat-bt)<.01);}
/* 三連音：看三個音換過去的時間平不平均。同一個音連吹的看不出來，不算（前一個音相同也不算） */
function tripSay(sg,x){
  let ev=0,fast=0,n=0;
  sg.trip.forEach(([b,k])=>{const E=[0,1,2].map(i=>evAt(sg,x,b,k+i));if(E.some(e=>!e)||E[0].prevSame||E[0].midi===E[1].midi||E[1].midi===E[2].midi)return;
    const s=T0(x,E[0].beat),t=[];let from=s-.3*x.beat;for(const e of E){const f=x.frames.find(f=>f.t>=from&&f.t<s+1.2*x.beat&&f.m!=null&&Math.abs(f.m-e.midi)<=.6);if(!f)return;t.push(f.t);from=f.t;}
    const a=(t[1]-t[0])/x.beat,c=(t[2]-t[0])/x.beat;n++;if(c<.57)fast++;else if(Math.abs(a-1/3)<=.1&&Math.abs(c-2/3)<=.1)ev++;});
  if(n<3)return '';return fast*2>=n?'前兩個音太快了，三個要一樣長。':ev*3>=n*2?'三個音很平均！':'';}
/* 吹短：音量還在的時間，占一個音的幾成 */
function artSay(sg,x){
  const A=x.amps||[],part=(b,k)=>{const e=evAt(sg,x,b,k);if(!e)return null;const c=T0(x,e.beat),w=e.dur*x.beat,o=x.frames.find(f=>f.t>c-.3*x.beat&&f.t<c+.5*w&&f.m!=null&&Math.abs(f.m-e.midi)<=.6);if(!o)return null;
      const s=o.t,F=A.filter(f=>f.t>=s&&f.t<s+w*.95).map(f=>f.rms);if(F.length<8)return null;const pk=mdn(F.slice().sort((p,q)=>q-p).slice(0,Math.ceil(F.length/3)));return F.filter(v=>v>pk*.35).length/F.length;};
  const get=c=>sg.art.filter(a=>a[3]===c).flatMap(([b,p,q])=>{const o=[];for(let k=p;k<=q;k++)o.push(part(b,k));return o;}).filter(v=>v!==null),sh=get('s'),lg=get('t');
  if(sh.length<4)return '';const ok=sh.filter(v=>v<.72).length,no=sh.filter(v=>v>.85).length;
  if(no*3>=sh.length*2)return '短的音還可以更短，吹完留一點空白。';
  if(ok*3<sh.length*2)return '';return lg.length>3&&lg.filter(v=>v<.72).length*2>=lg.length?'短的音很清楚，長的那一句要吹滿。':'短的音聽得出來很短！';}
/* 輕重：陶笛吹大聲音會變高、吹小聲會變低，所以主要看音有沒有跑掉；大小聲只有很明顯才說（手機收音會把差距縮小） */
function dynSay(sg,x){
  const at=(c,w,p,q)=>[x.frames.filter(f=>f.m!=null&&f.t>=c+w*p&&f.t<c+w*q).map(f=>f.m),(x.amps||[]).filter(f=>f.t>=c+w*p&&f.t<c+w*q).map(f=>f.rms)].map(mdn);
  if(sg.dyn){let n=0,up=0,dn=0,ok=0;
    sg.dyn.forEach(([b,k,c])=>{const e=evAt(sg,x,b,k);if(!e)return;const s=T0(x,e.beat),w=e.dur*x.beat,p=at(s,w,.12,.32),q=at(s,w,.65,.85);if([p[0],q[0]].some(v=>v===null||Math.abs(v-e.midi)>1))return;n++;
      const z=(q[0]-p[0])*100,r=c==='<'?q[1]/p[1]:p[1]/q[1];if(c==='<'&&z>30)up++;else if(c==='>'&&z<-30)dn++;else if(r>=1.3)ok++;});
    if(n<3)return '';if(up+dn>=2)return dn>up?'變小聲的時候，音變低了，氣留多一點。':'變大聲的時候，音變高了，大一點點就好。';return ok>=3?'聽得出大小聲，音也沒有跑掉！':'';}
  let n=0,hi=0,ok=0;
  sg.acc.forEach(([b,k])=>{const L=[0,1,2,3].map(i=>{const e=evAt(sg,x,b,k+i);return e?at(T0(x,e.beat),e.dur*x.beat,.2,.7).concat(e.midi):null;});if(L.some(v=>!v||v[0]===null||Math.abs(v[0]-v[2])>1))return;n++;
    const m=mdn(L.slice(1).map(v=>v[0])),r=mdn(L.slice(1).map(v=>v[1]));if((L[0][0]-m)*100>35)hi++;else if(L[0][1]/r>=1.25)ok++;});
  if(n<2)return '';return hi*2>=n?'第一拍的音變高了，重一點點就好。':ok*3>=n*2?'第一拍聽得出比較重，音也沒有跑掉！':'';}
/* 吹完給一句回饋，只說量得到的（12/26 使用者：自學者卡在不知道吹多長、不知道怎麼控制氣）。沒把握就回傳空字串，畫面用原本那句。
   x＝{song 題目代號,frames:[{t,m}],amps:[{t,rms}],S 開始時間,beat 一拍幾秒,outLat,EV}，和 judge() 用的一樣。
   長音：比較前段和後段的音高，看尾巴有沒有掉下去或飄上去。視譜的拍子題：看一拍半以上的音有沒有吹滿 */
function feel(kind,x){
  const sg=S[x.song]||{};if(sg.art)return artSay(sg,x);if(sg.dyn||sg.acc)return dynSay(sg,x);if(sg.trip)return tripSay(sg,x);if(sg.slur)return slurSay(sg,x);if(sg.ph)return phraseSay(sg,x);
  if(kind!=='long'&&kind!=='read')return '';
  const mid=a=>a.length?a.slice().sort((p,q)=>p-q)[a.length>>1]:null,L=[];
  x.EV.forEach((e,i)=>{if(e.dur<(kind==='long'?3:1.5))return;
    const s=x.S+e.beat*x.beat+(x.outLat||0),len=e.dur*x.beat,on=x.frames.filter(f=>f.m!=null&&Math.abs(f.m-e.midi)<=1&&f.t>=s-.3*x.beat&&f.t<=s+len);
    const f=(p,q)=>on.filter(z=>z.t>=s+len*p&&z.t<s+len*q).map(z=>z.m),a=f(.2,.45);if(a.length<4)return;   /* 沒聽清楚的不算 */
    const end=on[on.length-1].t,b=on.filter(z=>z.t<=end-.15&&z.t>=end-.15-len*.15).map(z=>z.m);if(!b.length)return;   /* 最後 0.15 秒是收氣，音本來就會掉，不看 */
    L.push({d:(mid(b)-mid(a))*100,full:(end-s)/len>=.75});});
  if(L.length<2)return '';
  const cut=L.filter(z=>!z.full).length,dn=L.filter(z=>z.d<-25).length,up=L.filter(z=>z.d>25).length;
  if(cut*3>=L.length)return '有 '+cut+' 個音太早停，數完拍子再停。';
  if(kind==='read')return cut?'':'每個長的音都吹滿拍子了！';
  if(dn*3>=L.length&&dn>=up)return '有 '+dn+' 個長音，尾巴變低了，氣要撐到最後。';
  if(up*3>=L.length)return '有 '+up+' 個長音，尾巴變高了，氣放輕一點。';
  return dn+up+cut?'':'每個長音從頭到尾都很穩！';}
const RD=id=>{const x=READ.find(r=>r.id===id)||{};return {t:x.t||'',d:x.d||''};};
function daily(){const o=load(),[b,s]=plan(),t=tip(),I=x=>x.n>=x.need&&x.kind!=='note'?pick(x.kind,1):x.id,T=x=>x.coach?'陪練':S[I(x)].title;   /* 完成後，顯示今天吹過的那一題 */return [
  {key:'base',goal:b.kind==='long'||b.kind==='tongue'?'air':b.kind,name:'基本訓練',sub:b.kind==='note'?'你最近 '+load().nt.t+'，今天練這個':(b.coach?COACH[b.coach]+'：':b.kind==='scale'?'':KIND[b.kind]+'：')+(b.kind==='read'?RD(I(b)).t:T(b)),why:b.kind==='note'?load().nt.how:b.coach?CWHY[b.coach]:S[I(b)].why,coach:b.coach||'',read:b.kind==='read'?RD(I(b)):null,note:b.kind==='note'?{t:load().nt.t,d:load().nt.how}:null,kind:b.kind,id:b.id,n:b.n,need:b.need,done:b.n>=b.need},
  {key:'song',goal:'song',name:'歌曲吹奏',sub:T(s),why:S[I(s)].learn||'',kind:'song',id:s.id,n:s.n,need:s.need,done:s.n>=s.need},
  {key:'tip',goal:'',name:'樂理小知識',sub:t.t,why:'',tip:t,n:t.done?1:0,need:1,done:t.done}];}
const stDone=p=>!!p&&(!!p.t||(p.long|0)>=GUIDE&&(p.tongue|0)>=GUIDE&&Object.keys(p.L||{}).length>=NEED&&(p.read|0)>=READN&&(p.sg||[]).length>=SONGN);
function prog(st){const p=load().p[st]||{},v=p.t?{long:GUIDE,tongue:GUIDE,read:READN,scale:NEED,song:SONGN}:{long:Math.min(GUIDE,p.long|0),tongue:Math.min(GUIDE,p.tongue|0),read:Math.min(READN,p.read|0),scale:Math.min(NEED,Object.keys(p.L||{}).length),song:Math.min(SONGN,(p.sg||[]).length)};
  v.air=v.long+v.tongue;v.all=NEED+GUIDE*2+READN+SONGN;v.has=v.scale+v.air+v.read+v.song;v.passed=!!p.t;v.done=stDone(p);return v;}   /* p.t：測程度跳過的，或改條件以前就過的站 */
/* 過站條件給畫面照著畫：每一項的名稱、現在幾個、要幾個 */
function goals(st){const v=prog(st||load().st||1);return [{key:'scale',name:KIND.scale,n:v.scale,need:NEED,unit:'關'},{key:'air',name:KIND.long,n:v.air,need:GUIDE*2,unit:'天'},{key:'read',name:KIND.read,n:v.read,need:READN,unit:'天'},{key:'song',name:'歌曲',n:v.song,need:SONGN,unit:'首'}];}
/* 吹完一題。r＝{pitch,beat} 正確比例（0～1），只回傳 good 給畫面參考，不影響亮星和過站（手機收音不夠準，不拿來卡人）。
   過站（只看練過的內容和天數，不看準不準；12/26 使用者同意減量，重心放在吹歌）：運指吹過任 3 組、運氣練 2 天（長音一天、吐音一天）、視譜練 2 天、吹完這一站的 3 首歌。每日輪替剛好 7 天 */
function record(kind,r,id){   /* id：剛吹的是哪一題，沒給就用 observe() 記下的 */
  if(kind==='test'||kind==='sight')return {good:null,up:false,st:load().st||1};   /* 測程度不算每日練習 */
  const o=load(),st=o.st||1,was=prog(st).done,p=o.p[st]=o.p[st]||{},i=BASE.indexOf(kind);
  id=id||last||pick(kind);last='';
  if(kind==='read'&&!READ.some(x=>x.id===id)){if(S[id])(o.tk=o.tk||{})[id]=o.d;save(o);return {good:null,up:false,st};}   /* 指法題：單獨練，不算今天的視譜 */
  if(i>=0&&base(o)!==kind&&!o.n[base(o)]){const R=ring(o),j=R.map((x,a)=>R[((o.b|0)+a)%R.length]).indexOf(kind);if(j>0)o.b=(o.b|0)+j;}   /* 吹到一半跨日，或從舊網址進來：以正在吹的這一種為準 */
  o.n[kind]=(o.n[kind]|0)+1;
  if(S[id])(o.tk=o.tk||{})[id]=o.d;
  if(kind==='coach'){o.n[id]=(o.n[id]|0)+1;if(o.ph==='adv'&&!noteDay(o)&&!o.n[base(o)])o.b=(o.b|0)-(o.b|0)%ring(o).length+Math.max(0,ring(o).indexOf(id));save(o);return {good:null,up:false,st};}
  let good=null;
  if(kind==='scale')good=r.pitch>=.8&&r.beat>=.7;
  if(kind==='scale'){const a=LIST.filter(x=>x.drill==='scale'),x=a.find(x=>x.id===id);if(x){const q=o.p[x.stage]=o.p[x.stage]||{},k=a.filter(y=>y.stage===x.stage).indexOf(x)+1;q.L=q.L||{};if(Object.keys(q.L).length>=5)q.r=k%5;q.L[k]=q.L[k]||o.d;o.n.lv=id;}}
  else if(kind==='song')credit(o,id);
  else if(i>=0){const y=kind+'D';if(p[y]!==o.d){p[y]=o.d;p[kind]=(p[kind]|0)+1;}}
  else if(kind==='note')settle(o);
  save(o);return {good,up:!was&&prog(st).done,st};
}
/* 測程度的流程。進行中的存 olm_day_v1.tr：d 日期、a 第幾份題目、i 吹到第幾站、got 各站結果、v 剛吹完那段的判定、tries 這段吹了幾次。
   結果存 lv（新的在前，最多 12 筆）：{d,dn,site 建議從第幾站開始（5＝四站都會）,got,ok 吹對的音}。
   got：y 吹過、s 自己說會、n 還不熟。 */
const AGAIN=14,NM=t=>(t.includes("'")?'高音 ':'')+t.replace("'",'').replace('#','♯').replace('b','♭');
const pit=t=>g.OLM_SONGS.parseTok(t+':1').midi;
function judgeTest(res,key){   /* yes 吹過／no 還不熟／unclear 沒聽清楚 */
  const T=r=>tok(r.e.notes[0]),oct=r=>r.pitch==='wrong'&&Math.abs(r.cents)>1000&&Math.abs(Math.abs(r.cents)/1200-Math.round(Math.abs(r.cents)/1200))<.06;   /* 差整整八度，多半是手機聽錯 */
  const H=res.filter(r=>!r.miss&&!oct(r)),c=H.map(r=>r.cents).filter(x=>Math.abs(x)<=100).sort((a,b)=>a-b),off=c.length*2>=H.length&&c.length?c[c.length>>1]:0;   /* 整首一起偏，是陶笛或手機的關係 */
  const ok=H.filter(r=>Math.abs(r.cents-off)<=60),good=[...new Set(ok.map(T))],weak=[...new Set(H.filter(r=>!ok.includes(r)).map(T))].filter(t=>!good.includes(t));
  const deaf=key.some(k=>!H.some(r=>T(r)===k));
  const v=H.length<res.length*.6?'unclear':ok.length<H.length*.75||key.some(k=>H.some(r=>T(r)===k)&&!good.includes(k))?'no':deaf?'unclear':'yes';
  const tm=H.filter(r=>r.terr!==null&&r.terr!==undefined).map(r=>r.terr).sort((a,b)=>a-b),mid=tm.length?tm[tm.length>>1]:0;
  return {v,good,weak,ear:H.length/res.length,pitch:H.length?ok.length/H.length:0,beat:tm.length>=4?tm.filter(t=>Math.abs(t-mid)<=.3).length/tm.length:null};   /* beat：扣掉整段的平均快慢；聽得到的起音太少就不說 */
}
const run=o=>o.tr&&o.tr.d===o.d?o.tr:null;
function startTest(){const o=load();o.tr={d:o.d,a:(o.lt|0)%2,i:0,got:[],ok:[],v:null,tries:0,weak:[]};save(o);return testState();}
function testState(){const o=load(),r=run(o);if(!r)return null;const id='xq'+(r.i+1)+'ab'[r.a];
  return {n:r.i+1,total:TESTS.length,name:ROAD[r.i].name,id,url:'song-practice.html?song='+id+'&free=1&day=test',v:r.v,weak:r.weak.map(NM),again:r.v==='unclear'&&r.tries<2,end:!!r.end};}
function hearTest(res,song){const o=load(),r=run(o);if(!r||r.end||r.v&&r.v!=='unclear'||song!=='xq'+(r.i+1)+'ab'[r.a])return;
  const j=judgeTest(res,TESTS[r.i].key);r.v=j.v;r.tries++;r.weak=j.weak;if(j.v!=='unclear')r.ok=[...new Set(r.ok.concat(j.good))];save(o);}
/* 往下走。沒聽清楚時由玩家自己說：nextTest(true)＝這段我會、nextTest(false)＝還不熟。回傳 null＝測完了，改看 testResult() */
function nextTest(mine){const o=load(),r=run(o);if(!r||r.end)return null;
  const g=r.v==='yes'?'y':r.v==='no'?'n':mine===true?'s':mine===false?'n':'';if(!g)return testState();
  r.got.push(g);r.v=null;r.tries=0;
  if(g==='n'||r.got.length===TESTS.length){r.end=1;o.lt=(o.lt|0)+1;o.lv=[{d:o.d,dn:dn(),site:g==='n'?r.got.length:TESTS.length+1,got:r.got,ok:r.ok,weak:g==='n'?r.weak:[]}].concat(o.lv||[]).slice(0,12);save(o);return null;}
  r.i++;r.weak=[];save(o);return testState();}
/* 最近一次的結果，全部是可以直接顯示的句子；沒測過回傳 null */
function testResult(){const o=load(),L=o.lv||[],a=L[0],b=L[1];if(!a)return null;
  const all=a.site>TESTS.length,w=ROAD[Math.min(a.site,ROAD.length)-1],now=o.st?site(o.st):0,more=b?a.ok.filter(t=>!b.ok.includes(t)):[];
  const back=!all&&now>a.site;
  return {d:a.d,site:all?0:a.site,st:w.st,head:all?'四站的音你都會了':'你在第 '+a.site+' 站：'+w.name,
    can:a.got.map((g,i)=>g==='n'?null:{t:TESTS[i].can,mine:g==='s'}).filter(Boolean),   /* mine＝沒聽清楚，自己說會的 */
    notes:a.ok.slice().sort((x,y)=>pit(x)-pit(y)).map(NM),   /* 這次吹對的音，由低到高；第 1 站沒過時，can 是空的，請改顯示這個 */
    weak:a.weak.map(NM),next:all?'挑一首普通版的歌，吹完整首。':w.train[0]+'。目標：'+w.can+'。',
    vs:!b?'':a.site>b.site?'上次在第 '+b.site+' 站，'+(all?'這次四站的音都會了。':'這次到第 '+a.site+' 站。'):a.site<b.site?'這次停在比較前面的站，可能只是收音不同，不用急著換站。':all?'和上次一樣，四站的音都吹得到。':more.length&&more.length<4&&b.ok.length?'和上次同一站，這次多吹對了 '+more.map(NM).join('、')+'。':'和上次同一站，繼續把這一站練熟。',
    now,back,same:now===Math.min(a.site,ROAD.length),days:Math.max(0,AGAIN-(dn()-a.dn))};}   /* days＝建議再過幾天測；0＝可以再測了（想測隨時能測） */
/* 按「從這一站開始」才換站，前面吹過的站在地圖上標成走過。今天已經亮的星星留著 */
function applyTest(){const o=load(),a=(o.lv||[])[0];if(!a)return;const n=ROAD[Math.min(a.site,ROAD.length)-1].st;
  a.got.forEach((g,i)=>{if(g!=='n'){const p=o.p[ROAD[i].st]=o.p[ROAD[i].st]||{};p.t=a.d;}});
  if(o.st!==n){o.st=n;o.b=o.tp=o.sg=0;}save(o);}
/* ===== 視譜測試（12/25 使用者要加在測程度裡）：看一段沒看過的譜，直接吹 =====
   接在四站之後，可以跳過，不影響第幾站。題目用「已經會的站」的音，考的是看譜，不是指法；每級四份輪流，測過四次才會再遇到同一份。
   先看 LOOK 秒，不放示範。難度：1＝1 到 5、一拍兩拍；2＝到高音 1、半拍；3＝到高音 3、附點和休息；4＝加 ♯4、♭7。 */
const LOOK=20,SIGHT=[
  ['3 4 5 3|2 3 4:2|5 3 4 2|3 2 1:2','1 3 2 4|3:2 5:2|4 2 3 1|2:2 1:2','5 3 5 4|3 1 2:2|3 5 4 2|1:4','1:2 2 3|5 4 3:2|2 4 3 1|2 2 1:2'],
  ["5 6 5 3|1' 7 6:2|5:0.5 6:0.5 5 3 4|2 3 1:2","1 3 5 1'|6 1' 5:2|6 5 4:0.5 3:0.5 2|3 2 1:2","1' 5 6 7|1':2 5:2|4 6 5:0.5 4:0.5 3|2 5 1:2","3 5 6 5|1' 6 7:2|1':0.5 7:0.5 6 5 3|4 2 1:2"],
  ["5 1' 2' 3'|2':1.5 1':0.5 6:2|5 1' 3' 2'|1':3 0","3' 2' 1' 6|5:2 0 5|1' 2' 3':1.5 2':0.5|1':4","1':1.5 2':0.5 3' 1'|6 1' 5:2|2' 3' 2' 7|1':3 0","5 6 1' 3'|2':2 0 2'|3':0.5 2':0.5 1' 6 7|1':4"],
  ["5 #4 5 6|b7:2 6:2|5:0.5 6:0.5 5 #4 3|5:4","6 b7 1' 6|5 #4 5:2|1' b7 6:0.5 5:0.5 #4|5:4","3 #4 5 3|6 b7 6:2|1' b7 6 5|#4:1.5 3:0.5 5:2","1' b7 1' 6|5:1.5 #4:0.5 5:2|6 b7 6:0.5 5:0.5 3|#4:2 5:2"]];
SIGHT.forEach((a,i)=>a.forEach((b,v)=>{const id='xv'+(i+1)+'abcd'[v];S[id]={id,title:'看譜吹吹看',ts:[4,4],tempo:i?60:54,bars:q(b),drill:'sight',stage:0,presets:[['全部',1,4]]};}));
const SAY={
  good:['沒看過的譜，你也吹得出來','下次挑一首沒聽過的歌，看著譜直接吹。'],
  most:['大部分的音都看對了','吹之前先找最高和最低的音，心裡唱一遍再吹。'],
  slow:['看譜還要多一點時間','先不管拍子，把音一個一個念出來，再開始吹。']};
const srun=o=>o.vr&&o.vr.d===o.d?o.vr:null;
function startSight(view){view=view==='staff'?'staff':'num';const o=load(),a=(o.lv||[])[0],l=Math.max(1,Math.min(SIGHT.length,a?a.got.filter(g=>g!=='n').length:site(o.st||1)-1));   /* 用已經會的站的音 */
  o.vi=o.vi||{};o.vr={d:o.d,l,a:(o.vi[l]|0)%4,v:null,tries:0,w:view};o.vi[l]=(o.vi[l]|0)+1;save(o);return sightState();}
function sightState(){const o=load(),r=srun(o);if(!r)return null;const id='xv'+r.l+'abcd'[r.a];return {id,url:'song-practice.html?song='+id+'&free=1&day=sight&view='+r.w,view:r.w,look:LOOK,v:r.v,again:r.v==='unclear'&&r.tries<2,end:!!r.v&&!(r.v==='unclear'&&r.tries<2)};}
function hearSight(res,song){const o=load(),r=srun(o);if(!r||r.v&&!(r.v==='unclear'&&r.tries<2)||song!=='xv'+r.l+'abcd'[r.a])return;
  const j=judgeTest(res,[]);r.tries++;r.v=j.ear<.6?'unclear':j.pitch>=.85?'good':j.pitch>=.6?'most':'slow';
  if(r.v!=='unclear')o.vl=[{d:o.d,l:r.l,v:r.v,beat:j.beat,w:r.w}].concat(o.vl||[]).slice(0,12);save(o);}
function skipSight(){const o=load();o.vr=null;save(o);}
/* 結果頁的那一段：head 一句、tip 怎麼進步、beat 拍子（聽不清楚就是空字串）、vs 和上次比。今天沒吹（跳過或沒聽清楚）回傳 null */
function sightResult(){const o=load(),a=(o.vl||[])[0],b=a&&o.vl.slice(1).find(x=>x.w===a.w);if(!a||a.d!==o.d||!o.vr||!o.vr.v||o.vr.v==='unclear')return null;const R=['slow','most','good'],x=R.indexOf(a.v),y=b?R.indexOf(b.v):0;
  return {title:a.w==='staff'?'看五線譜':'看簡譜',head:SAY[a.v][0],tip:SAY[a.v][1],beat:a.beat===null?'':a.beat>=.7?'拍子也跟得上。':'拍子有快有慢，先慢慢吹，把拍子數穩。',
    vs:!b?'':a.l>b.l?'這次的譜比上次難一點。':a.l===b.l&&x>y?'比上次看得更順了。':a.l===b.l&&x===y?'和上次差不多。':'',v:a.v};}
const test={sight:{start:startSight,state:sightState,skip:skipSight,result:sightResult},start:startTest,state:testState,next:nextTest,result:testResult,apply:applyTest};
/* 今天先練哪一項：和每日任務同一個順序（基本訓練→歌曲），羅盤和每日任務才不會說不一樣的事；今天的都練完，才看這一站還缺什麼。這一站都練夠了回傳 '' */
function go(st){st=st||load().st||1;const o=load(),p=o.p[st]||{},left=goals(st).filter(v=>v.n<v.need).map(v=>v.key),[t,s]=daily(),me=st===(o.st||1),K=k=>k==='long'||k==='tongue'?'air':k;
  if(!left.length)return {key:'',kind:'',id:''};
  if(me&&!t.done&&BASE.includes(t.kind))return {key:K(t.kind),kind:t.kind,id:t.id};
  const R=k=>k==='air'?airNow(p):k,k=me&&!s.done?'song':left.find(k=>p[R(k)+'D']!==o.d)||left[0],kind=R(k);
  return {key:k,kind,id:kind==='song'?nextSong(st)||pick('song'):pick(kind)};}
const focus=st=>go(st).key;
/* 推薦先吹哪一首：今天的歌還沒吹就是它，吹過了就換這一站還沒吹過的第一首 */
function nextSong(st){st=st||load().st||1;const o=load(),s=daily()[1],p=o.p[st]||{};if(st===(o.st||1)&&!s.done)return s.id;return STAGES[st-1].songs.find(x=>!(p.sg||[]).includes(x.replace(/_e$/,'')))||'';}
g.OLM_DRILLS={feel,go,focus,nextSong,test,TESTS,KIND,BASE,STAGES,ROAD,TIPS,site,after,LIST,LEN,NEED,GUIDE,READN,SONGN,levels,goals,load,setStage,setLen,pick,plan,daily,tip,readTip,answerTip,phases,coachOpen,check,setAdvanced,skipRead,READ,next,prog,record,observe,notes,dropNote};
try{load();}catch(e){}   /* 先把今天的小筆記題目登錄成 xnote，樂譜頁才找得到 */
})(typeof window!=='undefined'?window:globalThis);
