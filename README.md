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
- `isle3d/song.js`（手寫檔）：兩座島的音都顯示唱名（按鍵附小小的簡譜數字），每次上島第一次進關卡先問「用吹的／按唱名」，之後可切換，石陣多「用聽的」。用吹的＝開麥克風，判音和 pitch-test.html 同一套、不分高低八度；播放聲音時不收音；選項裡沒有的音不算錯；往上往下、旋律線是照樣吹出高低（不管哪個音），合奏是光點到線時吹對音（開麥克風時不放伴奏）；只有節奏題用拍的；離開畫面或一分鐘沒用就關麥克風。
- `isle3d/hide.js`（手寫檔）：精靈捉迷藏，從「關卡」面板開始，找三次；躲的位置在 `NOOK`。不存檔、沒有獎勵。圖卡 `spot-hide.jpg`。
- `isle3d/grow.js`（手寫檔，12/23）：第二冊第 1 島「修好的那一刻」（水晶夜燈合起來）和長草→開花→亮燈。階段由 2D 的 `IslandGrow.stage` 算好、用網址 `lv`（0 壞／1 修好／2 長草／3 開花／4 亮燈）帶過來，不另存進度；看過哪一階記在 `i3d['ocarina3d-g1']`。第一冊沒有 `lv`，島照舊。`book2.js` 的「修好了」彈窗用 `window.isle3dGo(島號)` 判斷有沒有 3D 可看。
- 正式站 12/23 上線，和這裡相同；改完整份複製 `isle3d/`、`isle3d-link.js`、`staff/` 過去。
- 3D 進度存在 `olm_elf_v1.i3d`（走 save-core、會上雲）；預覽網址（`?open=`、`?b2=`、`?dev=1`）不存。
