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

## 玩家入口：一般陶笛玩家（12/24 新增，只在測試站）
- 網址 `index.html?player=1`。沿用同一套頁面，只靠開關：`sessionStorage.olm_player`（首頁依網址設定／清除）→ `OLMSave.player()`。
- 存檔：`save-core.js` 把鍵改成 `olmp:<原本的鍵>` 存在手機，和學生存檔分開，不上雲、不記練習紀錄。讀 `storage` 事件要用 `OLMSave.key(鍵)` 比對。
- 沒有每週任務（`OLM_WK.PLAYER`）：吹完一遍就給星星糖，每 12 拍 1 顆（`PLAY_BEATS`），沒有每天／每週上限；40 顆開一座島。
- 歌單在 `songs-core.js` 的 `PLAYER_SONGS`（只在玩家入口登錄），欄位 `cat` 分類、`lv` 難度、`lo`／`hi` 最低最高音（自動算）。只放公有領域旋律，不放歌詞、不放公司教材。
- 首頁 `player-home.js`（`game-test.html` 的 `#v-practice`，打開就在這頁）：下一座島 → 每日練習 → 自己選歌 → 學習地圖位置 → 3D 島、星空試煉。導覽列＝吹奏、星空地圖、商店、飛行船；不播五步新手導覽。
- 水晶碎片：每拿 8 顆星星糖掉 1 顆（`PLAY_ELEM`，零頭存 `P.pc`）。3D 島從首頁可直接進第 1 島（`isle3dEnter(1)`）。
- 外觀 `player-ui.css`（全部寫在 `html.pl` 底下，學生版不受影響）、凱爾特繩結 `player-ui.js`（`OLM_KNOT`）。
- 看譜小教室 `note-lesson.js`（`OLM_LESSON.open({R,off,bpm})`）：從樂譜自動列出這首歌出現的音長。每首歌第一次自動打開；練習題只有出現沒看過的長度才打開；看過的記在 `olm_day_v1.nl`。學生版要用時，載入檔案再呼叫 `open()` 即可。
- 收起：每週任務、動態樂譜、課堂、登入。自動測試：`tools/test/player.js`。

## 每日練習：開放版的練習進度（12/24 新增，只在玩家入口）
- `today.html`：選陶笛（6／12 孔、調性，可吹 Do 判斷）→ 選程度 → 每天練習單（約 5／15 分鐘）→ `song-practice.html?song=<id>&free=1&day=<long|tongue|scale|song>`。學生打開會轉到 `pick-song.html`。
- `ocarina-kit.js`（`OLM_OCA`，存 `olm_set_oca_v1`）：簡譜、指法、判分都用 C 調記譜音高；收音先減 `off`，伴奏與示範加 `off`。`off<0`（低音陶笛）和伴奏同音域，只留聆聽與單獨吹奏。
- `drills.js`（`OLM_DRILLS`，存 `olm_day_v1`）：練習題、四個階段、過關（運舌、長音各吹完 2 次，運指累計 2 次音準 8 成、拍子 7 成）。每天三項用 `daily()`：基本訓練（運指→運舌→長音，一天輪一種）、歌曲吹奏、樂理小知識（`tip()` 一句話＋一題，作答呼叫 `answerTip(i)`，答錯可再選一次，不扣分）。題目自行編寫，要在 6 孔音域（MIDI 72～88）內。
- 學習地圖（`today.html?map=1`）：四站內容在 `drills.js` 的 `ROAD`，`st` 對應程式的階段，0＝準備中（目前沒有）。過關後的下一站用 `after(st)` 照地圖順序找。站號和 `st` 分開，存檔用 `st`，不要改號。
- 吹完先講一件最該改的事：`song-practice.html` 的 `advice()`／`coach()`，只在玩家入口出現；「只練這裡」的 2 小節不算今天的次數。
- 自動測試：`tools/test/today.js`（`node tools/test/run.js 每日練習`）。

## 開放版新首頁與練習頁（預覽，`index.html?player=1&home=2`）
- `player-home2.js`：首頁三項與三顆編織星，內容讀 `OLM_DRILLS.daily()`；小知識作答走 `answerTip()`。
- `player-practice2.js`（`OLM_P2`）：兩行譜、慢練（等吹對，不算次數）、正式吹、V 記號、精靈一句話。只在 `olm_home==='2'` 時啟用，學生版不執行。
- 測試：`node tools/test/run.js 玩家新`。
