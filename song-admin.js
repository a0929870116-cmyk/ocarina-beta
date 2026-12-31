/* 陶笛失落地圖｜後台「🎼 新增樂譜」分頁（song-admin.js，全域 OLMSongAdmin；複製自樂團課後練習 song-admin.js 再改，兩邊各自維護）
   流程：上傳 MusicXML → 選聲部 → 選冊別／對應曲目索引 → 自動切常用段落（可改）→ 預覽（簡譜＋試聽）→ 存草稿或發布。
   歌曲存在 songs 集合（雲端）或 localStorage olm_admin_songs_v1（本機模式），格式見 songdb.js。
   教材樂譜（舊的 songs.js、songs-sk.js）用「存到雲端」一次匯入並發布；匯入後學生登入才讀得到。
   依賴：musicxml.js（OLM_MXL）、songdb.js（OLM_SONGDB）、songs.js、songs-index.js；admin.html 用 init() 傳入 { AD, esc, tasksAll, toast, confirm, onSongs }。 */
(function (g) {
'use strict';
var X = null, root = null;
var BUILTIN = Object.keys((g.OLM_SONGS || {}).SONGS || {}).map(function (id) { return g.OLM_SONGS.SONGS[id]; });   // 舊檔裡的教材（檔案移除後是空的）
var MAXB = 16;
var S = { docs: null, err: '', wiz: null, loading: false, imp: null, up: null };
var audio = null, stopTimer = 0, OPEN = {};   // OPEN：清單裡展開的冊別（重畫後保持展開）

function esc(s) { return X.esc(s); }
function num(v, d) { var n = parseFloat(v); return isNaN(n) ? d : n; }
function $(id) { return document.getElementById(id); }
function IDX() { return g.OLM_SONG_INDEX; }
function bookName(b) { var x = IDX().BOOKS.filter(function (k) { return k.id === b; })[0]; return x ? x.name : b; }

/* ---------- 讀取清單 ---------- */
function reload() {
  return X.AD().listSongs().then(function (docs) { S.docs = docs; S.err = ''; },
    function (e) { S.docs = S.docs || []; S.err = '讀取歌曲失敗：' + (e.message || String(e)); })
    .then(function () { var bad = OLM_SONGDB.register(S.docs, { drafts: false }); if (bad.length) S.err = (S.err ? S.err + '；' : '') + '有歌曲資料有問題：' + bad.join('、'); if (X.onSongs) X.onSongs(S.docs); });
}
function render() { if (root) root.innerHTML = html(); }

/* ---------- 教材樂譜存到雲端 ---------- */
function builtinDoc(s) {
  var ix = IDX().SONGS.filter(function (x) { return x.id === s.id; })[0] || {};
  /* 超過 16 小節的段落學生本來就吹不到底，也過不了雲端檢查，不帶上去；沒寫速度的歌，學生頁一直用 75 */
  return { id: s.id, title: s.title, book: s.book || ix.book || 'f', no: s.no || ix.no || '', tsNum: s.ts[0], tsDen: s.ts[1], barBeats: s.barBeats || s.ts[0], tempo: s.tempo || 75, bars: s.bars.slice(),
    levels: (s.presets || []).filter(function (p) { return p[2] - p[1] < MAXB; }).map(function (p) { return { name: p[0], from: p[1], to: p[2] }; }), published: true, source: 'builtin' };
}
function upState() {
  var have = {}, r = { todo: [], ok: 0, draft: [], diff: [] };
  (S.docs || []).forEach(function (d) { have[d.id] = d; });
  BUILTIN.forEach(function (s) {
    var d = have[s.id];
    if (!d) r.todo.push(s);
    else if (d.published === false) r.draft.push(s);
    else { r.ok++; if (d.bars.join('|') !== s.bars.join('|')) r.diff.push(s); }
  });
  return r;
}
function titles(a) { return a.map(function (s) { return '「' + esc(s.title) + '」'; }).join('、'); }
function upHtml() {
  if (!BUILTIN.length) return '';
  var u = upState(), n = BUILTIN.length, h = '<div class="card"><h2>🔒 教材樂譜存到雲端</h2>';
  if (S.up) return h + '<p role="status">正在存第 ' + Math.min(S.up.done + 1, S.up.all) + '／' + S.up.all + ' 首，請不要關掉這一頁。</p><progress max="' + S.up.all + '" value="' + S.up.done + '" style="width:100%"></progress></div>';
  if (S.err) return h + '<p class="muted" style="margin:0">先排除下面的讀取問題，才能存到雲端。</p></div>';
  h += u.todo.length
    ? '<p class="muted" style="margin-top:0">存好後，學生登入才讀得到樂譜。已經在雲端的歌不會被改動。</p><div class="row"><button class="b" data-act="sgUp">把 ' + u.todo.length + ' 首存到雲端</button><span class="muted">雲端已有 ' + (n - u.todo.length) + '／' + n + ' 首</span></div>'
    : '<p style="margin:0">✅ ' + n + ' 首都在雲端' + (u.draft.length ? '' : '，學生登入就能練') + '。</p>';
  if (u.draft.length) h += '<div class="sgwarn">這 ' + u.draft.length + ' 首在雲端還是草稿，學生讀不到，請在下面按「發布」：' + titles(u.draft) + '</div>';
  if (u.diff.length) h += '<p class="muted">你改過、和原本不同的歌（保留你的版本）：' + titles(u.diff) + '</p>';
  return h + '</div>';
}
function upGo() {
  var todo = upState().todo, err = '';
  S.up = { done: 0, all: todo.length }; render();
  var chain = Promise.resolve();
  todo.forEach(function (s) { chain = chain.then(function () { return X.AD().saveSong(builtinDoc(s)); }).then(function () { S.up.done++; render(); }); });
  return chain.catch(function (e) { err = '存到第 ' + (S.up.done + 1) + ' 首時停住：' + (e.message || e) + '。前面的已經存好，再按一次會從這裡接著存。'; })
    .then(reload).then(function () { S.up = null; if (err) X.toast(err, 'err'); else if (!S.err) X.toast('教材樂譜都存到雲端了 ✅', 'ok'); render(); });
}

/* ---------- 簡譜預覽 ---------- */
var LVCOL = ['#e6f2e6', '#e8eefb', '#fbeee0', '#f3e6f6', '#e3f4f4', '#f8f0d4'];
function tokHtml(tk) {
  var t; try { t = OLM_SONGS.parseTok(tk); } catch (e) { return '<span class="sgn bad">?</span>'; }
  var cls = 'sgn' + (t.rest ? ' rest' : '') + (t.dur < 1 ? (t.dur <= 0.26 ? ' u2' : ' u1') : '') + (!t.rest && t.oct > 0 ? ' hi' + Math.min(2, t.oct) : '') + (!t.rest && t.oct < 0 ? ' lo' + Math.min(2, -t.oct) : '');
  var acc = t.rest ? '' : (t.acc > 0 ? '<sup>♯</sup>' : t.acc < 0 ? '<sup>♭</sup>' : '');
  var ext = ''; if (t.dur > 1.01) for (var k = 0, n = Math.floor(t.dur - 0.99); k < n; k++) ext += '<span class="sgd">–</span>';
  var odd = Math.abs(t.dur * 4 - Math.round(t.dur * 4)) > 0.02 || (t.dur > 1 && Math.abs(t.dur - Math.round(t.dur)) > 0.02 && !(Math.abs(t.dur * 2 - Math.round(t.dur * 2)) < 0.02));
  return '<span class="' + cls + '" title="' + (t.rest ? '休止' : '') + ' ' + t.dur + ' 拍">' + acc + (t.rest ? '0' : t.deg) + (t.tie ? '<em>⌒</em>' : '') + (odd ? '<small>' + Math.round(t.dur * 100) / 100 + '</small>' : '') + '</span>' + ext;
}
function levelIndex(w) {
  var idx = [];
  (w.levels || []).forEach(function (l, i) { for (var b = l.from; b <= l.to; b++) if (!idx[b]) idx[b] = i + 1; });
  return idx;
}
function previewHtml(w) {
  var bars = w.conv.bars, lv = levelIndex(w), starts = {};
  (w.levels || []).forEach(function (l, i) { if (!starts[l.from]) starts[l.from] = i + 1; });
  return '<div class="sgbars">' + bars.map(function (b, i) {
    var no = i + 1, k = lv[no];
    return '<div class="sgb' + (k ? '' : ' ex') + '"' + (k ? ' style="background:' + LVCOL[(k - 1) % LVCOL.length] + '"' : '') + '><div class="sgh"><b>' + no + '</b>' + (starts[no] ? '<span class="sgk">段落' + starts[no] + '</span>' : '') + '</div><div class="sgt">' + b.split(/\s+/).filter(Boolean).map(tokHtml).join('') + '</div></div>';
  }).join('') + '</div>';
}
var CSS = '<style>.sgbars{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:6px;margin:8px 0}.sgb{border:1px solid #d9cdb8;border-radius:10px;padding:5px 8px;background:#fff}.sgb.ex{background:#f1ede4;opacity:.7}'
  + '.sgh{display:flex;gap:6px;align-items:center;font-size:.8rem;color:#6b5546;margin-bottom:2px}.sgk{background:#2f5d50;color:#fff;border-radius:8px;padding:0 6px;font-size:.72rem}'
  + '.sgt{display:flex;flex-wrap:wrap;gap:2px 6px;align-items:flex-end;font-size:1.15rem;font-weight:700;line-height:1.6}.sgn{position:relative;display:inline-block;min-width:.7em;text-align:center}'
  + '.sgn sup{font-size:.6em;position:absolute;left:-.45em;top:-.1em}.sgn.rest{color:#999;font-weight:400}.sgn em{font-style:normal;font-size:.7em;position:absolute;right:-.5em;top:-.5em;color:#2f5d50}.sgn small{position:absolute;left:0;right:0;bottom:-1.1em;font-size:.55rem;font-weight:400;color:#a33}'
  + '.sgn.u1{border-bottom:2px solid #333}.sgn.u2{border-bottom:2px solid #333;box-shadow:0 3px 0 0 #fff,0 5px 0 0 #333}.sgn.hi1:before,.sgn.hi2:before{content:"•";position:absolute;left:0;right:0;top:-.55em;font-size:.6em;text-align:center}.sgn.hi2:before{content:"••"}'
  + '.sgn.lo1:after,.sgn.lo2:after{content:"•";position:absolute;left:0;right:0;bottom:-.65em;font-size:.6em;text-align:center}.sgn.lo2:after{content:"••"}.sgd{color:#555;font-weight:400}.sgn.bad{color:#c00}'
  + '.sglv{display:grid;grid-template-columns:1.6fr .7fr .7fr auto;gap:6px;align-items:center;margin:4px 0}.sglv input{width:100%}.sgwarn{background:#fbefd0;border-radius:10px;padding:8px 12px;margin:8px 0;font-size:13px}.sgerr{background:#f6e0db;color:#a64b3c;border-radius:10px;padding:8px 12px;margin:8px 0;font-size:14px}'
  + '.sgrow{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:10px;margin:8px 0}.sgfile{display:inline-block;cursor:pointer}.sglist .card{margin-bottom:10px}</style>';

/* ---------- 畫面 ---------- */
function html() {
  var w = S.wiz;
  if (!S.docs) return '<div class="card"><p class="muted">讀取中…</p></div>';
  return CSS + (w ? wizHtml(w) : S.imp ? impHtml(S.imp) : listHtml());
}
function fileBtn(text, cls) { return '<label class="b ' + (cls || '') + ' sgfile" style="display:inline-block;flex-direction:row;border:1px solid var(--green);border-radius:8px;padding:7px 14px;' + (cls === 'ghost' ? 'background:#fff;color:var(--green)' : 'background:var(--green);color:#fff') + '">' + text + '<input id="sgFile" type="file" accept=".musicxml,.xml,.mxl" style="display:none"></label>'; }
function listHtml() {
  var tasks = X.tasksAll(), books = {}, drafts = {};
  S.docs.slice().sort(function (a, b) { return String(b.updated || '').localeCompare(String(a.updated || '')); }).forEach(function (d) {
    var used = tasks.filter(function (t) { return t.song === d.id; }).length, pub = d.published !== false;
    var bk = d.book || 'f'; if (!pub) drafts[bk] = (drafts[bk] || 0) + 1; (books[bk] = books[bk] || []).push('<div class="card"><div><b style="font-size:16px">' + esc(d.title) + '</b> <span class="chip ' + (pub ? 'g' : 'a') + '">' + (pub ? '已發布' : '草稿') + '</span> <span class="chip n">' + esc(bookName(d.book || 'f')) + (d.no ? ' ' + esc(d.no) : '') + '</span>'
      + '<div class="muted">' + d.bars.length + ' 小節　·　' + (d.levels || []).length + ' 個常用段落　·　♩=' + esc(d.tempo || '—') + (d.part ? '　·　' + esc(d.part) : '') + (used ? '　·　<b>' + used + ' 個學生任務使用中</b>' : '') + '</div></div>'
      + '<div class="row" style="margin-top:8px"><button class="b sm" data-act="sgEdit" data-id="' + esc(d.id) + '">編輯段落／預覽</button>'
      + '<button class="b ghost sm" data-act="sgPub" data-id="' + esc(d.id) + '">' + (pub ? '取消發布' : '發布') + '</button>'
      + '<button class="b ghost sm" style="color:var(--red);border-color:var(--red)" data-act="sgDel" data-id="' + esc(d.id) + '">刪除</button></div></div>');
  });
  /* 依冊別收合，歌多了也不用一直捲 */
  var rows = IDX().BOOKS.map(function (b) { return b.id; }).concat(Object.keys(books)).filter(function (b, i, a) { return books[b] && a.indexOf(b) === i; }).map(function (b) {
    return '<details data-book="' + esc(b) + '"' + (S.docs.length <= 5 || OPEN[b] ? ' open' : '') + ' style="margin-bottom:10px"><summary style="cursor:pointer;font-weight:700;padding:8px 0">' + esc(bookName(b)) + '（' + books[b].length + ' 首' + (drafts[b] ? '，草稿 ' + drafts[b] + ' 首' : '') + '）</summary>'
      + (drafts[b] ? '<div class="row" style="margin:0 0 10px"><button class="b sm" data-act="sgPubBook" data-v="' + esc(b) + '"' + (S.pubing ? ' disabled' : '') + '>' + (S.pubing ? '發布中… ' + S.pubing.done + '／' + S.pubing.all : '發布這一冊的 ' + drafts[b] + ' 首草稿') + '</button></div>' : '') + books[b].join('') + '</details>';
  }).join('');
  return upHtml() + '<div class="card"><h2>🎼 新增樂譜</h2><p class="muted" style="margin-top:0">用 Sibelius 等軟體匯出 MusicXML（.musicxml／.xml／.mxl）上傳，系統轉成簡譜並自動切常用段落；確認後按「發布」，到「指派每週任務」就能選這首歌。</p>'
    + (S.err ? '<div class="sgerr">' + esc(S.err) + '</div>' : '')
    + '<div class="row">' + fileBtn('＋ 上傳 MusicXML') + '<label class="b ghost sgfile" style="display:inline-block;flex-direction:row;border:1px solid var(--green);border-radius:8px;padding:7px 14px;background:#fff;color:var(--green)">＋ 匯入簡譜資料檔（.json）<input id="sgImp" type="file" accept=".json,application/json" style="display:none"></label></div>'
    + '<p class="muted">簡譜資料檔：由 PDF 簡譜轉好的檔案（一個檔可以有好幾首），也可以直接把檔案拖進這一頁。匯入後先存成草稿，請逐首按「編輯段落／預覽」核對，再發布。</p></div>'
    + '<h2 style="font-size:16px;color:var(--green)">雲端的歌曲</h2><div class="sglist">' + (rows || '<div class="card muted">還沒有歌曲。按上面「上傳 MusicXML」開始。</div>') + '</div>';
}
/* 對應索引：該冊「還沒建檔」的歌（目前這首自己對應的也列出），加「新歌」 */
function mapOptions(w) {
  var SONGS = OLM_SONGS.SONGS, list = IDX().SONGS.filter(function (s) { return s.book === w.book && (!SONGS[s.id] || SONGS[s.id].custom || s.id === w.id); });
  return '<option value="">（新歌：登記成這一冊的新曲目）</option>' + list.map(function (s) {
    return '<option value="' + esc(s.id) + '"' + (s.id === w.mapId ? ' selected' : '') + '>' + esc((s.no ? s.no + ' ' : '') + s.title) + (SONGS[s.id] && SONGS[s.id].custom && s.id !== w.id ? '（已上傳，會覆蓋）' : '') + '</option>';
  }).join('');
}
function wizHtml(w) {
  var c = w.conv, Sc = w.score, err = w.err ? '<div class="sgerr">' + esc(w.err) + '</div>' : '';
  var line = '';
  if (Sc) {
    line = '<div class="sgrow"><label>聲部（選要給學生吹的那一條旋律）<select id="sgLine">' + Sc.lineList.map(function (l) { return '<option value="' + esc(l.key) + '"' + (l.key === w.lineKey ? ' selected' : '') + '>' + esc(l.label) + '</option>'; }).join('') + '</select></label>'
      + '<label>整體升降八度（簡譜 1＝譜面中央 C）<select id="sgOct">' + [[-1, '降一個八度'], [0, '不調整'], [1, '升一個八度']].map(function (o) { return '<option value="' + o[0] + '"' + (w.octShift === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>'
      + '<label>反覆記號<span style="color:var(--ink)"><input id="sgExp" type="checkbox"' + (w.expand ? ' checked' : '') + (Sc.hasRepeat ? '' : ' disabled') + '> 展開（照反覆吹）' + (Sc.hasRepeat ? '' : '（這首沒有）') + '</span></label></div>';
  }
  var locked = !!w.id;   // 已存過的歌：代號固定（任務用它），不能改對應
  var bookSel = '<label>冊別<select id="sgBook"' + (locked ? ' disabled' : '') + '>' + IDX().BOOKS.map(function (b) { return '<option value="' + esc(b.id) + '"' + (b.id === w.book ? ' selected' : '') + '>' + esc(b.name) + '</option>'; }).join('') + '</select></label>';
  var mapSel = '<label>對應曲目索引<select id="sgMap"' + (locked ? ' disabled' : '') + '>' + mapOptions(w) + '</select></label>';
  var noIn = '<label>冊內編號（選填）<input id="sgNo" value="' + esc(w.no || '') + '" maxlength="6"' + (w.mapId || locked ? ' disabled' : '') + '></label>';
  var lv = (w.levels || []).map(function (l, i) {
    return '<div class="sglv"><input id="sgn' + i + '" value="' + esc(l.name) + '" maxlength="30"><input id="sgf' + i + '" type="number" min="1" value="' + l.from + '"><input id="sgt' + i + '" type="number" min="1" value="' + l.to + '">'
      + '<span style="white-space:nowrap"><button class="b ghost sm" data-act="sgPlay" data-v="' + i + '" title="試聽這一段">▶</button> <button class="b ghost sm" style="color:var(--red);border-color:var(--red)" data-act="sgLvDel" data-v="' + i + '">✕</button></span></div>';
  }).join('');
  var range = c.range && c.range.lo < 999 ? '　音域 ' + nn(c.range.lo) + '～' + nn(c.range.hi) + '（遊戲判音範圍 A4～G7）' : '';
  return '<div class="card"><h2>' + (w.id ? '編輯歌曲' : '新增歌曲') + (w.fileName ? '　<span class="muted">' + esc(w.fileName) + '</span>' : '') + '</h2>' + err
    + '<div class="sgrow"><label>歌名<input id="sgTitle" value="' + esc(w.title) + '" maxlength="40"></label>'
    + '<label>速度（♩＝每分鐘幾拍；學生頁預設）<input id="sgTempo" type="number" min="30" max="200" value="' + esc(w.tempo) + '"></label>'
    + '<label>拍號<input value="' + esc(c.ts[0] + '/' + c.ts[1]) + '（每小節 ' + c.barBeats + ' 拍）" disabled></label></div>'
    + '<div class="sgrow">' + bookSel + mapSel + noIn + '</div>'
    + (locked ? '<p class="muted">已存過的歌，冊別和對應曲目不能改（學生任務用它的代號 ' + esc(w.id) + '）。</p>' : '<p class="muted">對應到索引裡「未建檔」的歌，那首歌在指派頁就會變成可選；選「新歌」會在這一冊多一首。</p>')
    + line
    + '<p class="muted">共 ' + c.bars.length + ' 小節' + esc(range) + '</p>'
    + (c.errors || []).map(function (e) { return '<div class="sgerr">❌ ' + esc(e) + '</div>'; }).join('')
    + ((c.warnings || []).length ? '<div class="sgwarn">' + c.warnings.map(function (e) { return '⚠️ ' + esc(e); }).join('<br>') + '</div>' : '')
    + fileBtn(Sc ? '換一個檔案' : '重新上傳 MusicXML（覆蓋樂譜）', 'ghost')
    + '</div>'
    + '<div class="card"><h2>常用段落</h2><p class="muted" style="margin-top:0">指派任務時可以直接選這些段落，也可以自己填小節範圍。每段最多 ' + MAXB + ' 小節；沒被任何段落包含的小節（例如前奏長休止）底色是灰的。</p>'
    + '<div class="row"><label>每段最多幾小節<input id="sgMax" type="number" min="2" max="' + MAXB + '" value="' + esc(w.maxBars) + '" style="width:90px"></label><button class="b ghost" data-act="sgAuto">🔁 重新自動切段</button></div>'
    + '<div class="sglv muted" style="margin-top:10px"><span>段落名稱</span><span>從第幾小節</span><span>到第幾小節</span><span></span></div>' + lv
    + '<div class="row" style="margin-top:8px"><button class="b ghost sm" data-act="sgLvAdd">＋ 新增一段</button><button class="b ghost sm" data-act="sgPlay" data-v="all">▶ 試聽全曲</button><button class="b ghost sm" data-act="sgStop">■ 停止</button><button class="b sm" data-act="sgRefresh">更新預覽</button></div></div>'
    + '<div class="card"><h2>預覽</h2><p class="muted" style="margin-top:0">數字＝簡譜（1＝C）；上下的點＝高低八度；底線＝短音；「–」＝延長；⌒＝延音線；底色＝所屬段落。紅色小字＝少見的時值，請對照原譜。</p>' + previewHtml(w) + '</div>'
    + '<div class="card"><div class="row"><button class="b ghost" data-act="sgCancel">取消</button><button class="b ghost" data-act="sgSave" data-v="draft">存成草稿</button><button class="b" data-act="sgSave" data-v="pub">發布（可以指派給學生）</button></div>'
    + '<p class="muted">發布後，「指派每週任務」就能選這首歌；草稿只有後台看得到。</p></div>';
}
var NN = ['C', 'C♯', 'D', 'E♭', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'B♭', 'B'];
function nn(m) { return NN[m % 12] + (Math.floor(m / 12) - 1); }

/* ---------- 狀態轉換 ---------- */
function readFields() {
  var w = S.wiz; if (!w) return;
  if ($('sgTitle')) w.title = $('sgTitle').value;
  if ($('sgTempo')) w.tempo = $('sgTempo').value;
  if ($('sgMax')) w.maxBars = num($('sgMax').value, 8);
  if ($('sgLine')) w.lineKey = $('sgLine').value;
  if ($('sgOct')) w.octShift = parseInt($('sgOct').value, 10) || 0;
  if ($('sgExp')) w.expand = $('sgExp').checked;
  if ($('sgNo') && !$('sgNo').disabled) w.no = $('sgNo').value.trim();
  w.levels = w.levels.map(function (l, i) { return $('sgn' + i) ? { name: $('sgn' + i).value, from: Math.floor(num($('sgf' + i).value, l.from)), to: Math.floor(num($('sgt' + i).value, l.to)) } : l; });
}
function reconvert(w, auto) {
  w.conv = OLM_MXL.convert(w.score, w.lineKey, { octShift: w.octShift, expand: w.expand });
  w.err = '';
  if (auto) w.levels = OLM_MXL.autoLevels(w.conv.bars, w.conv.marks, Math.min(MAXB, w.maxBars));
  else w.levels = w.levels.filter(function (l) { return l.from <= w.conv.bars.length; }).map(function (l) { return { name: l.name, from: l.from, to: Math.min(l.to, w.conv.bars.length) }; });
}
function bestLine(Sc) {
  var best = Sc.lineList[0]; Sc.lineList.forEach(function (l) { if (l.kinds > best.kinds || (l.kinds === best.kinds && l.notes > best.notes)) best = l; }); return best.key;
}
function onFile(file) {
  var old = S.wiz;
  return file.arrayBuffer().then(function (buf) { return OLM_MXL.readFile(buf, file.name); }).then(function (text) {
    var Sc = OLM_MXL.parseScore(text), w = old || { book: 'f', mapId: '', no: '' };
    w.score = Sc; w.fileName = file.name; w.lineKey = bestLine(Sc); w.octShift = 0; w.expand = false;
    w.title = old && old.title ? old.title : (Sc.title || file.name.replace(/\.(musicxml|xml|mxl)$/i, ''));
    w.tempo = Math.round(Sc.tempo) || (old && old.tempo) || 100; w.maxBars = (old && old.maxBars) || 8;
    w.id = w.id || ''; w.err = '';
    reconvert(w, true); S.wiz = w; S.err = '';
  }).catch(function (e) { if (old) old.err = e.message; else S.err = e.message; }).then(render);
}
function fromDoc(d) {
  var bb = Number(d.barBeats) || Number(d.tsNum) || 4;
  return { id: d.id, title: d.title, book: d.book || 'f', mapId: d.id, no: d.no || '', tempo: d.tempo || 100, maxBars: 8, published: d.published !== false, created: d.created || '', fileName: d.fileName || '', part: d.part || '', score: null, octShift: 0, expand: false, err: '',
    conv: { bars: d.bars.slice(), barBeats: bb, ts: [Number(d.tsNum) || 4, Number(d.tsDen) || 4], marks: [], warnings: [], errors: [], range: null }, levels: (d.levels || []).map(function (l) { return { name: l.name, from: l.from, to: l.to }; }) };
}
function validate(w) {
  var n = w.conv.bars.length, title = String(w.title || '').trim();
  if (!title) return '請輸入歌名';
  if (title.length > 40) return '歌名請在 40 字內';
  var tempo = num(w.tempo, 0); if (!(tempo >= 30 && tempo <= 200)) return '速度請填 30～200';
  if (w.conv.errors && w.conv.errors.length) return w.conv.errors[0];
  if (!w.levels.length) return '至少要有一個常用段落（可按「新增一段」）';
  for (var i = 0; i < w.levels.length; i++) {
    var l = w.levels[i], nm = String(l.name || '').trim();
    if (!nm) return '第 ' + (i + 1) + ' 段還沒有名稱';
    if (!(l.from >= 1 && l.to >= l.from && l.to <= n)) return '第 ' + (i + 1) + ' 段的小節範圍要在 1～' + n + '，而且「到」不小於「從」';
    if (l.to - l.from + 1 > MAXB) return '第 ' + (i + 1) + ' 段超過 ' + MAXB + ' 小節，請再拆開（學生一次最多練 ' + MAXB + ' 小節）';
  }
  var chk = OLM_SONGDB.check({ title: title, barBeats: w.conv.barBeats, tsNum: w.conv.ts[0], bars: w.conv.bars });
  return chk ? '樂譜轉換有問題：' + chk : '';
}
function toDoc(w, pub) {
  var c = w.conv, part = w.score ? (w.score.lineList.filter(function (l) { return l.key === w.lineKey; })[0] || {}).label || '' : w.part || '';
  var ix = w.mapId ? IDX().SONGS.filter(function (s) { return s.id === w.mapId; })[0] : null;
  var d = { title: String(w.title).trim(), book: w.book || 'f', no: ix ? (ix.no || '') : (w.no || ''), tsNum: c.ts[0], tsDen: c.ts[1], barBeats: c.barBeats, tempo: Math.round(num(w.tempo, 100)), bars: c.bars,
    levels: w.levels.map(function (l) { return { name: String(l.name).trim(), from: l.from, to: l.to }; }),
    published: !!pub, source: w.score ? 'musicxml' : (w.source || 'edit'), part: part, fileName: w.fileName || '', created: w.created || '' };
  if (w.id) d.id = w.id; else if (w.mapId) d.id = w.mapId;
  return d;
}

/* ---------- 匯入簡譜資料檔（.json）：{ format:'olm-songs', songs:[{ id?, title, book, no, tsNum, tsDen, barBeats?, tempo, bars:[…], levels:[{name,from,to}], note? }] } ---------- */
function impParse(text, fileName) {
  var o; try { o = JSON.parse(text); } catch (e) { throw new Error('這不是正確的簡譜資料檔（JSON 格式錯誤）'); }
  var arr = Array.isArray(o) ? o : (o && Array.isArray(o.songs) ? o.songs : null);
  if (!arr || !arr.length) throw new Error('檔案裡沒有歌曲');
  var SONGS = OLM_SONGS.SONGS, have = {}; (S.docs || []).forEach(function (d) { have[d.id] = d; });
  var rows = arr.map(function (x, i) {
    var d = { id: String(x.id || '').toLowerCase(), title: String(x.title || '').trim(), book: String(x.book || 'f'), no: String(x.no || ''), tsNum: Number(x.tsNum) || 4, tsDen: Number(x.tsDen) || 4,
      barBeats: Number(x.barBeats) || Number(x.tsNum) || 4, tempo: Math.round(Number(x.tempo)) || 90, bars: Array.isArray(x.bars) ? x.bars.map(String) : [], published: false, source: 'pdf', part: '', fileName: fileName, note: String(x.note || '') };
    var n = d.bars.length;
    d.levels = (Array.isArray(x.levels) && x.levels.length ? x.levels : null) || (n ? OLM_MXL.autoLevels(d.bars, [], 8) : []);
    d.levels = d.levels.map(function (l) { return { name: String(l.name || ('m' + l.from + '–' + l.to)), from: l.from | 0, to: l.to | 0 }; });
    var err = '', warn = '';
    if (d.id && !/^[a-z0-9]{1,30}$/.test(d.id)) err = '代號只能用小寫英文和數字';
    else if (!d.title) err = '沒有歌名';
    else if (!n) err = '沒有小節';
    else if (d.id && SONGS[d.id] && !SONGS[d.id].custom) err = '和內建歌曲同一個代號，不能匯入';
    else { err = OLM_SONGDB.check(d); }
    if (!err) d.levels.forEach(function (l, k) { if (!err && !(l.from >= 1 && l.to >= l.from && l.to <= n && l.to - l.from + 1 <= MAXB)) err = '第 ' + (k + 1) + ' 個段落範圍不對（最多 ' + MAXB + ' 小節）'; });
    if (!err && d.id && have[d.id]) { if (usedBy(d.id).length) err = '已上傳而且有學生任務在用，不能覆蓋'; else warn = '已上傳過，會覆蓋（變成草稿）'; }
    return { d: d, err: err, warn: warn, on: !err };
  });
  return { fileName: fileName, rows: rows, err: '' };
}
function impHtml(m) {
  var ok = m.rows.filter(function (r) { return r.on; }).length;
  return '<div class="card"><h2>匯入簡譜資料檔　<span class="muted">' + esc(m.fileName) + '</span></h2>' + (m.err ? '<div class="sgerr">' + esc(m.err) + '</div>' : '')
    + '<p class="muted" style="margin-top:0">勾選的歌會存成<b>草稿</b>（學生看不到）。存好後在清單逐首按「編輯段落／預覽」對照 PDF，沒問題再發布。</p>'
    + '<div class="tw"><table><thead><tr><th></th><th>冊別</th><th>編號</th><th>歌名</th><th>小節</th><th>拍號</th><th>段落</th><th>狀態</th></tr></thead><tbody>'
    + m.rows.map(function (r, i) { var d = r.d;
      return '<tr><td><input type="checkbox" data-imp="' + i + '"' + (r.on ? ' checked' : '') + (r.err ? ' disabled' : '') + '></td><td>' + esc(bookName(d.book)) + '</td><td>' + esc(d.no) + '</td><td><b>' + esc(d.title) + '</b>' + (d.note ? '<div class="muted">' + esc(d.note) + '</div>' : '') + '</td><td>' + d.bars.length + '</td><td>' + d.tsNum + '/' + d.tsDen + '</td><td>' + d.levels.length + '</td><td>'
        + (r.err ? '<span class="chip r">❌ ' + esc(r.err) + '</span>' : r.warn ? '<span class="chip a">⚠️ ' + esc(r.warn) + '</span>' : '<span class="chip g">可以匯入</span>') + '</td></tr>'; }).join('')
    + '</tbody></table></div><div class="row" style="margin-top:10px"><button class="b ghost" data-act="sgImpCancel">取消</button><button class="b" data-act="sgImpGo"' + (ok ? '' : ' disabled') + '>把勾選的 ' + ok + ' 首存成草稿</button></div></div>';
}

/* ---------- 試聽 ---------- */
function stopAudio() {
  if (stopTimer) { clearTimeout(stopTimer); stopTimer = 0; }
  if (audio) { try { audio.close(); } catch (e) {} audio = null; }
}
function play(w, from, to) {
  stopAudio();
  var SG = OLM_SONGS.SONGS, id = '__sgprev';
  SG[id] = { id: id, title: 'preview', ts: w.conv.ts, barBeats: w.conv.barBeats, bars: w.conv.bars, presets: [] };
  var b; try { b = OLM_SONGS.build(id, from, to); } finally { delete SG[id]; }
  var AC = g.AudioContext || g.webkitAudioContext; if (!AC) throw new Error('這個瀏覽器不能播放聲音');
  audio = new AC(); var bpm = num(w.tempo, 100), spb = 60 / bpm, t0 = audio.currentTime + 0.15;
  b.events.forEach(function (e) {
    var o = audio.createOscillator(), gn = audio.createGain(), t = t0 + e.beat * spb, d = Math.max(0.08, e.dur * spb * 0.92);
    o.type = 'triangle'; o.frequency.value = 440 * Math.pow(2, (e.midi - 69) / 12);
    gn.gain.setValueAtTime(0.0001, t); gn.gain.exponentialRampToValueAtTime(0.35, t + 0.02); gn.gain.setValueAtTime(0.3, t + d - 0.05); gn.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(gn); gn.connect(audio.destination); o.start(t); o.stop(t + d + 0.02);
  });
  stopTimer = setTimeout(stopAudio, (b.totalBeats * spb + 1) * 1000);
}

/* ---------- 事件 ---------- */
function usedBy(id) { return X.tasksAll().filter(function (t) { return t.song === id; }); }
function click(act, el) {
  var w = S.wiz, id = el.dataset.id, v = el.dataset.v;
  function fail(e) { if (S.wiz) S.wiz.err = e.message || String(e); else S.err = e.message || String(e); render(); }
  switch (act) {
    case 'sgEdit': { var d = S.docs.filter(function (x) { return x.id === id; })[0]; if (!d) return; S.wiz = fromDoc(d); S.err = ''; return render(); }
    case 'sgUp': return X.confirm('教材樂譜存到雲端', '<p>會把 ' + upState().todo.length + ' 首教材樂譜存到雲端並發布，大約 1 分鐘。</p><p class="muted">正式站和測試站共用同一個雲端，內容相同，學生的練習不受影響。</p>', '開始存', upGo, false);
    case 'sgCancel': stopAudio(); S.wiz = null; return render();
    case 'sgImpCancel': S.imp = null; return render();
    case 'sgImpGo': {
      var m = S.imp, todo = m.rows.filter(function (r) { return r.on && !r.err; }), done = 0;
      var chain = Promise.resolve();
      todo.forEach(function (r) { chain = chain.then(function () { var d = Object.assign({}, r.d); if (!d.id) delete d.id; return X.AD().saveSong(d).then(function () { done++; }); }); });
      return chain.then(function () { S.imp = null; return reload(); }).then(function () { X.toast('已存成草稿 ' + done + ' 首，請逐首預覽核對後再發布', 'ok'); render(); },
        function (e) { m.err = '存到第 ' + (done + 1) + ' 首時失敗：' + (e.message || e) + '（前 ' + done + ' 首已存好）'; render(); });
    }
    case 'sgRefresh': readFields(); return render();
    case 'sgAuto': readFields(); w.maxBars = Math.max(2, Math.min(MAXB, w.maxBars || 8)); w.levels = OLM_MXL.autoLevels(w.conv.bars, w.conv.marks, w.maxBars); return render();
    case 'sgLvAdd': { readFields(); var last = w.levels[w.levels.length - 1], from = last ? Math.min(last.to + 1, w.conv.bars.length) : 1, to = Math.min(from + 7, w.conv.bars.length); w.levels.push({ name: 'm' + from + '–' + to, from: from, to: to }); return render(); }
    case 'sgLvDel': readFields(); w.levels.splice(+v, 1); return render();
    case 'sgStop': return stopAudio();
    case 'sgPlay': {
      readFields();
      try {
        if (v === 'all') play(w, 1, w.conv.bars.length);
        else { var l = w.levels[+v]; if (!l || !(l.from >= 1 && l.to >= l.from && l.to <= w.conv.bars.length)) throw new Error('這一段的小節範圍不對'); play(w, l.from, l.to); }
      } catch (e) { X.toast(e.message, 'err'); }
      return;
    }
    case 'sgSave': {
      readFields(); var e = validate(w); if (e) { w.err = e; return render(); }
      var pub = v === 'pub', doc = toDoc(w, pub);
      if (!pub && doc.id && usedBy(doc.id).length) { w.err = '有 ' + usedBy(doc.id).length + ' 個學生任務正在用這首歌，不能改成草稿（請直接發布）'; return render(); }
      var go = function () {
        return X.AD().saveSong(doc).then(function () { stopAudio(); S.wiz = null; return reload(); }).then(function () { X.toast(pub ? '已發布 ✅ 到「指派每週任務」就能選「' + doc.title + '」' : '已存成草稿', 'ok'); render(); }, fail);
      };
      /* 對應到已經上傳過的同一首（新上傳覆蓋舊的）：先確認 */
      if (!w.id && doc.id && S.docs.some(function (x) { return x.id === doc.id; })) return X.confirm('覆蓋已上傳的歌', '<p>「' + esc(doc.title) + '」已經上傳過，存下去會<b>覆蓋</b>舊的樂譜。學生任務的小節範圍不會自動調整，請確認範圍仍然正確。</p>', '確定覆蓋', go);
      return go();
    }
    case 'sgPub': {
      var dd = S.docs.filter(function (x) { return x.id === id; })[0]; if (!dd) return;
      var on = dd.published === false;
      if (!on && usedBy(id).length) return X.toast('有 ' + usedBy(id).length + ' 個學生任務正在用這首歌，請先改掉那些任務再取消發布', 'err');
      return X.AD().setSongPublished(id, on).then(reload).then(function () { X.toast(on ? '已發布 ✅' : '已取消發布', 'ok'); render(); }, fail);
    }
    case 'sgPubBook': {       /* 整冊發布：直接用已讀到的內容存，不逐首重讀雲端（省額度） */
      var list = S.docs.filter(function (x) { return x.published === false && (x.book || 'f') === v; });
      if (!list.length || S.pubing) return;
      return X.confirm('發布整冊', '<p>把「' + esc(bookName(v)) + '」的 ' + list.length + ' 首草稿都發布？發布後就能指派給學生。</p>', '發布 ' + list.length + ' 首', function () {
        S.pubing = { done: 0, all: list.length }; OPEN[v] = true; render();
        var c = Promise.resolve(), bad = '';
        list.forEach(function (x) { c = c.then(function () { return X.AD().saveSong(Object.assign({}, x, { published: true })); }).then(function () { S.pubing.done++; render(); }); });
        return c.catch(function (e) { bad = '發布到第 ' + (S.pubing.done + 1) + ' 首時停住：' + (e.message || e) + '。前面的已發布，再按一次會接著做。'; })
          .then(reload).then(function () { S.pubing = null; X.toast(bad || '已發布 ' + list.length + ' 首 ✅', bad ? 'err' : 'ok'); render(); });
      }, false);
    }
    case 'sgDel': {
      var d2 = S.docs.filter(function (x) { return x.id === id; })[0]; if (!d2) return;
      var u = usedBy(id); if (u.length) return X.toast('有 ' + u.length + ' 個學生任務正在用「' + d2.title + '」，請先改掉那些任務', 'err');
      return X.confirm('刪除歌曲', '<p>確定刪除「' + esc(d2.title) + '」嗎？刪除後無法復原（可以重新上傳 MusicXML）。</p>', '確定刪除', function () { return X.AD().deleteSong(id).then(reload).then(render, fail); });
    }
  }
}
function change(ev) {
  var t = ev.target; if (!t || !t.id) return;
  var w = S.wiz;
  if (t.id === 'sgFile') { var f = t.files && t.files[0]; if (f) { readFields(); onFile(f); } return; }
  if (t.id === 'sgImp') { var fi = t.files && t.files[0]; if (fi) fi.text().then(function (tx) { S.imp = impParse(tx, fi.name); S.err = ''; X.toast('讀到 ' + S.imp.rows.length + ' 首，請按下面的「存成草稿」', 'ok'); }).catch(function (e) { S.err = e.message; }).then(render); return; }
  if (t.dataset && t.dataset.imp != null && S.imp) { S.imp.rows[+t.dataset.imp].on = t.checked; return render(); }
  if (!w) return;
  if (t.id === 'sgBook') { readFields(); w.book = t.value; w.mapId = ''; return render(); }
  if (t.id === 'sgMap') {
    readFields(); w.mapId = t.value;
    var ix = IDX().SONGS.filter(function (s) { return s.id === w.mapId; })[0];
    if (ix) { w.title = ix.title; w.no = ix.no || ''; }
    return render();
  }
  if ((t.id === 'sgLine' || t.id === 'sgOct' || t.id === 'sgExp') && w.score) {
    readFields();
    try { reconvert(w, true); } catch (e) { w.err = e.message; }
    render();
  }
}
function init(ctx, el) {
  X = ctx; root = el;
  root.addEventListener('click', function (e) { var b = e.target.closest('[data-act]'); if (b && /^sg[A-Z]/.test(b.dataset.act)) click(b.dataset.act, b); });
  root.addEventListener('change', change);
  /* 選檔視窗開著時清單剛好重畫，原本的 input 會離開畫面，change 傳不到 root：改由 input 自己處理 */
  root.addEventListener('click', function (e) { var t = e.target; if (t && t.type === 'file') { t.value = ''; t.onchange = function () { if (!root.contains(t)) change({ target: t }); }; } });
  /* 也可以把 .json 直接拖進這一頁 */
  root.addEventListener('dragover', function (e) { e.preventDefault(); });
  root.addEventListener('drop', function (e) { e.preventDefault(); var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f && !S.wiz && /\.json$/i.test(f.name)) change({ target: { id: 'sgImp', files: [f] } }); });
  root.addEventListener('toggle', function (e) { var b = e.target.dataset && e.target.dataset.book; if (b) OPEN[b] = e.target.open; }, true);
}
function show() { if (!S.docs && !S.loading) { S.loading = true; reload().then(function () { S.loading = false; render(); }); } render(); }

g.OLMSongAdmin = { init: init, show: show, reload: reload, render: render, _state: S };
})(window);
