/* 陶笛失落地圖｜上傳歌曲資料庫（songdb.js，全域 OLM_SONGDB；複製自樂團課後練習再改，兩邊各自維護）
   歌曲分兩種：① 寫在程式裡的（學生頁＝songs-core.js 的訪客曲）② Firestore 的 songs 集合（教材與老師上傳的歌，登入才讀得到）。
   songs/{id}：{ title, book, no, tsNum, tsDen, barBeats, tempo, bars:[每小節一個字串], levels:[{name,from,to}], published, source, part, fileName, created, updated }
     id 只用小寫英數（任務編號是 song-<id>、song-<id>-2）；對應曲目索引（songs-index.js）的歌就用索引的 id（例 s3u03），新歌用 u 開頭。
     book／no：冊別與冊內編號（同 songs-index.js）；levels：常用段落（Firestore 不能陣列裡放陣列，所以用物件；載入後轉成 presets：[名稱, 從, 到]）
   學生端：首頁登入後把「已發布」的歌存到手機 localStorage（olm_songs_v1），練習頁載入 songs-core.js 後再載這個檔就會登錄。
   載入順序：songs-core.js → songdb.js */
(function (g) {
'use strict';
var KEY = 'olm_songs_v1', MAXBARS = 16;
var SONGS = (g.OLM_SONGS || {}).SONGS, parseTok = (g.OLM_SONGS || {}).parseTok;
var custom = {}, shadowed = {};          // custom：目前登錄的雲端歌曲 id；shadowed：被蓋掉的內建歌曲

function check(d) {                      // 回傳錯誤訊息，沒問題回傳 ''
  if (!d || typeof d.title !== 'string' || !Array.isArray(d.bars) || !d.bars.length) return '缺少歌名或小節';
  var bb = Number(d.barBeats) || Number(d.tsNum) || 4;
  for (var i = 0; i < d.bars.length; i++) {
    var sum = 0;
    try { String(d.bars[i]).split(/\s+/).filter(Boolean).forEach(function (t) { sum += parseTok(t).dur; }); }
    catch (e) { return '第 ' + (i + 1) + ' 小節：' + e.message; }
    if (Math.abs(sum - bb) > 1e-3) return '第 ' + (i + 1) + ' 小節拍數 ' + sum + '，應為 ' + bb;
  }
  return '';
}
function toSong(d) {
  var n = d.bars.length, lv = Array.isArray(d.levels) ? d.levels : [];
  var presets = lv.filter(function (l) { return l && l.from >= 1 && l.to >= l.from && l.to <= n; }).map(function (l) { return [String(l.name || ('m' + l.from + '–' + l.to)), l.from | 0, l.to | 0]; });
  if (!presets.length) presets = [['m1–' + Math.min(n, MAXBARS), 1, Math.min(n, MAXBARS)]];
  return { id: d.id, title: d.title, book: d.book || '', no: d.no || '', ts: [Number(d.tsNum) || 4, Number(d.tsDen) || 4], barBeats: Number(d.barBeats) || Number(d.tsNum) || 4,
    tempo: Number(d.tempo) || 100, bars: d.bars.slice(), presets: presets, custom: true, draft: d.published === false };
}
/* 把雲端歌曲文件登錄進 OLM_SONGS.SONGS。opts.drafts＝true 時草稿也登錄（後台用；預設只登錄已發布的）。會先撤掉上一次登錄的。回傳有問題的歌（文字陣列） */
function register(docs, opts) {
  opts = opts || {};
  if (!SONGS) return [];
  Object.keys(custom).forEach(function (id) { delete SONGS[id]; if (shadowed[id]) SONGS[id] = shadowed[id]; });
  custom = {}; shadowed = {};
  var bad = [];
  (docs || []).forEach(function (d) {
    if (!d || !d.id) return;
    if (d.published === false && !opts.drafts) return;
    var err = check(d); if (err) { bad.push(d.title + '：' + err); return; }
    if (SONGS[d.id] && !SONGS[d.id].custom) shadowed[d.id] = SONGS[d.id];
    SONGS[d.id] = toSong(d); custom[d.id] = 1;
  });
  return bad;
}
function slim(d) { return { id: d.id, title: d.title, book: d.book || '', no: d.no || '', tsNum: d.tsNum, tsDen: d.tsDen, barBeats: d.barBeats, tempo: d.tempo, bars: d.bars, levels: d.levels, published: true }; }
function saveCache(docs) {
  try { localStorage.setItem(KEY, JSON.stringify({ t: Date.now(), docs: (docs || []).filter(function (d) { return d.published !== false; }).map(slim) })); } catch (e) {}
}
function readCache() { try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); return o && Array.isArray(o.docs) ? o.docs : []; } catch (e) { return []; } }
function registerCached() { return register(readCache()); }

g.OLM_SONGDB = { check: check, toSong: toSong, register: register, saveCache: saveCache, readCache: readCache, registerCached: registerCached, KEY: KEY, MAXBARS: MAXBARS };
if (SONGS && !g.OLM_SONGDB_NOAUTO && !(g.OLMSave && g.OLMSave.player && g.OLMSave.player())) registerCached();   /* 玩家入口：同一支手機登入過學生時留下的教材樂譜，不能帶進來 */
})(typeof window !== 'undefined' ? window : globalThis);
