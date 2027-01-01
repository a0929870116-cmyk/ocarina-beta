/* 吹奏語法回饋（純函式，不影響「全對」判定、不存檔）
   ① 音不準怎麼改 overall（見下方）② 長音穩定度（音量與音高起伏）。門檻為暫定值，☐ 待真陶笛＋手機實測調整。
   frames：[{t 秒, m 浮點 MIDI, v 該畫格 RMS}]；notes：[{midi,beat,dur}]（dur 單位＝拍） */
(function(){
'use strict';
var MIN_FRAMES=8;
function mean(a){return a.reduce(function(x,y){return x+y;},0)/a.length;}
function median(a){var t=a.slice().sort(function(x,y){return x-y;});return t[Math.floor(t.length/2)];}
function std(a){var m=mean(a);return Math.sqrt(mean(a.map(function(x){return (x-m)*(x-m);})));}

/* 分析單一長音；回傳 {kind,text} 或 null（資料不足，不給回饋） */
function analyzeLong(frames,note,S,beat,outLat){
  var s=S+note.beat*beat+outLat,end=s+note.dur*beat;
  var sel=frames.filter(function(f){return f.t>=s+0.2*beat&&f.t<=end-0.1*beat&&Math.abs((f.m-note.midi)*100)<=70&&typeof f.v==='number';});
  if(sel.length<MIN_FRAMES)return null;
  var n=sel.length,k=Math.max(3,Math.floor(n/3));
  var head=sel.slice(0,k),tail=sel.slice(n-k);
  var vh=mean(head.map(function(f){return f.v;})),vt=mean(tail.map(function(f){return f.v;}));
  var ratio=vh>0?vt/vh:1;
  var drift=(median(tail.map(function(f){return f.m;}))-median(head.map(function(f){return f.m;})))*100;
  var wob=std(sel.map(function(f){return f.m*100;}));
  if(ratio<0.6)return {kind:'weak',text:'長音後面氣變弱了，從頭到尾用一樣的氣吹'};
  if(drift<-20)return {kind:'sag',text:'長音越吹越低，氣要撐住'};
  if(drift>20)return {kind:'rise',text:'長音越吹越高，後面氣不要吹太用力'};
  if(ratio>1.6)return {kind:'push',text:'長音後面越吹越用力，試著平穩一點'};
  if(wob>25)return {kind:'wobble',text:'長音的音有點抖，放鬆一點再吹一次'};
  return {kind:'steady',text:'長音很穩，氣很平均！'};
}

/* 對所有長音（dur≥2）給一句白話回饋；沒有可分析的長音回傳 '' */
function longNoteFeedback(frames,notes,S,beat,outLat){
  var out=[];
  notes.forEach(function(n){if(n.dur>=2){var r=analyzeLong(frames,n,S,beat,outLat);if(r)out.push(r);}});
  if(!out.length)return '';
  var bad=out.filter(function(r){return r.kind!=='steady';});
  return (bad.length?bad[0]:out[0]).text;
}

/* 學生版：吹完提示「音不準怎麼改」。只看判分結果的偏差，不改判定。麥克風聽不出真正原因，文字一律用「可能」「看看」。
   rows：[{midi,bar 第幾小節,cents,miss,pitch}]，依吹奏順序。
   陶笛：氣不足偏低；該按的孔漏氣偏高。漏氣的音常停在「這個音」和「上面那個音」中間；
   已經貼近隔壁音的，分不出是漏氣還是按成別的音，就不說是手指。 */
var WHITE={0:1,2:1,4:1,5:1,7:1,9:1,11:1};
function nextWhite(m,d){var k=m+d;while(!WHITE[((k%12)+12)%12])k+=d;return Math.abs(k-m)*100;}
/* 這個人整體偏高或偏低多少（天氣冷、陶笛本身、氣的習慣都會讓全部一起偏） */
function bias(rows){var a=rows.filter(function(r){return !r.miss&&Math.abs(r.cents)<100;}).map(function(r){return r.cents;});return a.length>=4?median(a):0;}
/* 單一個音停在兩個音中間：'leak' 偏高很多、'flat' 偏低很多；分不出來回傳 '' */
function between(r,b){
  if(r.miss||r.pitch==='ok')return '';
  var c=r.cents-b;
  if(r.cents>0&&c>=40&&(r.pitch==='high'||c<=nextWhite(r.midi,1)-35))return 'leak';   /* high＝70 音分內，還認得出是這個音 */
  if(r.cents<-70&&c<=-40&&c>=-(nextWhite(r.midi,-1)-35))return 'flat';
  return '';
}
/* 整體評語（2027/1/1 使用者：用整體判斷，畫面簡潔、不容易有挫折感）：先說做到了什麼，再說一件下次可以試的事，不點名哪一個音。
   beat：節拍正確的比例 0～1；offset：整體偏晚（正）或偏早（負）幾拍。回傳 {kind,head,how} */
function overall(rows,beat,offset){
  var N=rows.length,P=rows.filter(function(r){return !r.miss;}),b=bias(rows),ok=rows.filter(function(r){return r.pitch==='ok';}).length/N;
  var off=function(s){return P.filter(function(r){return r.pitch!=='ok'&&r.cents*s>0&&Math.abs(r.cents)<100;}).length;};
  if(off(-1)>=P.length*.5)return {kind:'low',head:'整體偏低一點',how:'氣多送一點，會更準'};
  if(off(1)>=P.length*.5)return {kind:'high',head:'整體偏高一點',how:'氣放輕一點，會更準'};
  if(ok>=.9&&beat<.8)return {kind:'beat',head:'音都很準！',how:offset<=-.12?'別急，等拍子到了再吹':offset>=.12?'早一點點吹，跟上拍子':'跟著拍子，慢慢來'};
  if(ok===1)return {kind:'ok',head:'整體很準！',how:'照這樣，再吹一次'};
  var c={leak:0,low:0};P.forEach(function(r){var k=between(r,b);if(k==='leak')c.leak++;else if(k==='flat'||r.pitch==='low')c.low++;});
  var how=c.leak&&c.leak>=c.low?'手指按緊一點，會更準':c.low?'氣多送一點，會更準':'手指慢慢換，會更準';
  return {kind:c.leak&&c.leak>=c.low?'finger':c.low?'breath':'slow',head:ok>=.9?'整體很準！':ok>=.6?'大部分都吹準了！':'整首吹完了，很棒！',how:how};
}

window.OLM_FB={analyzeLong:analyzeLong,longNoteFeedback:longNoteFeedback,overall:overall,between:between,bias:bias};
})();
