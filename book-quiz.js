/* 陶笛失落地圖｜課本出題（book-quiz.js，全域 OLMBook）：遊樂場的題目從學生用的那一冊出
   老師在後台「指派任務」頁替學生選冊別 → tasks/<key>.book＝{id,name,songs:[歌曲代號]}
   → 首頁 cloud-tasks.js 登入後把那一冊的樂譜存進手機 olm_book_v1＝{sid,id,name,key,t,docs} → 這裡把樂譜變成題目。
   沒登入（訪客、玩家入口）、沒設定冊別、題目不夠多 → 回傳 null，遊戲沿用原本的題目。
   沒有寫死任何一冊：換冊只要在後台改設定。載入順序：songs-core.js → songdb.js → 本檔。
   · get()：{id,name,songs:[歌曲代號]}｜null（順便把樂譜登錄進 OLM_SONGS.SONGS）
   · onsets(N)：節奏鼓手，每小節 N 拍 → [易,中,難]，每級是一串起點陣列（.src＝出自哪首）
   · cards()：節奏工坊，能用節奏卡拼出來的 4 拍小節 → [['q','e2',…]]（.src）
   · melodies(len,pool,min)：回音森林（pool＝可用的音鍵，不給就八個音都可以；min＝至少要有幾句） → [{m:[音鍵 0～7], d:[拍數], src}] */
(function(g){
'use strict';
var KEY='olm_book_v1',S=g.OLM_SONGS,DB=g.OLM_SONGDB;
var PAD={72:0,74:1,76:2,77:3,79:4,81:5,83:6,84:7};
function get(){
  try{
    var sid=sessionStorage.getItem('olm_live_sid'),c=g.OLMSave.read(KEY);
    if(!sid||!S||!DB||c.sid!==sid||!Array.isArray(c.docs)||!c.docs.length)return null;
    var had=DB.readCache(),ids={};had.forEach(function(d){ids[d.id]=1;});
    DB.register(had.concat(c.docs.filter(function(d){return d&&!ids[d.id];})));   /* register 會先撤掉舊的，所以任務的歌要一起放回去 */
    var songs=c.docs.map(function(d){return d.id;}).filter(function(id){return S.SONGS[id];});
    return songs.length?{id:c.id,name:c.name,songs:songs}:null;
  }catch(e){return null;}
}
/* 逐首展開：fn(整首的 build 結果, 歌) */
function each(fn){var b=get();if(b)b.songs.forEach(function(id){var r;try{r=S.build(id,1,S.SONGS[id].bars.length);}catch(e){return;}fn(r,S.SONGS[id]);});return !!b;}
function src(sg,bar){return '「'+sg.title+'」第 '+bar+' 小節';}
function uniq(){var seen={},out=[];return {out:out,add:function(a,s){var k=a.join();if(seen[k])return;seen[k]=1;a.src=s;out.push(a);}};}
function onsets(N){
  var u=uniq();
  function part(notes,from,len,s){   /* 從第 from 拍起 len 拍；延音線先併起來；有休止、十六分音符、跨界的不用（節奏譜畫不出來） */
    var a=[],end=0,ok=true;
    notes.forEach(function(n){
      var t=n.beatInBar-from;if(t+n.dur<=1e-9||t>=len-1e-9)return;
      if(n.rest||t<-1e-9||t+n.dur>len+1e-9)ok=false;
      if(n.cont){if(!a.length)ok=false;}else a.push(t);
      end=t+n.dur;
    });
    if(!ok||!a.length||a[0]!==0||Math.abs(end-len)>1e-9)return;
    if(a.every(function(t,i){return [.5,1,1.5,2,3,4].indexOf((i+1<a.length?a[i+1]:len)-t)>=0&&(t*2)%1===0;}))u.add(a,s);
  }
  each(function(r,sg){
    r.notes.forEach(function(n,i){var p=r.notes[i-1];n.cont=!!(p&&p.tieNext);});
    r.bars.forEach(function(b){
      if(b.beats===N)part(b.notes,0,N,src(sg,b.no));
      else if(N===2&&b.beats===4){part(b.notes,0,2,src(sg,b.no));part(b.notes,2,2,src(sg,b.no));}   /* 4/4 的小節拆成前後兩半，也能練 2 拍 */
    });
  });
  var L=u.out;if(L.length<6)return null;
  var hard=function(a){return a.length+2*a.filter(function(t){return t%1;}).length;};
  L.sort(function(a,b){return hard(a)-hard(b);});
  var k=Math.ceil(L.length/3);return [L.slice(0,k),L.slice(k,2*k),L.slice(2*k)];
}
function cards(){
  var u=uniq(),ONE={1:'q',2:'h',3:'dh',4:'w'};
  each(function(r,sg){r.bars.forEach(function(b){
    if(b.beats!==4)return;
    var a=[],N=b.notes,p=r.notes[N[0].i-1];if(p&&p.tieNext)return;
    for(var i=0;i<N.length;i++){var n=N[i],x=N[i+1];
      if(n.tieNext)return;
      if(n.rest){if(n.dur!==1)return;a.push('qr');}
      else if(ONE[n.dur])a.push(ONE[n.dur]);
      else if(n.dur===.5&&n.beatInBar%1===0&&x&&!x.rest&&!x.tieNext&&x.dur===.5){a.push('e2');i++;}
      else return;}
    if(a.some(function(t){return t!=='qr';}))u.add(a,src(sg,b.no));
  });});
  return u.out.length>=6?u.out:null;
}
function melodies(len,pool,min){
  var all=[],seen={};
  each(function(r,sg){var E=r.events;
    for(var i=0;i+len<=E.length;i++){
      var w=E.slice(i,i+len),m=w.map(function(e){return PAD[e.midi];});
      if(m.some(function(k){return k===undefined||(pool&&pool.indexOf(k)<0);})||m.every(function(k){return k===m[0];}))continue;
      if(w.some(function(e,j){return j&&Math.abs(w[j-1].beat+w[j-1].dur-e.beat)>1e-9;}))continue;   /* 中間有休止：不是同一句 */
      var d=w.map(function(e){return Math.max(.5,Math.min(2,e.dur));}),k=m.join();
      if(seen[k]){if(w[0].beatInBar||seen[k].head)continue;all.splice(all.indexOf(seen[k]),1);}
      all.push(seen[k]={m:m,d:d,src:src(sg,w[0].bar),head:!w[0].beatInBar});
    }});
  var head=all.filter(function(x){return x.head;});   /* 從小節開頭開始的比較像「課本的歌」，夠多就只用這些 */
  return head.length>=10?head:all.length>=(min||6)?all:null;
}
g.OLMBook={KEY:KEY,get:get,onsets:onsets,cards:cards,melodies:melodies};
})(window);
