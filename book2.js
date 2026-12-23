/* book2.js：第二冊《歌之書》（12/16）。由 game-test.html 最後載入，沿用它的全域：B2、B2Q、FIX、FPEND、NEXT、JAR、NEED、ISLES、IMG、$、sheet、go、show、toast。
   規則：看完禁書 → book=2；星星罐 30 顆＝修好一座島（照 1→12 順序），罐內每 6 顆完成一步（共 5 步）；修好給金幣 30、寫一頁歌頁。
   文案 12/16 已經 Gemini 潤飾；設備圖 assets/book2/d{n}.webp 還沒有時，用程式畫的示意圖。 */
(function(){
  if(typeof B2==='undefined')return;
  const DATA={
    1:{who:'星星學校的小星星',dev:'石圈教室的水晶夜燈',wish:'石圈教室的水晶夜燈壞了，晚上沒法上課。',done:'石圈教室亮了，小星星圍成圈，輕輕唱起搖籃曲。'},
    2:{who:'守夜的長耳兔',dev:'湖心的月光水晶燈',wish:'湖心的月光水晶燈不亮，湖面找不到月亮。',done:'月光灑回湖面，水裡的月亮倒影又出現了。'},
    3:{who:'彩虹裁縫師',dev:'水晶織布機',wish:'織彩帶的水晶織布機卡住，彩虹織不出來。',done:'彩帶掛滿小屋，雨一停，彩虹就出來了。'},
    4:{who:'雲朵孩子',dev:'雲朵旋轉木馬',wish:'雲朵旋轉木馬停了，大家連笑都笑不出來。',done:'木馬轉起來，雲朵孩子圍成圈，咯咯笑出聲。'},
    5:{who:'鹿角精怪',dev:'水晶水車',wish:'水晶水車不轉了，河水流得好慢好慢。',done:'水車轉動，河水嘩啦啦，螢火蟲合唱團回來了。'},
    6:{who:'餐館老闆',dev:'小餐館的水晶爐灶',wish:'小餐館的水晶爐灶點不著，湯都煮不了。',done:'爐灶點著火，湯咕嘟咕嘟，飄出香香的味道。'},
    7:{who:'燈塔守護者',dev:'燈塔頂的大水晶燈',wish:'燈塔頂的大水晶燈不亮，船找不到回家的路。',done:'燈塔的光轉起來，船隻一艘艘平安回家。'},
    8:{who:'貝殼收音機店主',dev:'貝殼收音機的水晶電台',wish:'水晶電台沒聲音，全村貝殼收音機都安靜了。',done:'全村的貝殼收音機，又響起熟悉的歌聲。'},
    9:{who:'園丁精靈',dev:'音符噴泉',wish:'音符噴泉不噴水了，花朵全都垂下頭。',done:'噴泉噴出音符，拱門開滿一朵朵音符花。'},
    10:{who:'冰原精怪',dev:'極光水晶柱',wish:'冰雕廣場的極光水晶柱暗了，冰雕看不見。',done:'極光再次照亮冰雕，大家忍不住一起開口唱。'},
    11:{who:'雪山羊',dev:'星空階梯的水晶燈',wish:'星空階梯的水晶燈熄了，走到一半就沒路。',done:'階梯一階階亮起，光一路通往城堡。'},
    12:{who:'圖書館的小蝙蝠',dev:'流光圖書館的水晶書燈',wish:'圖書館的水晶書燈熄了，書字都看不清楚。',done:'書燈亮了，《歌之書》回到圖書館正中央。'}
  };
  const STEPS=['找出壞掉的地方','清乾淨、換零件','裝上能量水晶','試唱一次','全島亮燈'];
  const PER=NEED/STEPS.length;   /* 30 顆 ÷ 5 步＝每步 6 顆 */
  const nm=n=>{const I=ISLES.find(x=>x.n===n);return I?I.name:'';};
  const esc=t=>String(t).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

  /* 樣式（沿用遊戲的羊皮紙色票） */
  const st=document.createElement('style');
  st.textContent=
    '.b2-wish{display:flex;gap:10px;align-items:flex-start;margin-top:12px}'
   +'.b2-who{flex:none;width:48px;height:48px;border-radius:50%;background:var(--green);display:grid;place-items:center}'
   +'.b2-say{flex:1;background:var(--vellum);border:2px solid var(--ink);border-radius:12px;padding:8px 12px;font-size:16px;line-height:1.55}'
   +'.b2-say small{display:block;font-size:13px;color:var(--ink-2)}'
   +'.b2-dev{margin-top:14px;border:3px solid var(--gold);border-radius:14px;background:#16204a;color:#f4ecd8;padding:12px;display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center}'
   +'.b2-dev img,.b2-dev svg.art{width:min(100%,240px);height:auto;aspect-ratio:1;object-fit:contain}'
   +'.b2-dev b{font-family:var(--font-head);font-size:20px;color:#7fe0ef;font-weight:700}'
   +'.b2-dev small{font-size:14px;color:#c4cbe8}'
   +'.b2-steps{list-style:none;margin:14px 0 0;padding:0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px}'
   +'.b2-steps li{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:13px;line-height:1.3;text-align:center;color:var(--ink-2)}'
   +'.b2-steps i{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:700;border:2px solid var(--line);background:var(--vellum)}'
   +'.b2-steps li.done{color:var(--ink)}.b2-steps li.done i{background:var(--gold-hi);border-color:var(--ink);color:#3A2A1A}'
   +'.b2-steps li.now{color:var(--ink);font-weight:700}.b2-steps li.now i{background:#7fe0ef;border-color:var(--ink);color:#1d2340}'
   +'.b2-act{margin-top:14px;display:flex;flex-direction:column;gap:8px}'
   +'.b2-book{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-top:12px;padding:12px;border-radius:12px;background:var(--vellum);border:2px solid var(--gold)}'
   +'.b2-pg{aspect-ratio:3/4;border-radius:8px;border:1.5px dashed var(--line);background:transparent;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;padding:4px;font:inherit;font-size:13px;line-height:1.3;color:var(--ink-2);text-align:center}'
   +'.b2-pg.on{border:2px solid var(--gold);background:var(--vellum-2);color:var(--ink);cursor:pointer;box-shadow:0 2px 0 var(--shadow)}'
   +'.b2-pg svg{width:26px;height:26px}'
   +'.cell .b2b{position:absolute;top:8%;left:50%;transform:translateX(-50%);white-space:nowrap;font-size:12px;font-weight:700;padding:0 8px;border-radius:999px;background:rgba(20,16,40,.78);color:#ffe08a;border:1.5px solid #e8c36a}'
   +'.cell.b2todo{filter:saturate(.45) brightness(.8)}'
   +'#b2pz{position:fixed;inset:0;z-index:90;background:rgba(10,14,36,.92);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;color:#f4ecd8;text-align:center}'
   +'#b2pz h3{margin:0;font-family:var(--font-head);font-size:22px;color:#ffe08a}'
   +'#b2pz p{margin:0;font-size:15px;line-height:1.5;max-width:340px}'
   +'.pz-top{display:flex;align-items:center;gap:10px}.pz-top img{width:56px;height:auto;border-radius:6px;border:2px solid #e8c36a}'
   +'.pz-board{position:relative;width:min(86vw,340px);aspect-ratio:498/560;display:grid;grid-template-columns:repeat(3,1fr);grid-template-rows:repeat(3,1fr);gap:3px;padding:3px;border-radius:12px;background:#e8c36a;transition:gap .5s,padding .5s}'
   +'.pz-t{border:0;padding:0;border-radius:7px;background-repeat:no-repeat;background-size:300% 300%;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(0,0,0,.35);transition:transform .15s,box-shadow .15s}'
   +'.pz-t.sel{transform:scale(.92);box-shadow:0 0 0 3px #7fe0ef,0 0 14px #7fe0ef}'
   +'.pz-t.ok{box-shadow:inset 0 0 0 2px rgba(255,224,138,.9)}'
   +'.pz-board.win{gap:0;padding:0;background:transparent;box-shadow:0 0 40px 8px rgba(255,224,138,.65)}.pz-board.win .pz-t{border-radius:0;box-shadow:none}'
   +'.pz-act{display:flex;gap:8px}';
  document.head.appendChild(st);
  const fl=document.createElement('link');fl.rel='stylesheet';fl.href='https://fonts.googleapis.com/css2?family=Noto+Music&family=Noto+Serif+TC:wght@400;600;700&display=swap';document.head.appendChild(fl);
  /* 圖鑑頁 5 色：紙 #EFE1BF、墨 #3A2A1A、淡墨 #6E5337、金 #C8963A、蠟紅 #A63D2A */
  const st2=document.createElement('style');
  st2.textContent=
    '.b2-steps i{width:auto;height:auto;border:0;background:none;border-radius:0}.b2-steps li.done i,.b2-steps li.now i{background:none;border:0}'
   +'.b2-steps svg{width:40px;height:40px;display:block}'
   +'.b2-steps li.now svg{filter:drop-shadow(0 0 6px #7fe0ef)}'
   +'.b2-steps li{position:relative}.b2-steps svg.arw{position:absolute;top:10px;right:-23%;width:30%;height:20px;filter:none}'
   +'.b2-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:16px}'
   +'.b2-tile{overflow:hidden;aspect-ratio:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;border-radius:12px;border:2.5px solid var(--ink);background:var(--vellum-2);box-shadow:inset 0 0 0 3px var(--gold),0 3px 0 var(--shadow);font:inherit;font-family:var(--font-head);font-size:17px;line-height:1.2;color:var(--ink);cursor:pointer;padding:6px;text-align:center}'
   +'.b2-tile svg{width:34px;height:34px;flex:none}.b2-tile svg.jar{width:30px;height:37px}.b2-tile small{font-family:var(--font-body);font-size:11.5px;line-height:1.3;color:var(--ink-2)}'
   +'.b2-tile.pri{background:var(--green);color:var(--green-fg)}.b2-tile.pri small{color:var(--green-fg);opacity:.85}'
   +'.b2-pg img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:5px;border:1px solid var(--gold)}'
   +'.b2-dex{--paper:#F4ECD8;--dink:#3B2F24;--soft:#8A7A66;--red:#A63D2A;--dgold:#B8925A;margin-top:12px;background:var(--paper);border:1px solid var(--dink);padding:4px;color:var(--dink);font-family:"Noto Serif TC",serif;letter-spacing:.05em}'
   +'.b2-dex .pin{border:1px solid var(--dink);padding:20px 16px 24px}'
   +'.b2-dex .no{display:flex;justify-content:space-between;font-size:13px;color:var(--soft);letter-spacing:.08em}'
   +'.b2-dex h3{margin:22px 0 4px;text-align:center;font-family:inherit;font-size:25px;font-weight:600;line-height:1.3;letter-spacing:.15em}'
   +'.b2-dex .sub{text-align:center;font-size:14px;color:var(--soft);margin:0}'
   +'.b2-dex .orn{display:flex;align-items:center;gap:10px;margin:12px auto 20px;width:70%;color:var(--dgold);font-size:10px}.b2-dex .orn::before,.b2-dex .orn::after{content:"";flex:1;border-top:1px solid var(--dgold)}'
   +'.b2-dex .anat{position:relative;aspect-ratio:100/62}'
   +'.b2-dex .anat>img{position:absolute;left:27%;top:2%;width:46%;height:95%;object-fit:cover;border:1px solid var(--dink)}'
   +'.b2-dex .anat svg{position:absolute;inset:0;width:100%;height:100%;stroke:var(--dink);stroke-width:.35;stroke-dasharray:1 .8;fill:none}'
   +'.b2-dex .anat svg circle{fill:var(--paper);stroke-dasharray:none}'
   +'.b2-dex .lb{position:absolute;width:26%;margin:0;font-size:11.5px;line-height:1.35;color:var(--soft);letter-spacing:.02em}.b2-dex .lb b{display:block;color:var(--dink);font-weight:600}.b2-dex .lb.r{text-align:right}'
   +'.b2-dex .cap{text-align:center;font-size:13px;color:var(--soft);font-style:italic;margin:12px 0 0}.b2-dex .cap b{color:var(--dink);font-style:normal}'
   +'.b2-dex .det{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:24px;padding-top:20px;border-top:1px dashed var(--dgold)}'
   +'.b2-dex .det figure{margin:0}.b2-dex .det i{display:block;width:76%;margin:0 auto;aspect-ratio:1;border-radius:50%;border:1px solid var(--dink);outline:1px solid var(--soft);outline-offset:3px;background-repeat:no-repeat;background-size:300%}'
   +'.b2-dex .det figcaption{margin-top:10px;text-align:center;font-size:12px;line-height:1.5}.b2-dex .det figcaption span{color:var(--soft)}'
   +'.b2-dex .note{margin:26px 0 0;border:1px solid var(--soft);padding:3px}.b2-dex .note>div{border:1px solid var(--soft);padding:14px 14px}'
   +'.b2-dex .note h4{margin:0 0 8px;text-align:center;font-size:13px;font-weight:400;color:var(--soft);letter-spacing:.3em}'
   +'.b2-dex .rec{display:flex;gap:12px;align-items:center}.b2-dex .rec img{flex:none;width:72px;aspect-ratio:9/10;object-fit:cover;border:1px solid var(--dink)}'
   +'.b2-dex .rec p{margin:0;font-size:15px;line-height:1.5}.b2-dex .rec p+p{margin-top:6px}.b2-dex .rec em{font-style:normal;color:var(--red);margin-right:8px;font-size:13px}'
   +'.b2-seal{display:flex;justify-content:center;margin:14px 0 0}.b2-seal svg{width:112px;height:112px;transform:rotate(-8deg);filter:drop-shadow(1px 2px 1.5px rgba(59,47,36,.45))}'
   +'.b2-dex .steps{list-style:none;padding:0;margin:24px 0 0;display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:4px;text-align:center}'
   +'.b2-dex .steps li{position:relative;font-size:13px;line-height:1.4;white-space:nowrap}.b2-dex .steps svg.arw{position:absolute;top:10px;right:-26%;width:32%;height:20px;margin:0;stroke:none}.b2-dex .steps li small{display:block;font-size:11px;color:var(--soft)}'
   +'.b2-dex .steps svg{display:block;margin:0 auto 6px;width:40px;height:40px;fill:none;stroke:var(--dink);stroke-width:1.4;stroke-linecap:round;stroke-linejoin:round}.b2-dex .steps circle.r{stroke:var(--dgold)}'
   +'.b2-dex .song{margin:26px 0 0;padding:16px 10px 14px;border-top:1px dashed var(--dgold);border-bottom:1px dashed var(--dgold);text-align:center}'
   +'.b2-dex .song h4{margin:0;font-size:18px;font-weight:600;letter-spacing:.2em}.b2-dex .song .meta{margin:2px 0 10px;font-size:12px;color:var(--soft)}'
   +'.b2-dex .jp{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));row-gap:14px;border-left:1px solid var(--dink);font-family:"Noto Serif TC",serif;font-size:18px;line-height:1}'
   +'.b2-dex .jp .bar{display:flex;align-items:stretch;padding:0 3px;border-right:1px solid var(--dink)}.b2-dex .jp .bt{flex:1 1 0;min-width:0;display:flex;justify-content:center;align-items:flex-end;position:relative;padding-bottom:7px}.b2-dex .jp .bt.u::after{content:"";position:absolute;left:10%;right:10%;bottom:5px;height:1.5px;background:var(--dink)}.b2-dex .jp .bar:last-child{border-right:3px double var(--dink)}'
   +'.b2-dex .jp b{position:relative;display:inline-block;min-width:.7em;padding:7px 1px 5px;border:0;outline:0;background:none;font-weight:400;text-align:center;border-radius:3px;transition:background .12s,color .12s}'
   +'.b2-dex .jp b.ds{color:var(--soft)}'
   +'.b2-dex .jp i{position:absolute;left:0;right:0;font-style:normal;font-size:14px;line-height:1;text-align:center}.b2-dex .jp i.hi{top:-6px}.b2-dex .jp i.lo{bottom:-4px}.b2-dex .jp .bt.u i.lo{bottom:-9px}'
   +'.b2-dex .jp b.on{background:var(--dgold);color:#fff}'
   +'.b2-dex .sg-row{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-top:16px;padding:0 4px}.b2-dex .sg-btn{display:inline-flex;justify-content:center;align-items:center;gap:6px;height:44px;padding:0 8px;white-space:nowrap;border:1px solid var(--dink);outline:1px solid var(--dgold);outline-offset:3px;background:var(--paper);color:var(--dink);font:inherit;font-size:16px;letter-spacing:.1em;cursor:pointer}'
   +'.b2-dex .sg-btn svg{width:16px;height:16px;color:var(--red)}.b2-dex .sg-btn.on{background:var(--dink);color:var(--paper)}.b2-dex .sg-btn.on svg{color:var(--paper)}'
   +'.b2-dex .seg{display:inline-flex;margin:0 0 14px;border:1px solid var(--dink);outline:1px solid var(--dgold);outline-offset:2px}.b2-dex .seg button{min-width:76px;height:32px;border:0;background:var(--paper);color:var(--soft);font:inherit;font-size:14px;letter-spacing:.1em;cursor:pointer}.b2-dex .seg button+button{border-left:1px solid var(--dink)}.b2-dex .seg button[aria-selected="true"]{background:var(--dink);color:var(--paper)}'
   +'.b2-dex .sg-staff{display:flex;background:none;border:0;flex-direction:column;gap:2px}.b2-dex .stf{width:100%;height:auto;display:block;overflow:visible}'
   +'.b2-dex .stf line{stroke:var(--dink);stroke-width:.9}.b2-dex .stf .stem{stroke-width:1.1}.b2-dex .stf .beam{stroke-width:3.4}.b2-dex .stf .flag{fill:none;stroke:var(--dink);stroke-width:1.4}'
   +'.b2-dex .stf .fi{fill:var(--dink)}.b2-dex .stf .ho{fill:var(--paper);stroke:var(--dink);stroke-width:1.4}'
   +'.b2-dex .stf .clef{font-family:"Noto Music",serif;font-size:44px;fill:var(--dink)}.b2-dex .stf .ts{font-family:"Noto Serif TC",serif;font-size:21px;font-weight:900;fill:var(--dink);text-anchor:middle}'
   +'.b2-dex .stf .sn.on .fi{fill:var(--dgold)}.b2-dex .stf .sn.on .ho{stroke:var(--dgold);fill:#f2dfb6}.b2-dex .stf .sn.on line,.b2-dex .stf .sn.on path{stroke:var(--dgold)}'
   +'.b2-dex .sg-chal{display:flex;align-items:center;justify-content:space-between;gap:10px;width:calc(100% - 8px);margin:14px 4px 0;min-height:56px;padding:8px 14px;border:1px solid var(--dgold);outline:1px solid var(--dink);outline-offset:3px;background:var(--dink);color:var(--paper);font:inherit;text-align:left;cursor:pointer}'
   +'.b2-dex .sg-chal .cl{display:flex;flex-direction:column;gap:2px;font-size:16px;font-weight:500;letter-spacing:.15em}.b2-dex .sg-chal small{font-size:12px;color:#d9c9a8;letter-spacing:0}.b2-dex .sg-chal .cb{display:flex;align-items:center;gap:6px;flex:none}'
   +'#sg-game{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;background:#211a13;color:#F4ECD8;font-family:"Noto Serif TC",serif;--paper:#F4ECD8;--dink:#3B2F24;--soft:#8A7A66;--red:#A63D2A;--dgold:#B8925A}'
   +'#sg-game .gm-top{display:flex;align-items:center;gap:10px;padding:calc(env(safe-area-inset-top) + 10px) 14px 10px;background:#2b2219;border-bottom:1px solid var(--dgold);box-shadow:0 3px 0 -2px rgba(184,146,90,.5)}'
   +'#sg-game .gm-x{width:36px;height:36px;border:1px solid var(--dgold);background:none;color:var(--paper);font:inherit;font-size:15px;cursor:pointer}'
   +'#sg-game .gm-ttl{flex:1;font-size:17px;font-weight:500;letter-spacing:.3em;text-align:center}#sg-game .gm-sc{min-width:72px;text-align:right;display:flex;flex-direction:column}#sg-game .gm-sc b{font-size:20px;font-weight:500;color:#E9C98A}#sg-game .gm-sc small{font-size:12px;color:#d9c9a8;min-height:14px;letter-spacing:.05em}'
   +'#sg-game canvas{flex:1;width:100%;min-height:0;display:block}'
   +'#sg-game .gm-msg:empty{display:none}#sg-game .gm-msg{position:absolute;inset:60px 0 0;display:flex;align-items:center;justify-content:center;padding:20px;background:rgba(18,13,9,.6)}'
   +'#sg-game .gm-card{width:min(320px,100%);padding:24px 20px 22px;text-align:center;background:var(--paper);color:var(--dink);border:1px solid var(--dink);outline:1px solid var(--dgold);outline-offset:4px;box-shadow:0 10px 30px rgba(0,0,0,.35)}'
   +'#sg-game .gm-card h3{margin:0 0 4px;font-size:20px;font-weight:600;letter-spacing:.3em}#sg-game .gm-card h3+.orn{color:var(--dgold);font-size:12px;margin:0 0 12px}#sg-game .gm-card p{margin:0 0 10px;font-size:14px;line-height:1.8}#sg-game .gm-s2{color:var(--soft);font-size:13px!important}'
   +'#sg-game .gm-go{min-width:120px;height:44px;margin-top:8px;border:1px solid var(--dink);outline:1px solid var(--dgold);outline-offset:3px;background:var(--dink);color:var(--paper);font:inherit;font-size:16px;letter-spacing:.2em;cursor:pointer}#sg-game .gm-ghost{background:var(--paper);color:var(--dink)}'
   +'#sg-game .gm-btns{display:flex;gap:16px;justify-content:center}#sg-game .gm-btns .gm-go{min-width:0;flex:1}'
   +'#sg-game .gm-big{font-size:38px;font-weight:500;color:var(--dink);margin:6px 0 2px}#sg-game .gm-new{font-size:13px;color:var(--red);letter-spacing:.3em}#sg-game .gm-noseal{font-size:15px;color:var(--soft);letter-spacing:.3em;padding:20px 0}'
   +'#sg-game .gm-tb{list-style:none;margin:14px 0 8px;padding:0;display:grid;grid-template-columns:1fr 1fr;gap:6px 16px}#sg-game .gm-tb li{display:flex;justify-content:space-between;border-bottom:1px dotted var(--soft);padding:4px 2px;font-size:14px}#sg-game .gm-tb b{font-weight:500;color:var(--dink)}'
   +'.b2-dex .sg-pre:empty{display:none}.b2-dex .sg-pre{margin:0 0 8px;font-size:15px;letter-spacing:.3em;color:var(--dgold);text-align:center}.b2-dex .song.pre .sv{opacity:.35;transition:opacity .2s}'
   +'.b2-dex .sg-help{margin-left:10px;vertical-align:middle;height:24px;padding:0 8px;border:1px solid var(--soft);background:var(--paper);color:var(--soft);font:inherit;font-size:12px;letter-spacing:.05em;cursor:pointer}.b2-dex .sg-help[aria-expanded="true"]{border-color:var(--dink);color:var(--dink)}'
   +'.b2-dex .sg-how{margin:0 4px 14px;padding:12px 14px 12px 32px;border:1px solid var(--dink);outline:1px solid var(--dgold);outline-offset:3px;text-align:left;font-size:13px;line-height:1.7;color:var(--dink)}.b2-dex .sg-how li{margin:2px 0}.b2-dex .sg-how b{font-weight:600;margin-right:6px}'
   +'.b2-dex .song .tip{margin:12px 0 0;font-size:13px;color:var(--soft)}'
   +'.b2-dnav{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin-top:16px}'
   +'.b2-dnav button{height:52px;background:#F4ECD8;border:1px solid #3B2F24;color:#3B2F24;font:inherit;font-family:"Noto Serif TC",serif;font-size:16px;white-space:nowrap;cursor:pointer}.b2-dnav button:disabled{opacity:.4}'
   +'.b2-nav{display:flex;gap:8px;margin-top:12px}.b2-nav .btn{flex:1}';
  document.head.appendChild(st2);

  /* 凱爾特星星圖騰（進度圈）：done 金星、now 藍光星、其餘只有外圈＋數字 */
  function emblem(state,num){
    const ring='<circle r="17" fill="none" stroke="#3A2A1A" stroke-width="2"/><circle r="13.5" fill="none" stroke="#3A2A1A" stroke-width="1" stroke-dasharray="2.2 2.2"/>';
    let dots='';for(let i=0;i<8;i++){const a=i*Math.PI/4+Math.PI/8;dots+='<circle cx="'+(17*Math.cos(a)).toFixed(1)+'" cy="'+(17*Math.sin(a)).toFixed(1)+'" r="1.8" fill="#3A2A1A"/>';}
    let pts='';for(let i=0;i<16;i++){const r=i%2?5:12,a=i*Math.PI/8-Math.PI/2;pts+=(r*Math.cos(a)).toFixed(1)+','+(r*Math.sin(a)).toFixed(1)+' ';}
    const fill=state==='done'?'#F2C14E':state==='now'?'#7FE0EF':'none';
    const bg=state==='done'?'#3A2A1A':state==='now'?'#1d2340':'#F4ECD8';
    const star=state==='todo'?'<text y="5" text-anchor="middle" font-size="14" font-weight="700" fill="#6a5a44">'+num+'</text>':'<polygon points="'+pts+'" fill="'+fill+'" stroke="#3A2A1A" stroke-width="1.2" stroke-linejoin="round"/><circle r="2.4" fill="#3A2A1A"/>';
    return '<svg viewBox="-20 -20 40 40" aria-hidden="true"><circle r="18.5" fill="'+bg+'"/>'+ring+dots+star+'</svg>';
  }
  /* 修好圖上能量水晶的位置（%），給引線標註用 */
  const XT={1:[50,16],2:[52,40],3:[50,32],4:[48,12],5:[55,48],6:[60,48],7:[50,58],8:[52,15],9:[50,20],10:[50,25],11:[50,15],12:[50,42]};
  /* 每座島的部位標註 [名稱, 說明, x%, y%]（修好圖座標）；a 一律是能量水晶。前三項也做圓形放大圖 */
  const PARTS={
    1:[['能量水晶','唱對就發亮',50,16],['銅編燈座','托住水晶',50,28],['音紋石柱','刻著旋律',50,55],['石圈','大家上課座',15,62]],
    2:[['能量水晶','唱對就發亮',52,40],['新月燈架','掛起燈籠',30,35],['睡蓮葉底座','浮在湖面',50,76],['湖面','映出月光',50,92]],
    3:[['能量水晶','唱對就發亮',50,32],['雕花木架','撐起織布機',25,30],['彩虹經線','織出彩帶',60,62],['踏板','踩下就運作',45,88]],
    4:[['能量水晶','唱對就發亮',48,12],['頂篷','遮風又擋雨',50,30],['小木馬','載大家轉圈',35,62],['雲朵底座','讓木馬飄浮',50,86]],
    5:[['能量水晶','唱對就發亮',55,48],['木頭輪輻','帶動轉軸',40,30],['葉片','接住河水',82,55],['河水','推水車轉動',50,90]],
    6:[['能量水晶','唱對就發亮',60,48],['湯鍋','煮出熱湯',58,20],['爐火口','火苗跳動',65,74],['石砌爐身','隔熱不怕燙',28,60]],
    7:[['能量水晶','唱對就發亮',50,58],['圓頂','護住燈室',50,22],['燈籠窗格','把光射遠',28,55],['迴廊欄杆','巡邏走道',50,86]],
    8:[['能量水晶','唱對就發亮',52,15],['鐵塔天線','傳送歌聲',52,36],['大貝殼','放大音量',33,66],['拱門','電台入口',66,73]],
    9:[['能量水晶','唱對就發亮',50,20],['音符水柱','噴出旋律',76,36],['雕紋水盆','接住水花',50,56],['外池','廣場水池',50,86]],
    10:[['能量水晶','唱對就發亮',50,25],['金環','箍住冰柱',50,46],['冰柱','透出寒光',50,66],['極光','照亮冰雕',18,26]],
    11:[['能量水晶','唱對就發亮',50,15],['燈杯','托住水晶',50,31],['石階','通往城堡',70,56],['欄杆','扶著往上走',24,74]],
    12:[['能量水晶','唱對就發亮',50,42],['彎臂燈架','調整角度',35,42],['書堆','館內藏書',78,72],['木書桌','閱讀桌面',40,88]]
  };
  function lead(n){
    const [x,y]=XT[n]||[50,30], H=112.4, lx=x<50?96:4, anc=x<50?'end':'start', ly=Math.max(9,y-13), sx=x+(x<50?5:-5);
    return '<svg class="lead" viewBox="0 0 100 '+H+'" aria-hidden="true">'
      +'<circle cx="'+x+'" cy="'+(y*1.124)+'" r="5" fill="none" stroke="#A63D2A" stroke-width="1" stroke-dasharray="2 1.2"/>'
      +'<polyline points="'+sx+','+(y*1.124)+' '+((sx+lx)/2)+','+(ly*1.124)+' '+lx+','+(ly*1.124)+'" fill="none" stroke="#3A2A1A" stroke-width=".8"/>'
      +'<text x="'+lx+'" y="'+(ly*1.124-2)+'" text-anchor="'+anc+'" font-size="7.5" font-weight="700" fill="#3A2A1A" stroke="#EFE1BF" stroke-width="2" paint-order="stroke" font-family="Noto Serif TC,serif">能量水晶</text></svg>';
  }
  /* 凱爾特古老蠟章：不規則邊、立體壓痕、結紋一圈、中間「已修復」 */
  function seal(n){
    let d='';const N=28;for(let i=0;i<N;i++){const a=i/N*Math.PI*2, r=45+((i*7919+n*31)%9)/2.2-(i%3===0?2.5:0);d+=(i?'L':'M')+(50+r*Math.cos(a)).toFixed(1)+' '+(50+r*Math.sin(a)).toFixed(1);}
    let knot='';for(let i=0;i<12;i++){knot+='<g transform="rotate('+i*30+' 50 50)"><ellipse cx="50" cy="20.5" rx="6" ry="4.6" fill="none" stroke="#5e1d12" stroke-width="2.2"/><ellipse cx="50" cy="20.5" rx="6" ry="4.6" fill="none" stroke="#d27a63" stroke-width=".7" transform="translate(-.5 -.5)"/></g>';}
    return '<svg viewBox="0 0 100 100" role="img" aria-label="已修復蠟章"><defs><radialGradient id="wx'+n+'" cx="38%" cy="32%" r="75%"><stop offset="0" stop-color="#c9644d"/><stop offset=".45" stop-color="#A63D2A"/><stop offset="1" stop-color="#6e2214"/></radialGradient>'
      +'<radialGradient id="wi'+n+'" cx="60%" cy="65%" r="60%"><stop offset="0" stop-color="#8f3220"/><stop offset="1" stop-color="#A63D2A"/></radialGradient></defs>'
      +'<path d="'+d+'Z" fill="url(#wx'+n+')" stroke="#6e2214" stroke-width=".8" stroke-linejoin="round"/>'
      +'<circle cx="50" cy="50" r="35" fill="url(#wi'+n+')" stroke="#5e1d12" stroke-width="1.6"/><circle cx="50" cy="50" r="35" fill="none" stroke="#d27a63" stroke-width=".7" transform="translate(-.8 -.8)"/>'
      +knot
      +'<circle cx="50" cy="50" r="23" fill="none" stroke="#5e1d12" stroke-width="1.4"/><circle cx="50" cy="50" r="23" fill="none" stroke="#d27a63" stroke-width=".6" transform="translate(-.7 -.7)"/>'
      +'<text x="50" y="56" text-anchor="middle" font-size="14" font-weight="700" fill="#5e1d12" font-family="Noto Serif TC,serif">已修復</text>'
      +'<text x="49.4" y="55.4" text-anchor="middle" font-size="14" font-weight="700" fill="#e8977f" opacity=".5" font-family="Noto Serif TC,serif">已修復</text>'
      +'<ellipse cx="33" cy="25" rx="9" ry="3.6" fill="#fff" opacity=".2" transform="rotate(-35 33 25)"/></svg>';
  }
  function jarSvg(v){const el=document.getElementById('jarsvg');if(!el||typeof drawJar!=='function')return '';const keep=el.innerHTML;try{drawJar(v);return el.innerHTML;}finally{el.innerHTML=keep;}}
  /* 凱爾特箭頭：繩結小圈＋箭頭，串起修理步驟 */
  const ARW='<svg class="arw" viewBox="0 0 30 20" aria-hidden="true"><path d="M1 10h7c2-6 8-6 8 0s-6 6-8 0M16 10h9" fill="none" stroke="#3A2A1A" stroke-width="2.6" stroke-linecap="round"/><path d="M1 10h7c2-6 8-6 8 0s-6 6-8 0M16 10h9" fill="none" stroke="#E8BC58" stroke-width="1.2" stroke-linecap="round"/><path d="M22 5.5l6 4.5-6 4.5" fill="#E8BC58" stroke="#3A2A1A" stroke-width="1.4" stroke-linejoin="round"/></svg>';
  const icNote='<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M8 10c6-2 11-1 16 2c5-3 10-4 16-2v28c-6-2-11-1-16 2c-5-3-10-4-16-2z"/><path d="M24 12v28"/><path d="M14 30v-9l6-1.5v8.5"/><circle cx="12" cy="30" r="2.2" fill="currentColor"/><circle cx="18" cy="28" r="2.2" fill="currentColor"/><path d="M30 18h6M30 23h6M30 28h4"/></svg>';
  const icFix='<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M29 8a8 8 0 00-9 10L9 29a3.5 3.5 0 005 5l11-11a8 8 0 0010-9l-5 5-4-1-1-4z"/><path d="M33 30l7 7M30 37l7-7" stroke-width="2.2"/><circle cx="38" cy="10" r="1.8" fill="currentColor"/></svg>';

  /* 設備示意圖（沒有正式圖時用）：水晶＋裂痕；修好了就發光 */
  function devArt(n,fixed){
    return '<svg class="art" viewBox="0 0 220 220" role="img" aria-label="'+esc(DATA[n].dev)+(fixed?'，已修好':'，壞掉了')+'">'
      +'<ellipse cx="110" cy="200" rx="78" ry="9" fill="#0a1230"/>'
      +'<rect x="58" y="150" width="104" height="48" rx="10" fill="#3b4778"/><rect x="58" y="150" width="104" height="10" rx="5" fill="#56639a"/>'
      +'<path d="M80 150V64c0-9 7-16 16-16h28c9 0 16 7 16 16v86" fill="none" stroke="#e8b64c" stroke-width="6"/>'
      +(fixed?'<circle cx="110" cy="96" r="58" fill="#7fe0ef" opacity=".25"/>':'')
      +'<path d="M110 62l22 34-22 34-22-34z" fill="'+(fixed?'#9ff0fa':'#5a7f96')+'"/><path d="M110 62l22 34-22 34z" fill="'+(fixed?'#4cc3dc':'#3e5a70')+'"/>'
      +(fixed?'':'<path d="M100 80l9 9-6 11 7 8" stroke="#0e1736" stroke-width="2.5" fill="none" stroke-linecap="round"/>')
      +'<circle cx="80" cy="176" r="5" fill="#e8b64c"/><circle cx="140" cy="176" r="5" fill="#e8b64c"/>'
      +'</svg>';
  }
  function devImg(n,fixed){   /* 有正式圖（Gemini）就用圖，載不到就退回示意圖 */
    return '<img src="assets/book2/d'+n+(fixed?'_ok':'')+'.webp" alt="'+esc(DATA[n].dev)+'" onerror="this.outerHTML=window.__b2art('+n+','+(fixed?1:0)+')">';
  }
  window.__b2art=(n,f)=>devArt(n,!!f);
  const whoIcon='<svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><circle cx="17" cy="12" r="7" fill="#14231B"/><path d="M5 32c0-8 5-13 12-13s12 5 12 13z" fill="#14231B"/><circle cx="14.5" cy="12" r="1.6" fill="#E8BC58"/><circle cx="19.5" cy="12" r="1.6" fill="#E8BC58"/></svg>';

  /* ===== 修理頁 ===== */
  let FN=0, PG=0;
  function openFix(n){FN=n;go('fix');}
  function renderFix(){
    const n=FN||NEXT||12, D=DATA[n], fixed=n<=FIX;
    $('fix-h').textContent='第 '+n+' 島・'+nm(n);
    const done=fixed?5:Math.min(4,Math.floor(JAR/PER)), cur=fixed?-1:done;
    const steps=STEPS.map((t,i)=>{const c=fixed||i<done?'done':i===cur?'now':'';return '<li class="'+c+'"><i>'+emblem(c||'todo',i+1)+'</i>'+t+(i<4?ARW:'')+'</li>';}).join('');
    const left=fixed?0:Math.ceil((done+1)*PER-JAR);
    $('fix-body').innerHTML=
      '<div class="b2-wish"><div class="b2-who">'+whoIcon+'</div><p class="b2-say"><small>'+esc(D.who)+'</small>'+esc(fixed?D.done:D.wish)+'</p></div>'
     +'<div class="b2-dev">'+devImg(n,fixed)+'<b>'+(fixed?'修好了！':'第 '+(cur+1)+' 步：'+STEPS[cur])+'</b><small>'+(fixed?esc(D.dev)+'又亮起來了':'再 '+left+' 顆星星糖，就能完成這一步')+'</small></div>'
     +'<ol class="b2-steps" aria-label="修理步驟">'+steps+'</ol>'
     +'<div class="b2-tiles"><div class="b2-tile" role="img" aria-label="星星罐 '+(fixed?NEED:JAR)+' / '+NEED+'"><svg class="jar" viewBox="0 0 160 196" aria-hidden="true">'+jarSvg(fixed?NEED:JAR)+'</svg>星星罐<small class="num">'+(fixed?NEED:JAR)+' / '+NEED+'</small></div>'
     +'<button type="button" class="b2-tile" id="b2-bk">'+icNote+'歌之書<small>'+(fixed?'看筆記':FIX+' / 12 頁')+'</small></button>'
     +'<button type="button" class="b2-tile pri" id="b2-fx">'+icFix+'修理<small>'+(fixed?'拼零件':'去吹任務')+'</small></button></div>';
    $('b2-fx').onclick=fixed?()=>puzzle(n):()=>go('practice');
    $('b2-bk').onclick=fixed?()=>songPage(n):()=>{PG=0;go('songs');};
  }

  /* ===== 零件拼裝（修好的島才有）：修好的設備圖切成 3×3 零件、打亂，點兩塊互換，拼回原樣設備就轉起來。不存檔、不給獎勵。 ===== */
  function puzzle(n){
    const src='assets/book2/d'+n+'_ok.webp', D=DATA[n];
    const im=new Image();
    im.onerror=()=>toast('這座島的設備圖還沒準備好');
    im.onload=()=>{
      let ord=[...Array(9).keys()];
      do{for(let i=8;i>0;i--){const j=Math.floor(Math.random()*(i+1));[ord[i],ord[j]]=[ord[j],ord[i]];}}while(ord.every((v,i)=>v===i)||ord.filter((v,i)=>v===i).length>2);
      let sel=-1, moves=0;
      const ov=document.createElement('div');ov.id='b2pz';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','零件拼裝');
      ov.innerHTML='<div class="pz-top"><img src="'+src+'" alt="拼好的樣子"><div style="text-align:left"><h3>拼裝'+esc(D.dev)+'</h3><p>依序點兩塊零件，就能交換位置。</p></div></div>'
        +'<div class="pz-board" id="pz-b"></div><div class="pz-act"><button type="button" class="btn alt" id="pz-x">稍後再拼</button></div>';
      document.body.appendChild(ov);
      const B=ov.querySelector('#pz-b');
      const draw=()=>{B.innerHTML='';ord.forEach((p,i)=>{const t=document.createElement('button');t.type='button';
        t.className='pz-t'+(p===i?' ok':'')+(i===sel?' sel':'');t.setAttribute('aria-label','零件 '+(i+1));
        t.style.backgroundImage='url('+src+')';t.style.backgroundPosition=(p%3)*50+'% '+Math.floor(p/3)*50+'%';
        t.onclick=()=>tap(i);B.appendChild(t);});};
      const tap=i=>{
        if(sel<0){sel=i;draw();return;}
        if(sel!==i){[ord[sel],ord[i]]=[ord[i],ord[sel]];moves++;}
        sel=-1;draw();
        if(ord.every((v,k)=>v===k))win();
      };
      const win=()=>{
        B.classList.add('win');B.querySelectorAll('.pz-t').forEach(t=>t.onclick=null);
        try{[523,659,784,1047].forEach((f,k)=>setTimeout(()=>{const c=new (window.AudioContext||window.webkitAudioContext)(),o=c.createOscillator(),v=c.createGain();o.type='triangle';o.frequency.value=f;v.gain.value=.1;v.gain.exponentialRampToValueAtTime(.001,c.currentTime+1.4);o.connect(v);v.connect(c.destination);o.start();o.stop(c.currentTime+1.4);setTimeout(()=>c.close(),1800);},k*130));}catch(e){}
        try{navigator.vibrate&&navigator.vibrate(40);}catch(e){}
        setTimeout(()=>{ov.querySelector('.pz-top').innerHTML='<div><h3>設備動起來了！</h3><p>'+esc(D.who)+'：'+esc(D.done)+'</p><p style="font-size:13px;color:#c4cbe8;margin-top:4px">交換 '+moves+' 次完成</p></div>';
          ov.querySelector('.pz-act').innerHTML='<button type="button" class="btn alt" id="pz-r">再拼一次</button><button type="button" class="btn" id="pz-x">完成</button>';
          ov.querySelector('#pz-r').onclick=()=>{ov.remove();puzzle(n);};
          ov.querySelector('#pz-x').onclick=()=>ov.remove();},900);
      };
      ov.querySelector('#pz-x').onclick=()=>ov.remove();
      draw();
    };
    im.src=src;
  }

  /* ===== 歌之書 ===== */
  const note='<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M12 22V8l12-3v14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="9" cy="22" r="3.5" fill="currentColor"/><circle cx="21" cy="19" r="3.5" fill="currentColor"/></svg>';
  function renderSongs(){
    if(PG&&PG<=FIX){renderDex(PG);return;}
    $('songs-cnt').textContent=FIX+' / 12';
    let h='<p style="margin:10px 0 0">每修好一座島，島民就把自己的歌寫成一頁。寫滿 12 頁，大家就能一起唱大合唱。</p><div class="b2-book">';
    for(let n=1;n<=12;n++){
      h+=n<=FIX?'<button type="button" class="b2-pg on" data-n="'+n+'" style="color:var(--gold)"><img src="assets/book2/d'+n+'_ok.webp" alt="" onerror="this.remove()"><span style="color:var(--ink);font-weight:700">第 '+n+' 頁</span><span style="color:var(--ink)">'+nm(n)+'</span></button>'
               :'<div class="b2-pg">'+note+'<span>第 '+n+' 頁</span><span>'+(n===NEXT?'修理中':'還沒寫')+'</span></div>';
    }
    h+='</div>'+(FIX>=12?'<p style="margin:12px 0 0;font-weight:700">十二頁都寫好了！大合唱就快開始了。</p>':'');
    $('songs-body').innerHTML=h;
    $('songs-body').querySelectorAll('.b2-pg.on').forEach(b=>b.onclick=()=>songPage(+b.dataset.n));
  }
  function songPage(n){PG=n;go('songs');}
  const STI=['<circle cx="18" cy="18" r="7"/><path d="M23 23l6 6"/>','<path d="M14 28l12-16M24 12l4 3M12 26l4 3"/><path d="M27 25l2 2M29 22l1 1"/>','<path d="M20 9l6 8-6 14-6-14z M14 17h12"/>','<path d="M17 27V13l9-2v13"/><circle cx="15" cy="27" r="2.5"/><circle cx="24" cy="24" r="2.5"/>','<circle cx="20" cy="20" r="5"/><path d="M20 9v4M20 27v4M9 20h4M27 20h4M12 12l3 3M25 25l3 3M28 12l-3 3M15 25l-3 3"/>'];
  const STN=['找壞處','清乾淨','裝水晶','試唱','亮燈'];
  /* ===== 島之歌（12/22）：每島一段原創短旋律，簡譜格式同 songs.js（1＝C5；' 高八度、, 低八度；:拍數）。歌頁按「聽這首歌」播陶笛音色，音符依序亮起 ===== */
  const SONG={
    1:{m:'3/4',b:['5:1 3:1 5:1','6:2 5:1','3:1 2:1 1:1','2:3','5:1 3:1 5:1','6:2 1\':1','5:1 3:1 2:1','1:3'],bpm:84},
    2:{m:'4/4',b:['3:2 5:2','6:1 5:1 3:2','2:1 3:1 5:1 6:1','5:4','6:2 1\':2','6:1 5:1 3:2','2:1 3:1 2:1 1:1','1:4'],bpm:76},
    3:{m:'4/4',b:['1:0.5 2:0.5 3:0.5 5:0.5 6:1 5:1','3:0.5 5:0.5 6:0.5 1\':0.5 6:2','5:1 3:1 2:1 3:1','5:4','1\':0.5 6:0.5 5:0.5 3:0.5 2:1 3:1','5:0.5 6:0.5 5:0.5 3:0.5 2:2','1:1 2:1 3:1 2:1','1:4'],bpm:96},
    4:{m:'3/4',b:['1:1 3:1 5:1','1\':2 5:1','6:1 5:1 4:1','3:3','2:1 4:1 6:1','5:2 4:1','3:1 2:1 7,:1','1:3'],bpm:100},
    5:{m:'4/4',b:['1:1 3:1 2:1 4:1','3:1 5:1 4:2','5:1 6:1 5:1 3:1','2:4','1:1 3:1 2:1 4:1','3:1 5:1 6:2','5:1 3:1 2:1 7,:1','1:4'],bpm:92},
    6:{m:'4/4',b:['5:0.5 5:0.5 3:1 5:0.5 5:0.5 3:1','6:1 5:1 3:2','2:0.5 2:0.5 3:1 2:0.5 2:0.5 1:1','2:4','5:0.5 5:0.5 3:1 5:0.5 5:0.5 1\':1','6:1 5:1 3:2','2:1 3:1 2:1 7,:1','1:4'],bpm:100},
    7:{m:'4/4',b:['1:2 5:2','1\':2 7:1 6:1','5:2 3:2','5:4','6:2 5:1 3:1','2:2 5:2','3:1 2:1 7,:2','1:4'],bpm:80},
    8:{m:'4/4',b:['3:1 5:1 6:1 5:1','3:0.5 2:0.5 1:1 2:2','3:1 5:1 6:1 1\':1','6:4','5:1 6:1 5:1 3:1','2:0.5 3:0.5 5:1 3:2','2:1 1:1 6,:1 2:1','1:4'],bpm:92},
    9:{m:'4/4',b:['5:0.5 1\':0.5 5:0.5 3:0.5 5:1 1\':1','6:0.5 5:0.5 4:0.5 3:0.5 2:2','4:0.5 6:0.5 4:0.5 2:0.5 4:1 6:1','5:4','5:0.5 1\':0.5 5:0.5 3:0.5 5:1 1\':1','2\':1 1\':1 7:1 6:1','5:1 4:1 3:1 2:1','1:4'],bpm:96},
    10:{m:'4/4',b:['6,:2 1:2','3:3 2:1','1:1 7,:1 6,:2','3:4','6:2 5:2','3:3 2:1','1:1 2:1 7,:2','6,:4'],bpm:72},
    11:{m:'4/4',b:['1:1 2:1 3:1 4:1','5:2 3:2','2:1 3:1 4:1 5:1','6:2 4:2','3:1 4:1 5:1 6:1','7:2 1\':2','6:1 5:1 4:1 2:1','1:4'],bpm:88},
    12:{m:'4/4',b:['5:1 3:1 1:1 3:1','4:2 6:2','5:1 3:1 2:1 3:1','1:4','6:1 5:1 4:1 6:1','5:2 3:2','4:1 2:1 7,:1 2:1','1:4'],bpm:80}
  };
  const PCS=[0,2,4,5,7,9,11];
  function tok(t){const [p,d]=t.split(':');let i=0,deg=+p[i++],oct=0;for(;i<p.length;i++)oct+=p[i]==="'"?1:-1;return {deg,oct,dur:+d,midi:72+12*oct+PCS[deg-1]};}
  /* 簡譜：數字上下點表示八度、底線表示半拍、「－」表示多一拍 */
  function jianpu(n){
    /* 正規簡譜：每一拍佔同樣寬度；同一拍裡的八分音符共用一條減時線 */
    let k=0;const dots=q=>q.oct>0?'<i class="hi">'+'·'.repeat(q.oct)+'</i>':q.oct<0?'<i class="lo">'+'·'.repeat(-q.oct)+'</i>':'';
    return '<div class="jp" role="img" aria-label="第 '+n+' 島之歌簡譜">'+SONG[n].b.map(bar=>{
      const beats=[];let cur=[],pos=0;
      bar.split(' ').forEach(t=>{const q=tok(t);q.k=k++;
        if(q.dur<1){cur.push(q);pos+=q.dur;if(Math.abs(pos-Math.round(pos))<1e-6){beats.push({u:1,ns:cur});cur=[];}}
        else{beats.push({ns:[q]});for(let x=1;x<q.dur;x++)beats.push({ds:1});pos+=q.dur;}});
      return '<span class="bar">'+beats.map(B=>B.ds?'<span class="bt"><b class="ds">－</b></span>'
        :'<span class="bt'+(B.u?' u':'')+'">'+B.ns.map(q=>'<b class="nt" data-k="'+q.k+'">'+q.deg+dots(q)+'</b>').join('')+'</span>').join('')+'</span>';
    }).join('')+'</div>';
  }
  /* 每小節和弦（伴奏用）：C Dm Em F G Am */
  const CH={C:[48,52,55],Dm:[50,53,57],Em:[52,55,59],F:[53,57,60],G:[55,59,62],Am:[57,60,64]};
  const PROG={1:'C F C G C F G C',2:'C Am F C F Am G C',3:'C F C G F C G C',4:'C C F C Dm G G C',5:'C G C G C F G C',6:'C Am G G C F G C',
    7:'C F C G F G G C',8:'C C F Am C C G C',9:'C G Dm G C G G C',10:'Am Em Am Em F C Em Am',11:'C C G F C G Dm C',12:'C F C C F C G C'};
  /* 伴奏風格（對照使用者同意的表）：harp 豎琴、pad 長音、bell 鐘琴、bass 低音、drum 手鼓、drone 持續音 */
  const STYLE={1:'lull',2:'lake',3:'pluck',4:'waltz',5:'wheel',6:'cafe',7:'wide',8:'swing',9:'spark',10:'aurora',11:'climb',12:'quiet'};

  /* ---- 五線譜（譜面比實際低一個八度，同陶笛基本指法；高音譜號） ---- */
  const STEP=[0,0,1,1,2,3,3,4,4,5,5,6];
  const dia=m=>Math.floor(m/12)*7+STEP[m%12];
  function staff(n){
    const S=SONG[n],[bt]=S.m.split('/').map(Number),W=330,H=100,top=28,gap=9,bot=top+4*gap,k0={k:0};
    const yOf=m=>bot-(dia(m-12)-dia(64))*gap/2;
    let rows='';
    for(let r=0;r<S.b.length;r+=2){
      let g='';for(let i=0;i<5;i++)g+='<line x1="4" x2="'+(W-4)+'" y1="'+(top+i*gap)+'" y2="'+(top+i*gap)+'"/>';
      g+='<text class="clef" x="4" y="'+(bot+4)+'">𝄞</text>';
      let x0=34;if(r===0){g+='<text class="ts" x="40" y="'+(top+gap*2)+'">'+bt+'</text><text class="ts" x="40" y="'+(top+gap*4)+'">4</text>';x0=56;}
      const bw=(W-6-x0)/2;
      [S.b[r],S.b[r+1]].forEach((bar,j)=>{
        const bx=x0+j*bw;let pos=0;const notes=bar.split(' ').map(tok);
        notes.forEach((q,i)=>{
          const x=bx+10+pos/bt*(bw-18),y=yOf(q.midi),d=dia(q.midi-12)-dia(64),up=d<4,k=k0.k++;
          let s='<g class="sn" data-k="'+k+'">';
          for(let L=-2;L>=d;L-=2)s+='<line class="led" x1="'+(x-7)+'" x2="'+(x+7)+'" y1="'+(bot-L*gap/2)+'" y2="'+(bot-L*gap/2)+'"/>';
          for(let L=10;L<=d;L+=2)s+='<line class="led" x1="'+(x-7)+'" x2="'+(x+7)+'" y1="'+(bot-L*gap/2)+'" y2="'+(bot-L*gap/2)+'"/>';
          const hollow=q.dur>=2;
          s+='<ellipse cx="'+x+'" cy="'+y+'" rx="5.2" ry="3.9" transform="rotate(-20 '+x+' '+y+')" class="'+(hollow?'ho':'fi')+'"/>';
          if(q.dur===3)s+='<circle cx="'+(x+8)+'" cy="'+(y-(d%2?0:2))+'" r="1.3" class="fi"/>';
          if(q.dur<4){const sx=up?x+4.8:x-4.8,sy=up?y-28:y+28;s+='<line class="stem" x1="'+sx+'" x2="'+sx+'" y1="'+y+'" y2="'+sy+'"/>';
            if(q.dur===0.5){const nx=notes[i+1],px=notes[i-1];
              const beamNext=nx&&nx.dur===0.5&&(pos%1===0), beamPrev=px&&px.dur===0.5&&(pos%1!==0);
              if(beamNext){const x2=bx+10+(pos+.5)/bt*(bw-18),y2=yOf(nx.midi),d2=dia(nx.midi-12)-dia(64),dir=(d+d2)/2<4;
                const sx1=dir?x+4.8:x-4.8,sx2=dir?x2+4.8:x2-4.8,by=dir?Math.min(y,y2)-28:Math.max(y,y2)+28;
                s='<g class="sn" data-k="'+k+'">'+s.slice(s.indexOf('>')+1).replace(/<line class="stem"[^>]*\/>/,'')+'<line class="stem" x1="'+sx1+'" x2="'+sx1+'" y1="'+y+'" y2="'+by+'"/><line class="beam" x1="'+sx1+'" x2="'+sx2+'" y1="'+by+'" y2="'+by+'"/><line class="stem" x1="'+sx2+'" x2="'+sx2+'" y1="'+y2+'" y2="'+by+'"/>';}
              else if(beamPrev){s=s.replace(/<line class="stem"[^>]*\/>/,'');}
              else s+='<path class="flag" d="M'+sx+' '+sy+(up?' q6 6 5 14':' q6 -6 5 -14')+'"/>';}}
          g+=s+'</g>';pos+=q.dur;});
        g+='<line class="bl" x1="'+(bx+bw)+'" x2="'+(bx+bw)+'" y1="'+top+'" y2="'+bot+'"'+(r+j===S.b.length-1?' stroke-width="3"':'')+'/>';
      });
      rows+='<svg class="stf" viewBox="0 0 '+W+' '+H+'" aria-hidden="true">'+g+'</svg>';
    }
    return '<div class="sg-staff" role="img" aria-label="第 '+n+' 島之歌五線譜">'+rows+'</div>';
  }

  /* ---- 樂團：同一個 AudioContext 裡排旋律＋伴奏（試聽、只放伴奏、魔法挑戰共用） ---- */
  const hz=m=>440*Math.pow(2,(m-69)/12);
  function band(ctx,dest,accVol){
    const acc=ctx.createGain();acc.gain.value=accVol;acc.connect(dest);
    const env=(g,t,a,peak,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(peak,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);};
    const osc=(type,f,t,end,dst)=>{const o=ctx.createOscillator();o.type=type;o.frequency.value=f;o.connect(dst);o.start(t);o.stop(end);return o;};
    const sub=(v,dst)=>{const q=ctx.createGain();q.gain.value=v;q.connect(dst);return q;};
    const B={
      harp(m,t,v=.22,d=1.4){const g=ctx.createGain();g.connect(acc);env(g,t,.008,v,d);osc('triangle',hz(m),t,t+d+.1,g);osc('sine',hz(m)*2,t,t+d+.1,sub(.25,g));},
      bell(m,t,v=.12){const g=ctx.createGain();g.connect(acc);env(g,t,.004,v,1.6);osc('sine',hz(m),t,t+1.8,g);osc('sine',hz(m)*3.01,t,t+1.8,sub(.3,g));},
      bass(m,t,d,v=.3){const g=ctx.createGain();g.connect(acc);env(g,t,.01,v,Math.max(.25,d));osc('sine',hz(m),t,t+d+.3,g);osc('triangle',hz(m),t,t+d+.3,sub(.3,g));},
      pad(ms,t,d,v=.07){ms.forEach(m=>{const g=ctx.createGain();g.connect(acc);g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+Math.min(.5,d*.4));g.gain.setValueAtTime(v,t+d*.8);g.gain.linearRampToValueAtTime(.0001,t+d+.2);
        const lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1400;lp.connect(g);osc('sawtooth',hz(m),t,t+d+.3,lp);osc('sawtooth',hz(m)*1.004,t,t+d+.3,lp);});},
      drum(t,v=.5){const g=ctx.createGain();g.connect(acc);env(g,t,.003,v,.22);const o=ctx.createOscillator();o.frequency.setValueAtTime(140,t);o.frequency.exponentialRampToValueAtTime(55,t+.2);o.connect(g);o.start(t);o.stop(t+.3);
        const b=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.08),ctx.sampleRate),dd=b.getChannelData(0);for(let i=0;i<dd.length;i++)dd[i]=(Math.random()*2-1)*(1-i/dd.length);
        const ns=ctx.createBufferSource(),bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=900;ns.buffer=b;ns.connect(bp);bp.connect(sub(v*.35,acc));ns.start(t);},
      tick(t,a1){const g=ctx.createGain();g.connect(dest);env(g,t,.002,a1?.25:.15,.06);osc('square',a1?1500:1000,t,t+.08,g);},
      flute(m,t,end,dst){const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(.32,t+.04);g.gain.setValueAtTime(.32,Math.max(t+.05,end-.07));g.gain.linearRampToValueAtTime(.0001,end);g.connect(dst);
        const o1=osc('sine',hz(m),t,end+.02,g);osc('sine',hz(m)*2,t,end+.02,sub(.12,g));
        const lf=ctx.createOscillator(),lg=ctx.createGain();lf.frequency.value=5;lg.gain.value=hz(m)*.004;lf.connect(lg);lg.connect(o1.frequency);lf.start(t);lf.stop(end);}
    };
    return B;
  }
  /* 排一首：回傳每個音的 {k,t,d,midi,deg,oct} 與結束時間；t0＝第一拍 */
  function arrange(ctx,dest,n,t0,o){
    const S=SONG[n],beat=60/S.bpm,[bt]=S.m.split('/').map(Number),B=band(ctx,dest,o.accVol),st=STYLE[n],prog=PROG[n].split(' ');
    const accBar=(c,t,last)=>{const [r,th,fi]=CH[c],O=12,bl=bt*beat,b=beat;
      switch(st){
        case 'lull':for(let i=0;i<bt;i++)B.harp([r,th,fi][i%3]+O,t+i*b,.18,1.6);if(last)B.harp(r+O+12,t,.12,2.5);break;
        case 'lake':B.pad([r,th,fi],t,bl);B.bell(fi+24,t+b,.09);B.bell(th+24,t+3*b,.08);break;
        case 'pluck':for(let i=0;i<bt*2;i++)B.harp(i%2?[th,fi][(i>>1)%2]+O:r+(i%4?7:0),t+i*b/2,.14,.6);break;
        case 'waltz':B.bass(r-12,t,b*.9);B.harp(th+O,t+b,.14,.5);B.harp(fi+O,t+b,.12,.5);B.harp(th+O,t+2*b,.12,.5);B.harp(fi+O,t+2*b,.1,.5);break;
        case 'wheel':for(let i=0;i<bt;i++)B.bass((i%2?r+7:r)-12,t+i*b,b*.8,.26);B.pad([th,fi],t,bl,.04);break;
        case 'cafe':for(let i=0;i<bt;i++){B.drum(t+i*b,i%2?.3:.55);B.bass((i%2?r+7:r)-12,t+i*b,b*.5,.26);B.harp(th+O,t+i*b+b/2,.1,.3);B.harp(fi+O,t+i*b+b/2,.08,.3);}break;
        case 'wide':B.pad([r,th,fi,r+12],t,bl,.06);B.bass(r-12,t,b*2);B.bass(r-12,t+2*b,b*2,.22);break;
        case 'swing':B.bass(r-12,t,b*.9);B.bass(r-5,t+2*b,b*.9);[1,3].forEach(i=>{B.harp(th+O,t+i*b,.12,.35);B.harp(fi+O,t+i*b,.1,.35);B.harp(th+O,t+i*b+b*.66,.08,.25);});break;
        case 'spark':B.pad([r,th,fi],t,bl,.035);for(let i=0;i<bt*2;i++)B.bell([r,th,fi,th][i%4]+24,t+i*b/2,.06);break;
        case 'aurora':B.pad([r-12,r-5,th],t,bl,.06);B.bell(fi+24,t,.07);if(!last)B.bell(th+24,t+2.5*b,.05);break;
        case 'climb':[r,th,fi,r+12].forEach((m,i)=>B.bass(m-12,t+i*b,b*.85,.24));B.harp(r+O+12,t,.12,1.2);break;
        case 'quiet':B.harp(r,t,.16,2.2);B.harp(fi,t+b,.1,1.4);B.harp(th+O,t+2*b,.1,1.4);B.harp(fi,t+3*b,.09,1.4);if(last)B.harp(r+O+12,t+b,.08,3);break;
      }};
    prog.forEach((c,i)=>accBar(c,t0+i*bt*beat,i===prog.length-1));
    /* 前奏 2 小節（用最後兩小節的和弦收進主歌）；要吹的模式在第 2 小節逐拍倒數 */
    if(o.intro){const ti=t0-2*bt*beat;accBar(prog[prog.length-2],ti,false);accBar(prog[prog.length-1],ti+bt*beat,false);
      if(o.countIn)for(let i=0;i<bt;i++)B.tick(t0-(bt-i)*beat,i===0);}
    const mel=o.melody?(()=>{const g=ctx.createGain();g.gain.value=.55;g.connect(dest);return g;})():null;
    const N=[];let t=t0,k=0;
    S.b.join(' ').split(' ').forEach(x=>{const q=tok(x),d=q.dur*beat;if(mel)B.flute(q.midi,t,t+d*.94,mel);N.push({k:k++,t,d,midi:q.midi,deg:q.deg,oct:q.oct});t+=d;});
    return {notes:N,end:t,beat,bt};
  }

  /* ---- 試聽：mode 'demo'＝旋律＋伴奏；'acc'＝只放伴奏（先數一小節拍子） ---- */
  let PLAY=null;
  function lit(k){document.querySelectorAll('.song .on').forEach(e=>e.classList.remove('on'));if(k<0)return;document.querySelectorAll('.song [data-k="'+k+'"]').forEach(e=>e.classList.add('on'));}
  function stopSong(){if(!PLAY)return;PLAY.t.forEach(clearTimeout);try{PLAY.ctx.close();}catch(e){}lit(-1);{const sec=document.querySelector('.b2-dex .song');if(sec)sec.classList.remove('pre');const tg=$('sg-pre');if(tg)tg.textContent='';}
    document.querySelectorAll('.sg-btn').forEach(b=>{b.classList.remove('on');b.innerHTML=b.dataset.m==='acc'?SGACC:SGDEMO;});PLAY=null;}
  function playSong(n,mode){
    const was=PLAY&&PLAY.mode;stopSong();if(was===mode)return;
    let ctx;try{ctx=new (window.AudioContext||window.webkitAudioContext)();}catch(e){return;}
    const comp=ctx.createDynamicsCompressor();comp.connect(ctx.destination);
    const beat=60/SONG[n].bpm,bt=+SONG[n].m.split('/')[0];
    const t0=ctx.currentTime+.2+2*bt*beat;
    const A=arrange(ctx,comp,n,t0,{melody:mode==='demo',accVol:mode==='acc'?.5:.32,countIn:mode==='acc',intro:true}),T=[];
    const sec=document.querySelector('.b2-dex .song'),tag=$('sg-pre');
    const pre=t=>{if(sec)sec.classList.toggle('pre',!!t);if(tag)tag.textContent=t||'';};
    pre('前奏');
    if(mode==='acc')for(let i=0;i<bt;i++)T.push(setTimeout(()=>pre(String(bt-i)),(t0-(bt-i)*beat-ctx.currentTime)*1000));
    T.push(setTimeout(()=>pre(''),(t0-ctx.currentTime)*1000));
    A.notes.forEach(q=>T.push(setTimeout(()=>lit(q.k),(q.t-ctx.currentTime)*1000)));
    T.push(setTimeout(stopSong,(A.end-ctx.currentTime)*1000+1800));
    PLAY={ctx,t:T,mode};const b=document.querySelector('.sg-btn[data-m="'+mode+'"]');if(b){b.classList.add('on');b.innerHTML=SGSTOP;}
  }
  const PLAYI='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4l10 6-10 6z" fill="currentColor"/></svg>';
  const SGDEMO=PLAYI+'聽示範', SGACC=PLAYI+'只放伴奏';
  const SGSTOP='<svg viewBox="0 0 20 20" aria-hidden="true"><rect x="5" y="5" width="10" height="10" rx="1.5" fill="currentColor"/></svg>停止';

  /* ================= 魔法挑戰：跟伴奏吹、麥克風判分 =================
     判音同 pitch-test：正規化自相關、RMS<0.012 無聲、clarity<0.85 丟棄、3 筆取中位數。
     每個音：對準的時間 ≥ 35% 才算吹中；起音在半拍內＝完美，其餘＝不錯；沒吹中＝錯過。 */
  const RANK=[[.85,'金','#C8963A','#8a6420'],[.65,'銀','#9DA3A8','#5f666b'],[.4,'銅','#A0643A','#6b3f22']];
  function rankOf(p){return RANK.find(r=>p>=r[0])||null;}
  function rankSeal(r,size){if(!r)return '';
    return '<svg class="rk" width="'+size+'" height="'+size+'" viewBox="0 0 60 60" aria-label="'+r[1]+'章"><path d="M30 3l5 3 6-1 3 5 6 2 0 6 4 5-3 5 2 6-5 4-1 6-6 1-3 5-6-1-5 3-5-3-6 1-3-5-6-1-1-6-5-4 2-6-3-5 4-5 0-6 6-2 3-5 6 1z" fill="'+r[2]+'"/><circle cx="30" cy="30" r="19" fill="none" stroke="'+r[3]+'" stroke-width="1.4"/><circle cx="30" cy="30" r="15.5" fill="none" stroke="'+r[3]+'" stroke-width=".8" stroke-dasharray="2 2"/><text x="30" y="36.5" text-anchor="middle" font-size="17" font-weight="600" fill="#fff8e6" font-family="Noto Serif TC,serif">'+r[1]+'</text></svg>';}
  function best(n){try{return ((rdSave().sg||{})[n])||null;}catch(e){return null;}}
  const PREVBEST={};
  function getBest(n){return B2Q>=0?PREVBEST[n]||null:best(n);}
  function setBest(n,v){if(B2Q>=0){PREVBEST[n]=v;return;}try{OLMSave.patch(SVK,o=>{o.sg=o.sg||{};o.sg[n]=v;});}catch(e){}}

  function detect(buf,sr){
    const n=buf.length,minLag=Math.max(2,Math.floor(sr/5000)),maxLag=Math.min(n-2,Math.floor(sr/180)),ns=new Float32Array(maxLag+2);
    for(let lag=minLag-1;lag<=maxLag+1;lag++){let a=0,m=0;for(let i=0;i<n-lag;i++){const x=buf[i],y=buf[i+lag];a+=x*y;m+=x*x+y*y;}ns[lag]=m>0?2*a/m:0;}
    const pk=[];let neg=false,cm=-1,ci=-1;
    for(let l=minLag;l<=maxLag;l++){const v=ns[l];if(v<=0){if(ci>=0){pk.push(ci);ci=-1;cm=-1;}neg=true;continue;}if(!neg)continue;if(v>cm){cm=v;ci=l;}}
    if(ci>=0)pk.push(ci);if(!pk.length)return null;
    let hi=-1;pk.forEach(p=>{if(ns[p]>hi)hi=ns[p];});let ch=-1;for(const p of pk){if(ns[p]>=.9*hi){ch=p;break;}}
    if(ch<=minLag||ch>=maxLag)return null;
    const a=ns[ch-1],b=ns[ch],c=ns[ch+1],den=a-2*b+c,sh=den!==0?(a-c)/(2*den):0,f=sr/(ch+sh);
    return f>3500?null:{f,c:b};
  }

  let GAME=null;
  function quitGame(){const G=GAME;GAME=null;if(G){cancelAnimationFrame(G.raf);window.removeEventListener('resize',G.onR);
    if(G.stream)G.stream.getTracks().forEach(t=>t.stop());try{G.ctx.close();}catch(e){}}const ov=$('sg-game');if(ov)ov.remove();document.body.style.overflow='';}
  async function startGame(n){
    stopSong();quitGame();
    const ov=document.createElement('div');ov.id='sg-game';ov.setAttribute('role','dialog');ov.setAttribute('aria-label',nm(n)+'之歌・魔法挑戰');
    ov.innerHTML='<div class="gm-top"><button type="button" class="gm-x" aria-label="離開">✕</button><div class="gm-ttl">'+esc(nm(n))+'之歌</div><div class="gm-sc"><b id="gm-s">0</b><small id="gm-c"></small></div></div>'
      +'<canvas id="gm-cv"></canvas><div class="gm-msg" id="gm-msg"></div>';
    document.body.appendChild(ov);document.body.style.overflow='hidden';
    ov.querySelector('.gm-x').onclick=quitGame;
    const msg=$('gm-msg');
    msg.innerHTML='<div class="gm-card"><h3>魔法挑戰</h3><div class="orn">◆</div><p>先聽 2 小節前奏與倒數，<br>符文碰法陣時吹出該音。</p><p class="gm-s2">戴耳機最準，記得開麥克風。</p><button type="button" class="gm-go" id="gm-go">開始</button></div>';
    $('gm-go').onclick=()=>run(n);
  }
  async function run(n){
    const msg=$('gm-msg');msg.innerHTML='';
    try{await document.fonts.load('500 16px "Noto Serif TC"','完美不錯錯過前奏1234567');}catch(e){}
    let ctx,stream;
    try{
      if(!window.isSecureContext||!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia))throw 0;
      ctx=new (window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')await ctx.resume();
      stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:false,autoGainControl:false}});
      if(ctx.state==='suspended')await ctx.resume();
    }catch(e){try{ctx&&ctx.close();}catch(_){}
      msg.innerHTML='<div class="gm-card"><h3>聽不見咒音</h3><div class="orn">◆</div><p>請改用 Safari 或 Chrome 開啟（別用 LINE），並開麥克風。</p><button type="button" class="gm-go" id="gm-back">回歌之書</button></div>';$('gm-back').onclick=quitGame;return;}
    if(!$('sg-game')){stream.getTracks().forEach(t=>t.stop());ctx.close();return;}
    const an=ctx.createAnalyser();an.fftSize=2048;ctx.createMediaStreamSource(stream).connect(an);const buf=new Float32Array(an.fftSize);
    const comp=ctx.createDynamicsCompressor();comp.connect(ctx.destination);
    const beat=60/SONG[n].bpm,bt=+SONG[n].m.split('/')[0];
    const t0=ctx.currentTime+.4+2*bt*beat;
    const A=arrange(ctx,comp,n,t0,{melody:false,accVol:.42,countIn:true,intro:true});
    const G=GAME=window.__sgGame={n,ctx,stream,an,buf,A,T:[],raf:0,hist:[],live:null,score:0,combo:0,maxC:0,cnt:{p:0,g:0,m:0},fx:[],pops:[],res:{}};
    A.notes.forEach(q=>{q.hitT=0;q.first=null;q.done=false;});
    G.maxScore=A.notes.reduce((s,q,i)=>s+100+Math.min(i,20)*2,0);
    const lat=(ctx.baseLatency||0)+(ctx.outputLatency||0);
    const cv=$('gm-cv'),c2=cv.getContext('2d');
    const fit=()=>{const r=cv.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);cv.width=r.width*d;cv.height=r.height*d;c2.setTransform(d,0,0,d,0,0);G.W=r.width;G.H=r.height;};
    fit();G.onR=fit;window.addEventListener('resize',fit);
    const LEAD=2.4;   /* 符文從出現到落到魔法陣的秒數 */
    const stars=[...Array(46)].map(()=>[Math.random(),Math.random()*.8,Math.random()*1.2+.3,Math.random()*6]);
    const lane=q=>q.deg-1;
    function judge(q){q.done=true;
      const ok=q.hitT>=q.d*.35;let r='m';
      if(ok)r=(q.first!==null&&q.first-q.t<=beat*.5)?'p':'g';
      G.cnt[r]++;
      if(r==='m'){G.combo=0;}else{G.score+=(r==='p'?100:60)+Math.min(G.combo,20)*2;G.combo++;G.maxC=Math.max(G.maxC,G.combo);
        for(let i=0;i<14;i++){const a=Math.random()*6.283,s=60+Math.random()*120;G.fx.push({l:lane(q),vx:Math.cos(a)*s,vy:Math.sin(a)*s-40,t:0,life:.7+Math.random()*.3});}}
      G.pops.push({l:lane(q),r,t:0});
      $('gm-s').textContent=G.score;$('gm-c').textContent=G.combo>1?G.combo+' 連擊':'';
    }
    let prev=ctx.currentTime;
    function frame(){
      if(GAME!==G)return;G.raf=requestAnimationFrame(frame);
      const now=ctx.currentTime,dtf=Math.min(.1,Math.max(0,now-prev));prev=now;   /* 用實際經過的時間累計：省電模式（30fps）和 120Hz 手機判分才會一樣 */
      const W=G.W,H=G.H,lw=Math.min(64,(W-24)/7),x0=(W-lw*7)/2,lineY=H-118;
      /* 收音 */
      an.getFloatTimeDomainData(buf);let rms=0;for(let i=0;i<buf.length;i++)rms+=buf[i]*buf[i];rms=Math.sqrt(rms/buf.length);
      G.live=null;
      if(rms>=.012){const p=detect(buf,ctx.sampleRate);if(p&&p.c>=.85){G.hist.push(69+12*Math.log2(p.f/440));if(G.hist.length>3)G.hist.shift();}else G.hist=[];}else G.hist=[];
      const ft=now-1024/ctx.sampleRate-lat;
      if(G.hist.length>=3){const m=G.hist.slice().sort((a,b)=>a-b)[1];G.live=m;
        const q=A.notes.find(x=>!x.done&&ft>=x.t-beat*.25&&ft<x.t+x.d);
        if(q&&Math.abs(m-q.midi)<.6){q.hitT+=dtf;if(q.first===null)q.first=Math.max(ft,q.t);}}
      A.notes.forEach(q=>{if(!q.done&&ft>=q.t+q.d+.05)judge(q);});
      /* 畫面：夜空 */
      const bg=c2.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#211a13');bg.addColorStop(1,'#3B2F24');c2.fillStyle=bg;c2.fillRect(0,0,W,H);
      stars.forEach(s=>{c2.globalAlpha=.35+.35*Math.sin(now*1.5+s[3]);c2.fillStyle='#F4ECD8';c2.beginPath();c2.arc(s[0]*W,s[1]*H,s[2],0,6.283);c2.fill();});c2.globalAlpha=1;
      /* 軌道 */
      for(let i=0;i<7;i++){c2.fillStyle=i%2?'rgba(244,236,216,.03)':'rgba(244,236,216,.055)';c2.fillRect(x0+i*lw,0,lw,lineY);}
      if(G.live!==null){const d=dia(Math.round(G.live))%7,lx=x0+d*lw;const g=c2.createLinearGradient(0,lineY,0,lineY-220);g.addColorStop(0,'rgba(226,201,149,.35)');g.addColorStop(1,'rgba(226,201,149,0)');c2.fillStyle=g;c2.fillRect(lx,lineY-220,lw,220);}
      /* 大魔法陣：連擊越多轉越快、越亮 */
      const cx=W/2,cy=lineY+64,R=Math.min(W*.62,300),glow=Math.min(1,.25+G.combo/16),rot=now*(.15+Math.min(G.combo,24)*.03);
      c2.save();c2.translate(cx,cy);c2.rotate(rot);c2.strokeStyle='rgba(184,146,90,'+(.3+glow*.6)+')';c2.shadowColor='#E2C995';c2.shadowBlur=8+glow*18;c2.lineWidth=1.4;
      [R,R*.86,R*.5].forEach(r=>{c2.beginPath();c2.arc(0,0,r,0,6.283);c2.stroke();});
      c2.beginPath();for(let i=0;i<=6;i++){const a=i*2*6.283/6-1.571;const px=Math.cos(a*1)*R*.86,py=Math.sin(a*1)*R*.86;i?c2.lineTo(px,py):c2.moveTo(px,py);}c2.stroke();
      for(let i=0;i<24;i++){const a=i*6.283/24;c2.beginPath();c2.moveTo(Math.cos(a)*R*.86,Math.sin(a)*R*.86);c2.lineTo(Math.cos(a)*R*(i%2?.9:.95),Math.sin(a)*R*(i%2?.9:.95));c2.stroke();}
      for(let i=0;i<3;i++){c2.beginPath();for(let j=0;j<=40;j++){const a=j/40*6.283,rr=R*.68+Math.sin(a*6+i*2.1)*R*.08;const px=Math.cos(a)*rr,py=Math.sin(a)*rr;j?c2.lineTo(px,py):c2.moveTo(px,py);}c2.stroke();}
      c2.restore();
      /* 判定符文環 */
      c2.font='500 15px "Noto Serif TC",serif';c2.textAlign='center';c2.textBaseline='middle';
      for(let i=0;i<7;i++){const x=x0+i*lw+lw/2;c2.strokeStyle='rgba(226,201,149,.8)';c2.lineWidth=1.4;c2.shadowBlur=0;c2.beginPath();c2.arc(x,lineY,lw*.36,0,6.283);c2.stroke();
        c2.beginPath();c2.arc(x,lineY,lw*.28,0,6.283);c2.strokeStyle='rgba(184,146,90,.45)';c2.lineWidth=1;c2.stroke();c2.fillStyle='rgba(244,236,216,.75)';c2.fillText(String(i+1),x,lineY+1);}
      /* 落下的符文 */
      A.notes.forEach(q=>{const dt=q.t-now;if(dt>LEAD||q.t+q.d<now-.6)return;
        const x=x0+lane(q)*lw+lw/2,y=lineY-dt/LEAD*lineY,tail=q.d/LEAD*lineY,r=lw*.34;
        const col=q.done?(q.hitT>=q.d*.35?'#E9C98A':'#c0614c'):'#F4ECD8';
        if(tail>r){const g=c2.createLinearGradient(0,y-tail,0,y);g.addColorStop(0,'rgba(244,236,216,0)');g.addColorStop(1,q.done?'rgba(226,201,149,.3)':'rgba(244,236,216,.28)');c2.fillStyle=g;c2.fillRect(x-r*.45,y-tail,r*.9,tail);}
        c2.save();c2.shadowColor=col;c2.shadowBlur=12;c2.fillStyle='rgba(33,26,19,.9)';c2.strokeStyle=col;c2.lineWidth=2;
        c2.beginPath();for(let j=0;j<8;j++){const a=j*.785+.39,rr=j%2?r:r*.92;const px=x+Math.cos(a)*rr,py=y+Math.sin(a)*rr;j?c2.lineTo(px,py):c2.moveTo(px,py);}c2.closePath();c2.fill();c2.stroke();c2.restore();
        c2.fillStyle=col;c2.font='500 '+Math.round(r*.95)+'px "Noto Serif TC",serif';c2.fillText(String(q.deg),x,y+1);
        if(q.oct){c2.beginPath();c2.arc(x,y+(q.oct>0?-r*.62:r*.62),2.2,0,6.283);c2.fill();}});
      /* 星光粒子與判定字 */
      G.fx=G.fx.filter(p=>(p.t+=dtf)<p.life);G.fx.forEach(p=>{const x=x0+p.l*lw+lw/2+p.vx*p.t,y=lineY+p.vy*p.t+90*p.t*p.t;c2.globalAlpha=1-p.t/p.life;c2.fillStyle='#E9C98A';c2.beginPath();c2.arc(x,y,2,0,6.283);c2.fill();});c2.globalAlpha=1;
      G.pops=G.pops.filter(p=>(p.t+=dtf)<.8);G.pops.forEach(p=>{const x=x0+p.l*lw+lw/2;c2.globalAlpha=1-p.t/.8;c2.font='500 15px "Noto Serif TC",serif';c2.fillStyle=p.r==='m'?'#d98c7a':p.r==='p'?'#E9C98A':'#F4ECD8';c2.fillText(p.r==='p'?'精準':p.r==='g'?'可以':'錯過',x,lineY-lw*.6-p.t*30);});c2.globalAlpha=1;
      /* 預備拍倒數 */
      if(now<t0){c2.fillStyle='rgba(18,13,9,.62)';c2.fillRect(0,0,W,H);
        const k=Math.ceil((t0-now)/beat);c2.textAlign='center';
        if(k<=bt){c2.font='500 56px "Noto Serif TC",serif';c2.fillStyle='#E9C98A';c2.fillText(String(k),W/2,lineY*.42);c2.font='500 14px "Noto Serif TC",serif';c2.fillStyle='rgba(244,236,216,.8)';c2.fillText('倒數完就開吹',W/2,lineY*.42+46);}
        else{c2.font='500 22px "Noto Serif TC",serif';c2.fillStyle='rgba(244,236,216,.85)';c2.fillText('前 奏',W/2,lineY*.42);c2.font='500 14px "Noto Serif TC",serif';c2.fillStyle='rgba(244,236,216,.6)';c2.fillText('先聽，別急著吹',W/2,lineY*.42+34);}}
      if(now>A.end+1.2)finish(G);
    }
    G.raf=requestAnimationFrame(frame);
  }
  function finish(G){
    cancelAnimationFrame(G.raf);GAME=null;window.removeEventListener('resize',G.onR);
    G.stream.getTracks().forEach(t=>t.stop());setTimeout(()=>{try{G.ctx.close();}catch(e){}},400);
    const pct=G.score/G.maxScore,rk=rankOf(pct),old=getBest(G.n),nb=!old||G.score>old.s;
    if(nb&&G.score>0)setBest(G.n,{s:G.score,r:rk?rk[1]:''});
    const ov=$('sg-game');if(!ov)return;
    $('gm-msg').innerHTML='<div class="gm-card gm-end">'+(rk?rankSeal(rk,76):'<div class="gm-noseal">再來一次</div>')
      +'<div class="gm-big">'+G.score+'</div>'+(nb&&old?'<div class="gm-new">新印記</div>':'')
      +'<ul class="gm-tb"><li><span>精準</span><b>'+G.cnt.p+'</b></li><li><span>可以</span><b>'+G.cnt.g+'</b></li><li><span>錯過</span><b>'+G.cnt.m+'</b></li><li><span>最高連擊</span><b>'+G.maxC+'</b></li></ul>'
      +'<div class="gm-btns"><button type="button" class="gm-go gm-ghost" id="gm-back">回歌之書</button><button type="button" class="gm-go" id="gm-again">再挑戰</button></div></div>';
    $('gm-back').onclick=()=>{quitGame();songPage(G.n);};$('gm-again').onclick=()=>run(G.n);
  }
  function chalBtn(n){const b=getBest(n),r=b&&RANK.find(x=>x[1]===b.r);
    return '<button type="button" class="sg-chal" id="sg-chal"><span class="cl">✦ 魔法挑戰<small>伴奏收音判分</small></span>'+(b?'<span class="cb">'+(r?rankSeal(r,30):'')+'<small>最高 '+b.s+'</small></span>':'')+'</button>';}
  /* 使用解說：第一次打開島之歌自動展開，之後點「？ 怎麼用」再看（記在 olm_elf_v1.tips.song；預覽只記這次） */
  const HOW='<ol class="sg-how" id="sg-how" hidden>'
    +'<li><b>五線譜／簡譜</b>點上方符印，切換你最順手的譜。</li>'
    +'<li><b>聽示範</b>先聽陶笛吟唱，亮起的音就是現在吹的音。</li>'
    +'<li><b>只放伴奏</b>聽完 2 小節前奏，倒數結束就換你吹。</li>'
    +'<li><b>魔法挑戰</b>符文落入法陣時吹出對應音，準又穩就能奪金章。</li></ol>';
  let HOWSEEN=false;
  function howSeen(){if(B2Q>=0)return HOWSEEN;try{const t=(OLMSave.read('olm_elf_v1').tips)||{};return !!t.song;}catch(e){return true;}}
  function setHowSeen(){HOWSEEN=true;if(B2Q>=0)return;try{OLMSave.patch('olm_elf_v1',o=>{o.tips=o.tips||{};o.tips.song=1;});}catch(e){}}
  function bindHow(){const b=$('sg-help'),box=$('sg-how');if(!b||!box)return;
    const set=v=>{box.hidden=!v;b.setAttribute('aria-expanded',v);};
    b.onclick=()=>{set(box.hidden);setHowSeen();};
    if(!howSeen()){set(true);setHowSeen();}}
  let VIEW='staff';
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSong();});

  function renderDex(n){
    const D=DATA[n], P=PARTS[n], src='assets/book2/d'+n+'_ok.webp', L='abcd';
    $('songs-cnt').textContent='第 '+n+' 頁';
    /* 標籤：a、c 在左，b、d 在右（同規格）；引線從標籤到圖上的點（圖在 22%～78%、2%～97%） */
    const LB=[[0,6,26,13],[1,24,74,31],[0,52,26,59],[1,70,74,77]];
    let lines='',labs='';
    P.forEach((q,k)=>{const [r,top,ex,ey]=LB[k],px=27+.46*q[2],py=2+.95*q[3];
      lines+='<path d="M'+ex+' '+ey+' L'+px.toFixed(1)+' '+py.toFixed(1)+'"/><circle cx="'+px.toFixed(1)+'" cy="'+py.toFixed(1)+'" r=".9"/>';
      labs+='<p class="lb'+(r?' r':'')+'" style="'+(r?'right':'left')+':0;top:'+top+'%"><b>'+L[k]+'. '+esc(q[0])+'</b>'+esc(q[1])+'</p>';});
    const det=P.slice(0,3).map((q,k)=>'<figure><i style="background-image:url('+src+');background-position:'+Math.min(100,Math.max(0,(q[2]-16.7)*1.5))+'% '+Math.min(100,Math.max(0,(q[3]-16.7)*1.5))+'%"></i><figcaption><b>圖 '+(k+2)+'</b> '+esc(q[0])+'<br><span>'+esc(q[1])+'</span></figcaption></figure>').join('');
    const steps=STI.map((p,k)=>'<li><svg viewBox="0 0 40 40" aria-hidden="true"><circle class="r" cx="20" cy="20" r="18"/>'+p+'</svg>'+STN[k]+'<small>'+(k+1)+'</small>'+(k<4?ARW:'')+'</li>').join('');
    $('songs-body').innerHTML='<article class="b2-dex" aria-label="第 '+n+' 頁修理筆記"><div class="pin">'
      +'<div class="no"><span>圖鑑 No.'+String(n).padStart(2,'0')+'</span><span>第 '+n+' 島・'+esc(nm(n))+'</span></div>'
      +'<h3>'+esc(D.dev)+'</h3><p class="sub">委託人　'+esc(D.who)+'</p><div class="orn">◆</div>'
      +'<div class="anat"><img src="'+src+'" alt="修好的'+esc(D.dev)+'" onerror="this.style.visibility=\'hidden\'"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+lines+'</svg>'+labs+'</div>'
      +'<p class="cap"><b>圖 1</b>　'+esc(D.dev)+'（修好後）</p>'
      +'<div class="det">'+det+'</div>'
      +'<section class="song" aria-label="島之歌"><h4>'+esc(nm(n))+'之歌</h4><p class="meta">'+SONG[n].m+' 拍・1＝C<button type="button" class="sg-help" id="sg-help" aria-expanded="false" aria-controls="sg-how">？ 怎麼用</button></p>'+HOW
      +'<div class="seg" role="tablist"><button type="button" role="tab" data-v="staff">五線譜</button><button type="button" role="tab" data-v="jp">簡譜</button></div>'
      +'<div class="sg-pre" id="sg-pre" aria-live="polite"></div><div class="sv" data-v="staff">'+staff(n)+'</div><div class="sv" data-v="jp">'+jianpu(n)+'</div>'
      +'<div class="sg-row"><button type="button" class="sg-btn" data-m="demo">'+SGDEMO+'</button><button type="button" class="sg-btn" data-m="acc">'+SGACC+'</button></div>'+chalBtn(n)+'<p class="tip">先聽示範，再放伴奏自己吹。</p></section>'
      +'<div class="note"><div><h4>委託紀錄</h4><div class="rec"><img class="tone" src="assets/book2/d'+n+'.webp" alt="壞掉的'+esc(D.dev)+'" onerror="this.remove()"><div><p><em>修理前</em>'+esc(D.wish)+'</p><p><em>修理後</em>'+esc(D.done)+'</p></div></div>'
      +'<div class="b2-seal">'+seal(n)+'</div></div></div>'
      +'<ol class="steps" aria-label="修理步驟">'+steps+'</ol></div></article>'
      +'<div class="b2-dnav"><button type="button" id="dx-p"'+(n>1?'':' disabled')+'>‹ 上一頁</button><button type="button" id="dx-t">目錄</button><button type="button" id="dx-n"'+(n<FIX?'':' disabled')+'>下一頁 ›</button></div>';
    stopSong();document.querySelectorAll('.sg-btn').forEach(b=>b.onclick=()=>playSong(n,b.dataset.m));
    $('sg-chal').onclick=()=>startGame(n);bindHow();
    const setV=v=>{VIEW=v;document.querySelectorAll('.song .seg button').forEach(b=>b.setAttribute('aria-selected',b.dataset.v===v));document.querySelectorAll('.song .sv').forEach(e=>e.hidden=e.dataset.v!==v);};
    document.querySelectorAll('.song .seg button').forEach(b=>b.onclick=()=>setV(b.dataset.v));setV(VIEW);
    $('dx-p').onclick=()=>{if(n>1)songPage(n-1);};$('dx-n').onclick=()=>{if(n<FIX)songPage(n+1);};$('dx-t').onclick=()=>{stopSong();PG=0;renderSongs();};
    window.scrollTo(0,0);
  }



  /* ===== 地圖：疊上第二冊狀態，點島改成修理 ===== */
  function decorateMap(){
    const cs=document.querySelectorAll('#cells .cell');
    ISLES.forEach((I,i)=>{const c=cs[i];if(!c)return;
      c.classList.remove('cur','fog','b2todo');c.classList.add('lit');
      c.querySelector('.q')&&c.querySelector('.q').remove();
      const nmEl=c.querySelector('.nm');if(nmEl)nmEl.textContent=I.name;
      const tag=I.n<=FIX?'修好了':I.n===NEXT?'修理中':'';
      if(I.n===NEXT)c.classList.add('cur');else if(I.n>FIX)c.classList.add('b2todo');
      if(tag){const b=document.createElement('span');b.className='b2b';b.textContent=tag;c.appendChild(b);}
    });
    const cnt=document.querySelector('#v-map .sec-head .cnt');if(cnt)cnt.textContent='修好 '+FIX+' / 12';
    const lg=document.querySelector('#v-map .legend');if(lg)lg.innerHTML='<span><i style="background:#FFD66B"></i>修好了</span><span><i style="background:#9a9a9a"></i>水晶設備還壞著</span>';
    const q=document.querySelector('#v-map .quick');
    if(q&&!$('q-songs')){   /* 第二冊不需要鑰匙碎片：歌之書、故事序章、全部圖鑑一排三格 */
      const lk=$('q-lock');if(lk)lk.remove();
      const b=document.createElement('button');b.type='button';b.id='q-songs';
      b.innerHTML=icNote.replace('<svg ','<svg style="color:var(--green)" ')+'歌之書<small class="num">'+FIX+' / 12</small>';
      b.onclick=()=>{PG=0;go('songs');};q.style.gridTemplateColumns='repeat(3,minmax(0,1fr))';q.prepend(b);
      const st=$('q-story'),dx=$('q-dex');if(st&&dx)q.insertBefore(st,dx);}
    const jn=$('jar-n');if(jn&&jn.nextElementSibling)jn.nextElementSibling.textContent=' / '+NEED;
  }
  /* 第一次進第二冊（看完禁書按「回地圖」後） */
  window.B2Enter=function(){
    sheet(IMG['s04'],'新的一冊','《歌之書》','禁書最後幾頁還留白。紫星星說：「這裡要寫下每座島的歌，大合唱才唱得起。可是星星停了好久，水晶設備全壞了，大家忙著修，哪有心情唱歌？」快去幫島民修好吧！','出發',()=>location.reload());
    $('scrim').addEventListener('click',()=>location.reload());$('sh-close').addEventListener('click',()=>location.reload());   /* 按關閉也要換成第二冊的地圖 */
  };

  /* 包住 show：切到修理頁、歌之書時才畫內容 */
  const _show=show;
  window.show=show=function(v){if(v!=='songs')stopSong();_show(v);try{if(B2&&v==='fix')renderFix();if(B2&&v==='songs')renderSongs();}catch(e){}};

  if(!B2){   /* 第一冊：修理頁、歌之書不開放 */
    const h=location.hash.slice(1);if(h==='fix'||h==='songs')go('map');
    /* 12 島都開了、但禁書按了略過沒看完：星星罐旁直接給入口，不用自己去第 12 島日記裡找 */
    if(!OPEN_Q&&OPEN>=MAXOPEN&&!PEND.length&&rdSave().book!==2&&window.__playBook){
      const j=$('jar-hint'),b=document.createElement('button');b.type='button';b.className='btn';b.id='b2-resume';b.style.marginTop='12px';b.textContent='翻開禁書';
      b.onclick=()=>window.__playBook();
      const say=()=>{j.textContent='看完禁書，就能開啟第二冊《歌之書》。';};say();
      const rp=window.renderProgress;if(typeof rp==='function')window.renderProgress=function(){const r=rp.apply(this,arguments);say();return r;};
      j.after(b);
    }
    return;
  }
  decorateMap();
  window.openSheet=function(I){
    const k='第 '+I.n+' 島';
    if(I.n<=FIX)sheet(IMG['s04'],k,I.name+'・修好了',DATA[I.n].done,'看修理紀錄',()=>openFix(I.n),'翻閱日記',()=>openIsle(I.n));
    else if(I.n===NEXT)sheet(IMG['s07'],k,I.name,DATA[I.n].wish+' 再 '+(NEED-JAR)+' 顆星星糖就能修好。','前往修理',()=>openFix(I.n),'翻閱日記',()=>openIsle(I.n));
    else sheet(IMG['s12'],k,I.name,'要先修好前面的島。','翻閱日記',()=>openIsle(I.n));
  };

  const h=location.hash.slice(1);if(h==='fix'||h==='songs')show(h);
  if(B2Q>=0)toast('第二冊預覽：已修好 '+FIX+' 座，不存檔');
  if(FPEND.length){
    const a=FPEND[0],b=FPEND[FPEND.length-1];
    setTimeout(()=>{const book=()=>{PG=0;go('songs');},see=window.isle3dGo&&isle3dGo(a);   /* 有 3D 的島：先去看修好的那一刻 */
      sheet(IMG['s04'],a===b?'第 '+a+' 島':'第 '+a+'～'+b+' 島',(a===b?nm(a):'這幾座島')+'修好了！',
      (a===b?DATA[a].done+' ':'')+'島民把自己的歌寫進了《歌之書》，還送上謝禮金幣 '+(30*FPEND.length)+'。',...(see?['去看它亮起來',see]:[]),'看歌之書',book);},500);
  }
})();
