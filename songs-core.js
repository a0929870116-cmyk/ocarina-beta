/* 陶笛失落地圖｜曲譜核心（songs-core.js，全域 OLM_SONGS）：曲譜解析＋訪客曲（12/23 起教材樂譜不再放在網站檔案裡）
   為什麼：教材樂譜是公司資產，不能放在不用登入就能下載的檔案裡。這裡只有解析程式和 3 首傳統曲（訪客用，公有領域、自行編寫）。
   教材樂譜在 Firestore songs/<代號>，登入後由首頁的 cloud-tasks.js 一首一首讀，存在手機 olm_songs_v1，再由 songdb.js 登錄進 SONGS。
   載入順序：songs-core.js → songdb.js。記譜格式見《簡譜文字格式》（1＝C5；' 高八度、, 低八度；:拍數；~ 延音線）。
   · OLM_SONGS.SONGS／build(id,from,to)／parseTok。
   · CATS：玩家入口的分類 [[代號,名稱]]，選單請讀這裡。
   · catalog()：可以選的歌 [{id,title,book,no}]（登入＝全部教材，要先載 songs-index.js；訪客＝只有訪客曲）。沒有樂譜內容。
   · need(id)：拿一首樂譜，存進手機。resolve 'ok'｜'login'（沒登入）｜'none'（雲端沒有或未發布）｜'net'（連不上）。
   · gate()：練習頁開頭呼叫；網址指定的歌還沒有樂譜就先顯示「準備樂譜」畫面並回傳 true。
   新增教材請用後台上傳，不要把樂譜寫進公開的檔案。 */
(function(g){
'use strict';
const NOT_BUILT=['s2u04','s2u05','s2u08'];   /* 索引裡有、但還沒建檔的歌；老師上傳並派任務後仍可用 */
const LIVE='olm_live_sid';
function ss(k,v){try{if(v===undefined)return sessionStorage.getItem(k);sessionStorage.setItem(k,v);}catch(e){}return null;}
function live(){return !!ss(LIVE);}

if(!g.OLM_SONGS){
const PCS=[0,2,4,5,7,9,11];
function parseTok(s){
  let tie=false;if(s.endsWith('~')){tie=true;s=s.slice(0,-1);}
  const k=s.indexOf(':'),p=s.slice(0,k),dur=parseFloat(s.slice(k+1));
  if(!(dur>0))throw new Error('時值錯誤：'+s);
  if(p==='0')return {rest:true,dur};
  let i=0,acc=0;
  if(p[i]==='#'){acc=1;i++;}else if(p[i]==='b'){acc=-1;i++;}
  const deg=+p[i++];if(!(deg>=1&&deg<=7))throw new Error('度數錯誤：'+s);
  let oct=0;for(;i<p.length;i++){if(p[i]==="'")oct++;else if(p[i]===',')oct--;else throw new Error('符號錯誤：'+s);}
  return {rest:false,deg,acc,oct,midi:72+12*oct+PCS[deg-1]+acc,dur,tie};
}

/* 訪客曲：傳統曲，不是教材 */
const T1=['1:1 1:1 5:1 5:1','6:1 6:1 5:2','4:1 4:1 3:1 3:1','2:1 2:1 1:2'],T2=['5:1 5:1 4:1 4:1','3:1 3:1 2:2'];
const J1=['3:1 3:1 4:1 5:1','5:1 4:1 3:1 2:1','1:1 1:1 2:1 3:1'];
const SONGS={
  gstar:{id:'gstar',title:'小星星',ts:[4,4],tempo:90,guest:true,bars:[...T1,...T2,...T2,...T1],
    presets:[['m1–4（第一句）',1,4],['m5–8',5,8],['m1–12（全曲）',1,12]]},
  gmary:{id:'gmary',title:'瑪莉有隻小綿羊',ts:[4,4],tempo:90,guest:true,
    bars:['3:1 2:1 1:1 2:1','3:1 3:1 3:2','2:1 2:1 2:2','3:1 5:1 5:2','3:1 2:1 1:1 2:1','3:1 3:1 3:1 3:1','2:1 2:1 3:1 2:1','1:4'],
    presets:[['m1–4（第一句）',1,4],['m1–8（全曲）',1,8]]},
  gjoy:{id:'gjoy',title:'快樂頌',ts:[4,4],tempo:90,guest:true,
    bars:[...J1,'3:1.5 2:0.5 2:2',...J1,'2:1.5 1:0.5 1:2','2:1 2:1 3:1 1:1','2:1 3:0.5 4:0.5 3:1 1:1','2:1 3:0.5 4:0.5 3:1 2:1','1:1 2:1 5:2',...J1,'2:1.5 1:0.5 1:2'],
    presets:[['m1–4（第一句）',1,4],['m1–8',1,8],['m9–16',9,16],['m1–16（全曲）',1,16]]}
};

/* 玩家入口（index.html?player=1）才有的歌：曲調都是公有領域，自行打譜，只有旋律、不放歌詞；不參考公司教材。來源與著作權查證見 README「開放版歌曲」。
   太鼓達人式難度：同一首歌有「簡單」「普通」兩種譜，各自是一筆 SONGS（各有 id，成績分開記）。
   · 普通＝PLAYER_SONGS 的 id（訪客曲沿用 gstar、gmary、gjoy）；簡單＝id＋'_e'，of 指回普通那首。簡單版保留主旋律，最短一拍、沒有升降音、不超過高音 3。
   · cat：分類（CATS）；learn：這首學什麼（一句話）；rhy：這首要教的一個節奏 {bar 第幾小節, from, to 第幾個音（0 起算，含頭尾）, dur 拍數, say 精靈的話}。
   · n：難度 1～5，由 level() 用同一套規則算，不要手填；lv（1～3）由 n 換算；lo／hi 最低、最高音（MIDI），也是自動算。
   · def：一進來先選哪一段；一段最多 16 小節；cat 裡的順序由易到難。 */
const CATS=[['kids','兒歌'],['classic','古典名曲'],['folk','世界民謠'],['oldies','懷舊老歌'],['xmas','聖誕歌']];
const DIFS=[['easy','簡單'],['normal','普通']];
const G1=['0:2 2:1','4:2 5:1','6:1.5 b7:0.5 6:1','5:2 3:1','1:1.5 2:0.5 3:1','4:2 2:1'],G2=["1':3","1':1.5 7:0.5 6:1",'5:2 3:1','1:1.5 2:0.5 3:1'],G3=['4:1.5 3:0.5 2:1','#1:1.5 7,:0.5 #1:1','2:3'];
const E1=['4:2 5:1','6:2 6:1','5:2 3:1','1:2 3:1'],E2=["1':3","1':2 6:1",'5:2 3:1','1:2 3:1'],E3=['4:1 3:1 2:1','1:2 1:1','2:3'];
const A1=['4:2 6:0.5 4:0.5','6:2 5:1'],AE=['4:2 6:1','6:2 5:1'];
const L1=['5:1.5 6:0.5 5:1 4:1','3:1 4:1 5:2'],LE=['5:2 5:1 4:1','3:1 4:1 5:2'];
const C1=["3':1 2':1 1':1 7:1",'6:1 5:1 6:1 7:1',"1':1 7:1 6:1 5:1",'4:1 3:1 4:1 2:1'];
const M1=['5:1 1:0.5 2:0.5 3:0.5 4:0.5','5:1 1:1 1:1','6:1 4:0.5 5:0.5 6:0.5 7:0.5',"1':1 1:1 1:1",'4:1 5:0.5 4:0.5 3:0.5 2:0.5','3:1 4:0.5 3:0.5 2:0.5 1:0.5'],ME=['5:1 1:1 3:1','5:1 1:1 1:1','6:1 4:1 6:1',"1':1 1:1 1:1",'4:1 4:1 2:1','3:1 3:1 1:1'];
const W0='1:1 1:0.5 1:0.5 1:1 1:0.5 1:0.5',W6='6:1 6:0.5 6:0.5 6:1 6:0.5 6:0.5',WA=[W0,'4:1 5:1 6:1 1:0.5 1:0.5','1:1 1:0.5 1:0.5 4:1 6:0.5 6:0.5','5:1 3:1 1:1 1:0.5 1:0.5',W0,'4:1 5:1 6:1 4:0.5 6:0.5',"1':2~ 1':0.5 b7:0.5 6:0.5 5:0.5"];
const WE=['1:2 1:1 1:1','4:1 5:1 6:2','1:2 4:1 6:1','5:1 3:1 1:2','1:2 1:1 1:1','4:1 5:1 6:2',"1':2 6:1 5:1",'4:1 6:1 4:2'];
const Y1=['4:1.5 4:0.5 4:1 6:1','5:1.5 4:0.5 5:1 6:1'],YE=['4:2 4:1 6:1','5:2 5:1 6:1'];
const S1=['5:1.5 6:0.5 5:1','3:3'],S2=['6:2 6:1',"1':1.5 7:0.5 6:1",...S1],SE=['5:1 6:1 5:1','3:3'],SF=['6:2 6:1',"1':1 7:1 6:1",...SE];
const B1=['3:1 3:1 3:2','3:1 3:1 3:2','3:1 5:1 1:1.5 2:0.5','3:4','4:1 4:1 4:1.5 4:0.5','4:1 3:1 3:1 3:0.5 3:0.5'],BE=['3:1 3:1 3:2','3:1 3:1 3:2','3:1 5:1 1:1 2:1','3:4','4:1 4:1 4:2','4:1 3:1 3:2'];
const seg=(...a)=>a.map(x=>['m'+x[0]+'–'+x[1]+'（'+x[2]+'）',x[0],x[1]]);
const H16=seg([1,8,'前半'],[9,16,'後半'],[1,16,'全曲']);
const PLAYER_SONGS={
  gstar:{by:'法國民謠',cat:'kids',def:2,learn:'一口氣吹滿兩拍',rhy:{bar:2,from:2,to:2,dur:2,say:'這個音要吹滿兩拍。'},
    easy:{bars:['1:2 5:2','6:2 5:2','4:2 3:2','2:2 1:2','5:2 4:2','3:2 2:2','5:2 4:2','3:2 2:2','1:2 5:2','6:2 5:2','4:2 3:2','2:2 1:2']}},
  gmary:{by:'美國童謠',cat:'kids',def:1,learn:'五個音就能吹一首歌',rhy:{bar:8,from:0,to:0,dur:4,say:'最後一個音，慢慢吹四拍。'},
    easy:{bars:['3:1 2:1 1:1 2:1','3:2 3:2','2:2 2:2','3:2 5:2','3:1 2:1 1:1 2:1','3:2 3:2','2:2 3:1 2:1','1:4']}},
  plondon:{title:'倫敦鐵橋',by:'英國童謠',cat:'kids',ts:[4,4],tempo:100,def:0,learn:'一長一短的節奏',rhy:{bar:1,from:0,to:1,dur:2,say:'前面吹一拍半，後面半拍。'},
    bars:[...L1,'2:1 3:1 4:2','3:1 4:1 5:2',...L1,'2:2 5:2','3:1 1:3'],presets:seg([1,8,'全曲']),
    easy:{bars:[...LE,'2:1 3:1 4:2','3:1 4:1 5:2',...LE,'2:2 5:2','3:1 1:3']}},
  gjoy:{by:'貝多芬 作曲',cat:'classic',def:3,learn:'一個一個音走得穩',rhy:{bar:4,from:0,to:1,dur:2,say:'前面吹一拍半，後面半拍。'},
    easy:{bars:[...J1,'3:2 2:2',...J1,'2:2 1:2','2:2 3:1 1:1','2:1 3:1 3:1 1:1','2:1 3:1 3:1 2:1','1:1 2:1 5:2',...J1,'2:2 1:2']}},
  pminuet:{title:'小步舞曲',by:'佩措爾德 作曲',cat:'classic',ts:[3,4],tempo:100,def:0,learn:'半拍的音排整齊',rhy:{bar:1,from:1,to:4,dur:2,say:'四個短音，每個半拍。'},
    bars:[...M1,'7,:1 1:0.5 2:0.5 3:0.5 1:0.5','3:1 2:2',...M1,'2:1 3:0.5 2:0.5 1:0.5 7,:0.5','1:3'],presets:H16,
    easy:{bars:[...ME,'2:1 3:1 1:1','2:3',...ME,'2:2 1:1','1:3']}},
  pcanon:{title:'卡農',by:'帕海貝爾 作曲',cat:'classic',ts:[4,4],tempo:66,def:0,learn:'高音慢慢往下走',rhy:{bar:5,from:0,to:7,dur:4,say:'八個短音，每個半拍。'},
    bars:[...C1,'1:0.5 3:0.5 5:0.5 4:0.5 3:0.5 1:0.5 3:0.5 2:0.5','1:0.5 4:0.5 3:0.5 5:0.5 4:0.5 6:0.5 5:0.5 4:0.5',...C1,'1:4'],presets:seg([1,4,'主題'],[5,11,'變化'],[1,11,'全曲']),
    easy:{tempo:80,bars:["3':2 2':2","1':2 7:2",'6:2 5:2','6:2 7:2',"1':2 7:2",'6:2 5:2','4:2 3:2','4:2 2:2','1:4'],presets:seg([1,9,'全曲'])}},
  ptell:{title:'威廉泰爾序曲',by:'羅西尼 作曲',cat:'classic',ts:[4,4],tempo:132,def:0,learn:'像馬跑步的短音',rhy:{bar:2,from:0,to:2,dur:2,say:'先長，再短短，像馬在跑。'},
    bars:['0:3 1:0.5 1:0.5',...WA,'4:1 6:1 4:1 0:1',W6,"6:1 2':1 6:1 2':1","6:1 2':1 6:1 5:1",'4:1 3:1 2:1 6:0.5 6:0.5',W6,"6:1 2':1 6:1 2':1","6:1 2':1 1':1 7:1","1':1 7:1 1':1 1:0.5 1:0.5",...WA,'4:1 6:1 4:2'],
    presets:seg([1,9,'主題'],[10,17,'中段'],[18,25,'回到主題']),
    easy:{tempo:112,bars:[...WE,'6:2 6:1 6:1',"6:1 2':1 6:1 2':1","6:1 2':1 6:1 5:1",'4:1 3:1 2:2','6:2 6:1 6:1',"6:1 2':1 6:1 2':1","6:1 2':1 1':1 7:1","1':1 7:1 1':2",...WE],presets:seg([1,8,'主題'],[9,16,'中段'],[17,24,'回到主題'])}},
  pgrace:{title:'奇異恩典',by:'美國傳統曲調',cat:'folk',ts:[3,4],tempo:80,def:2,learn:'三拍子的長音',rhy:{bar:2,from:0,to:2,dur:3,say:'先吹兩拍，再兩個半拍。'},
    bars:['0:2 1:1',...A1,'4:2 2:1','1:2 1:1',...A1,"1':2 6:1","1':1.5 6:0.5 1':0.5 6:0.5",'4:2 1:1','2:1.5 4:0.5 4:0.5 2:0.5','1:2 1:1',...A1,'4:3','4:3'],
    presets:seg([1,8,'前半'],[8,16,'後半'],[1,16,'全曲']),
    easy:{bars:['0:2 1:1',...AE,'4:2 2:1','1:2 1:1',...AE,"1':2 6:1","1':2 6:1",'4:2 1:1','2:1 4:1 2:1','1:2 1:1',...AE,'4:3','4:3']}},
  pauld:{title:'友誼萬歲',by:'蘇格蘭民謠',cat:'folk',ts:[4,4],tempo:92,def:0,learn:'一拍半接半拍',rhy:{bar:2,from:0,to:1,dur:2,say:'前面吹一拍半，後面半拍。'},
    bars:['0:3 1:1',...Y1,"4:1.5 4:0.5 6:1 1':1","2':3 2':1","1':1.5 6:0.5 6:1 4:1",Y1[1],'4:1.5 2:0.5 2:1 1:1',"4:3 2':1","1':1.5 6:0.5 6:1 4:1","5:1.5 4:0.5 5:1 2':1","1':1.5 6:0.5 6:1 1':1","2':3 2':1","1':1.5 6:0.5 6:1 4:1",Y1[1],'4:1.5 2:0.5 2:1 1:1','4:3 0:1'],
    presets:seg([1,9,'前半'],[9,17,'後半']),
    easy:{bars:['0:3 1:1',...YE,"4:2 6:1 1':1","2':3 2':1","1':2 6:1 4:1",YE[1],'4:2 2:1 1:1',"4:3 2':1","1':2 6:1 4:1","5:2 5:1 2':1","1':2 6:1 1':1","2':3 2':1","1':2 6:1 4:1",YE[1],'4:2 2:1 1:1','4:3 0:1']}},
  pscarb:{title:'史卡博羅市集',by:'英國民謠',cat:'folk',ts:[3,4],tempo:104,def:2,learn:'長音接得順',rhy:{bar:1,from:0,to:1,dur:3,say:'先吹兩拍，再吹一拍。'},
    bars:['2:2 2:1','6:2 6:1','3:1.5 4:0.5 3:1','2:3',"0:1 6:1 1':1","2':2 1':1",'6:1 7:1 5:1',"6:2 2':1","2':2 2':1","1':2 6:1",'6:1 5:1 4:1','3:3','2:2 6:1','5:2 4:1','3:1 2:1 1:1','2:3'],presets:H16,
    easy:{bars:['2:2 2:1','6:2 6:1','3:2 3:1','2:3',"6:2 1':1","2':2 1':1",'6:2 5:1','6:3',"2':2 2':1","1':2 6:1",'6:1 5:1 4:1','3:3','2:2 6:1','5:2 4:1','3:1 2:1 1:1','2:3']}},
  pgreen:{title:'綠袖子',by:'英國民謠',cat:'folk',ts:[3,4],tempo:100,def:0,learn:'帶一點附點的三拍子',rhy:{bar:3,from:0,to:2,dur:3,say:'一拍半、半拍，再一拍。'},
    bars:[...G1,'2:1.5 #1:0.5 2:1','3:3','6,:2 2:1',...G1.slice(1,5),...G3,...G2,'4:2 2:1','2:1.5 #1:0.5 2:1','3:2 #1:1','6,:3',...G2,...G3,'2:3'],
    presets:seg([1,16,'主歌'],[17,32,'副歌']),
    easy:{bars:['0:2 2:1',...E1,'4:2 2:1','2:2 2:1','3:3','1:2 2:1',...E1,...E3,...E2,'4:2 2:1','2:2 2:1','3:3','1:3',...E2,...E3,'2:3']}},
  pwind:{title:'望春風',by:'鄧雨賢 作曲',cat:'oldies',ts:[4,4],tempo:72,def:2,learn:'一拍半接半拍',rhy:{bar:1,from:0,to:1,dur:2,say:'前面吹一拍半，後面半拍。'},
    bars:['1:1.5 1:0.5 2:1 4:1','5:1 4:0.5 5:0.5 6:2',"1':1.5 6:0.5 6:0.5 5:0.5 4:1",'5:3 0:1',"6:1.5 1':0.5 1':1 6:0.5 1':0.5",'4:1.5 5:0.5 5:2','1:1.5 6:0.5 6:1 5:1','4:3 0:1',
      '5:1.5 5:0.5 6:1 5:0.5 4:0.5','2:1 1:0.5 2:0.5 4:2','2:1.5 4:0.5 5:1 6:1',"1':3 0:1","1':1.5 1':0.5 2':1 1':0.5 6:0.5",'6:1 5:0.5 4:0.5 2:2','1:1.5 6:0.5 6:1 5:1','4:3 0:1'],presets:H16,
    easy:{bars:['1:2 2:1 4:1','5:1 4:1 6:2',"1':2 6:1 4:1",'5:3 0:1',"6:2 1':2",'4:2 5:2','1:1 6:2 5:1','4:3 0:1','5:2 6:1 5:1','2:1 1:1 4:2','2:2 5:1 6:1',"1':3 0:1","1':2 2':1 1':1",'6:1 5:1 2:2','1:1 6:2 5:1','4:3 0:1']}},
  prain:{title:'雨夜花',by:'鄧雨賢 作曲',cat:'oldies',ts:[3,4],tempo:66,def:0,learn:'兩個短音接一個長音',rhy:{bar:1,from:0,to:2,dur:2,say:'兩個半拍，再吹一拍。'},
    bars:['1:0.5 2:0.5 1:1 6:1','6:0.5 5:0.5 4:0.5 2:0.5 1:1',"4:0.5 5:0.5 6:1 1':0.5 4:0.25 5:0.25",'6:0.5 6:0.5 5:2',"1':0.5 1':0.5 1':0.5 6:0.25 1':0.25 6:1",'6:0.5 5:0.25 6:0.25 5:0.5 4:0.5 2:1','1:0.5 2:0.5 1:1 6:1','6:0.5 5:0.5 4:2'],presets:seg([1,8,'全曲']),
    easy:{bars:['1:2 6:1','6:1 4:1 1:1',"4:1 6:1 1':1",'6:1 5:2',"1':2 6:1",'6:1 5:1 2:1','1:2 6:1','5:1 4:2']}},
  pjingle:{title:'聖誕鈴聲',by:'皮爾龐特 作曲',cat:'xmas',ts:[4,4],tempo:120,def:2,learn:'同一個音，舌頭點清楚',rhy:{bar:1,from:0,to:2,dur:4,say:'短、短、長，長的吹兩拍。'},
    bars:[...B1,'3:1 2:1 2:1 3:1','2:2 5:2',...B1,'5:1 5:1 4:1 2:1','1:4'],presets:H16,
    easy:{tempo:108,bars:[...BE,'3:1 2:1 2:1 3:1','2:2 5:2',...BE,'5:1 5:1 4:1 2:1','1:4']}},
  psilent:{title:'平安夜',by:'葛魯伯 作曲',cat:'xmas',ts:[3,4],tempo:84,def:0,learn:'長音慢慢吹滿三拍',rhy:{bar:2,from:0,to:0,dur:3,say:'這個音要吹滿三拍。'},
    bars:[...S1,...S1,"2':2 2':1",'7:3',"1':2 1':1",'5:3',...S2,...S2,"2':2 2':1","4':1.5 2':0.5 7:1","1':3","3':3","1':1 5:1 3:1",'5:1.5 4:0.5 2:1','1:3','1:2 0:1'],presets:seg([1,12,'前半'],[13,24,'後半']),
    easy:{bars:[...SE,...SE,"2':2 2':1",'7:3',"1':2 1':1",'5:3',...SF,...SF,"2':2 2':1","2':2 7:1","1':3","3':3","1':1 5:1 3:1",'5:1 4:1 2:1','1:3','1:2 0:1']}}
};
/* 難度 1～5（太鼓達人式的數字）：每項加分，加起來換成 1～5。先算普通版也適用簡單版，不逐首手調。
   音高：到高音 2 ＋1、到高音 3 ＋2、超過高音 3 ＋3；低於 1 ＋1。最短音：半拍 ＋1、更短 ＋2。升降音 ＋1。
   速度（最短的音吹多久）：少於 0.4 秒 ＋1、少於 0.25 秒再 ＋1。用到 8 個以上不同的音 ＋1。 */
function level(sg){
  const t=sg.bars.join(' ').split(/\s+/).map(parseTok).filter(x=>!x.rest),m=t.map(x=>x.midi),lo=Math.min(...m),hi=Math.max(...m);
  const min=Math.min(...t.map(x=>x.dur)),sec=min*60/sg.tempo;
  const p=(hi>88?3:hi>86?2:hi>84?1:0)+(lo<72?1:0)+(min<0.5?2:min<1?1:0)+(t.some(x=>x.acc)?1:0)+(sec<0.25?2:sec<0.4?1:0)+(new Set(m).size>7?1:0);
  return {lo,hi,n:p<1?1:p<2?2:p<4?3:p<5?4:5};
}
const PLAYER=!!(g.OLMSave&&g.OLMSave.player&&g.OLMSave.player());
if(PLAYER)Object.keys(PLAYER_SONGS).forEach(id=>{
  const {easy,...d}=PLAYER_SONGS[id],s=SONGS[id]=Object.assign(SONGS[id]||{},d,{id,dif:'normal',guest:true});
  const e=SONGS[id+'_e']=Object.assign({},s,easy,{id:id+'_e',of:id,dif:'easy',title:s.title+'（簡單）'});delete e.rhy;   /* 節奏說明對的是普通版的小節 */
  [s,e].forEach(x=>{Object.assign(x,level(x));x.lv=x.n<3?1:x.n<4?2:3;if(!x.presets[x.def])x.def=0;});
  s.vers=[e,s].map(x=>({k:x.dif,name:DIFS.find(q=>q[0]===x.dif)[1],id:x.id,n:x.n,lo:x.lo,hi:x.hi}));
});

/* 取小節範圍 → {bars:[{no,beats,notes:[…]}], notes（顯示用）, events（判分用，延音線合併）, totalBeats} */
function build(songId,from,to){
  const sg=SONGS[songId];const beatsPerBar=sg.barBeats||sg.ts[0];   /* barBeats：每小節幾個四分音符（6/8＝3；上傳歌曲才有），沒寫就用拍號分子 */
  from=Math.max(1,Math.min(from|0,sg.bars.length));to=Math.max(from,Math.min(to|0,sg.bars.length));
  const bars=[],notes=[];let beat=0;
  for(let b=from;b<=to;b++){
    const toks=sg.bars[b-1].split(/\s+/).filter(Boolean).map(parseTok);
    const sum=toks.reduce((a,t)=>a+t.dur,0);
    if(Math.abs(sum-beatsPerBar)>1e-9)throw new Error(sg.title+' 第 '+b+' 小節拍數 '+sum+'，應為 '+beatsPerBar);
    const bar={no:b,beats:beatsPerBar,notes:[]};let inBar=0;
    toks.forEach(t=>{const n=Object.assign({i:notes.length,bar:b,barIdx:bars.length,beat,beatInBar:inBar},t);
      notes.push(n);bar.notes.push(n);beat+=t.dur;inBar+=t.dur;});
    bars.push(bar);
  }
  const events=[];
  for(let k=0;k<notes.length;k++){
    const n=notes[k];if(n.rest)continue;
    const ev={i:events.length,midi:n.midi,beat:n.beat,dur:n.dur,notes:[n],bar:n.bar,beatInBar:n.beatInBar,prevSame:false};
    let cur=n;
    while(cur.tie&&k+1<notes.length&&!notes[k+1].rest&&notes[k+1].midi===n.midi){k++;cur=notes[k];ev.notes.push(cur);ev.dur+=cur.dur;}
    const prev=events[events.length-1];
    if(prev&&Math.abs(prev.beat+prev.dur-ev.beat)<1e-9&&prev.midi===ev.midi)ev.prevSame=true;
    events.push(ev);
  }
  notes.forEach(n=>{if(!n.rest&&n.tie){const nx=notes[n.i+1];n.tieNext=!!(nx&&!nx.rest&&nx.midi===n.midi);}});
  return {song:sg,from,to,bars,notes,events,totalBeats:beat};
}
g.OLM_SONGS={SONGS,build,parseTok,CATS};
}
const S=g.OLM_SONGS;

S.catalog=function(full){   /* full＝true：沒登入也列出教材歌名（只給 pick-song.html 的預覽連結用，樂譜一樣要登入） */
  const all=Object.values(S.SONGS).filter(s=>!s.of),mine=all.filter(s=>!s.guest&&!s.drill),pick=s=>({id:s.id,title:s.title,book:s.book||'f',no:s.no||'',by:s.by||'',cat:s.cat||'',lv:s.lv||0,lo:s.lo||0,hi:s.hi||0,n:s.n||0,learn:s.learn||'',vers:s.vers||[]});
  if(!live()&&!full)return all.filter(s=>s.guest).map(pick);
  const out=((g.OLM_SONG_INDEX||{}).SONGS||[]).filter(s=>NOT_BUILT.indexOf(s.id)<0||S.SONGS[s.id]).map(pick);
  mine.forEach(s=>{if(!out.some(x=>x.id===s.id))out.push(pick(s));});
  return out;
};

/* 找到首頁的 OLMTasks（遊戲各頁在首頁的 iframe 裡） */
function tasksApi(){
  let w=g;
  for(let i=0;i<4;i++){try{if(w.OLMTasks&&w.OLMTasks.getSong)return w.OLMTasks;}catch(e){return null;}if(w.parent===w)return null;w=w.parent;}
  return null;
}
S.need=function(id){
  const a=live()&&tasksApi();
  if(!a)return Promise.resolve('login');
  return a.getSong(id).catch(()=>'net');
};

/* 網址要的歌：?task= 看任務清單，否則看 ?song= */
function wanted(){
  const q=new URLSearchParams(location.search),t=q.get('task');
  if(t){const k=g.OLM_WK&&g.OLM_WK.taskById(t);return k&&k.type==='song'?k.song:'';}
  return q.get('song')||'';
}
S.gate=function(){
  const id=wanted(),tried='olm_song_try_'+id;if(!id)return false;
  if(S.SONGS[id]){try{sessionStorage.removeItem(tried);}catch(e){}return false;}
  const d=document,box=d.createElement('div');
  box.id='songGate';
  box.style.cssText='position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;text-align:center;background:#EFE1BF;color:#3a2410;font-family:inherit';
  const msg=d.createElement('div'),row=d.createElement('div');
  msg.setAttribute('role','status');
  msg.style.cssText='font-size:22px;font-weight:700;line-height:1.6';row.style.cssText='display:flex;gap:12px;flex-wrap:wrap;justify-content:center';
  box.append(msg,row);d.body.appendChild(box);
  function btn(t,main,fn){const b=d.createElement('button');b.type='button';b.textContent=t;b.style.cssText='font:inherit;font-size:18px;font-weight:700;min-height:48px;padding:8px 24px;border:3px solid #4a2f1a;border-radius:16px;cursor:pointer;color:#3a2410;background:'+(main?'#d4a63a':'#fff8e4');b.addEventListener('click',fn);row.appendChild(b);}
  const back=()=>{if(history.length>1)history.back();else location.href='game-test.html';};
  function say(t,retry){msg.textContent=t;row.textContent='';if(retry)btn('再試一次',true,go);btn('返回',!retry,back);}
  function go(){
    msg.textContent='正在準備樂譜…';row.textContent='';
    S.need(id).then(r=>{
      if(r==='ok'&&ss(tried)!=='1'){ss(tried,'1');location.reload();return;}
      if(r==='login')say('從首頁登入後，就能練這首歌。');
      else if(r==='net')say('連不上網路，樂譜還沒拿到。',true);
      else say('這首歌還沒準備好，請告訴老師。');
    });
  }
  go();
  return true;
};

/* 後台（OLM_SONGDB_NOAUTO）：不列訪客曲，免得被派成任務 */
if(g.OLM_SONGDB_NOAUTO)Object.keys(S.SONGS).forEach(k=>{if(S.SONGS[k].guest)delete S.SONGS[k];});

if(typeof module!=='undefined')module.exports=S;
})(typeof window!=='undefined'?window:globalThis);
