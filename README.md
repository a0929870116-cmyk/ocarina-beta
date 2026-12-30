# ocarina-beta（陶笛失落地圖 測試站）

正式站：https://a0929870116-cmyk.github.io/ocarina-test/
測試站：https://a0929870116-cmyk.github.io/ocarina-beta/

流程：新功能先推這個測試站 → 手機實測 → 確認後再推正式站。
目前內容＝正式站 commit 9a1b307。

## 學生登入（11/12 新增，只在測試站）
- `student-auth.js`：學生用「名字＋自設密碼」登入／建立帳號（名字雜湊成鑰匙，合成 email 登入 Firebase；密碼補長度）。
- `index.html` 登入頁已改成真登入（建立帳號含家長告知＋勾選；已登入顯示「繼續冒險」）。訪客模式照舊。
- `admin.html`：名單多「帳號」欄與「重設密碼」鈕（重設＝世代 +1＋清 uid，學生用同名字重新建立帳號，進度保留）。
- `firestore.rules`：第二版（管理者＋學生端）。**要貼到 Firebase 控制台 → Firestore → 規則 → 發佈。**
- `tools/rules-check.html`：建兩位測試學生互試讀寫，檢查規則有沒有擋住。做完到後台刪除那兩位。

## 後台任務與練習紀錄（11/12 新增，只在測試站）
- `cloud-tasks.js`（`OLMTasks`，只由 `index.html` 載入）：登入後讀 `tasks/<key>`（後台指派的每週任務）存成手機快取 `olm_tasks_v1`；遊戲頁排進手機佇列 `olm_logq_v1` 的練習紀錄，由它每 10 秒／離開頁面時寫到 `logs/<id>`。
- `wk-core.js`：已登入（`sessionStorage.olm_live_sid`）且有指派 → 用後台任務（曲子／小節範圍／速度看任務內欄位，不從 id 推）；訪客、沒指派、讀不到 → 預設任務。新增 `recordLog`、`errsFrom`。
- `song-practice.html`、`weekly-practice.html`：每次有效吹奏記一筆彙總（sid、ts、task、perfect、errs）；後台指定速度 BPM 時預設選該速度（仍可自己改）。
- `save-core.js`：`olm_tasks*`、`olm_logq*` 視為內部鍵（不動 `olm_sync_ts`、不上雲）。
- 規則不用改（第三版已有 `tasks` 讀、`logs` 建立）。

## 登島逛逛：2D 地圖 → 3D 島（12/23 新增，只在測試站）
- `isle3d-link.js`（game-test.html 只加一行載入）：開了的島若有 3D 版，島的面板多一顆「登島逛逛」。目前接第 1、2 島；第 1 島過關、而且 2D 已開第 2 島，星星橋才會亮。
- `isle3d/`：3D 島。手寫檔只有 `link.js`（存檔、回地圖、封面）、`spots.js`（島上小關卡入口）、`hide.js`、`grow.js`、`cover1.jpg`；其他由同步產生，不要直接改。
- 3D 版更新後同步：`python3 tools/isle3d-sync.py /mnt/project-files/3d/石陣版`，看到「已同步」再推；出現「停止」表示原始檔改過對接的那幾行，要先更新腳本。
- 接第 2、3 島：`isle3d/link.js` 的 `MAX`、`isle3d-link.js` 的 `LINKED` 一起改，並補 `cover2.jpg`、`cover3.jpg`。
- 島上「關卡」鈕：選了以後精靈帶路、路上的星星碰到會唱歌，自己走過去，清單自動取 `SPOTS`（`at` 帶路的終點、`pic` 圖卡）；音樂和「？」也收在這個面板裡。
- 第 1 島在測試站放大成半徑 14（原版 9.5），改在 `tools/isle3d-sync.py`；外圈的樹在 `spots.js` 補。還去不了的第 3 島先不畫。
- 加小關卡：`isle3d/spots.js` 的 `SPOTS` 加一筆。小火車直接開 `train/`、走進五線譜直接開 `staff/`，都只有一份。
- `isle3d/song.js`（手寫檔）：兩座島的音以簡譜數字為主、唱名小字為輔，每次上島第一次進關卡先問「用吹的／用按的」，之後可切換，石陣多「用聽的」。用吹的＝開麥克風，判音和 pitch-test.html 同一套、不分高低八度；播放聲音時不收音；選項裡沒有的音不算錯；往上往下、旋律線是照樣吹出高低（不管哪個音），合奏是光點到線時吹對音（開麥克風時不放伴奏）；只有節奏題用拍的；離開畫面或一分鐘沒用就關麥克風。
- `isle3d/hide.js`（手寫檔）：精靈捉迷藏，從「關卡」面板開始，找三次；躲的位置在 `NOOK`。不存檔、沒有獎勵。圖卡 `spot-hide.jpg`。
- `isle3d/grow.js`（手寫檔，12/23）：第二冊第 1 島「修好的那一刻」（水晶夜燈合起來）和長草→開花→亮燈。階段由 2D 的 `IslandGrow.stage` 算好、用網址 `lv`（0 壞／1 修好／2 長草／3 開花／4 亮燈）帶過來，不另存進度；看過哪一階記在 `i3d['ocarina3d-g1']`。第一冊沒有 `lv`，島照舊。`book2.js` 的「修好了」彈窗用 `window.isle3dGo(島號)` 判斷有沒有 3D 可看。
- 正式站 12/23 上線，和這裡相同；改完整份複製 `isle3d/`、`isle3d-link.js`、`staff/` 過去。
- 3D 進度存在 `olm_elf_v1.i3d`（走 save-core、會上雲）；預覽網址（`?open=`、`?b2=`、`?dev=1`）不存。

## 音符小火車：認識乘客（12/30 新增，正式站同步）
- 選單第一項 `data-m="meet"`：點乘客看他坐幾個位子（一拍一個 V，啾啾鳥一隻半個），按「猜猜看」答對 3 題接到「自由坐」。程式是 `train/game.js` 的 `meet()`、`quiz()`、`met()`；看過說明記在 `ocarina-train-meet`。

## 音符小火車：八分音符各選一個音、休止符、附點拍（12/29 新增，正式站同步）
- `train/game.js`：`KIND` 多 `d`（附點四分＋八分，佔 2 格）和 `r`（四分休止符，行李箱，佔 1 格）；只在「自由坐」「編一首歌」出現，闖關題庫不變。
- 歌的存檔：`h`、`d` 存成 `[種類, 位子, 第一個音, 第二個音]`，舊的三欄照樣讀得到（第二個音跟第一個一樣）。

## 玩家入口：一般陶笛玩家（12/24 新增，只在測試站）
- 網址 `index.html?player=1`。沿用同一套頁面，只靠開關：`sessionStorage.olm_player`（首頁依網址設定／清除）→ `OLMSave.player()`。
- 存檔：`save-core.js` 把鍵改成 `olmp:<原本的鍵>` 存在手機，和學生存檔分開，不上雲、不記練習紀錄。讀 `storage` 事件要用 `OLMSave.key(鍵)` 比對。
- 沒有每週任務（`OLM_WK.PLAYER`）：吹完一遍就給星星糖，每 12 拍 1 顆（`PLAY_BEATS`），沒有每天／每週上限；40 顆開一座島。
- 歌單在 `songs-core.js` 的 `PLAYER_SONGS`（只在玩家入口登錄），格式見下方「開放版歌曲」。只放公有領域旋律，不放歌詞、不放公司教材。
- 首頁 `player-home.js`（`game-test.html` 的 `#v-practice`，打開就在這頁）：下一座島 → 每日練習 → 自己選歌 → 學習羅盤位置 → 3D 島、星空試煉。導覽列＝吹奏、星空地圖、商店、飛行船；不播五步新手導覽。
- 水晶碎片：每拿 8 顆星星糖掉 1 顆（`PLAY_ELEM`，零頭存 `P.pc`）。3D 島從首頁可直接進第 1 島（`isle3dEnter(1)`）。
- 外觀 `player-ui.css`（全部寫在 `html.pl` 底下，學生版不受影響）、凱爾特繩結 `player-ui.js`（`OLM_KNOT`）。
- 看譜小教室 `note-lesson.js`（`OLM_LESSON.open({R,off,bpm})`）：從樂譜自動列出這首歌出現的音長。每首歌第一次自動打開；練習題只有出現沒看過的長度才打開；看過的記在 `olm_day_v1.nl`。學生版要用時，載入檔案再呼叫 `open()` 即可。
- 收起：每週任務、動態樂譜、課堂、登入。自動測試：`tools/test/player.js`。

## 開放版歌曲（12/24 新增，只在玩家入口）
- 15 首、五類（`OLM_SONGS.CATS`：兒歌、古典名曲、世界民謠、懷舊老歌、聖誕歌）。每首有「簡單」（id＋`_e`）和「普通」兩種譜，難度 1～5 由 `level()` 用同一套規則算。`catalog()` 一首歌回一筆，兩種譜在 `vers`；列 `SONGS` 時跳過有 `of` 的。
- 新增一首：在 `PLAYER_SONGS` 加一筆（`title by cat ts tempo learn rhy bars presets easy`），不用填難度和音域。
- 旋律來源（自行打譜，1＝C 或移調到 6 孔好吹的位置）：

| 歌 | 曲調的著作權 | 核對的譜 |
|---|---|---|
| 倫敦鐵橋 | 英國傳統曲 | 英文維基百科、flutetunes.com #126 |
| 小步舞曲 | 佩措爾德 1733 年去世 | 英文維基百科（第 1～8 小節）、flutetunes.com #17；省略裝飾音 |
| 卡農 | 帕海貝爾 1706 年去世 | 英文維基百科、flutetunes.com #131；節選，第 6 小節用長笛版避開低音 |
| 威廉泰爾序曲 | 羅西尼 1868 年去世 | flutetunes.com #164；節選，音符時值加倍 |
| 友誼萬歲 | 蘇格蘭傳統曲 | 英文維基百科；flutetunes.com #240（一個音不同，用維基百科版） |
| 史卡博羅市集 | 英國傳統曲 | 英文維基百科「現今常見版」；flutetunes.com #21（長音長度略不同） |
| 雨夜花 | 鄧雨賢 1944 年去世，2 個公開版本一致；歌詞未查，不放 | 簡譜空間 #89、部落格手寫譜（agiwei1983.pixnet.net）；國家文化記憶庫手抄譜第 5、6 小節略不同 |
| 聖誕鈴聲 | 皮爾龐特 1893 年去世，1857 年出版 | flutetunes.com #239、卡加利大學 ABC 譜；只取副歌 |
| 平安夜 | 葛魯伯 1863 年去世 | 英文維基百科「現代版」、flutetunes.com #187；6/8 改寫成 3/4，比例不變 |

- 沒放：月夜愁（只找到一份看不清楚的手稿）、念故鄉（flutetunes.com #49 有德弗札克〈新世界〉第二樂章的譜可核對，先不加，避免太多）。

## 每日練習：開放版的練習進度（12/24 新增，只在玩家入口）
- `today.html`：選陶笛（6／12 孔、調性，可吹 Do 判斷）→ 選程度 → 每天練習單（約 5／15 分鐘）→ `song-practice.html?song=<id>&free=1&day=<long|tongue|scale|song>`。學生打開會轉到 `pick-song.html`。
- `ocarina-kit.js`（`OLM_OCA`，存 `olm_set_oca_v1`）：簡譜、指法、判分都用 C 調記譜音高；收音先減 `off`，伴奏與示範加 `off`。`off<0`（低音陶笛）和伴奏同音域，只留聆聽與單獨吹奏。
- `drills.js`（`OLM_DRILLS`，存 `olm_day_v1`）：練習題、四個階段、過站用 `goals()` 照清單畫（`scale` 運指 3 組、`air` 運氣 2 天（長音、吐音各一天）、`read` 視譜 2 天、`song` 3 首歌；運指後兩組 `levels()[i].extra` 想多練再練；不看準不準，改條件前過的站照算過）。五關清單用 `levels()`。每天三項用 `daily()`：基本訓練（運指→長音→視譜→運指→吐音→視譜，一天一種；`goal` 對應 `goals()` 的 key。要直接開始練用 `go(st)`，吹完的一句回饋用 `feel(kind,{frames,S,beat,outLat,EV})`）、歌曲吹奏、樂理小知識（`tip()` 一句話＋一題，作答呼叫 `answerTip(i)`，答錯可再選一次，不扣分）。運指用 `r4('1232')` 寫：16 分音符，1232 1232 1232 1 剛好一小節；起始速度（`start`）40～48，可以自己調到 72；模擬吹奏到 72 都判得準，88 會漏音，不要再訂更快。測程度用 `OLM_DRILLS.test`：`start()`→吹 `state().url`→`observe()` 自動判定→`next(會不會)`，回傳 null 就看 `result()`，按下「從這一站開始」才 `apply()`。題目自行編寫，要在 6 孔音域（MIDI 72～88）內。
- 學習羅盤三階段用 `phases()`：初心者（第 1、2 站）、中階（第 3、4 站）、進階。`by`＝note 每個音聽得出對不對、self 自己勾選、coach 陪練；`soon`＝準備中、`locked`＝還沒開放。視譜題在 `READ`：`xr` 拍子（簡譜）、`xw` 五線譜（`view:'staff'` 不顯示簡譜數字），兩種輪流；每日第三項固定是小知識。
- `coach.js`（`OLM_COACH`，接在 drills.js 後面載入）：雙吐 T K T K、三吐 T T K、腹振音的陪練，只有內容與規則。`start(kind)`→`demo(ctx,at)` 精靈吹一小節→收玩家一小節的 `[{t,rms,m}]` 交給 `listen(F)`→`setBpm()`／`choose()`→`end(順不順)`。不判對錯；合成音實測同音連吐每秒 8 下以內數得準，所以上限 100 BPM。
- 視譜測試：`OLM_DRILLS.test.sight`（`start('num'|'staff')`、`state()`、`skip()`、`result()`），不影響站號。五線譜用移調記譜：全部按住的 1 都寫在下加一線。
- 精靈的小筆記（`drills.js` 的 `observe()`、`notes()`）：同一種錯在 3 個不同的日子出現才收，換成當天的基本訓練（`day=note`、題目 `xnote`，4 小節自動產生、三種排法輪流），一天只吹一次，吹對後隔 3 天再考，2 次吹對就劃掉，3 次沒過就放下 14 天。只記音偏高／偏低、兩音換不順、長音提早停、搶拍；整首一起偏、整段一起慢、收音不穩（三成以上沒聽到或聽錯）都不記。只存在手機 `olm_day_v1`。
- 學習羅盤（`today.html?map=1`）：四站內容在 `drills.js` 的 `ROAD`，`st` 對應程式的階段，0＝準備中（目前沒有）。過關後的下一站用 `after(st)` 照地圖順序找。站號和 `st` 分開，存檔用 `st`，不要改號。
- 吹完先講一件最該改的事：`song-practice.html` 的 `advice()`／`coach()`，只在玩家入口出現；「只練這裡」的 2 小節不算今天的次數。
- 中階三課：連音 `xu1`、`xu2`（`slur`＝弧線 [小節,從第幾個音,到第幾個音]）、換氣 `xp1`、`xp2`（`breath`＝換氣記號 [小節,第幾個音後面]）、附點與切分 `xr3c`、`xr4a～c`。`feel()` 要多傳 `song`、`amps`。
- 每一題的一句說明：`OLM_SONGS.SONGS[id].why`（歌用 `learn`），每日三項直接讀 `daily()[i].why`；不要拿 `STAGES[].goal` 當題目說明。
- 自動測試：`tools/test/today.js`（`node tools/test/run.js 每日練習`）。

## 開放版新首頁與練習頁（`index.html?player=1`；舊首頁在 `&home=1`）
- `player-home2.js`：首頁三項與三顆編織星，內容讀 `OLM_DRILLS.daily()`；小知識作答走 `answerTip()`。
- `player-practice2.js`（`OLM_P2`）：兩行譜、慢練（等吹對，不算次數）、正式吹、V 記號、精靈一句話。只在 `olm_home==='2'` 時啟用，學生版不執行。
- 測試：`node tools/test/run.js 玩家新`。
- 三顆星全亮：星星罐多 2 顆（`n.glow` 記當天給過），地圖上下一座島依罐子變亮（`--dim`）。
- 不疲勞：同一首當次開啟練 3 次就出現「換下一個」；慢練 6 秒沒過可跳過；沒聽清楚（miss）不算錯；「只練這裡」一次開啟只給一次。
- 對拍：每個音都偏同樣時間時，結果頁給「幫我對拍」，存 `olm_p2_v1.lat`，判分前扣掉。
- 選歌：`pick-song.html` 讀 `OLM_SONGS.CATS` 和 `catalog()[].vers`，有幾種譜就列幾種。
- 每日練習頁只留三項；底部分頁是星空地圖（打開先看到）、每日任務、歌曲、學習羅盤。飛行船、3D 島、星空試煉、商店在星空地圖頁最下面的「到處走走」。
- 換陶笛：`OLM_OCA.pick(done)` 在原頁跳出視窗（6 孔／12 孔／複管 → 吹 Do）；共用視窗是 `OLM_OCA.sheet()`。複管以雙管為準（到高音高音 1），A7 超過判音上限。
- 伴奏只有「跟伴奏吹」開關（`#p2acc`，控制藏起來的 `#psMode`）；速度用 `OLM_SET.useBpm()` 顯示 BPM，學生版仍是百分比。
- 改版時 `OLM_OCA.B` 和 `index.html` 的 `&b=` 一起加 1，手機才不會拿到舊頁。
- 精靈導覽在 player-home2.js 的 `tour()`（用 tour.js 的 `OLMTour.walk`）；看過記在 `olm_elf_v1.tips.open`，標題旁的燈泡（`OLM_OCA.how`）可重看。首頁位置有改，要一起核對四步亮的地方。
- 看五線譜：網址 `view=staff` 或題目自帶 `view:'staff'`，song-practice.html 的 `STAFF` 會放大五線譜並完全不畫簡譜數字。`day=read` 是每日看譜，`day=sight` 是測程度的視譜（先看 20 秒，不給星星糖）。
- `day=scale` 時譜上方有五關按鈕（`OLM_DRILLS.levels()`）。
- 開放版第一次打開不自動播開場影片，按「故事序章」才播；學生版照舊自動播。

- 測程度：入口在學習羅盤最上面，題目與判定在 `drills.js` 的 `test`；`song-practice.html?day=test` 只有正式吹、不給星星糖，結果頁是 `today.html?test=1`。
- V 記號每半拍一筆、從小節的半拍線算，所以四個 16 分音符共用一個 V。
- 完成一項時，首頁那顆星會演一次編織（`fresh()`，用 sessionStorage `olm_lit` 比對）；動畫都尊重「減少動態效果」。
- 陪練畫面 `coach-ui.js`（`OLM_COACH_UI(kind, 結束後要做的事)`，畫在 today.html 的 `#vCoach`；網址 `today.html?coach=dbl|tri|vib`）。學習羅盤的進階按「從這裡開始」＝`setAdvanced(true)`，每日任務的基本訓練就會輪到陪練；選回別的站會關掉。
- 指法圖 `fingering.js`（`OLM_FING.svg(孔數, 音)`）：指法紙條和點音看指法共用。`OK` 裡那種陶笛還是 false 就回 null，畫面不顯示；使用者核對過才改 true。圖的方向一律自己拿著看、吹嘴朝下。
- 進階（雙吐、三吐、腹振音陪練）12/25 起先不公開：學習羅盤上完全不出現。網址加 `&adv=1`（index.html?player=1&adv=1）才打開，記在這個分頁的 `olm_adv`，由 `OLM_OCA.ADV` 判斷。要公開時改那一行。
- 學習羅盤只回答三件事（12/25 使用者：「我只要他們知道自己的目標、需要練習什麼、目前在哪，這樣就夠了」）：指針和圖釘＝在哪一站、目標一句話（ROAD 的 can）、四個圖示（練好打勾）。畫面不寫次數、關數、天數；過站條件仍在 `drills.js` 的 `prog/goals`。「開始練習」＝`practice(cur)`，直接去還沒打勾的那一項。課程 `#less` 收起，只有打勾或空圈。第一屏在 393×695 不用捲，不要再加東西。
- 音樂鈕（index.html 的 `#bgmbtn`）在開放版往下捲超過 8px 就隱藏，回到最上面再出現。
- 開放版的字：`player-type.css` 是唯一的字級表（頁標題 26、大字 22、內文 17 粗、小字 15 咖啡色、圖說 13 粗），由 ocarina-kit.js 在玩家模式載入（html.ty），學生版不受影響。改了要升 ocarina-kit.js 裡 player-type.css 的 `?v=`。測試「每一頁的字」會擋下不在表上的大小。
- 12/25 六項修改：羅盤四個圖示只亮 `D.focus()`（和每日任務同一個順序，不打勾不填色）；歌曲頁最上面是 `D.nextSong()`，旁邊寫為什麼先練它；星空地圖標題下寫星星糖規則和已點亮幾座。吹奏頁：`#p2vh` 第一次說明 V（olm_p2_v1.vh）、`#p2now` 目前要吹的音的指法（跟著 `OLM_FING.OK`，沒核對不顯示）、`#p2spd` 慢一點／正常速度（`OLM_SET.setSlow`），其他收在「進階設定」。
- 視譜（12/26）：`day=read` 的題目在 `OLM_DRILLS.READ` 裡才走精簡畫面；`xr`＝打拍子（簡譜＋V），`xw`＝看五線譜。指法熟悉 `xf` 照一般練習。長音（`day=long`）預設「正式吹」，不改掉玩家在別的練習選的慢練。吹完的一句話先問 `D.feel()`（`P2ui.keep(r)` 把收音資料交過去）。
- 連音、換氣（12/26）：`song-practice.html` 的 `drawMarks()` 照題目的 `slur`、`breath` 在五線譜和簡譜各畫一份，弧線裡的事件加 `leg`，`acc.js` 示範時就連著放。有 `slur` 或 `ph` 的題目預設「正式吹」。
- 升降記號與高音點（12/26）：Noto Sans TC 的 ♯♭ 是全形，`player-type.css` 內嵌一份去掉空白的（OLM Acc）。高音點 `1\u0307` 由 `ocarina-kit.js` 換成 `.hi8`。自動測試會擋掉 Google 字型，看版面時要用放行字型的截圖，才和手機一樣。
- 練習頁版面 12/26（保留原本的框與編織邊）：第一屏＝標題、一句話、譜、指法圖、開始吹（375×553 也放得下，有測試）。看簡譜時五線譜收起（`HID`、`P2ui.staffOn()`，進階設定「數字上面也畫五線譜」可打開），`.st`＝屬於五線譜的部分。指法只有譜下面一處 `#p2fw`：`#p2now`（`.cu` 現在、`.nx` 下一個）＋`#p2f` 這段的升降音；`OLM_FING.svg(孔,音,0,前一個音)` 會圈出要動的孔。慢練／正式吹、速度、試音、看整首譜都在 `#p2set`，目前設定寫在開始鈕的 `data-s`。倒數用圓點 `P2ui.count()`，不寫數字。吹完 `firstFix()` 指出第一個橘色的音（body.p2fix：只留那一行譜，指法圖換成它），只說判得出來的事。運指五組的標題寫用到哪些音（`TN()`），因為第一小節是故意打散的。
- 練習頁版面是「A 譜架」（12/26 使用者從兩個方向選的）：譜在最上面唯一的框（`#p2sc`），指法和要改的事在中間（`#p2mid`），按鈕在最下面（`.pl-bar`）；吹之前、吹奏中（`body.on`）、吹完（`body.p2done`）位置不變。設定（`#ctlCard`）從下面滑出，`body.cfg` 時才看得到。`zoom(行)` 放大正在吹的那一行，只放大數字、不動 V。只有含 16 分音符的小節才拆成兩行（`dense(b)`、`n.dz`）。看簡譜時不寫拍號，V 就是拍子。
- 四個分頁的版面（12/26 使用者選「四頁都做」）：樣式只在 `player-pages.css`。每頁同一個骨架：`.pg-h` 標題列 → `.pg-say` 精靈一句話 → `.pg-bx` 一個主框 → 其他直接放底色上 → `.pg-bar` 金色按鈕固定在分頁列上面。黃底＝現在的、選到的。星星罐收成「17／40」，點開是跳出視窗；沒點亮的島不寫名字，點了才顯示。
- 跳出視窗 `OLM_OCA.sheet()` 靠下、只有一個框、一顆金色按鈕（`.oc-b.go`）。`pick()` 在同一個畫面選幾孔和什麼調，按「選好了」（`#oc-ok`）才換；測出 C、F、G 以外的調時，原本的調會留著。
- 音樂鈕 `#bgmbtn` 在四個分頁是沒有框的喇叭，和標題同一排；其他頁維持圓鈕。
- 學生版「音不準怎麼改」（12/26）：`feedback.js` 的 `tuneHint()`，`weekly-practice.html` 與 `song-practice.html`（`Core.PLAYER` 為 false 時才載入）共用 `#fixBox`。半數以上一起偏→說氣；某個音停在兩個音中間（扣掉整體偏差後高 40 音分以上）→說手指；已貼近隔壁音就不猜。只看判分結果，不改判定、獎勵、存檔。門檻是暫定值，真陶笛未試。

- 學生版吹奏舞台（12/27 使用者同意，色調要留意）：`play-stage.js`（`OLM_STG`），`weekly-practice.html` 與 `song-practice.html`（學生的任務、自己選歌）共用；只管畫面，判分和獎勵不變，開放版不啟用。島的圖在 `assets/scene`（由 12 島星空地圖裁出；`a`＝月光藍、`b`＝原色），顏色高度＝星星罐比例。設定收在「設定」視窗，數字與錯音清單收在「看每個音」。
