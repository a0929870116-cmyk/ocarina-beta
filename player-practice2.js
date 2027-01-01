/* 開放版練習頁（預覽，player-practice2.js，全域 OLM_P2）：song-practice.html 在 home=2 時使用，學生版不執行。
   使用者 12/24 選的規則：①一次看兩行，吹到哪亮到哪 ②慢練等你吹對才往下，正式吹不停 ③吹的當下只有音符變色，吹完再說哪裡要改。
   外觀沿用練習頁原本的卡片和按鈕。慢練沒有伴奏和節拍（伴奏不能停下來等人），也不算次數；正式吹才算次數、給星星糖。 */
(function(g){
'use strict';
/* 版面是「A 譜架」（使用者 12/26 選的）：譜在最上面的框裡、指法在中間、手指按的在最下面，三個畫面位置不變。規則見 README */
g.OLM_P2=function(a){
const $=a.$,KEY='olm_p2_v1',D2=g.OLM_DRILLS,TEST=a.DAY==='test'&&D2.test,SIGHT=a.DAY==='sight'&&D2.test.sight,READ=a.DAY==='read'&&D2.READ.find(x=>x.id===a.cfg.song),RHY=READ&&!a.STAFF,LITE=TEST||SIGHT||READ;   /* READ＝視譜：看五線譜，或打拍子（RHY，簡譜＋V）。指法熟悉的題目也是 day=read，但照一般練習 */
const SG=g.OLM_SONGS.SONGS[a.cfg.song]||{},REAL=a.DAY==='long'||!!(SG.slur||SG.ph||SG.art);   /* 長音、連音、換氣：要照拍子一路吹才聽得出來，預設正式吹 */
let pace=REAL||OLMSave.read(KEY).pace==='real'?'real':'slow',ovr='',box=null,rowNow=-1,test=null,skip=null,tip=null,real=null,inn0=null;
const css=document.createElement('style');
css.textContent='#p2v{overflow:hidden;position:relative}#p2v svg{overflow:visible}.p2 .p2res{display:flex;align-items:center;gap:12px;margin:0 0 10px;font-size:18px;line-height:1.4}.p2res img{height:52px;flex:none}#p2elf b{text-wrap:pretty}'
  +'#p2elf{width:100%;display:flex;align-items:center;gap:12px;background:none;border:0;padding:0;font:inherit;color:inherit;text-align:left;cursor:pointer;min-height:52px}#p2elf img{height:52px;flex:none}#p2elf span{flex:1;min-width:0}#p2elf b{display:block;font-size:18px;line-height:1.35}#p2elf small{display:block;font-size:15px;color:var(--ink-2)}#p2elf i{font-style:normal;font-size:18px}.p2 #taskCard{padding:8px 14px}.p2ck{display:flex;align-items:center;gap:10px;min-height:44px;font-size:15px;font-weight:700}.p2ck input{width:22px;height:22px;accent-color:var(--green)}'
  +'#p2why{font-size:17px;font-weight:700}.p2 #taskCard .stat{display:none}.p2.on .p2pace,.p2.on #p2hint,.p2.on #ctlCard,.p2.on .legend{display:none}.p2 .wrap{display:grid;grid-template-columns:44px minmax(0,1fr);align-items:center}.p2 .wrap::before,.p2 .wrap>*{grid-column:1/-1}html.pl .p2 .wrap::before{margin-right:0}.p2 #back{grid-column:1;width:44px;height:44px;padding:0;font-size:26px;line-height:1;text-align:left}.p2 #pageTitle{grid-column:2;margin:0;font-family:var(--head,Iansui,sans-serif);font-weight:400;font-size:25px}.p2 .card{padding:14px;margin-top:0}.p2 .legend{gap:6px 16px}.p2 #resCard{scroll-margin-bottom:calc(var(--bar,112px) + 12px)}.p2 .legend,.p2 .hint,.p2 .adv,.p2 .sum span{font-size:15px}.p2 .tag{font-size:14px}.p2 #scoreTitle{display:none}.p2 #p2set .segs{margin:10px 0 4px}'
  +'.p2pace{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}.p2pace button{font:inherit;font-size:17px;font-weight:800;min-height:50px;padding:2px 6px;line-height:1.25;border:2px solid var(--ink-2);border-radius:12px;background:#fff8;color:var(--ink);cursor:pointer}.p2pace small{display:block;font-size:15px;font-weight:500}.p2pace [aria-pressed=true]{background:var(--green);border-color:var(--ink);color:var(--green-fg)}.p2pace button:disabled{opacity:.6}'
  +'.p2go{display:grid;grid-template-columns:1fr 116px;gap:8px}.p2go[hidden]{display:none}.p2go .btn.alt{font-size:17px}'
  +'.p2 #liveBox{min-height:62px;display:flex;align-items:center;justify-content:center;gap:12px}.p2 #liveBox[hidden]{display:none}.p2 #liveBox.quiet>*{visibility:hidden}.p2 .count{font-size:38px;min-height:0}.p2 .live{min-height:0}'
  +'#p2test{display:flex;align-items:center;gap:10px;margin-top:10px;min-height:46px}#p2test .btn{flex:none;width:auto;min-height:44px;padding:4px 14px;font-size:15px}#p2test span{font-size:17px;font-weight:700}'
  +'.p2 .st{opacity:.42}.p2{--ruby:var(--amber)}#p2more:not([open])>:not(summary){display:none}'   /* 顏色只留綠（對）和橘（要改） */
  +'#p2set summary,#p2more summary{font-size:17px;font-weight:800;min-height:44px;display:flex;align-items:center;justify-content:space-between;cursor:pointer;list-style:none}#p2set summary::-webkit-details-marker,#p2more summary::-webkit-details-marker{display:none}#p2set summary::after,#p2more summary::after{content:"＋";font-size:20px}#p2set[open] summary::after,#p2more[open] summary::after{content:"－"}';
css.textContent+='.p2.on #p2ft{display:none}.p2.on #p2f,#p2f[hidden]{display:none!important}#p2f figure{text-align:center}#p2f figcaption,#p2pop b{display:block;font-size:17px;font-weight:800;margin-bottom:2px}#p2pop{position:absolute;z-index:60;padding:8px 14px;text-align:center;border:2.5px solid var(--ink);border-radius:8px;background:#FFF8E2;color:var(--ink);box-shadow:0 4px 0 #3A2A1A33}#p2pop svg{display:block;height:104px;margin:auto}#p2pop svg.w{height:150px}';
css.textContent+='#p2now{display:flex;align-items:center;justify-content:center;gap:16px;margin:8px 0 0;padding:8px 0 0;border-top:1.5px solid var(--line)}#p2now[hidden],#p2vh[hidden]{display:none}#p2now svg{height:126px;width:auto;max-width:72%}#p2now.tri svg{height:clamp(126px,calc(100vh - 535px),176px)}#p2vh{display:flex;align-items:center;gap:8px;margin:0 0 4px}#p2vh span{flex:1}#p2vh button{flex:none;width:44px;height:44px;margin:-6px -8px -6px 0;border:0;background:none;font:inherit;font-size:22px;color:inherit;cursor:pointer}#p2spd{margin:0}body.p2.on{min-height:calc(100vh + 160px)}#p2spd button{min-height:48px}.p2test .p2pace,.p2test #ctlCard,.p2test #p2l,.p2test #p2all,.p2test #p2elf i{display:none!important}.p2test .p2go{grid-template-columns:1fr}.p2read #p2l{display:flex!important}.p2read .p2go{grid-template-columns:1fr 116px}#p2lv{font:var(--t3);color:var(--ink);display:inline-flex;align-items:center;gap:8px;min-height:44px;margin:0 0 0 12px;padding:4px 14px;border:2px solid var(--ink);border-radius:8px;background:var(--gold-hi);cursor:pointer;vertical-align:middle}.p2.on #p2lv{pointer-events:none}#p2lvs{display:grid;gap:8px}#p2lvs .oc-b{display:flex;align-items:center;justify-content:space-between}';
css.textContent+='#p2fw{display:flex;align-items:flex-start;justify-content:center;gap:20px;overflow-x:auto;margin:4px 0 0;padding:6px 0 0;border-top:1.5px solid var(--line)}#p2fw:not(:has(>:not([hidden]))){display:none}#p2now{flex-direction:column;gap:2px;margin:0;padding:0;border:0;flex:none}#p2f{display:flex;gap:20px;margin:0;padding:0;border:0;background:none;flex:none}#p2f figure{margin:0!important}body:not(.on) #p2now svg,#p2f svg,#p2f svg.w{height:80px!important;width:auto;max-width:none}#p2ft{margin:6px 0 0;text-align:center}#p2vh{margin:4px 0 0}#p2vh span{text-align:center;padding-left:36px}.p2 #taskCard{padding:6px 14px}.p2 #pageTitle{padding-bottom:6px}.p2 #p2v{margin-top:-10px}.p2:not(.p2read):not(.p2sight):not(.p2test) #p2elf small{display:none}.p2.on #p2now{flex-direction:row;gap:16px}#p2set .p2pace{margin:4px 0 0}#p2set #p2test{margin:10px 0 4px;flex-wrap:wrap}#ctlCard>.p2pace{margin:0 0 10px}#ctlCard>#p2spd{margin:0 0 4px}';document.head.append(css);document.body.classList.add('p2');
/* 第一屏（12/26 使用者：雙手要拿陶笛，不能滑手機）：標題、一句話、譜、指法圖、開始吹都要看得到，矮的手機再縮一點 */
css.textContent+='#score.hid .st{display:none}#score .hl:not([opacity="0"]){opacity:1;fill:#FFD75E;stroke:var(--ink);stroke-width:1.5}.p2 #legend{display:none!important}.p2 #p2v{margin-top:-4px}#p2now{flex-direction:row;align-items:flex-start;gap:20px}.p2.on #p2now{gap:20px;align-items:flex-end}#p2fw figure{margin:0;text-align:center;min-width:0}#p2fw{overflow:visible;gap:16px}body:not(.on) #p2fw:has(#p2f:not([hidden])) .nx,.p2fix #p2now .nx,.p2fix #p2f{display:none!important}body:not(.on) #p2fw svg.w{max-width:min(150px,40vw)}.p2.on #p2now .cu svg{height:116px;max-width:46vw}.p2.on #p2now .nx svg{height:82px;max-width:34vw}.p2.on #p2now.tri .cu svg{height:clamp(116px,calc(100vh - 470px),170px)}.p2fix #p2now svg{height:88px!important}'
  +'body:not(.on):not(.p2fix) #p2fw.n3 svg.w:not(.x){height:min(72px,17.5vw)!important}body:not(.on) #p2fw.n3,#p2fw.n3 #p2f{gap:8px}'
  +'.p2 .count{font:var(--t2)}.p2dot{display:inline-flex;gap:8px;vertical-align:middle}.p2dot i{width:14px;height:14px;border-radius:50%;border:2px solid var(--ink-2)}.p2dot i.on{background:var(--gold-hi);border-color:var(--ink)}.pl-bar #goBtn[data-s]{display:grid;grid-template-columns:auto auto;gap:0 10px;align-content:center;justify-content:center}.pl-bar #goBtn[data-s]::before{grid-row:1/3;align-self:center}.pl-bar #goBtn[data-s]{line-height:1.2}.pl-bar #goBtn[data-s]::after{content:attr(data-s);font:var(--t4);line-height:1.3;white-space:nowrap}body:not(.on):not(.p2fix) #p2fw svg.w:not(.x){height:96px!important}.p2fix #p2ft{display:none}.p2fix #p2fw{margin-top:2px;padding-top:4px}.p2 #resCard{padding-top:10px;padding-bottom:10px}.p2 #resCard .p2res{margin-bottom:4px}.p2 #resCard #verdict{font:var(--t4);font-weight:700;margin:0 0 6px}.p2 #fixBox{padding-top:8px;padding-bottom:8px}.p2 #fixBox p{margin:0}.p2 #fixBox #fixGo{margin-top:8px}'
  +'@media(max-width:374px){.p2 .p2go,.p2read .p2go{grid-template-columns:minmax(0,1fr) 96px}.p2test:not(.p2read) .p2go{grid-template-columns:1fr}.p2go .btn{padding-left:4px;padding-right:4px}.pl-bar #goBtn[data-s]{column-gap:6px!important}}'
  +'@media(max-height:620px){.p2 #taskCard{padding:2px 14px}#p2elf img{height:42px}#p2elf{min-height:46px}.p2 .card{margin-bottom:8px;padding-top:10px;padding-bottom:10px}body:not(.on):not(.p2fix) #p2fw svg,body:not(.on):not(.p2fix) #p2fw svg.w:not(.x){height:66px!important}#p2ft{margin:2px 0 0}.pl-bar{padding-top:6px!important;padding-bottom:calc(6px + env(safe-area-inset-bottom,0px))!important}.p2 #p2v{margin-top:-14px}#p2vh{margin:0}#p2vh button{height:36px}#p2fw{margin-top:0}}';

/* A 譜架的版面：整頁只有譜有框，其他直接放在底色上 */
css.textContent+='html.pl body.p2.has-bar{background:#F0E3C2;padding-bottom:var(--bar,112px)}.p2 .wrap{overflow-x:clip;overflow-clip-margin:12px}.p2 .wrap{padding-top:0}html.pl .p2 .wrap::before{height:14px;margin:0 -12px 8px!important}'
  +'.p2 #back{border:0;background:none;box-shadow:none;margin:0;color:var(--ink)}.p2 #pageTitle{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;padding:0 8px 0 0!important}#p2lv{margin:0 -4px 0 0!important;padding:0 4px!important;border:0!important;background:none!important;min-height:48px!important}'
  +'html.pl .p2 #taskCard,html.pl .p2 #resCard{border:0;background:none;box-shadow:none;padding:0 8px;margin:0}html.pl .p2 #taskCard::before,html.pl .p2 #resCard::before,html.pl .p2 #ctlCard::before{display:none}#p2elf{min-height:44px;gap:10px}#p2elf img{height:40px}#p2elf b{font:var(--t3)!important}'
  +'html.pl .p2 #p2sc{background:#FBF3DC;border:3px solid var(--ink);border-radius:10px;box-shadow:0 3px 0 #3A2A1A33;padding:10px 8px;margin:6px 0 0}.p2 #p2v{margin:0!important}#p2mid{padding:0 8px}'
  +'#score .hl:not([opacity="0"]){stroke:none}'
  +'#p2vh{justify-content:center;margin:6px 0 0!important}#p2vh span{flex:none;padding:0}#p2vh button{margin:0;height:36px;width:36px;font-size:20px}#p2ft{margin:8px 0 0!important}'
  +'#p2row{display:flex;justify-content:center;gap:16px;margin-top:12px}#p2fw{border:0!important;margin:0!important;padding:0!important;gap:20px;flex:1}.p2 #p2fw figcaption{font:var(--t3)!important;color:var(--ink)}'
  +'body:not(.on):not(.p2done) #p2fw.all #p2now{display:none}body:not(.on) #p2fw.all #p2f{justify-content:space-between;width:100%;gap:8px}body:not(.on):not(.p2done) #p2fw svg:not(.w):not(.x){height:clamp(72px,calc(100vh - 592px),120px)!important}body:not(.on):not(.p2done) #p2fw.all svg.w:not(.x){height:88px!important;max-width:29vw!important}'
  /* 吹奏中 */
  +'.p2.on #back,.p2.on #pageTitle,.p2.on #taskCard,.p2done #back,.p2done #pageTitle,.p2done #taskCard,.p2.on #p2vh,.p2.on #p2ft,.p2done #p2vh,.p2done #p2ft{display:none!important}body.p2.on{min-height:0}'
  +'#p2pg{display:none;align-items:center;justify-content:center;gap:9px;height:34px}.p2.on #p2pg{display:flex}.p2.on #liveBox:not([hidden]):not(.quiet)~#p2pg{display:none}.p2.on #liveBox.quiet{display:none}.p2 #liveBox{min-height:34px!important;height:34px}#p2pg i{width:12px;height:12px;border-radius:50%;border:2px solid var(--ink-2)}#p2pg i.on{background:var(--gold-hi);border-color:var(--ink)}#p2pg u{display:block;width:200px;height:8px;border-radius:4px;border:1.5px solid var(--ink-2);overflow:hidden}#p2pg u b{display:block;height:100%;background:var(--gold-hi)}'
  +'.p2.on #p2row{margin-top:4px}.p2.on #p2now{width:100%;justify-content:space-around!important;gap:12px!important}.p2.on #p2now .cu svg{height:clamp(120px,calc(100vh - 480px),200px)!important;max-width:52vw!important}.p2.on #p2now .nx svg{height:clamp(84px,calc(100vh - 570px),116px)!important;max-width:33vw!important}.p2.on #p2now .nx figcaption{font:var(--t4)!important;color:var(--ink-2)}'
  /* 吹完 */
  +'#p2say{display:none}.p2done #p2say{display:flex}#p2say.p2res{min-height:60px;margin:8px 0 6px;padding:0 8px;font:var(--t2)!important;color:var(--ink)}#p2say img{height:56px}#p2say:not(.p2res)>*{display:none}.p2done:not(.p2fix) #p2fw{display:none}'
  +'body:not(.on):not(.p2done) #p2fw svg.w:not(.x){height:88px!important;margin:-4px auto 0}body:not(.on):not(.p2done) #p2vh:not([hidden])~#p2row svg:not(.x){height:68px!important}body:not(.on):not(.p2done) #p2fw.all #p2f:has(figure:nth-child(2):last-child){justify-content:center;gap:36px}#p2vh:not([hidden])~#p2row{margin-top:4px}.p2.on #p2now .cu svg:not(.w):not(.x) text{font-size:9px}'
  +'.p2done #p2fw{flex:none}body.p2done:not(.on) #p2now svg{height:clamp(96px,calc(100vh - 560px),136px)!important;max-width:42vw!important}.p2done #p2now figcaption{display:none!important}.p2done #p2row{align-items:center;gap:18px}html.pl .p2 #fixBox{flex:1;min-width:0;border:0;background:none;padding:0;margin:0}.p2done:not(.p2fix) #fixBox{text-align:center}#fixHead small{position:absolute;width:1px;height:1px;overflow:hidden;opacity:0}html.ty #fixHead{font:var(--t2)!important;color:var(--ink)}#fixHow{margin-top:4px!important}.p2 #fixGo{width:auto;min-height:44px;padding:4px 16px;font:var(--t3)!important;border:2px solid var(--ink-2)}'
  /* 最下面：一顆主按鈕，下面一排小動作 */
  +'html.pl .p2 .pl-bar{background:none;border:0;padding:0 24px calc(14px + env(safe-area-inset-bottom,0px))!important;pointer-events:none}.p2 .pl-bar::before{content:"";position:absolute;inset:-14px 0 0;background:linear-gradient(#F0E3C200,#F0E3C2 14px);z-index:-1}.p2 .pl-bar>div{pointer-events:auto}'
  +'#p2line,.pl-bar #verdict{font:var(--t4)!important;font-weight:500!important;color:var(--ink-2)!important;text-align:center;margin:0 0 8px!important}.p2done #p2line,.p2.on #p2line,#p2line:empty,.pl-bar #verdict:empty{display:none}.p2go{grid-template-columns:1fr!important;gap:0!important}'
  +'html.pl .p2 .p2go #goBtn,html.pl .p2 .pl-bar #dayNext{min-height:64px;border-radius:12px;border:2.5px solid var(--ink);background:#E8BC58;color:var(--ink);font:var(--t2)!important;width:100%}'
  +'.p2read #p2test{display:none}.p2read .pl-bar #p2n{font:var(--t4);font-weight:700;text-align:center;display:block;margin:0 0 6px}.p2read .pl-bar #p2n:empty,.p2read #p2line:has(+#p2n:not(:empty)){display:none}.p2done .p2lk #p2t{display:none}.p2read .p2lk button{white-space:nowrap}.p2read .p2lk #p2t{background:linear-gradient(#CDB684,#CDB684) 0 50%/1.5px 22px no-repeat}'
  +'.p2lk{display:flex;margin-top:6px}.p2lk[hidden]{display:none}.p2lk button{flex:1;min-height:48px;display:flex;align-items:center;justify-content:center;gap:8px;border:0;background:none;font:var(--t3);color:var(--ink);cursor:pointer}.p2lk button[hidden]{display:none}#p2cfg,#p2no,.p2done:has(.pl-bar #dayNext:not([hidden])) #p2all2{background:linear-gradient(#CDB684,#CDB684) 0 50%/1.5px 22px no-repeat!important}.p2lk svg{width:22px;height:22px}'
  +'.p2done #p2l,.p2done #p2no,body:not(.p2done) #p2all2,body:not(.p2done) #p2re,.p2done:has(.pl-bar #dayNext:not([hidden])) #goBtn,.p2done:has(.pl-bar #dayNext:not([hidden])) #p2cfg,.p2done:not(:has(.pl-bar #dayNext:not([hidden]))) #p2re{display:none!important}'
  +'html.pl .p2 #stopBtn{min-height:54px;border-radius:12px;border:2px solid var(--ink-2);background:none;box-shadow:none;font:var(--t3)!important;color:var(--ink)}'
  +'#resCard{min-height:1px}#p2more>summary{display:none!important}#p2more[open]{padding-top:14px}'
  /* 設定：從下面滑出的視窗 */
  +'#p2bg{position:fixed;inset:0;z-index:40;background:#2A1C0E99;border:0;display:none}.cfg #p2bg{display:block}html.pl .p2 #ctlCard{display:none}html.pl .p2.cfg #ctlCard{display:block;position:fixed;left:0;right:0;bottom:0;z-index:41;max-width:480px;margin:0 auto;max-height:86vh;overflow:auto;overscroll-behavior:contain;border-width:3px 3px 0;border-radius:14px 14px 0 0;background:#FBF3DC;padding:12px 20px calc(20px + env(safe-area-inset-bottom,0px))}#p2set summary{display:none!important}#p2top{display:flex;align-items:center;justify-content:space-between;font:var(--t2)}#p2top button{min-width:64px;min-height:48px;border:0;background:none;font:var(--t3);color:var(--ink);cursor:pointer}'
  +'#ctlCard .p2pace button{border:0!important;background:none!important;color:var(--ink)!important;border-radius:8px}#ctlCard .p2pace button small{color:var(--ink-2)!important}#ctlCard .p2pace [aria-pressed=true]{background:#FFE08A!important}#ctlCard .p2ck{justify-content:space-between;font:var(--t3);color:var(--ink)}#ctlCard .p2ck input{order:2;appearance:none;-webkit-appearance:none;flex:none;width:52px;height:30px;margin:0;border-radius:15px;background:radial-gradient(circle at 15px 50%,#FFF8E2 0 11px,transparent 12px) #CDB684;cursor:pointer}#ctlCard .p2ck input:checked{background:radial-gradient(circle at 37px 50%,#FFF8E2 0 11px,transparent 12px) var(--green)}#ctlCard .p2ck input:disabled{opacity:.5}#ctlCard select,#ctlCard .ocbtn{border:0!important;background-color:transparent!important;font:var(--t3)!important;color:var(--ink)}#ctlCard .ocbtn{text-align:left;padding-left:6px}#ctlCard #p2test .btn,#ctlCard #nlBtn{border:0;background:none;box-shadow:none;font:var(--t3)!important;color:var(--ink);padding:4px 10px;min-height:48px}#ctlCard #p2test{margin:4px 0!important;gap:4px}'
  +'@media(max-height:730px){body:not(.on):not(.p2done) #p2ft{display:none}}'
  +'@media(max-height:620px){.p2.on #p2row{margin-top:0}#p2row{margin-top:6px}html.pl .p2 #p2sc{padding:4px 8px}#p2elf img{height:34px}#p2elf{min-height:36px}#p2ft{margin:2px 0 0!important}body:not(.on):not(.p2done) #p2fw svg:not(.w):not(.x),body:not(.on):not(.p2done) #p2fw svg.w:not(.x),body:not(.on):not(.p2done) #p2fw.all svg.w:not(.x){height:clamp(44px,calc(100vh - 499px),76px)!important;margin:0 auto}body:not(.on):not(.p2done) #p2vh:not([hidden])~#p2row #p2fw svg:not(.x),body:not(.on):not(.p2done) #p2vh:not([hidden])~#p2row #p2fw.all svg.w:not(.x){height:44px!important}body:not(.on):not(.p2done):has(#p2vh:not([hidden])) #p2line{display:none}body:not(.on):not(.p2done) #p2ft{display:none}.p2 #p2v{width:min(100%,290px);margin:0 auto!important}.p2 #pageTitle,.p2 #back{min-height:40px;height:40px;padding:0 8px 0 0!important}html.pl .p2 .wrap::before{margin-bottom:0!important}html.pl .p2 .p2go #goBtn,html.pl .p2 .pl-bar #dayNext{min-height:54px}#p2line,.pl-bar #verdict{margin-bottom:4px!important}.p2lk{margin-top:0}html.pl .p2 .pl-bar{padding-bottom:calc(4px + env(safe-area-inset-bottom,0px))!important}#p2say.p2res{min-height:48px}#p2say img{height:44px}}';
/* 兩行的視窗：吹的時候自動換行。手指在譜上滑＝整頁往下滑（以前會卡在譜裡，滑不到最底）；想看後面，按「看整首譜」 */
const sc=$('score'),v=document.createElement('div');v.id='p2v';sc.before(v);v.append(sc);
/* 拍子的樣子：音符下面畫 V，一個 V 一拍。＼是前半拍、／是後半拍，所以半拍只有一筆；休止是虛線。寬度固定，吹到哪一筆就亮到哪一筆 */
let vs=[];
function vOn(){const o=OLMSave.read(KEY).v;return RHY||o==null||!!o;}   /* 精靈的話都用 V 說明長短，所以慢練、正式吹都畫；進階設定可以關掉 */
const staffOn=()=>a.STAFF||!!OLMSave.read(KEY).s5;   /* 看簡譜時預設收起五線譜 */
function drawV(el,svg){
  vs=[];if(!vOn())return;
  /* 每半拍一筆，從小節的半拍線開始算：四個 16 分音符共用一個 V */
  const dy=a.R.notes.some(n=>n.dur<.5)?17:14;a.R.notes.forEach(n=>{const y=n.ty+dy,h=11;
    for(let b=n.beat+(Math.ceil(n.beatInBar*2-1e-6)/2-n.beatInBar);b<n.beat+n.dur-1e-6;b+=.5){const inBar=n.beatInBar+(b-n.beat),x=n.bx+(b-n.beat)*n.u,w=n.u/2,down=Math.abs(inBar%1)<.01;
      const l=el('path',{d:down?`M ${x+w*.25} ${y} L ${x+w} ${y+h}`:`M ${x} ${y+h} L ${x+w*.75} ${y}`,fill:'none',stroke:'var(--ink-2)','stroke-width':1.8,'stroke-linecap':'round','stroke-dasharray':n.rest?'2 3.5':'none',opacity:n.rest?.6:.75,'data-v':n.i},svg);vs.push({l,b,rest:n.rest,on:false});}});
}
function lit(pos){vs.forEach(v=>{const on=pos>v.b+.02;if(on!==v.on){v.on=on;v.l.setAttribute('stroke',on?'var(--green)':'var(--ink-2)');v.l.setAttribute('stroke-width',on?3.6:1.8);v.l.setAttribute('opacity',on?1:v.rest?.6:.75);}});}
const rowPx=()=>v.clientWidth/a.W*a.ROW_H;
let full=false;
function fit(){v.style.height=Math.round(rowPx()*Math.min(full?999:document.body.classList.contains('p2fix')&&innerHeight<640?1:2,a.R.notes[a.R.notes.length-1].row+1)+v.clientWidth/a.W*(a.HID?4:12))+'px';}
function row(n){v.scrollTo({top:Math.max(0,n*rowPx()),behavior:'smooth'});}
addEventListener('resize',()=>{if(a.R)fit();});
const hl=e=>a.R.notes.forEach(n=>n.hl.setAttribute('opacity',e&&e.notes.includes(n)?.6:0));

/* 簡譜的大小：一拍以上的行大一點，正在吹的那一行再放大，後面的行先淡一點。同一行一樣大；只放大數字，V 和位置不動 */
function zoom(cur){
  if(!a.HID)return;const NS='http://www.w3.org/2000/svg',by=[];
  a.R.notes.forEach(n=>{(by[n.row]=by[n.row]||[]).push(n);if(n.zm)return;
    const m=n.zm=document.createElementNS(NS,'g');[...n.g.children].forEach(x=>{if(x!==n.hl&&!x.dataset.dash)m.append(x);});n.g.append(m);
    const h=n.hl;if(n.dur>=1){const w=Math.min(n.u-2,56);h.setAttribute('x',n.bx+n.u/2-w/2);h.setAttribute('width',w);}h.setAttribute('y',n.ty-38);h.setAttribute('height',vOn()?70:46);h.setAttribute('rx',7);});
  const q=a.R.song,mk=!!(q.slur||q.art||q.dyn||q.acc);   /* 上面有記號的題目：少放大一點，數字才不會頂到記號 */
  by.forEach((L,r)=>{const slow=L.every(n=>n.dur>=1),tight=L[0].u<40,k=mk?(r===cur&&slow?1.15:1):r===cur?(slow?(tight?1.2:1.45):1.1):slow&&!tight?1.2:1;
    L.forEach(n=>{const dx=n.acc&&!n.rest&&n.dur>=1&&!tight?3.5*k:0;n.zm.setAttribute('transform',`translate(${n.x+dx} ${n.ty}) scale(${k}) translate(${-n.x} ${-n.ty})`);n.zm.setAttribute('opacity',cur>=0&&r>cur?.7:1);});});
}
/* 試音：開始前才看得到現在吹的音，偏高還是偏低 */
function stopTest(){if(!test)return;cancelAnimationFrame(test.f);test=null;a.closeMic();$('p2t').textContent='試音';$('p2n').textContent='';}
async function startTest(first){   /* first＝聽到聲音時要做的事（第一次開始前的麥克風確認） */
  first=typeof first==='function'?first:null;
  if(test||a.run){stopTest();return;}
  const t=test={h:[]};
  try{await a.openMic(false);}catch(e){test=null;a.showErr(a.micError(e));return;}
  if(test!==t){a.closeMic();return;}
  a.showErr('');$('p2t').textContent='好了';$('p2n').textContent=first?'':'吹一個長音…';let heard=0;
  (function f(){if(test!==t)return;t.f=requestAnimationFrame(f);if(!a.ctx)return;const m=hear(t);if(m==null)return;const k=Math.round(m),c=Math.round((m-k)*100);if(first){if(++heard===8)first();return;}
    $('p2n').textContent='你吹的是「'+a.jpName(k)+'」'+(Math.abs(c)<=15?'，很準':c>0?'，偏高一點':'，偏低一點');})();
}
/* 聽一個畫格：回傳音高（C 調記譜），沒聽到回 null */
function hear(o){
  a.an.getFloatTimeDomainData(a.buf);let q=0;for(let i=0;i<a.buf.length;i++)q+=a.buf[i]*a.buf[i];o.rms=Math.sqrt(q/a.buf.length);
  const p=o.rms>=.012?a.detectPitch(a.buf,a.ctx.sampleRate):null;
  if(!p||p.clarity<.85){o.h=[];return null;}
  o.h.push(69+12*Math.log2(p.freq/440)-a.OCT);if(o.h.length>3)o.h.shift();return o.h.length<3?null:a.median(o.h);
}

/* 慢練：停在這個音，吹對而且吹夠長才往下；吹成別的音就變橘色 */
async function start(){
  stopTest();a.showErr('');$('goBtn').disabled=true;
  try{await a.openMic(false);}catch(e){a.showErr(a.micError(e));$('goBtn').disabled=false;return;}
  g.Sfx&&Sfx.mic(true);a.keepAwake(true);a.resetPaint();
  const t=a.ctx.currentTime,r={slow:true,done:false,h:[],k:0,ok0:0,okT:0,bad:0,since:t,gap:false,top:0,hard:{},beat:60/a.OLM_SET.bpm(),tol:parseFloat($('tol').value)};
  a.run=r;$('resCard').hidden=true;$('goBtn').disabled=false;begin();$('stopBtn').textContent='先停下來';a.segLock(true);a.OLM_SET.lock(true);a.notifyParent(true);
  $('liveBox').hidden=true;step(r);tick();
}
function unstuck(){skip.hidden=tip.hidden=real.hidden=true;}
function step(r){const e=a.R.events[r.k];now(e.notes[0]);hl(e);at(e.notes[0]);unstuck();r.ok0=0;r.bad=0;r.since=a.ctx.currentTime;}
function next(r,color){
  const e=a.R.events[r.k];e.notes.forEach(n=>a.paintNote(n,color,''));if(color==='var(--green)')pop(e);r.k++;
  const x=a.R.events[r.k];if(!x){finish(r);return;}
  r.gap=x.midi===e.midi;r.top=r.rms||0;r.prev=e.midi;step(r);
}
function tick(){
  const r=a.run;if(!r||!r.slow||r.done)return;
  a.raf=requestAnimationFrame(tick);
  const now=a.ctx.currentTime,e=a.R.events[r.k],m=hear(r);
  if(now-r.since>(r.k?6:9)&&skip.hidden)stuck(r);   /* 第一個音多等一下：還在把陶笛拿起來 */
  if(!r.ok0||now-r.okT>.12)lit(e.beat);
  if(r.gap){r.top=Math.max(r.top,r.rms);if(r.rms<Math.max(.012,r.top*.6)){r.gap=false;r.h=[];}return;}   /* 同一個音連吹：要聽到中間斷開 */
  if(m==null){if(r.ok0&&now-r.okT>.12)r.ok0=0;r.bad=0;return;}
  /* 自己選調時，陶笛可能剛好高或低八度：同一個音穩穩差八度 0.6 秒就換過去，不算吹錯；連續對三個音才確認 */
  if(a.OCA.auto){
    const d=[12,-12].find(d=>Math.abs(m-e.midi-d)<=.8);
    if(d){if(r.octD!==d||now-r.octL>.15){r.octD=d;r.oct0=now;}r.octL=now;if(now-r.oct0>=.6&&a.OCA.shift(d)){a.OCT=a.OCA.off;r.h=[];r.octD=0;low();}return;}
    if(r.k-(r.skips||0)>=3)a.OCA.sure();
  }
  if(Math.abs(m-e.midi)*100<=r.tol){
    r.bad=0;if(!r.ok0||now-r.okT>.12)r.ok0=now;r.okT=now;
    const need=Math.max(.15,e.dur*(e.cut?.45:.85)*r.beat);lit(e.beat+Math.min(1,(now-r.ok0)/need)*e.dur);
    if(now-r.ok0>=need)next(r,r.hard[r.k]?'var(--amber)':'var(--green)');
  }else{
    if(r.ok0&&now-r.okT>.12)r.ok0=0;
    if(r.prev!=null&&Math.abs(m-r.prev)<.6)return;   /* 上一個音的尾巴，不算吹錯 */
    if(!r.bad)r.bad=now;else if(now-r.bad>.3&&!r.hard[r.k]){r.hard[r.k]=1;e.notes.forEach(n=>a.paintNote(n,'var(--amber)',''));}
  }
}
/* 卡住：先怪收音，不怪人；不會自動跳過。跳過兩個音以後，也可以改成不等人的吹法 */
function stuck(r){skip.hidden=tip.hidden=false;tip.textContent=(r.skips||0)>=2?'今天收音不太順，可以改成正式吹，不會停下來等。':'可能是手機沒聽清楚，靠近一點再吹。';real.hidden=(r.skips||0)<2;}
function finish(r){
  lit(-1);now(a.R.notes[0]);  g.Sfx&&Sfx.mic(false);r.done=true;a.run=null;hl(null);a.doneUi();a.notifyParent(false);
  const c={};Object.keys(r.hard).forEach(k=>{const m=a.R.events[k].midi;c[m]=(c[m]||0)+1;});const t=Object.keys(c).length,q=t?a.R.events[Math.min(...Object.keys(r.hard).map(Number))]:null;
  $('resCard').hidden=false;$('verdict').textContent='慢練完成！';elfSay('一個一個走完了，好穩！');$('verdict').style.color='var(--green)';
  document.querySelector('#resCard .sum').hidden=true;$('offTxt').textContent='';$('errList').innerHTML='';$('dayNext').hidden=true;
  $('fixBox').hidden=false;$('fixHead').textContent=!t&&r.skips?'跳過了 '+r.skips+' 個音':t?'第 '+q.bar+' 小節第 '+(a.R.events.filter(x=>x.bar===q.bar).indexOf(q)+1)+' 個音，「'+NM(q.notes[0])+'」剛才吹錯過':'每個音都吹對了';$('fixHow').textContent=t?'看圖按好，再正式吹一次。':'跟著拍子，正式吹一次。';
  const b=$('fixGo');b.hidden=false;b.textContent='正式吹一次';b.onclick=()=>{setPace('real');a.startRun();};
  tired();
  show(null,q);
}

const SAYH=$('resCard').querySelector('h2');SAYH.id='p2say';   /* 吹完時精靈說的那一句，放在譜的上面 */
/* 開始、結束時共用的畫面 */
/* 結果緊接在譜的下面，一眼看到顏色和要改的事；譜停在要改的那一行 */
function show(res,e){
  const w=res&&(!LITE||READ)?a.firstFix(res):e?{e}:null,n=w&&w.e.notes[0];v.scrollTop=0;document.body.classList.add('p2done');zoom();
  if(n){hl(w.e);nowI=-1;now(n);document.body.classList.add('p2fix');fit();v.scrollTop=n.row*rowPx();}   /* 第一個要改的音：亮起來，指法圖也換成它 */
  const h=$('fixHead'),t=h.textContent,k=t.search(/個音，/);if(k>0){h.innerHTML='<small></small><span style="font-size:0">，</span><b></b>';h.children[0].textContent=t.slice(0,k+2);h.children[2].textContent=t.slice(k+3);}
  $('goBtn').textContent='再吹一次';$('goBtn').removeAttribute('data-s');scrollTo(0,0);
}
function begin(){if(!vh.hidden)seenV();left=0;clean();document.body.classList.remove('cfg');fit();clearInterval(lookT);stopTest();quiet();document.body.classList.add('on');rowNow=-1;box.hidden=true;$('p2test').hidden=true;$('goBtn').hidden=true;$('stopBtn').hidden=false;if(full)$('p2all').click();$('liveBox').classList.remove('quiet');v.style.touchAction='none';row(0);
  document.querySelectorAll('.p2pace button').forEach(b=>{b.disabled=true;});pg(-1);zoom(0);scrollTo(0,0);}
function clean(){document.body.classList.remove('p2fix','p2done');$('fixBox').hidden=true;$('dayNext').hidden=true;$('verdict').textContent='';$('p2more').open=false;}
/* 吹到第幾小節：短的用圓點，長的用一條線 */
function pg(b){const q=$('p2pg'),L=a.R.bars,i=L.findIndex(x=>x.no===b);if(L.length<=8)q.innerHTML=L.map((x,k)=>'<i'+(k<=i?' class="on"':'')+'></i>').join('');else q.innerHTML='<u><b style="width:'+Math.round((i+1)/L.length*100)+'%"></b></u>';}
function end(){document.body.classList.remove('on');zoom();ovr='';unstuck();box.hidden=false;$('p2test').hidden=false;v.style.touchAction='';document.querySelectorAll('.p2pace button').forEach(b=>{b.disabled=false;});}
function at(n){if(!n)return;now(n);$('liveBox').classList.add('quiet');pg(n.bar);if(n.row!==rowNow){rowNow=n.row;row(n.row);zoom(n.row);}}
/* 正式吹：每個音吹過去就上色，和吹完的判分用同一套規則 */
function paint(r,pos){
  r.pk=r.pk||0;const e=r.R.events[r.pk];if(!e||pos<e.beat+e.dur+.35)return;r.pk++;
  const x=a.judge(r.frames,r.amps,r.S,r.beat,r.outLat,r.tol,[e])[0];const c=a.colorOf(x);e.notes.forEach(n=>a.paintNote(n,c,''));if(c==='var(--green)')pop(e);
}
/* 吹對的音：數字亮一下再回來，四分之一秒，不擋譜、不出聲（出聲會被麥克風收進去） */
const CALM=g.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
function pop(e){if(!e.notes[0].num)return;const t=a.STAFF?e.notes[0].head:e.notes[0].num;if(CALM||!t.animate)return;if(a.STAFF){t.animate([{strokeWidth:1.6},{strokeWidth:7,stroke:'#D9982A'},{strokeWidth:1.6}],{duration:280,easing:'ease-out'});return;}   /* 五線譜的音符頭本身有旋轉，不能再縮放 */t.style.transformBox='fill-box';t.style.transformOrigin='center';t.animate([{transform:'scale(1)'},{transform:'scale(1.4)',fill:'#D9982A'},{transform:'scale(1)'}],{duration:280,easing:'ease-out'});}
/* 結果頁的標題換成精靈說一句話，看這次吹得怎樣，也和自己上次比 */
function elfSay(t){const h=SAYH;h.className='p2res';h.innerHTML='<img src="assets/tour/elf.webp" alt=""><span></span>';h.lastChild.textContent=t;}
/* 長音和拍子題：先說聽得到的那一件事（尾巴有沒有掉、有沒有吹滿），drills.js 沒把握時才說原本那句 */
let heard=null;
function judgeSay(res,s,whole){
  if(!s.counted)return '沒關係，不是你的問題。';
  const f=heard&&D2.feel?D2.feel(a.DAY,{song:a.cfg.song,frames:heard.frames,amps:heard.amps,S:heard.S,beat:heard.beat,outLat:heard.outLat,EV:heard.R.events}):'';heard=null;
  const N=res.length,ok=res.filter(r=>a.colorOf(r)==='var(--green)').length,bad=res.filter(r=>!r.miss&&a.colorOf(r)!=='var(--green)').length,k='b_'+a.cfg.song,old=OLMSave.read(KEY)[k];
  if(!whole)OLMSave.patch(KEY,o=>{o[k]=ok;});
  if(f)return f;
  if(ok===N)return '每個音都對！';
  if(!whole&&old!=null&&ok>old)return '比上次進步了！';
  if(!bad)return '聽得到的音都對了！';
  if(bad<=Math.max(1,N*.12))return '快成了！';
  /* 先說整體，不報數量；要改的那一個音在譜的下面說（2027/1/1） */
  const H=res.filter(r=>!r.miss),off=p=>H.filter(r=>r.pitch===p).length>=H.length*.5;
  if(off('low'))return '整體偏低';
  if(off('high'))return '整體偏高';
  return ok>=N*.5?'大部分都對了！':'慢慢來，再一次';
}
/* 倒數：不寫數字（像音符），用圓點一顆一顆減少，最後一拍寫「吸氣」 */
function count(n,all,listen){const c=$('count');c.textContent=listen?'':n===1?'吸氣':'準備';const d=document.createElement('span');d.className='p2dot';d.setAttribute('aria-hidden','true');for(let i=0;i<all;i++){const x=document.createElement('i');if(i<n)x.className='on';d.append(x);}$('live').replaceChildren(d);}
/* 開始鈕下面一行小字：現在是哪一種吹法、多快。要改再進「進階設定」 */
function setLine(){if(TEST||SIGHT)return;const l=$('p2line');if(l)l.textContent=pace==='slow'?'慢練，等你吹對':'跟拍子・BPM '+a.OLM_SET.bpm();}
const goTxt=()=>'開始吹';
function setPace(p,save){pace=p;$('goBtn').textContent=goTxt();setLine();if(save)OLMSave.patch(KEY,o=>{o.pace=p;});if(a.R&&a.SIG!==vOn()+'/'+staffOn()){a.redraw();fit();}const vb=$('p2vb');if(vb)vb.checked=vOn();document.querySelectorAll('.p2pace [data-p]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.p===p)));vHint();const h=document.querySelector('#p2hint');h.textContent=p==='slow'?'吹對了才會往下，不用趕。':'跟著拍子一路吹完，吹完再看哪裡要改。';}
/* 換成比較低的陶笛後：和伴奏同一個音域，麥克風分不開，所以關掉伴奏 */
function low(){const b=$('p2acc'),m=$('psMode');if(!b||!a.OCA.soloOnly||b.dataset.off)return;b.checked=false;b.disabled=true;b.dataset.off=1;b.parentNode.append('（這支先不配伴奏）');m.value='solo';m.dispatchEvent(new Event('change'));}
/* 指法（12/25 使用者）：有升降音才出現小紙條，只畫這一段用到的；點任何一個音，也看得到那個音怎麼按。
   圖在 fingering.js；還沒核對的陶笛拿不到圖，就什麼都不顯示。測程度、視譜不給看 */
const FG=(n,p)=>TEST||SIGHT||!n||n.rest||!g.OLM_FING?null:OLM_FING.svg(a.OCA.hole,n.midi,0,p?p.midi:null),NM=n=>{const u=n.midi>=84?'高音 ':n.midi<72?'低音 ':'';return u+(n.acc>0?'♯':n.acc<0?'♭':'')+n.deg;};
/* 目前要吹的音怎麼按：固定放在兩行譜的正下方，不蓋住譜；音換了圖跟著換。還沒開始吹時，先看第一個音；休止時先看下一個音 */
const nowBox=document.createElement('div');nowBox.id='p2now';nowBox.className=a.OCA.hole===99?'tri':'';nowBox.hidden=true;let nowI=-1;
function now(n){
  if(n&&n.rest)n=a.R.notes.find(x=>x.i>n.i&&!x.rest)||null;const s=FG(n);nowBox.hidden=!s;if(!s){nowI=-1;return;}
  if(nowI===n.i+(a.run?.5:0))return;nowI=n.i+(a.run?.5:0);const x=a.R.notes.find(x=>x.i>n.i&&!x.rest),F=(c,t,s)=>{const f=document.createElement('figure');f.className=c;f.innerHTML='<figcaption></figcaption>'+s;f.firstChild.textContent=t;return f;};
  nowBox.replaceChildren(F('cu',(a.run?'現在':'')+(a.STAFF?'這個音':(a.run?' ':'')+NM(n)),s));if(x)nowBox.append(F('nx','下一個'+(a.STAFF?'':' '+NM(x)),FG(x,n)));   /* 旁邊預告下一個音，圈出要動的孔 */
}
/* 第一次看到 V：譜的上面說一句；按 × 或開始吹就收起來，之後不再出現（設定裡的「音符下面畫 V」還是有寫） */
const vh=document.createElement('p');vh.id='p2vh';vh.hidden=true;vh.innerHTML='<span>V＝一拍，音吹滿幾個 V 就是幾拍</span><button type="button" aria-label="知道了，收起">×</button>';vh.lastChild.onclick=()=>seenV();
function vHint(){vh.hidden=!vOn()||!!OLMSave.read(KEY).vh;}
function seenV(){vh.hidden=true;if(hintEl)hintEl.hidden=!!OLMSave.read(KEY).ft||!a.R.notes.some(n=>FG(n));OLMSave.patch(KEY,o=>{o.vh=1;});}
let slip=null,fpop=null,hintEl=null;
/* 這一段用到的升降音，接在「第一個音」的旁邊；吹奏中只留現在這個音（使用者 12/26：「排版太亂」，指法圖只留譜下面這一處） */
function slipUi(){
  if(!slip){slip=document.createElement('div');slip.id='p2f';nowBox.after(slip);const w=document.createElement('div');w.id='p2fw';nowBox.before(w);w.append(nowBox,slip);}
  const L=[],f0=a.R.notes.find(n=>!n.rest);a.R.notes.forEach(n=>{if(!n.rest&&n.acc&&n.midi!==(f0&&f0.midi)&&!L.some(x=>x.midi===n.midi)&&FG(n))L.push(n);});L.sort((x,y)=>x.midi-y.midi);L.splice(2);
  /* 只用到三個音以內（運指）：三個都畫，由低到高，圈出和前一個不同的孔 */
  const U=[];a.R.notes.forEach(n=>{if(!n.rest&&!U.some(x=>x.midi===n.midi))U.push(n);});const all=!a.STAFF&&U.length<=3&&U.length>1&&U.every(n=>FG(n));if(all)L.splice(0,9,...U.sort((x,y)=>x.midi-y.midi));$('p2fw').classList.toggle('all',all);
  slip.hidden=!L.length;$('p2fw').classList.toggle('n3',L.length>1);slip.innerHTML='';L.forEach((n,i)=>{const f=document.createElement('figure');f.innerHTML='<figcaption></figcaption>'+FG(n,all?L[i-1]:f0);f.firstChild.textContent=a.STAFF?'有 '+(n.acc>0?'♯':'♭')+' 的音':NM(n);slip.append(f);});
  /* 譜的下面最多一句話：先是 V 的說明，收起來後才提醒可以點音符，點過就不再出現 */
  if(!hintEl){hintEl=document.createElement('p');hintEl.id='p2ft';hintEl.textContent='點一下音符，看手指怎麼放。';$('p2row').after(hintEl);}
  hintEl.hidden=!vh.hidden||!!OLMSave.read(KEY).ft||!a.R.notes.some(n=>FG(n));
}
function unpop(){if(fpop){fpop.remove();fpop=null;hl(null);}}
function finger(n){
  const old=fpop&&fpop.n;unpop();const s=FG(n);if(!s||old===n.i||a.run)return;
  if(hintEl&&!hintEl.hidden){hintEl.hidden=true;OLMSave.patch(KEY,o=>{o.ft=1;});}
  fpop=document.createElement('div');fpop.n=n.i;fpop.id='p2pop';fpop.setAttribute('role','status');fpop.innerHTML='<b></b>'+s;fpop.firstChild.textContent=a.STAFF?'這個音這樣按':NM(n);document.body.append(fpop);n.hl.setAttribute('opacity',.6);
  /* 不蓋住正在看的那一行：放在那一行的下面，放不下就放上面 */
  const q=n.g.getBoundingClientRect(),h=fpop.offsetHeight,w=fpop.offsetWidth,vb=v.getBoundingClientRect(),top=vb.top+n.row*rowPx()-v.scrollTop,bar=inn0?inn0.getBoundingClientRect().top:innerHeight,dn=top+rowPx()+4;
  fpop.style.left=Math.max(8,Math.min(innerWidth-w-8,q.left+q.width/2-w/2))+scrollX+'px';fpop.style.top=(dn+h<bar?dn:Math.max(4,top-h-4))+scrollY+'px';
}
document.addEventListener('click',e=>{if(fpop&&!e.target.closest('#p2pop')&&!(a.R&&a.R.notes.some(n=>n.g&&n.g.contains(e.target))))unpop();});
function mount(inn){
  /* ① 今天練這段是為了什麼 */
  let w=null;try{w=JSON.parse(sessionStorage.getItem('olm_why')||'null');}catch(e){}
  const SO=g.OLM_SONGS.SONGS[a.cfg.song]||{};const y=document.createElement('div');y.id='p2why';y.textContent=TEST?(TEST.state()||{}).name:SIGHT?(a.STAFF?'看五線譜':'看簡譜')+'吹吹看':READ?READ.t||'':w&&w.t&&w.id===a.cfg.song?w.t:SO.why||SO.learn||'慢練到每個音都對，再正式吹一次';if(/_e$/.test(a.cfg.song))y.textContent=y.textContent.replace(/。?$/,'。')+'簡單版只留主要的音。';$('taskCard').prepend(y);
  levels();
  /* ② 慢練／正式吹，放在譜的上面 */
  const p=document.createElement('div');p.className='p2pace';p.setAttribute('role','group');p.setAttribute('aria-label','怎麼練');
  p.innerHTML='<button type="button" data-p="slow">慢練<small>等你吹對</small></button><button type="button" data-p="real">正式吹<small>不會停</small></button>';
  p.onclick=e=>{const b=e.target.closest('button');if(b&&!a.run)setPace(b.dataset.p,!REAL);};v.after(vh,nowBox);
  /* ③ 試音 */
  const t=document.createElement('div');t.id='p2test';t.innerHTML='<button type="button" class="btn alt" id="p2t">試音</button><button type="button" class="btn alt" id="p2all" aria-pressed="false">看整首譜</button><span id="p2n" role="status"></span>';v.after(t);$('p2t').onclick=startTest;const all=$('p2all');all.onclick=()=>{full=!full;all.textContent=full?'只看兩行':'看整首譜';all.setAttribute('aria-pressed',String(full));fit();v.scrollTop=0;};
  /* ④ 開始吹、聽示範 */
  box=document.createElement('div');box.className='p2go';const l=document.createElement('button');l.type='button';l.className='btn alt';l.id='p2l';l.textContent='聽示範';l.onclick=()=>{if(a.run)return;stopTest();ovr='listen';a.startRun();};
  inn.insertBefore(box,$('stopBtn'));const lk=document.createElement('div'),I=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+d+'</svg>',B=(id,t,ic,f)=>{const b=document.createElement('button');b.type='button';b.id=id;b.innerHTML=(ic?I(ic):'')+'<span></span>';b.lastChild.textContent=t;b.onclick=f;return b;};lk.className='p2lk';
  l.className='';l.innerHTML=I('<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>')+'聽示範';
  const cfg=on=>{if(a.run)return;stopTest();unpop();document.body.classList.toggle('cfg',on);if(on)$('p2top').querySelector('button').focus({preventScroll:true});else $('p2cfg').focus({preventScroll:true});};
  lk.append(l,B('p2re','再吹一次','',()=>$('goBtn').click()),B('p2all2','看每個音','',()=>{const m=$('p2more');m.open=!m.open;if(m.open)m.scrollIntoView({behavior:'smooth',block:'start'});else scrollTo({top:0,behavior:'smooth'});}));
  if(!LITE)lk.append(B('p2cfg','設定','<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="2.600"/><circle cx="8" cy="17" r="2.600"/>',()=>cfg(true)));
  const ln=document.createElement('p');ln.id='p2line';box.append($('goBtn'),lk);box.before(ln);if(!TEST&&!SIGHT){ln.after($('verdict'));box.before($('dayNext'));}else lk.hidden=true;
  const tp=document.createElement('div'),bg=document.createElement('button');tp.id='p2top';tp.innerHTML='<b style="font:inherit">設定</b><button type="button">好了</button>';tp.lastChild.onclick=()=>cfg(false);bg.id='p2bg';bg.type='button';bg.setAttribute('aria-label','關閉設定');bg.onclick=()=>cfg(false);document.body.append(bg);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('cfg'))cfg(false);});
  skip=document.createElement('button');skip.type='button';skip.className='btn alt';skip.hidden=true;skip.id='p2skip';skip.textContent='先跳過這個音';skip.style.margin='0 0 10px';skip.onclick=()=>{const r=a.run;if(r&&r.slow){r.skips=(r.skips||0)+1;delete r.hard[r.k];next(r,'var(--ink-2)');}};inn.insertBefore(skip,$('stopBtn'));
  tip=document.createElement('p');tip.id='p2tip';tip.setAttribute('role','status');tip.hidden=true;tip.style.cssText='margin:0 0 8px;font-size:16px;font-weight:700;text-align:center';skip.before(tip);
  real=document.createElement('button');real.type='button';real.className='btn alt';real.id='p2real';real.hidden=true;real.textContent='改成正式吹';real.style.margin='0 0 10px';real.onclick=()=>{$('stopBtn').click();setPace('real');a.startRun();};skip.after(real);$('stopBtn').style.marginTop=0;
  /* 速度、伴奏收進「調整」 */
  const d=document.createElement('details');d.id='p2set';d.innerHTML='<summary>進階設定</summary>';const c=$('ctlCard'),h=c.querySelector(':scope > .hint');h.id='p2hint';h.hidden=false;h.style.margin='8px 0 0';d.append($('segs'),$('setBox'));h.hidden=true;
  /* 平常只看到兩個速度；段落、陶笛、伴奏、BPM、樂器、音量都收在「進階設定」 */
  const sp=document.createElement('div');sp.id='p2spd';sp.className='p2pace';sp.setAttribute('role','group');sp.setAttribute('aria-label','速度');sp.innerHTML='<button type="button" data-s="1">慢一點</button><button type="button" data-s="0">正常速度</button>';
  sp.onclick=e=>{const b=e.target.closest('button');if(b&&!a.run)a.OLM_SET.setSlow(b.dataset.s==='1');};a.OLM_SET.onRender=()=>{setLine();sp.querySelectorAll('button').forEach(b=>{b.setAttribute('aria-pressed',String((b.dataset.s==='1')===a.OLM_SET.slow));b.disabled=a.OLM_SET.locked;});};sp.hidden=true;c.append(d);d.open=true;c.prepend(tp);d.querySelector('summary').after(h,p,sp);if(!LITE)sp.after($('p2test'));c.before($('resCard'));document.body.append(c);   /* 結果緊接在譜的下面，設定放最後 */
  const m=$('psMode');[...m.options].forEach(o=>{if(o.value==='listen')o.remove();});if(a.OLM_SET.mode==='listen'){m.value=m.options[0].value;m.dispatchEvent(new Event('change'));}
  /* 伴奏只留一個開關（使用者 12/24）：開＝只有伴奏、旋律自己吹；關＝只有節拍聲。原本的選單藏起來，由開關控制 */
  const mr=m.closest('.ps-row'),ac=document.createElement('label'),low=![...m.options].some(o=>o.value==='acc'),setM=x=>{m.value=x;m.dispatchEvent(new Event('change'));};mr.style.display=$('psTip').style.display='none';
  ac.className='p2ck';ac.innerHTML='<input type="checkbox" id="p2acc" role="switch"><span>跟伴奏吹</span>';if(low)ac.append('（這支先不配伴奏）');mr.before(ac);const ab=$('p2acc');if(a.OLM_SET.mode==='follow')setM('acc');ab.checked=a.OLM_SET.mode==='acc';ab.disabled=low;if(low)ab.dataset.off=1;ab.onchange=()=>{if(a.run){ab.checked=!ab.checked;return;}setM(ab.checked?'acc':'solo');};
  a.OLM_SET.useBpm();
  const bar=inn0=inn.parentNode,size=()=>document.body.style.setProperty('--bar',bar.offsetHeight+'px');size();if(g.ResizeObserver)new ResizeObserver(size).observe(bar);
  const k=document.createElement('label');k.className='p2ck';k.innerHTML='<input type="checkbox" id="p2vb" role="switch"><span>音符下面畫 V（V＝一拍）</span>';$('setBox').after(k);
  $('p2vb').onchange=e=>{if(a.run){e.target.checked=vOn();return;}const on=e.target.checked;OLMSave.patch(KEY,o=>{o.v=on;});a.redraw();fit();};
  const k5=document.createElement('label');k5.className='p2ck';k5.innerHTML='<input type="checkbox" id="p2s5" role="switch"><span>數字上面也畫五線譜</span>';if(!a.STAFF)k.after(k5);k5.firstChild.checked=staffOn();k5.firstChild.onchange=e=>{if(a.run){e.target.checked=staffOn();return;}const on=e.target.checked;OLMSave.patch(KEY,o=>{o.s5=on;});a.redraw();fit();now(a.R.notes[0]);};
  /* 譜的框裡只有譜；拍子提示、指法、要改的事放在框的下面 */
  const K=v.closest('.card'),md=document.createElement('div'),rw=document.createElement('div'),pq=document.createElement('div');K.id='p2sc';md.id='p2mid';rw.id='p2row';pq.id='p2pg';pq.setAttribute('aria-hidden','true');K.after(md);K.before(SAYH);md.append(vh,$('liveBox'),pq,rw);rw.append(nowBox,$('fixBox'));
  elf();latUi();$('goBtn').textContent=goTxt();fit();setPace(pace);slipUi();if(LITE)$('p2row').after($('p2test'));now(a.R.notes[0]);a.OLM_SET.onRender();
}
/* 「音符吹多長？」和「試音」放同一排 */
function help(b,h){b.style.cssText='margin-top:10px';$('p2set').append(b);h.style.display='none';}
/* 陶笛精靈：每首歌只講一個節奏，一句話。點一下，譜上那個音會亮，也聽得到要吹多長。
   [第幾小節, 音長, 句子]；練習題沒有指定，依題目裡的音長自動選一句 */
const SAY={gstar:[2,2,'每句最後一個音，記得吹滿 2 個 V。'],gmary:[8,4,'句尾那個音最長，吹滿 4 個 V。'],gjoy:[4,1.5,'數字後面的點，代表吹 1.5 個 V。'],pgrace:[2,.5,'底下有線的兩個音，合起來吹 1 個 V。'],pwind:[4,3,'吹滿 3 個 V，遇到 0 就休息 1 個 V。'],pgreen:[8,3,'這句結尾的音，吹滿 3 個 V 就好。'],
  plondon:[1,1.5,'數字後面有點，吹 1.5 個 V。'],pminuet:[1,.5,'底下有線的音，兩個合起來 1 個 V。'],pcanon:[5,.5,'這裡每個音，都只吹半個 V。'],ptell:[2,.5,'短的音，兩個合起來 1 個 V。'],pauld:[2,1.5,'有點的音吹 1.5 個 V，再接半個。'],pscarb:[1,2,'先吹 2 個 V，再吹 1 個 V。'],prain:[1,.5,'兩個短音合起來，吹 1 個 V。'],pjingle:[1,2,'短、短、長，長的吹 2 個 V。'],psilent:[2,3,'這個音要吹滿 3 個 V。']};
const AUTO={mix:'先一拍一個音，再加快。',four:'四個音，吹在一個 V 裡。',half:'底下有線的音，只要吹半個 V。',tie:'弧線連起的兩個音，一口氣吹 8 個 V。',all4:'每個音都要吹滿 4 個 V。',long:n=>'最長的那個音，吹滿 '+n+' 個 V。'};
function lesson(){
  const E=a.R.events,x=SAY[a.cfg.song],near=(d,bar)=>E.find(e=>e.dur===d&&e.bar===bar)||E.find(e=>e.dur===d);
  if(x){const e=near(x[1],x[0]);if(e)return {t:x[2],e};}
  const y=a.R.song&&a.R.song.rhy;if(y&&y.say){const L=E.filter(e=>e.bar===y.bar),e=L.find(e=>e.dur===y.dur)||L[0]||near(y.dur);if(e)return {t:y.say,e};}   /* 歌曲資料裡指定的那一個節奏 */
  const D=E.map(e=>e.dur),mx=Math.max(...D);
  if(D.includes(.25)&&D[0]>=1)return {t:AUTO.mix,e:E[0]};   /* 運指：第一小節是打散的，一拍一個音 */
  if(D.includes(.25))return {t:AUTO.four,e:near(.25)};
  if(mx>=8)return {t:AUTO.tie,e:near(8)};
  if(D.includes(.5)&&(a.DAY==='tongue'||!D.some(d=>d>=2)))return {t:AUTO.half,e:near(.5)};
  if(D.every(d=>d===4))return {t:AUTO.all4,e:E[0]};
  return {t:AUTO.long(mx),e:near(mx)};
}
let demo=0,ac=null;
function quiet(){cancelAnimationFrame(demo);demo=0;if(ac){try{ac.close();}catch(e){}ac=null;}if(a.R){hl(null);lit(-1);}}
function play(snd){
  if(a.run||LITE)return;const L=lesson(),e=L.e;if(!e||!snd&&e.notes[0].row>1)return;quiet();stopTest();   /* 自動示範不捲走譜：一打開要看到第一個音 */
  /* 半拍的音：和同一拍的另一個音一起示範 */
  const i=a.R.events.indexOf(e),sl=(a.R.slurs||[]).find(s=>s.includes(e.notes[0])),two=SG.art||SG.acc?a.R.events.filter(q=>q.bar===e.bar):sl?a.R.events.filter(q=>sl.includes(q.notes[0])):Math.abs(e.dur*3-1)<.01?a.R.events.slice(i,i+3):e.dur===.25?a.R.events.slice(i,i+4):e.dur===.5&&a.R.events[i+1]&&a.R.events[i+1].dur===.5?[e,a.R.events[i+1]]:[e],b0=e.beat,z=two[two.length-1],end=z.beat+z.dur,B=60/Math.min(72,a.OLM_SET.bpm());
  row(e.notes[0].row);
  if(snd)try{g.OLM_ACC.session('playback');ac=new (g.AudioContext||g.webkitAudioContext)();ac.resume();two.forEach(q=>{const o=ac.createOscillator(),k=ac.createGain(),t=ac.currentTime+.05+(q.beat-b0)*B,d=q.dur*B*(q.cut?.5:1),p=.25*(q.amp||1),p0=q.dyn==='<'?p*.3:p,p1=q.dyn==='>'?p*.3:p;o.type='triangle';o.frequency.value=440*Math.pow(2,(q.midi+a.OCT-69)/12);k.gain.setValueAtTime(0,t);k.gain.linearRampToValueAtTime(p0,t+.04);const c=q.leg?.06:0;if(q.dyn)k.gain.linearRampToValueAtTime(p1,t+d-.08+c);else k.gain.setValueAtTime(p1,t+d-.08+c);k.gain.linearRampToValueAtTime(0,t+d-.02+c);o.connect(k);k.connect(ac.destination);o.start(t);o.stop(t+d+.06);});}catch(x){}
  const t0=performance.now();a.R.notes.forEach(n=>n.hl.setAttribute('opacity',two.some(q=>q.notes.includes(n))?.6:0));
  const on=b=>vs.forEach(v=>{const y=v.b>=b0&&v.b<end&&b>v.b;v.on=y;v.l.setAttribute('stroke',y?'var(--green)':'var(--ink-2)');v.l.setAttribute('stroke-width',y?3.6:1.8);});
  (function f(){const b=b0+(performance.now()-t0)/1000/B;on(b);if(b>end+.6){quiet();row(0);return;}demo=requestAnimationFrame(f);})();
}
function elf(){
  const y=$('p2why'),b=document.createElement('button');b.type='button';b.id='p2elf';b.innerHTML='<img src="assets/tour/elf.webp" alt="陶笛精靈"><span><small></small><b></b></span><i aria-hidden="true"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg></i>';b.querySelector('small').textContent=y.textContent;y.replaceWith(b);b.onclick=()=>play(true);say();
  if(READ)readUi();if(SIGHT)$('goBtn').textContent='我看好了，開始吹';
  if(!LITE)setTimeout(()=>{if(!a.run&&!OLMSave.read(KEY)['s_'+a.cfg.song]){OLMSave.patch(KEY,o=>{o['s_'+a.cfg.song]=1;});play(false);}},700);
}
function say(){const b=document.querySelector('#p2elf b');if(b)b.textContent=TEST?'放輕鬆吹一遍，我來聽。':SIGHT?(left>0?'先看一遍譜，還有 '+left+' 秒。':'看好了，就開始吹。'):READ?READ.d:lesson().t;}
/* 同一首今天練滿 3 次，就請他換下一個（使用者 12/24：「不要讓他反覆練一樣的太多次，容易放棄」）。
   每日練習的項目照樣亮星；慢練、沒聽清楚的也算一次，因為累的是人 */
const REP='olm_p2_rep';
function tired(){
  let o={};try{o=JSON.parse(sessionStorage.getItem(REP)||'{}');}catch(e){}const id=a.cfg.song,n=o[id]=(o[id]|0)+1;try{sessionStorage.setItem(REP,JSON.stringify(o));}catch(e){}
  if(n<3)return false;
  const nx=$('dayNext');nx.hidden=false;nx.textContent='今天先到這裡，換下一個';$('fixGo').hidden=true;
  nx.onclick=()=>{o[id]=0;try{sessionStorage.setItem(REP,JSON.stringify(o));}catch(e){}a.notifyParent(false);
    if(a.DAY){const D=g.OLM_DRILLS,x=D.daily().find(x=>x.kind===a.DAY),d=D.load();if(x&&!x.done)OLMSave.patch('olm_day_v1',q=>{q.d=d.d;q.n=Object.assign({},d.n,{[a.DAY]:x.need});});a.back2day();}
    else location.replace('pick-song.html');};
  return true;
}
/* 對拍：每個音都晚（或早）差不多的時間，多半是藍牙耳機、喇叭的延遲。按一下就記住，之後判拍子先扣掉 */
function lat(){return +OLMSave.read(KEY).lat||0;}
function setLat(v){OLMSave.patch(KEY,o=>{o.lat=Math.max(-.2,Math.min(.45,v));});latUi();}
function latUi(){let b=$('p2lat');if(!b){b=document.createElement('button');b.id='p2lat';b.type='button';b.className='btn alt';b.style.marginTop='10px';b.onclick=()=>{if(!a.run)setLat(0);};$('p2set').append(b);}b.hidden=!lat();b.textContent='對拍已校正，按這裡還原';}
/* 測程度（drills.js 的 test）：只有正式吹，一段一段往下，不說次數也不給星星 */
function testUi(){
  const s=TEST.state();if(!s){location.replace('today.html?map=1');return;}
  document.body.classList.add('p2test');$('pageTitle').textContent='測程度 '+s.n+'／'+s.total;
}
function testAfter(){
  const s=TEST.state(),v=$('verdict'),bx=$('fixBox'),nx=$('dayNext'),bar=inn0.parentNode.classList.contains('pl-bar')?inn0.parentNode:inn0,go=m=>{const t=TEST.next(m);a.notifyParent(false);location.replace(t?t.url:'today.html?test=1');};
  $('p2more').hidden=true;$('fixGo').hidden=true;bx.hidden=nx.hidden=true;v.style.color='var(--ink)';if(!s)return;
  if(s.again){elfSay('沒關係，不是你的問題。');v.textContent='手機沒聽清楚，靠近一點再吹一次。';return;}
  bar.hidden=true;nx.hidden=false;nx.textContent=s.v==='yes'&&s.n<s.total?'下一段':'看結果';nx.onclick=()=>go();
  if(s.v==='yes'){elfSay('這段你會了！');v.textContent=s.n<s.total?'再往上試一段。':'四段都吹完了。';}
  else if(s.v==='no'){elfSay('找到你現在的位置了。');v.textContent=s.weak.length?'接下來可以練：'+s.weak.join('、'):'從這裡開始練，剛剛好。';}
  else{elfSay('我還是沒聽清楚，換你告訴我。');v.textContent='這段你平常吹得出來嗎？';nx.textContent='吹得出來';nx.onclick=()=>go(true);
    const n=document.createElement('button');n.type='button';n.className='btn alt';n.id='testNo';n.textContent='還不熟';n.onclick=()=>go(false);nx.after(n);}
}
/* 看譜吹吹看（視譜）：先看 20 秒，沒有示範音。時間到只提醒，不自動開始（手機要按一下才能開麥克風） */
let left=0,lookT=0;
if(LITE)pace='real';
function lite(c){document.body.classList.add('p2test',c);}
function sightUi(){
  const s=SIGHT.state();if(!s){location.replace('today.html?test=1');return;}
  lite('p2sight');$('pageTitle').textContent='看譜吹吹看';if(lookT)return;
  left=s.look;lookT=setInterval(()=>{if(--left<=0)clearInterval(lookT);say();},1000);
}
function sightAfter(){
  const s=SIGHT.state(),v=$('verdict'),nx=$('dayNext');$('p2more').hidden=true;$('fixBox').hidden=nx.hidden=true;v.style.color='var(--ink)';if(!s)return;
  if(s.again){elfSay('沒關係，不是你的問題。');v.textContent='手機沒聽清楚，靠近一點再吹一次。';return;}
  inn0.hidden=true;nx.hidden=false;nx.textContent='看結果';nx.onclick=()=>{a.notifyParent(false);location.replace('today.html?test=1');};
  elfSay(s.v==='unclear'?'這次還是沒聽清楚。':'看譜吹完了！');v.textContent=s.v==='unclear'?'這段先不算，沒有關係。':'來看看你看譜看得怎麼樣。';
}
/* 基本訓練輪到視譜：吹一次就好；不想看譜，可以換成別的基本訓練 */
function readUi(){
  lite('p2read');$('pageTitle').textContent=RHY?READ.head||'打拍子':'看五線譜';if($('p2no')||!$('p2t'))return;
  const b=document.createElement('button');b.type='button';b.id='p2no';b.textContent='今天練別的';b.onclick=()=>{if(a.run)return;stopTest();D2.skipRead();a.notifyParent(false);location.href='game-test.html#practice';};const lk=document.querySelector('.p2lk');lk.append($('p2t'),b);$('p2t').className='';$('p2line').after($('p2n'));   /* 視譜頁的試音放在最下面一排，才不會被底部蓋住一半；聽到什麼寫在按鈕上方那一行 */
}
/* 這一組會用到的音。譜的第一小節是故意打散的，所以標題寫用到哪些音，不寫成固定順序（12/26 使用者） */
const TN=t=>[...new Set(t.match(/[♯♭]?\d\u0307*/g).map(x=>(/\u0307/.test(x)?'高音 ':'')+x.replace(/\u0307/g,'')))].join('、');
/* 運指五組：平常只顯示目前這一組，點一下跳出全部，點了就能換 */
function levels(){
  if(a.DAY!=='scale')return;const L=D2.levels(),now=L.find(x=>x.id===a.cfg.song);if(!now)return;
  const b=document.createElement('button');b.type='button';b.id='p2lv';b.setAttribute('aria-haspopup','dialog');b.innerHTML='<b></b><svg viewBox="0 0 12 8" width="12" height="8" aria-hidden="true"><path d="M1.500 1.500L6 6l4.500-4.500" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round"/></svg>';b.firstChild.textContent=TN(now.t);b.setAttribute('aria-label','運指 '+TN(now.t)+'，換一組');
  b.onclick=()=>{if(a.run)return;quiet();g.OLM_OCA.sheet('換一組運指',(q,close)=>{const u=document.createElement('div');u.id='p2lvs';L.forEach(x=>{const k=g.OLM_OCA.btn('',()=>{close();if(x!==now)location.replace(x.url);});k.innerHTML='<b></b><small></small>';k.firstChild.textContent=TN(x.t);k.lastChild.textContent=x.done?'✓ 吹過':x.today?'今天':'之後';if(x===now)k.setAttribute('aria-pressed','true');u.append(k);});q.append(u);});};
  const h=$('pageTitle');h.textContent='運指';h.append(b);
}
let fixed=false;
function after(res,s,whole){
  if(TEST){testAfter();return;}
  if(SIGHT){sightAfter();return;}
  elfSay(judgeSay(res,s,whole));
  const T=res.filter(r=>r.terr!==null).map(r=>r.terr),off=s.offset*60/a.OLM_SET.bpm(),miss=res.filter(r=>r.miss).length,g1=$('fixGo');
  if(!s.counted){try{sessionStorage.removeItem('olm_mic');}catch(e){}tired();return;}   /* 整段都沒聽到：下次開始前再確認一次麥克風 */
  if(T.length>=6&&Math.abs(off)>=.1&&a.median(T.map(t=>Math.abs(t-s.offset)))*60/a.OLM_SET.bpm()<.06&&res.filter(r=>r.timing==='late'||r.timing==='early').length>=res.length*.4){
    $('fixHead').textContent='每個音都'+(off>0?'晚':'早')+'一點點';$('fixHow').textContent='可能是耳機或喇叭的聲音慢了，不一定是你。';g1.hidden=false;g1.textContent='幫我對拍';
    g1.onclick=()=>{setLat(lat()+off);g1.hidden=true;$('fixHow').textContent='對好了，下一次會更準。';};tired();return;}
  if(miss>=Math.max(2,res.length*.25)){$('fixHead').textContent='有 '+miss+' 個音沒聽清楚';$('fixHow').textContent='不算你錯。手機靠近一點，風扇先關掉。';g1.hidden=true;}
  else if(!whole&&!g1.hidden){if(fixed)g1.hidden=true;else{const f=g1.onclick;g1.onclick=()=>{fixed=true;f();};}}   /* 「只練這裡」一次就好，不一直疊 */
  tired();
}
/* 開始前先確認收音：每次打開只做一次，吹得出音就好，不判準不準；再按一次就直接開始，不會被擋住 */
function check(){unpop();
  if(ovr==='listen')return false;
  let ok=1;try{ok=sessionStorage.getItem('olm_mic');sessionStorage.setItem('olm_mic','1');}catch(e){}
  if(ok)return false;
  /* 跳出視窗說清楚要做什麼；聽不到也能直接開始 */
  let w=0;g.OLM_OCA.sheet('先吹一個音',(b,close)=>{
    const p=document.createElement('p'),go=g.OLM_OCA.btn('不試了，直接開始',()=>{close();$('goBtn').click();});p.id='p2mic';p.setAttribute('role','status');p.textContent='手機靠近一點，隨便吹一個長音，確認麥克風有聽到。';b.append(p,go);
    w=setTimeout(()=>{p.textContent='還沒聽到。手機再靠近一點，或看看麥克風有沒有允許。';},8000);
    startTest(()=>{clearTimeout(w);p.textContent='聽到了！可以開始了。';go.textContent='開始吹';go.classList.add('go');}).then(()=>{if(!test){clearTimeout(w);p.textContent='麥克風沒有打開。請在瀏覽器允許麥克風，再試一次。';}});
  },()=>{clearTimeout(w);stopTest();});return true;
}
/* 段落收成下拉選單（使用者 12/24：選項多就用下拉選單） */
function segs(box,list,pick){
  const r=document.createElement('div');r.className='ps-row';r.style.width='100%';r.innerHTML='<label for="p2seg">段落</label><select id="p2seg"></select>';const s=r.lastChild;
  if(!list.some(x=>x[1]))s.add(new Option('只練這一小段','',true,true));
  list.forEach((x,i)=>s.add(new Option(x[0],i,x[1],x[1])));s.onchange=()=>{if(!a.run&&s.value!=='')pick(+s.value);};box.append(r);
}
/* 結果頁：先只說一件要改的事，其他數字收起來 */
(function(){const c=$('resCard'),d=document.createElement('details');d.id='p2more';d.innerHTML='<summary>看每個音</summary>';d.append(c.querySelector('.sum'),$('offTxt'),$('errList'));c.append(d);const l=$('legend').children;l[0].lastChild.textContent='對了';l[1].lastChild.textContent='這裡要改';l[2].firstChild.style.background='var(--ink-2)';l[2].lastChild.textContent='沒聽清楚';})();
addEventListener('pagehide',stopTest);document.addEventListener('visibilitychange',()=>{if(document.hidden)stopTest();});
return {zoom,count,staffOn,keep(r){heard=r;},finger,low,segs,show,after,check,lat,mode:()=>ovr||a.OLM_SET.mode,slow:()=>pace==='slow'&&!ovr,start,begin,end,at,paint,row,mount,help,vOn,drawV,lit,play,lesson,top(){quiet();if(TEST)testUi();else if(SIGHT)sightUi();else if(READ)readUi();clean();setLine();say();fit();v.scrollTop=0;unpop();nowI=-1;if(a.R)now(a.R.notes[0]);if(a.R&&slip)slipUi();}};
};
})(window);
