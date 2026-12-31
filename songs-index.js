/* 陶笛失落地圖｜任務曲目索引（後台指派選曲用）
   - 一首歌一筆：id、冊別 book、冊內編號 no、歌名 title、備註 note、Drive 檔案 ID drive。
   - 「是否已建檔」不在這裡寫死：後台以 OLM_SONGS.SONGS[id] 是否存在判斷（有 ＝ 已建檔，可指派；沒有 ＝ 未建檔，下拉灰掉）。
   - 按需建檔：要指派的歌才把 PDF 簡譜轉成資料並加進 songs.js（id 與這裡一致）。
   - id 規則：小寫英數，例 s3u01 ＝ S3 上冊 01 首（u＝上、d＝下）；任務編號為 song-<id>，id 不可含「-」。
   - 同曲在不同冊各登記一筆、不去重（段落截取可能不同）。
   來源：專案文件《曲目索引_合併版_1114》。 */
(function(g){
'use strict';
const BOOKS=[
  {id:'s1u',name:'S1 上'},
  {id:'s2u',name:'S2 上'},
  {id:'s3u',name:'S3 上'},
  {id:'s4u',name:'S4 上'},
  {id:'s5u',name:'S5 上'},
  {id:'s6u',name:'S6 上'},
  {id:'s1d',name:'S1 下'},
  {id:'s2d',name:'S2 下'},
  {id:'s3d',name:'S3 下'},
  {id:'s4d',name:'S4 下'},
  {id:'s5d',name:'S5 下'},
  {id:'s6d',name:'S6 下'},
  {id:'a',name:'A 冊（1A）'},
  {id:'b',name:'B 冊（2B）'},
  {id:'c',name:'C 冊（3C）'},
  {id:'d',name:'D 冊（4D）'},
  {id:'e',name:'E 冊（5E）'},   /* A～E 冊的歌從後台匯入（id 例 a01），不在下面的 SONGS 登記：匯入後後台會自動補進選單 */
  {id:'f',name:'F 冊（新曲）'}
];
const SONGS=[
  /* S 冊＝深耕教材（Drive「★深耕教材115年」；12/15 全部 117 首登記，id＝冊別＋冊內順序兩碼，no＝譜上頁碼／編號） */
  /* S1 上（資料夾 1Ej9qfItg7elyw2FqRoT5yNWzuhHyYghI） */
  {id:'s1u01',book:'s1u',no:'P12',title:'瑪莉有隻小綿羊',drive:'1VPzPfjVHUZvaVTiioS8HqcOqLZqprp3k'},
  {id:'s1u02',book:'s1u',no:'P17',title:'小蜜蜂',drive:'1ldEPNZ7hAaxHgn8mhWfLBimN1VOpkJVW'},
  {id:'s1u03',book:'s1u',no:'P18',title:'小星星',drive:'1cw_aAzeKz_Y7oDFtJDYYgPZ0l8Nd1iwY'},
  {id:'s1u04',book:'s1u',no:'P24',title:'布穀',drive:'1eNGWmLk-V4mzjZ10y6T370LJzQZn86Ih'},
  {id:'s1u05',book:'s1u',no:'P25',title:'聖誕快樂',drive:'1ReNt-l-_RZXuycFK8hyEt0y1WXiwqQbf'},
  {id:'s1u06',book:'s1u',no:'P26',title:'旋轉木馬',drive:'1SKq3Ab3hZuz9HYugX4_O4mnASGB8s47F'},
  {id:'s1u07',book:'s1u',no:'P32',title:'新年好',drive:'1TaKzLVdruwCBOE5E6bm2XNYWdl4txu-4'},
  /* S2 上（資料夾 1mb71TAqajJF0nfT-Fw1jeGp5DGK2y7VQ） */
  {id:'s2u01',book:'s2u',no:'P12',title:'河水',drive:'1WKGSmdZWwwC5DVsnnVTFLAS0a1YNagHl'},
  {id:'s2u02',book:'s2u',no:'P14',title:'櫻花',drive:'1nqX3p3tuIFJSYcllNRVXoDFzwsKaJouh'},
  {id:'s2u03',book:'s2u',no:'P16',title:'龍的傳人',drive:'1YoqCTiadrOHgbbngC6AxVX2yl0AwI6KN'},
  {id:'s2u04',book:'s2u',no:'P20',title:'大力水手',note:'2023；46MB（可能是掃描圖）',drive:'1gTLRn53HojSfplKGUMzAB_6o5l7xPO7_'},
  {id:'s2u05',book:'s2u',no:'P24',title:'小熊跳舞',note:'2023；46MB（可能是掃描圖）',drive:'1Ha3IpPPF-kqgJnd5q8u0s4d2ovKrOI-A'},
  {id:'s2u06',book:'s2u',no:'P25',title:'聖誕鈴聲',note:'2021',drive:'1QLDcRZS6Ck7u7ZpcLPwMbSeOG2VDgVAw'},
  {id:'s2u07',book:'s2u',no:'P27',title:'平安夜',drive:'15mhwacTCgRR04WYz9zJrBjTHZd_ftCFD'},
  {id:'s2u08',book:'s2u',no:'—',title:'歡樂年華',note:'2023；75MB（可能是掃描圖）',drive:'1ZMkY5F8P35QQAaRZqpRswsov_JZn18JH'},
  {id:'s2u09',book:'s2u',no:'—',title:'新年新祝福',note:'2023',drive:'1OmsUm17sIi-WoQjR1OyiP_gG71kXm7Fb'},
  /* S3 上（資料夾 11xfZlpOW9FIt7WOfJXX78FxToh-BkSsk） */
  {id:'s3u01',book:'s3u',no:'01',title:'歡樂頌',drive:'1h2ar8nqY5AlbFsoZspkOV3D2gIpuO8jl'},
  {id:'s3u02',book:'s3u',no:'02',title:'土耳其進行曲',drive:'1alg2q_RqPURtkHy3aMtq3Hu6PJc-yotV'},
  {id:'s3u03',book:'s3u',no:'03',title:'快樂的鐵匠',drive:'1MhIVra8YydW7Potk55eP-6hwJeXoqEZh'},
  {id:'s3u04',book:'s3u',no:'04',title:'歌聲滿行囊',note:'檔名「-15」',drive:'1mbgimBU5qt8y6ugLHcbwcEATEoISrSJv'},
  {id:'s3u05',book:'s3u',no:'05',title:'問候歌',drive:'1b3btZXCf0wWr2yHXmeSh4hclpwLHmObo'},
  {id:'s3u06',book:'s3u',no:'06',title:'麵包超人',drive:'1MwjCGljdfTKkqj9I4OOBE09GXeVylRrv'},
  {id:'s3u07',book:'s3u',no:'07',title:'散步（龍貓）',drive:'1Wlzd42eKwzS1QVqWPbIbWMvyPWyhlWXL'},
  {id:'s3u08',book:'s3u',no:'08',title:'晚安喵',drive:'1RjW81gBOwcq7Jqh3dzE4nAyDG0A9Uxq8'},
  {id:'s3u09',book:'s3u',no:'09',title:'聖誕老人進城來',note:'檔名缺字「誕老人進城來」（☐ 待確認）',drive:'1z8CLymO6MclAZOBomo_4NhbzI6_DzPLK'},
  {id:'s3u10',book:'s3u',no:'10',title:'天賜歡樂',drive:'1c-tx34qKQlQDEcLFPQbaV1poEeo4-Fsz'},
  {id:'s3u11',book:'s3u',no:'11',title:'拜年',drive:'1_HtwxmigMZn1lQB-5W4XqAXF5TlVjDZn'},
  /* S4 上（資料夾 1tGKmuYySyT95dl-ndWZaN08nWBe3orne） */
  {id:'s4u01',book:'s4u',no:'01',title:'水舞',drive:'12kjOUdEmSSYP7XRyNQcUcjhKbLUoVl8r'},
  {id:'s4u02',book:'s4u',no:'02',title:'鱒魚',note:'C',drive:'1chHoB7ahk7lU7zGo662mY_um7Z-25LEw'},
  {id:'s4u03',book:'s4u',no:'03',title:'月亮代表我的心',drive:'1CcPSBdQija-2UzPeY8RHpS-_Ik9Q7x8l'},
  {id:'s4u04',book:'s4u',no:'04',title:'你笑起來真好看',drive:'1H5WsjfawCz-L-8vaYPM1K-C-j0SeQYB4'},
  {id:'s4u05',book:'s4u',no:'05',title:'神隱少女',drive:'1Rc8p7mfJXPbDb0OZ7VLPanDgWhh_vwLG'},
  {id:'s4u06',book:'s4u',no:'06',title:'化作千風',drive:'1t_6xGFU8WA_m-iGzPVcR_AmLIqG2clk-'},
  {id:'s4u07',book:'s4u',no:'07',title:'最美的禮物',drive:'1vfkIGiAcn_QGx9V9gjUCRm9QEtShQK9E'},
  {id:'s4u08',book:'s4u',no:'08',title:'就像田野裡的一朵花',drive:'1_XsWZEqACZQ1GfdbGYFOb05Hya9zWyeP'},
  {id:'s4u09',book:'s4u',no:'09',title:'愛的鈴聲',note:'2020',drive:'1ZTX2lGK_Vg2DK4ohl_wkrENU4XVUMjVK'},
  {id:'s4u10',book:'s4u',no:'10',title:'鳳陽花鼓',drive:'1DkXCLnFUOu14syfsg2FdGdZusYmsi38Q'},
  /* S5 上（資料夾 1sQhHhSa_14Els5_vUCxLQrIdsqOd-x8f） */
  {id:'s5u01',book:'s5u',no:'01',title:'馬戲團大遊行',drive:'1czTpAha1BuOMH6gi5GfqCwiUdo7Qt-6q'},
  {id:'s5u02',book:'s5u',no:'02',title:'森林狂想曲',drive:'18GPugUjw1BY--vuwULTEWdfF5u-H-_qg'},
  {id:'s5u03',book:'s5u',no:'03',title:'隱形的翅膀',drive:'17VpZLaJfPw8zkaGVqA2CjXZvNSNSpj-T'},
  {id:'s5u04',book:'s5u',no:'04',title:'童話',note:'C笛',drive:'1ftVwKAvBTGy2GNl2RX8lN8xC9178p06y'},
  {id:'s5u05',book:'s5u',no:'05',title:'暖暖',drive:'1PvumPKoy446YTTGnksfMaM6byYBuRS_j'},
  {id:'s5u06',book:'s5u',no:'06',title:'風之谷',drive:'1djzT9avlcB0oz26JGt58wlspRQI38MQ6'},
  {id:'s5u07',book:'s5u',no:'07',title:'豆豆龍',drive:'13FyiGATWjZAkTKCuNgbqZNKght8e8hgd'},
  {id:'s5u08',book:'s5u',no:'08',title:'幸福聖誕',drive:'1cxrrWU9O3OY6pvWuLQ-ZwzIB9eFgzax8'},
  {id:'s5u09',book:'s5u',no:'09',title:'螢火蟲',drive:'1hBx2DoSBuEe6Mf_x8b2CaYUbIYp8hZio'},
  {id:'s5u10',book:'s5u',no:'10',title:'恭喜發財',drive:'13ESg2v_WdnvLhJgpbTBzlKTY3ICQma81'},
  /* S6 上（資料夾 1E97wxll9mx7yCjvkE49VyQoTTzNR4HIp） */
  {id:'s6u01',book:'s6u',no:'01',title:'圓舞曲',drive:'10pqQhx3CElyW8WhjmJSbgOCdv3Dt1rBk'},
  {id:'s6u02',book:'s6u',no:'02',title:'早春賦',drive:'1_m53Y3S3tbMFVzoGQP4vxGeWueqWT2b-'},
  {id:'s6u03',book:'s6u',no:'03',title:'小酒窩',drive:'1oFIU3AZWA0CsUYIRml6ewQlsnN6P6wk_'},
  {id:'s6u04',book:'s6u',no:'04',title:'告白氣球',drive:'1YzNkHkg8VFYMPnXs9yJZkErq5czGMy3C'},
  {id:'s6u05',book:'s6u',no:'05',title:'如果有你',drive:'1Wc3rY2zeKtalG91FsZiN3AYJRV2-107V'},
  {id:'s6u06',book:'s6u',no:'06',title:'崖上的波妞',drive:'1rvKEaaq3ykgXaqlX7MNgXrG2iB2trVyr'},
  {id:'s6u07',book:'s6u',no:'07',title:'多啦A夢',drive:'17KXDZeA83nW5JVNwYAQFi_bdWPqHZED4'},
  {id:'s6u08',book:'s6u',no:'08',title:'普世歡騰',drive:'1FmyqcnP3eUGqGu1_B53IzZCMD1sLKGKs'},
  {id:'s6u09',book:'s6u',no:'09',title:'這裡有榮耀',drive:'1F5jHaHusrcwRY4VaxbO9T3RJKhYjsBwH'},
  {id:'s6u10',book:'s6u',no:'10',title:'賀新年',drive:'1bUEIrS8qEy5aeqkfaOW3cJrCEJ-PCpJg'},
  /* S1 下（資料夾 173W4jR3DCmaDxUQbcVeqOLRHLdCkMc22） */
  {id:'s1d01',book:'s1d',no:'11',title:'點仔膠',drive:'1i-hPpgbWZMJWayj9s9c3nH1B9Pf6c3t4'},
  {id:'s1d02',book:'s1d',no:'14',title:'白鷺鷥',drive:'1VP1XDQz_ICJm4dnlBi9dAng2myDb4Y0o'},
  {id:'s1d03',book:'s1d',no:'16',title:'秀才騎馬弄弄來',drive:'1Bjfn44yEnxXeFemGHnzL3O5KjXl21EfJ'},
  {id:'s1d04',book:'s1d',no:'19',title:'鐵達尼號',drive:'1CNTSMiIm_Nw_eFbVOc3gQR3x6WcdDS1D'},
  {id:'s1d05',book:'s1d',no:'21',title:'桃太郎',drive:'1_zn7_K9-sRebpdGvYiLUXj_USYpsu2rY'},
  {id:'s1d06',book:'s1d',no:'26',title:'媽媽的眼睛',drive:'1KK7tbl4u6I-WW6B35Tb4W8qMF-jn1Tq4'},
  {id:'s1d07',book:'s1d',no:'27',title:'美麗的康乃馨',drive:'1g09NV-padDYYmDSL7BczRaqffp7EYbsI'},
  {id:'s1d08',book:'s1d',no:'29',title:'從小學書法',drive:'1G1Fi3nwKnKOe8aoRwOZ0GNHC7BWgtT-N'},
  {id:'s1d09',book:'s1d',no:'31',title:'江西在江南',drive:'1Y--QZwRAi14x4uFfVTAwMZ9sFO5aw0zA'},
  {id:'s1d10',book:'s1d',no:'32',title:'念故鄉',drive:'1E6bmMS_gPqnQ0Z1riLWtLNMUWreLT382'},
  /* S2 下（資料夾 1be5QZknnQUudNIbaQIeJ28xzwGnaeMtV） */
  {id:'s2d01',book:'s2d',no:'12',title:'丟丟銅',drive:'1BzNnN6FfzDYE8yWfozWJueDKEJM0TOhy'},
  {id:'s2d02',book:'s2d',no:'13',title:'天黑黑',drive:'16w8ZxkqOxlmW2ZX_myCB_ac1etxRkCO8'},
  {id:'s2d03',book:'s2d',no:'16',title:'DO RE MI',note:'(0331改)',drive:'1IHKMkFvZQf2ohuMHsirm99mwP3sMrsrO'},
  {id:'s2d04',book:'s2d',no:'18',title:'靜夜星空',drive:'14nAHY3R7N1x_Ay9YkAAdzwF1LGh-3uMm'},
  {id:'s2d05',book:'s2d',no:'20',title:'康城賽馬',drive:'1y6WwZ3bnJrUZcL9Ma-R4fTB34q6VKj6Z'},
  {id:'s2d06',book:'s2d',no:'22',title:'紫竹調',drive:'1JDS7KwpTnTEjDU506G62RjT_SQSHyBgm'},
  {id:'s2d07',book:'s2d',no:'25',title:'搖嬰仔歌',drive:'1-_CtI7VESP0PzyJecw3FtbSxM_n0doLh'},
  {id:'s2d08',book:'s2d',no:'27',title:'家',drive:'1ZLB6c7iedJ57niyIhLWis2IFHKribBMO'},
  {id:'s2d09',book:'s2d',no:'29',title:'送別',drive:'1WhHBa-UJWImWwvhLAGPl3ZFnyfcyTGwf'},
  {id:'s2d10',book:'s2d',no:'31',title:'回憶',drive:'1M6x2MCpQ5YRCtd1E0YkaoOeq9YXiY6IO'},
  /* S3 下（資料夾 1iOBgnUZ__buRBh6hR_FyR2PgmLrwoTUJ） */
  {id:'s3d01',book:'s3d',no:'11',title:'ABC狗咬豬',drive:'19dSX0kjzQm8L9oC4CcrHbiHpttMqLKKi'},
  {id:'s3d02',book:'s3d',no:'13',title:'一的炒米香',drive:'1q8V1EojsqeyiImHid8A4sDoHesZbbGZ6'},
  {id:'s3d03',book:'s3d',no:'15',title:'多那多那',drive:'1VfiTbD11QA9R2DDg43Y-zynL56QXCQ3Y'},
  {id:'s3d04',book:'s3d',no:'17',title:'高山青',note:'1',drive:'1d7M-3isojKeg0G1KrIQDo-YNeH8RJMZw'},
  {id:'s3d05',book:'s3d',no:'19',title:'Ballad of Davy Crockett（再會吧！原野）',drive:'1qYeb3klnl-Co_ekPL5ZUrF1gh69-t6lL'},
  {id:'s3d06',book:'s3d',no:'23',title:'登鸛雀樓',drive:'1TBfFmJym_3wGnghppytSSc4-Oiifxdgh'},
  {id:'s3d07',book:'s3d',no:'25',title:'新鴛鴦蝴蝶夢',drive:'1r3lQ9BYAcYsKI_9dyFfqMzyp3Zl09P66'},
  {id:'s3d08',book:'s3d',no:'27',title:'媽媽寶貝',drive:'1yxczLDCshjqSKBlg-DtQT-4D8_EHV4MJ'},
  {id:'s3d09',book:'s3d',no:'29',title:'小花朵',drive:'1Gcfkgc_TYmbtbfiakApRWUBGJIDtsK8F'},
  {id:'s3d10',book:'s3d',no:'31',title:'朋友',drive:'1BoImZe0V3-nJAVNcZLTIGqk9lsAnvJCu'},
  {id:'s3d11',book:'s3d',no:'32',title:'萍聚',drive:'1vqtq2AId_B4IEnz4RzODVZgf7cC0CuD7'},
  /* S4 下（資料夾 1I4OhPTNuiF77sTIQSMoOF9MW4dUZjSGW） */
  {id:'s4d01',book:'s4d',no:'10',title:'茉莉花',drive:'13eIFO_bS9idByJ-myP8-5kH4upRAUGnj'},
  {id:'s4d02',book:'s4d',no:'12',title:'外婆的澎湖灣',drive:'1Zzmg3T1WUKJndhZ9Y6_LJ7MiFbzOfFFi'},
  {id:'s4d03',book:'s4d',no:'13',title:'野玫瑰',drive:'1vRJsJJaXvz1OipXcFGGPA8YHpGj3Tgbg'},
  {id:'s4d04',book:'s4d',no:'14',title:'淚光閃閃',drive:'1KxhkCPTyK8QpeRHEUYcLDrRSmuDE8TuR'},
  {id:'s4d05',book:'s4d',no:'16',title:'菊花台',drive:'1PgEv0Zso3vMtVo2Og2P5q8CmlRHIMUmv'},
  {id:'s4d06',book:'s4d',no:'20',title:'金風玉露',note:'(F)',drive:'1EvUc4YkR1_ucCuDjvTQyv78D_h5_seqq'},
  {id:'s4d07',book:'s4d',no:'23',title:'萱草花',drive:'1ZdfgTMRTwHgQt8d3VRBB0xHGCGdRLQd4'},
  {id:'s4d08',book:'s4d',no:'24',title:'我家是天堂',drive:'1PCsmaZeEUJDBRfb-1BJfAPHGxc3j6ijl'},
  {id:'s4d09',book:'s4d',no:'26',title:'彩虹的約定',drive:'1jJShZmTmNd-84KknITnDl1IJXrcrjZEv'},
  {id:'s4d10',book:'s4d',no:'30',title:'再見',drive:'12u9Hdi-dy5rjaYgJlLwU9uafX7o9UaKz'},
  /* S5 下（資料夾 1RgPlLC45bCp8Rcf0lAOhgnJNkPHUv9Oe） */
  {id:'s5d01',book:'s5d',no:'11',title:'拉拉依',drive:'1U7mWv3kL6ULvY69K3xomwW9jjL5qSarx'},
  {id:'s5d02',book:'s5d',no:'12',title:'拍手歌',drive:'1-vEb78rHzi5StKR6-3m3OQzm-3gzHzEv'},
  {id:'s5d03',book:'s5d',no:'16',title:'去有風的地方',drive:'161blrhiHJcwncBq4hxEHZL1D6bW6UY2O'},
  {id:'s5d04',book:'s5d',no:'18',title:'青花瓷',drive:'1Z6zYZSuhP9ZAK6gXAs30sHRGlF2mqFfa'},
  {id:'s5d05',book:'s5d',no:'20',title:'白月光與朱砂痣',drive:'1LgR8-fn42Ks4ZSnjgLD6w7EkZQ5VVRJl'},
  {id:'s5d06',book:'s5d',no:'23',title:'有你的地方是天堂',drive:'1nKw0kLEoDsO863_dWw6Y1hkLGE5pbGRI'},
  {id:'s5d07',book:'s5d',no:'24',title:'聽我說謝謝你',drive:'1co2QP4lrNQPUta82lUXUfn5niEc8BcYe'},
  {id:'s5d08',book:'s5d',no:'27',title:'手牽手',drive:'1SjTYVhjaWmMtnzE_x2WuEgUynMl9LMGg'},
  {id:'s5d09',book:'s5d',no:'28',title:'當你孤單你會想起誰',drive:'1ZVJDkYzUIimAKc6satKY3UZJJFDrtFmW'},
  {id:'s5d10',book:'s5d',no:'30',title:'一路生花',drive:'14rl6DLGJR20W05pDshCzxDiWuhV_fY2h'},
  /* S6 下（資料夾 1Fuvw2-mQdbrhAXXusCFRbxfCyo7ljDQB） */
  {id:'s6d01',book:'s6d',no:'11',title:'草螟弄雞公',drive:'1P6bVUx-zRiOpfhlPpQXkCPGGGWMBt32w'},
  {id:'s6d02',book:'s6d',no:'12',title:'日頭花',drive:'1TPzPwUe-wNQA3VXGBMbJl7_JF9dD81oF'},
  {id:'s6d03',book:'s6d',no:'16',title:'小幸運',note:'G',drive:'1ZQhOPut0SBhdqI9rtLEB91W87CEt-taa'},
  {id:'s6d04',book:'s6d',no:'18',title:'東風破',drive:'1TaQcMA-MAl3FT8eAWn2nA4y_tUIxr-ir'},
  {id:'s6d05',book:'s6d',no:'22',title:'魯冰花',drive:'1CnrzZwQkDS6c4Ir80lO9_YuSkogUXh4I'},
  {id:'s6d06',book:'s6d',no:'24',title:'田埂五月風',drive:'1_DMyP2l6nL_wg89b-t1-bUQEmo2n95Ku'},
  {id:'s6d07',book:'s6d',no:'26',title:'有種幸福叫年輕',drive:'1u5owCGj0qsULuDxaw8d7015JahdoQlV1'},
  {id:'s6d08',book:'s6d',no:'28',title:'師恩深一生深',drive:'1W0Zl9N1vfOYMAMJNiGkm60RlbuzNQZdg'},
  {id:'s6d09',book:'s6d',no:'30',title:'莎喲娜拉',drive:'1VRMBwUSLiLYLVwcE7e0Dx3-AuQooyAS_'},
  /* F 冊：已建檔的兩首原型（資料在 songs.js） */
  {id:'star',book:'f',no:'0710',title:'數星星',note:'F轉G',drive:'11OCqC6FrR_ku8OavBjHFHzoEsNY42f9w'},
  {id:'pig',book:'f',no:'0715',title:'豬之歌',note:'8.1',drive:'1oLmFmvaQ3UW_u46NMdgP2aTHhUQzsvw7'}
];
g.OLM_SONG_INDEX={BOOKS,SONGS};
if(typeof module!=='undefined')module.exports=g.OLM_SONG_INDEX;
})(typeof window!=='undefined'?window:globalThis);
