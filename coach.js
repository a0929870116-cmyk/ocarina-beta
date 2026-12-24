/* 陶笛失落地圖｜陪練（coach.js，全域 OLM_COACH）：雙吐、三吐、腹振音。精靈吹一小節，玩家跟一小節，輪流
   12/25 使用者定：雙吐用 T K T K，做成陪練；腹振音＝同一個高音 Do，用力一點、輕一點輪流，再加快。
   不判對錯：舌頭怎麼動、氣從哪裡來，麥克風聽不出來。只說聽到了什麼（吐了幾下、音有沒有起伏），順不順由玩家自己選。
   這個檔只有內容和規則，沒有畫面；載入順序：songs-core.js → drills.js → coach.js。
   教法參考：pureocarinas.com 的腹振音與吐音教學、stlocarina.com 的腹振音練習；文字與題目自行編寫。 */
(function(g){
'use strict';
const D=g.OLM_DRILLS,KEY='olm_day_v1',HEAR=100;
/* steps：t 名稱、say 精靈的話、blow 要不要吹（false＝只用嘴巴念）、sy 一小節的字（每一下）、n 每一下吹哪個音；per 一拍幾下。
   腹振音用 wave＝一拍起伏幾次（.5＝兩拍一次）。 */
const rep=(s,n)=>Array(n).fill(s.split(' ')).flat();
const PLAN={
  vib:{name:'腹振音',plain:'用肚子推氣，長音就會像波浪一樣起伏',bpm:60,min:40,max:80,steps:[
    {t:'先不拿陶笛',say:'手放在肚子上，跟著拍子「ㄏㄨ、ㄏㄨ」推氣。',blow:false,sy:rep('ㄏㄨ',4),per:1},
    {t:'一拍用力，一拍輕',say:"吹高音 1，不要斷。一拍氣多一點，一拍氣少一點。",blow:true,n:["1'"],wave:.5},
    {t:'一拍一個波浪',say:'一拍裡，氣先多再少。喉嚨放鬆，用肚子推。',blow:true,n:["1'"],wave:1},
    {t:'一拍兩個波浪',say:'波浪快一點，但是小一點，聽起來就順。',blow:true,n:["1'"],wave:2},
    {t:'一拍三個波浪',say:'還是同一口氣。太緊就把速度調慢。',blow:true,n:["1'"],wave:3}]},
  dbl:{name:'雙吐',plain:'舌尖 T、舌根 K 輪流，就能吹得很快',bpm:60,min:40,max:HEAR,steps:[
    {t:'先用嘴巴念',say:'不吹，小聲念 T K T K，兩個字一樣清楚。',blow:false,sy:rep('T K',2),per:1},
    {t:'一拍一下',say:'吹同一個音，T 和 K 輪流。氣不要停。',blow:true,sy:rep('T K',2),per:1,n:['5']},
    {t:'一拍兩下',say:'T 和 K 要一樣大聲。K 通常比較弱，多留意它。',blow:true,sy:rep('T K',4),per:2,n:['5']},
    {t:'一拍四下',say:'舌頭動小一點、輕一點，就快得起來。',blow:true,sy:rep('T K T K',4),per:4,n:['5']},
    {t:'一邊換音',say:'每拍換一個音，手指和 T 一起動。',blow:true,sy:rep('T K T K',4),per:4,n:['5','6','5','4']}]},
  tri:{name:'三吐',plain:'一拍三下，用 T T K 輪流',bpm:60,min:40,max:HEAR,steps:[
    {t:'先用嘴巴念',say:'不吹，小聲念 T T K，每個字一樣長。',blow:false,sy:rep('T T K',4),per:3},
    {t:'同一個音',say:'一拍三下，第一個 T 對準拍子。',blow:true,sy:rep('T T K',4),per:3,n:['5']},
    {t:'一邊換音',say:'每拍換一個音，氣一直往前送。',blow:true,sy:rep('T T K',4),per:3,n:['5','6','5','4']}]}};
const midi=t=>g.OLM_SONGS.parseTok(t+':1').midi,off=()=>g.OLM_OCA?g.OLM_OCA.off:0;
const mem=(o,k)=>{o.co=o.co||{};const c=o.co[k]=o.co[k]||{s:0,days:[]};c.bs=c.bs||{};return c;};   /* s 從第幾步開始、bs 每一步上次選的速度、days 覺得順的日子 */
const speed=(c,k,i)=>c.bs[i]||PLAN[k].bpm;
let S=null;
/* 開始陪練。回傳 state()；還沒開放（初心者的雙吐）回傳 null */
function start(k,step){if(!D.coachOpen(k))return null;const o=D.load(),c=mem(o,k),i=step!=null?step:c.s;S={k,i,bpm:speed(c,k,i),round:0};return state();}
/* 玩家直接選速度（12/25 使用者定，用 BPM）：state().speeds 是可以選的清單；選了就記住，每一步分開記 */
function setBpm(n){if(!S)return null;const P=PLAN[S.k];S.bpm=Math.max(P.min,Math.min(P.max,Math.round(n/5)*5));const o=D.load();mem(o,S.k).bs[S.i]=S.bpm;OLMSave.patch(KEY,d=>{Object.assign(d,o);});return state();}
/* 現在這一步。hits＝這一小節每一下 {b 第幾拍,d 幾拍長,sy 字,n 音}；wave＝一拍起伏幾次（腹振音才有） */
function state(){if(!S)return null;const P=PLAN[S.k],s=P.steps[S.i],per=s.per||0,hits=per?s.sy.map((x,i)=>({b:i/per,d:1/per,sy:x,n:s.blow?s.n[Math.floor(i/per)%s.n.length]:''})):[];
  return {kind:S.k,name:P.name,plain:P.plain,step:S.i+1,total:P.steps.length,t:s.t,say:s.say,blow:s.blow,beats:4,bpm:S.bpm,speeds:Array.from({length:(P.max-P.min)/5+1},(x,i)=>P.min+i*5),hits,wave:s.wave||0,note:s.blow?s.n[0]:'',round:S.round,last:S.i===P.steps.length-1};}
/* 每跟完一輪由玩家選：again 再一次、next 下一步（速度用 setBpm 選） */
function choose(x){if(!S)return null;const P=PLAN[S.k];S.round++;if(x==='next'&&S.i<P.steps.length-1){S.i++;S.bpm=speed(mem(D.load(),S.k),S.k,S.i);S.round=0;}return state();}
/* 結束。smooth＝玩家選「順」true／「還不順」false。下次從同一步、同一個速度開始，連兩天覺得順就建議下一步；選「順」的日子累積 3 天＝這一課完成 */
function end(smooth){if(!S)return null;const P=PLAN[S.k],o=D.load(),c=mem(o,S.k);
  c.s=S.i;c.bs[S.i]=S.bpm;if(smooth&&!c.days.includes(o.d))c.days.push(o.d);if(smooth&&S.i<P.steps.length-1&&c.days.length>1)c.s=S.i+1;
  OLMSave.patch(KEY,d=>{Object.assign(d,o);});const k=S.k;S=null;D.record('coach',{},k);return info(k);}
function info(k){const P=PLAN[k],c=mem(D.load(),k);return {kind:k,name:P.name,plain:P.plain,step:c.s+1,total:P.steps.length,bpm:speed(c,k,c.s),open:D.coachOpen(k),days:Math.min(3,c.days.length),need:3,done:c.days.length>=3};}

/* 精靈示範一小節：at＝開始時間（AudioContext 秒），out＝接到哪裡。只念的步驟用短促的聲音打拍子 */
function demo(ctx,at,out){
  const s=state(),bt=60/s.bpm,O=[];out=out||ctx.destination;
  const tone=(m,t,d,pk)=>{const o=ctx.createOscillator(),k=ctx.createGain();o.type='sine';o.frequency.value=440*Math.pow(2,(m+off()-69)/12);k.gain.setValueAtTime(0,t);k.gain.linearRampToValueAtTime(pk,t+.012);k.gain.setValueAtTime(pk,t+Math.max(.02,d-.03));k.gain.linearRampToValueAtTime(0,t+d);o.connect(k);k.connect(out);o.start(t);o.stop(t+d+.02);O.push(o);return {o,k};};
  if(s.wave){const x=tone(midi(s.note),at,4*bt,.2),l=ctx.createOscillator(),a=ctx.createGain(),c=ctx.createGain(),hz=s.wave/bt;l.frequency.value=hz;a.gain.value=.05;c.gain.value=18;l.connect(a);a.connect(x.k.gain);l.connect(c);c.connect(x.o.detune);l.start(at);l.stop(at+4*bt);O.push(l);}
  else s.hits.forEach(h=>{const t=at+h.b*bt,K=h.sy==='K';tone(s.blow?midi(h.n):K?62:67,t,s.blow?h.d*bt*.86:Math.min(.09,h.d*bt*.5),K?.17:.2);});
  return {len:4*bt,stop(){O.forEach(o=>{try{o.stop();}catch(e){}});}};
}

/* 聽玩家那一小節。F＝[{t 秒,rms 音量,m 音高（MIDI，聽不到＝null）}]，每個畫格一筆。
   吐音：數音量的低谷。合成音實測每秒 8 下以內數得準（一拍四下＝120 拍），所以速度上限訂在 100。
   腹振音：找音高起伏最明顯的快慢。合成音實測 5 音分以上看得出來；6 音分以下當成平的。 */
function strokes(F){const o=[];let hi=0,lo=1e9,up=false,last=-9;for(const f of F){if(!up){if(f.rms>.02&&f.rms>lo*1.25+.004&&f.t-last>.07){o.push(f.t);last=f.t;up=true;hi=f.rms;}else if(f.rms<lo)lo=f.rms;}else{if(f.rms>hi)hi=f.rms;if(f.rms<hi*.8){up=false;lo=f.rms;}}}return o;}
function ripple(F){const P=F.filter(f=>f.m!==null&&f.m!==undefined);if(P.length<20)return null;const a=P.map(f=>f.m).sort((x,y)=>x-y),mid=a[a.length>>1],Q=P.filter(f=>Math.abs(f.m-mid)<1),mean=Q.reduce((s,f)=>s+f.m,0)/Q.length;let b={hz:0,cents:0};
  for(let hz=.3;hz<=8;hz+=.1){let c=0,s=0;Q.forEach(f=>{const w=2*Math.PI*hz*f.t;c+=(f.m-mean)*Math.cos(w);s+=(f.m-mean)*Math.sin(w);});const v=2*Math.hypot(c,s)/Q.length*100;if(v>b.cents)b={hz:+hz.toFixed(1),cents:v};}return b;}
/* 回傳一句話（不說對錯）。heard＝有沒有在吹；line＝畫波浪用的點 [{t,c 比平均高幾音分}] */
function listen(F){
  const s=state(),blew=F.filter(f=>f.rms>=.02).length>F.length*.25;
  if(!s.blow)return {heard:true,text:'',line:[]};
  if(!blew)return {heard:false,text:'沒有聽到聲音，靠近手機一點，再跟一次。',line:[]};
  if(!s.wave){const n=strokes(F).length;return {heard:true,n,need:s.hits.length,line:[],text:n>=s.hits.length*.85?'聽到清楚的 '+n+' 下。':'聽到 '+n+' 下。舌頭輕輕點，讓每一下分開。'};}
  const r=ripple(F),P=F.filter(f=>f.m!==null&&f.m!==undefined),m=P.length?P.reduce((x,f)=>x+f.m,0)/P.length:0,want=s.wave*s.bpm/60;
  const line=P.map(f=>({t:f.t,c:Math.max(-60,Math.min(60,(f.m-m)*100))}));
  if(!r||r.cents<7)return {heard:true,line,wave:0,text:'聽起來還很平，肚子再多推一點。'};
  return {heard:true,line,wave:r.hz,text:r.cents>45?'波浪很大，氣的差別小一點，音會更穩。':Math.abs(r.hz-want)<=want*.3?'聽到波浪了，也跟得上拍子。':r.hz>want?'聽到波浪了，比拍子快一點。':'聽到波浪了，比拍子慢一點。'};
}
g.OLM_COACH={PLAN,start,state,setBpm,choose,end,info,demo,listen,strokes,ripple};
})(typeof window!=='undefined'?window:globalThis);
