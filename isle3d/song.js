/* isle3d/song.js：兩座島的音怎麼顯示、怎麼回答（手寫檔，不會被同步蓋掉）。
   顯示：簡譜數字為主，唱名用小字放在下面（12/24 使用者決定）。nm 是 HTML、say 是純文字、paint 畫在 canvas 上。
   回答：每次上島，第一次遇到能吹的關卡先問「用吹的／用按的」（ask），之後用面板上方的切換鈕換；石陣多一個「用聽的」（不顯示答案，只聽聲音）。
   往上往下、旋律線（q.move）：照樣吹出高低就算回答，不管是哪個音。合奏（q.song）：光點到線上時吹對音；開麥克風時只留輕輕的拍子，伴奏不放，免得收到喇叭聲。
   只有「聽完換你拍」是節奏，維持用拍的。
   判音和 pitch-test.html 同一套（MPM，音量 .012、清晰度 .85），只看音名、不分高低八度，所以大小陶笛都能吹。
   播放任何聲音時都不收音（heard()），免得把示範音當成答案。game.js 由 tools/isle3d-sync.py 換成呼叫這裡。 */
(function () {
  'use strict';
  var KEY = 'ocarina3d-in', DO = ['', 'Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do', 'Re', 'Mi', 'Fa'];   /* 8～11 是高音 1～4，簡譜上面加一點 */
  var PC = { 0: 1, 2: 2, 4: 3, 5: 4, 7: 5, 9: 6, 11: 7 }, PRESS = 0, BLOW = 1, EAR = 2;
  var RIGHT = 180, WRONG = 480, LOST = 300, TAIL = 450;   /* 毫秒：吹對多久算數、吹錯多久才算錯、長音斷多久算停、聲音播完後再等多久才收音 */
  var $ = function (id) { return document.getElementById(id); };
  var mode = Math.max(0, Math.min(2, ISLE3D.store.getItem(KEY) | 0)), stream = null, src = null, an = null, buf = null, blew = false, quiet = 0, asking = false;
  if (mode === BLOW) mode = PRESS;   /* 麥克風每次都要由孩子自己打開 */

  function num(n) { return n > 7 ? n - 7 + '\u0307' : n; }
  ISLE3D.nm = ISLE3D.key = function (n) { return (n > 7 ? '<span class="hi8">' + (n - 7) + '</span>' : n) + '<small>' + (DO[n] || '') + '</small>'; };
  ISLE3D.say = function (n) { return num(n) + ' ' + DO[n]; };
  ISLE3D.paint = function (c, n, x, y, px, line) {   /* px：數字大小；line：要不要描邊 */
    var f = 'Huninn,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif', one = function (s, size, dy) { c.font = '600 ' + size + 'px ' + f; if (line) c.strokeText(s, x, y + dy); c.fillText(s, x, y + dy); };
    c.textAlign = 'center'; c.textBaseline = 'middle'; one(n > 7 ? n - 7 : n, px, -px * .2); if (n > 7) { c.beginPath(); c.arc(x, y - px * .72, px * .085, 0, 7); if (line) c.stroke(); c.fill(); } one(DO[n], px * .5, px * .5);
  };
  ISLE3D.typed = function (e) { var k = e.key.length === 1 ? '1234567890-'.indexOf(e.key) : -1; return k + 1; };   /* 電腦鍵盤：1～7，再往右 8 9 0 - 是高音 1～4；沒有就是 0 */
  /* 關卡的音域：一次還是五個音，每過一次就換高一點的五個（1～5 → 3～7 → 5～高2 → 7～高4），全部玩過就隨機。回傳要往上加幾個音 */
  ISLE3D.span = function (k) { var n = ISLE3D.store.getItem('ocarina3d-up' + k) | 0; return 2 * (n < 4 ? n : Math.random() * 4 | 0); };
  /* 第 4 島以後的難度：登島時選的（簡單 0、中間 1、困難 2），同一座島每過一次自動再加一級 */
  ISLE3D.level = function (n) { return Math.min(2, game.S.lv + (ISLE3D.store.getItem('ocarina3d-c' + n) | 0)); };
  ISLE3D.levelUp = function (n) { ISLE3D.store.setItem('ocarina3d-c' + n, Math.min(2, (ISLE3D.store.getItem('ocarina3d-c' + n) | 0) + 1)); };
  ISLE3D.spanUp = function (k) { ISLE3D.store.setItem('ocarina3d-up' + k, Math.min(4, (ISLE3D.store.getItem('ocarina3d-up' + k) | 0) + 1)); };
  ISLE3D.ear = function () { return mode === EAR; };
  ISLE3D.mic = function () { return !!stream; };
  ISLE3D.blew = function () { return blew; };
  ISLE3D.verb = function () { return mode === BLOW ? '吹 ' : '按住 '; };
  ISLE3D.heard = function (s) { var t = performance.now() + s * 1000 + TAIL; quiet = s < 0 ? performance.now() + TAIL : Math.max(quiet, t); };
  ISLE3D.session = function () { return stream || asking ? 'play-and-record' : 'playback'; };

  var css = document.createElement('style');
  css.textContent = '.hi8{position:relative;display:inline-block}.hi8:before{content:"";position:absolute;left:50%;top:-.1em;width:.17em;height:.17em;margin-left:-.085em;border-radius:50%;background:currentColor}.btn small,#slots small,#rslots small{font-size:.58em;line-height:1;opacity:.75;letter-spacing:0}#hold{gap:7px}#opts .btn[data-v]:has(small){font-size:23px}#rkeys .btn{flex-direction:column;gap:3px;line-height:1.1;letter-spacing:0}#opts .btn[data-v]:has(small){flex-direction:column;letter-spacing:0}#rkeys .btn{font-size:23px}#opts .btn[data-v]:has(small){line-height:1.1;gap:3px;padding:0 6px}'
    + '#rslots b,#slots b{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;font-size:21px;line-height:1;letter-spacing:0}#slots b{width:46px;height:46px}'
    + '#mode{position:absolute;right:0;bottom:calc(100% + 10px);display:flex;padding:4px;z-index:2}#mode button{height:44px;padding:0 12px;border:0;background:none;color:var(--ink);font-size:16px;border-radius:2px;white-space:nowrap}#mode button[aria-pressed=true]{background:var(--ink);color:var(--paper)}#mode .blow{min-width:82px;order:-1}#mode .blow.on{background:var(--gold)!important;color:var(--ink)!important}'
    + '#mode.free{position:fixed;right:auto;left:50%;bottom:auto;top:140px;transform:translateX(-50%)}'
    + '#mn{z-index:7;align-content:center}#mn .plate{width:min(360px,100%);padding:24px 18px 18px;text-align:center}#mn h2{margin:0;font-size:24px;font-weight:500}#mn p{margin:14px 0 18px;font-size:18px;line-height:1.7}#mn .row{display:flex;gap:10px}#mn .btn{flex:1;min-width:0;padding:0 8px}'
    + '#mc{z-index:7;align-content:center}#mc .plate{width:min(360px,100%);padding:22px 18px 18px;text-align:center}#mc h2{margin:0 0 16px;font-size:24px;font-weight:500}#mc p{margin:14px 0 0;font-size:17px;line-height:1.6}#mc .row{display:flex;gap:12px}#mc .btn{flex:1;min-width:0;height:auto;padding:14px 8px 12px;display:flex;flex-direction:column;gap:8px;font-size:21px}#mc .btn b{font-weight:500}#mc .btn svg{width:100%;height:84px}#mc .gold{background:var(--gold);color:var(--ink)}'
    + '@media(max-width:360px){#mode button{padding:0 8px;font-size:15px}#mode .blow{min-width:68px}#rkeys .btn{font-size:21px}#rq{font-size:15px}#mc .btn svg{height:70px}#mc p{font-size:15px}}'
    + '@media(max-height:480px){#mode button{height:36px}#mode.free{top:66px}#quiz #mode{right:calc(100% + 10px);bottom:0;flex-direction:column}#rkeys .btn{flex-direction:row;gap:6px}#opts .btn[data-v]:has(small){flex-direction:row;gap:6px}#mc .plate{padding:14px 18px}#mc h2{margin-bottom:10px;font-size:21px}#mc .btn svg{height:70px}#mc p{margin-top:8px;font-size:15px}#mc p br{display:none}}';
  document.head.appendChild(css);

  /* ----- 切換鈕：跟著目前開著的面板走 ----- */
  var box = document.createElement('div'); box.id = 'mode'; box.className = 'plate'; box.hidden = true; box.setAttribute('role', 'group'); box.setAttribute('aria-label', '怎麼回答');
  var B = ['用按的', '用吹的', '用聽的'].map(function (t, k) { var b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = function () { pick(k); }; box.appendChild(b); return b; });
  B[BLOW].className = 'blow'; box.style.display = 'none'; document.body.appendChild(box);
  function place() {
    var g = window.game, S = g && g.S, h = null; if (S && S.playing) h = pal() ? ISLE3D.pal.panel : ISLE3D.now && ISLE3D.now.on ? (ISLE3D.now.busy() || ISLE3D.now.tap ? null : ISLE3D.now.panel) : g.ring.on ? $('ring') : g.ride.on ? (g.ride.done || !$('help5').hidden ? null : document.body) : S.quiz ? (S.quiz.q && (S.quiz.q.say || S.quiz.q.move || S.quiz.q.song) ? $('quiz') : null) : g.care.on ? $('care') : g.cross && !g.sweep && $('help2').hidden ? document.body : null;
    if (h && box.parentNode !== h) h.appendChild(box); box.classList.toggle('free', h === document.body); box.style.display = h ? '' : 'none'; box.hidden = !h;
    B[EAR].hidden = h !== $('ring'); B[EAR].style.display = h === $('ring') ? '' : 'none';
    B.forEach(function (b, k) { b.setAttribute('aria-pressed', k === mode || k === PRESS && mode === EAR && h !== $('ring')); });
    return h;
  }
  function refresh() { var g = window.game; place(); if (!g) return; if (g.ring.on) g.ringUi(); if (g.care.on && !g.care.hold) g.careUi(g.care.rest > 0 ? '' : ISLE3D.breath(g.care.beats)); }
  ISLE3D.breath = function (n) { return '吸一口氣，' + (mode === BLOW ? '吹滿 ' : '按住 ') + n + ' 拍'; };
  function set(k) { mode = k; ISLE3D.store.setItem(KEY, k === BLOW ? PRESS : k); if (k !== BLOW) micOff(); refresh(); }
  function pick(k) { chosen = true; if (k !== BLOW) return set(k); if (stream) return set(BLOW); micOn(); }

  /* ----- 進關卡先問怎麼玩：兩張大圖卡，每次上島問一次 ----- */
  var chosen = false, card = document.createElement('div'); card.id = 'mc'; card.className = 'cover'; card.hidden = true; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', '你想怎麼玩');
  card.innerHTML = '<div class="plate"><h2>你想怎麼玩？</h2><div class="row"><button type="button" class="btn gold"><svg viewBox="0 0 120 84" aria-hidden="true"><path d="M8 50c3-20 26-18 37-32 6-6 14-2 12 6l8 5c12 8 9 29-6 35-20 8-54 6-51-14z" fill="#e08a60" stroke="#4a3026" stroke-width="2"/><g fill="#4a3026"><circle cx="30" cy="48" r="3"/><circle cx="42" cy="44" r="3"/><circle cx="34" cy="59" r="3"/><circle cx="48" cy="55" r="3"/></g><g fill="none" stroke="#4a3026" stroke-width="3.5" stroke-linecap="round"><path d="M80 36q7 9 0 18M91 28q12 17 0 34M102 20q17 25 0 50"/></g></svg><b>用吹的</b></button><button type="button" class="btn"><svg viewBox="0 0 120 84" aria-hidden="true"><rect x="26" y="8" width="58" height="42" rx="4" fill="#fffaf0" stroke="#4a3026" stroke-width="2"/><text x="55" y="32" text-anchor="middle" font-size="24" fill="#3b2f24">3</text><text x="55" y="45" text-anchor="middle" font-size="12" fill="#3b2f24">Mi</text><path d="M66 80V46c0-7 10-7 10 0v14l14 3c5 1 7 5 6 9l-2 8z" fill="#f6d7bd" stroke="#4a3026" stroke-width="2" stroke-linejoin="round"/></svg><b>用按的</b></button></div><p>吹的要開麥克風，請按允許。<br>沒帶陶笛，就用按的。</p></div>';
  document.body.appendChild(card);
  var C = card.querySelectorAll('button'); C[0].onclick = function () { card.hidden = true; chosen = true; after = replay; micOn(); }; C[1].onclick = function () { card.hidden = true; chosen = true; game.wake(); set(PRESS); replay(); };
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !(card.hidden && no.hidden)) { e.stopImmediatePropagation(); (card.hidden ? N[0] : C[1]).click(); } }, true);
  var after = null;
  function done() { var f = after; after = null; if (f) f(); }
  function replay() { var g = game, z = g.S.quiz; if (!place()) return; if (ISLE3D.now && ISLE3D.now.on) ISLE3D.now.replay(); else if (g.ring.on) g.ringPlay(); else if (z) { if (!z.q.song) g.playSeq(); } else if (g.cross) { g.playTune(); g.tip(mode === BLOW ? '聽旋律，照順序吹出來' : '聽旋律，依序點河上的音石', 5000); } }   /* 問的時候先停下來，選好再從頭放一次 */
  function ask() {
    if (chosen || asking || pal() || game.ride.on || !card.hidden || !no.hidden || ['help', 'help2', 'help3', 'help4'].some(function (k) { return $(k) && !$(k).hidden; }) || game.S.quiz && game.S.quiz.lock) return;
    game.hush(); card.hidden = false; C[0].focus({ preventScroll: true });
  }

  /* 麥克風沒開成功：留在畫面上說清楚怎麼打開，不要一閃就不見 */
  var no = document.createElement('div'); no.id = 'mn'; no.className = 'cover'; no.hidden = true; no.setAttribute('role', 'dialog'); no.setAttribute('aria-label', '麥克風沒有打開');
  no.innerHTML = '<div class="plate"><h2>麥克風沒有打開</h2><p></p><div class="row"><button type="button" class="btn">先用按的</button><button type="button" class="btn main">再試一次</button></div></div>'; document.body.appendChild(no);
  var N = no.querySelectorAll('button'), IOS = /iP(hone|ad|od)/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
  N[0].onclick = function () { no.hidden = true; done(); }; N[1].onclick = function () { no.hidden = true; micOn(); };
  function noMic(name) {
    var inApp = /Line\/|FBAN|FBAV|Instagram|Messenger|Threads/i.test(navigator.userAgent);
    no.querySelector('p').innerHTML = inApp ? '這裡不能用麥克風。<br>請改用 Safari 或 Chrome 打開。' : name === 'NotAllowedError' ? (IOS ? '點網址列旁的選單，<br>把「麥克風」改成「允許」。' : '點網址列左邊的圖示，<br>把「麥克風」改成「允許」。') : '可能有別的 App 正在用麥克風，<br>關掉後再試一次。';
    set(PRESS); no.hidden = false; N[1].focus({ preventScroll: true });
  }

  /* ----- 麥克風 ----- */
  function micOn() {
    if (stream || asking) return; var md = navigator.mediaDevices; if (!window.isSecureContext || !md || !md.getUserMedia) return noMic('');
    asking = true; B[BLOW].textContent = '等一下'; game.wake();   /* 先切成「邊播邊收」，再開麥克風 */
    
    md.getUserMedia({ audio: { echoCancellation: IOS, noiseSuppression: false, autoGainControl: false } }).then(function (s) {
      asking = false; if (document.hidden || !place()) { s.getTracks().forEach(function (t) { t.stop(); }); B[BLOW].textContent = '用吹的'; after = null; return game.wake(); }
      var ac = game.audio().ac; stream = s; src = ac.createMediaStreamSource(s); an = ac.createAnalyser(); an.fftSize = 2048; src.connect(an); buf = new Float32Array(an.fftSize);
      s.getTracks()[0].onended = function () { if (stream === s) set(PRESS); };
      B[BLOW].textContent = '吹吹看'; game.wake(); reset(); set(BLOW); done();
    }).catch(function (e) { asking = false; micOff(); set(PRESS); game.wake(); noMic(e && e.name); });
  }
  function micOff() { if (stream) { stream.getTracks().forEach(function (t) { t.onended = null; t.stop(); }); try { src.disconnect(); } catch (e) { } } var was = stream; stream = src = an = null; show(null); B[BLOW].textContent = '用吹的'; if (window.game) { if (held) { held = false; let_(true); } if (was) game.wake(); } }
  addEventListener('pagehide', micOff); document.addEventListener('visibilitychange', function () { if (document.hidden && stream) set(PRESS); });
  var open = ISLE3D.open; ISLE3D.open = function (s) { if (!s.run && stream) set(PRESS); return open(s); };   /* 小火車、五線譜有自己的聲音 */

  /* 與 pitch-test.html 的 detectPitch 相同 */
  function detect(b, sr) {
    var n = b.length, lo = Math.max(2, Math.floor(sr / 3300)), hi = Math.min(n - 2, Math.floor(sr / 180)), f = new Float32Array(hi + 2), lag, i;
    for (lag = lo - 1; lag <= hi + 1; lag++) { var c = 0, m = 0; for (i = 0; i < n - lag; i++) { var x = b[i], y = b[i + lag]; c += x * y; m += x * x + y * y; } f[lag] = m > 0 ? 2 * c / m : 0; }
    var peaks = [], neg = false, mx = -1, at = -1;
    for (lag = lo; lag <= hi; lag++) { var v = f[lag]; if (v <= 0) { if (at >= 0) { peaks.push(at); at = -1; mx = -1; } neg = true; continue; } if (!neg) continue; if (v > mx) { mx = v; at = lag; } }
    if (at >= 0) peaks.push(at); if (!peaks.length) return null;
    var high = Math.max.apply(null, peaks.map(function (p) { return f[p]; })), ch = peaks.find(function (p) { return f[p] >= .9 * high; }); if (ch <= lo || ch >= hi) return null;
    var a = f[ch - 1], q = f[ch], r = f[ch + 1], d = a - 2 * q + r; return { freq: sr / (ch + (d ? (a - r) / (2 * d) : 0)), clarity: q };
  }
  ISLE3D.detect = detect;

  /* ----- 判斷：一口氣只算一次；同一個音要再算一次，中間要斷開 ----- */
  var hist = [], cur = 0, since = 0, last = 0, armed = false, peak = 0, fired = 0, idle = 0, held = false, shown = null;
  function reset() { hist = []; cur = 0; armed = false; peak = 0; }   /* 遊戲剛播完聲音：先靜下來，再開始聽 */
  function show(v) { if (v === shown) return; shown = v; B[BLOW].classList.toggle('on', !!v); if (stream) B[BLOW].textContent = v ? ISLE3D.say(v) : '吹吹看'; }
  function act(f) { blew = true; try { f(); } finally { blew = false; } armed = false; fired = cur; }
  /* 照樣吹高低：每換一個音記一格，吹滿就比對哪個選項的走向一樣 */
  var mv = { q: null, got: [] };
  function moves() {   /* 題目換了就重新開始；用吹的時候，把題目改成「照樣吹」並畫出空格 */
    var z = game.S.quiz, q = z && z.q; if (!q || !q.move) { mv.q = null; return; }
    if (mode !== BLOW || !stream) { if (mv.q) { mv.q = null; $('slots').hidden = true; if (!z.lock) $('q').textContent = q.text; } return; }
    if (mv.q !== q) { mv.q = q; mv.got = []; $('q').textContent = '照著高低，吹 ' + q.seq.length + ' 個音'; drawMv(); }
  }
  function drawMv() { $('slots').hidden = false; $('slots').innerHTML = mv.q.seq.map(function (_, k) { var g = mv.got[k]; return '<b' + (k === mv.got.length ? ' style="border:2px solid #B8925A"' : '') + '>' + (g ? ISLE3D.nm(g.v) : '') + '</b>'; }).join(''); }
  function move(z, v) {
    moves(); var q = z.q, L = mv.got, n = Math.round(mid); if (L.length && L[L.length - 1].n === n) return; if (L.length >= q.seq.length) L.length = 0;
    act(function () { }); L.push({ v: v, n: n }); drawMv(); if (L.length < q.seq.length) return;
    var s = L.slice(1).map(function (g, k) { return Math.sign(g.n - L[k].n); }).join(), k = q.move.indexOf(s), b = $('opts').children[k];
    if (b) act(function () { b.click(); }); else { $('q').textContent = '再聽一次，照著吹'; setTimeout(function () { if (mv.q === q && !z.lock) { mv.got = []; drawMv(); } }, 900); }
  }
  /* 合奏：光點靠近線時，只要吹著對的音就接住；吹錯不扣 */
  function sing(v) { var g = game, s = g.song, now = g.songBeat(), w = [.36, .3, .25][g.S.lv]; if (s.notes.some(function (n) { return !n.s && n.n === v && Math.abs(n.b - now) < w; })) { blew = true; try { g.hit(v); } finally { blew = false; } } }
  function judge(v, ms) {
    var g = game, S = g.S, z = S.quiz;
    if (pal()) { if (armed && ms > 120) { act(function () { ISLE3D.pal.press(v); }); held = true; ok = performance.now(); } return; }
    var H = ISLE3D.now;   /* 第 4 島以後的關卡（ISLE3D.now）：吹對的音很快就算，吹別的音要穩一點才算；any＝什麼音都可以，只看長短 */
    if (H && H.on) { if (H.hold || !armed || (H.fit ? H.fit.indexOf(v) < 0 : v > H.max)) return; if (H.any ? ms > 60 : v === H.note ? ms > 120 : ms > WRONG) { act(function () { H.press(v); }); if (H.hold) { held = true; ok = performance.now(); } } return; }
    if (g.care.on) { if (!g.care.hold && armed && v === g.care.note && ms > 120) { g.press(); if (g.care.hold) { held = true; armed = false; } } return; }
    if (g.ride.on) { if (v < 7 && ms > 100 && v !== g.ride.n) act(function () { g.rideNote(v); }); return; }   /* 騎龍：吹哪個音就飛到哪個高度，不用斷開 */
    if (!armed || ms < (z && z.q && z.q.move ? 120 : RIGHT)) return;
    if (g.ring.on) { if (g.ring.wait || !$('help4').hidden || v > 6) return; var want = g.OLD[g.ring.ph][g.ring.k]; if (v === want || ms > WRONG) act(function () { g.ringNote(v); }); return; }
    if (z) {
      if (z.lock || !z.q || !$('help').hidden) return; if (z.q.move) return move(z, v); if (!z.q.say) return; var b = $('opts').querySelector('[data-v="' + v + '"]'); if (!b || b.disabled) return;   /* 選項裡沒有的音不算錯，只顯示聽到什麼 */
      if (v === z.q.ans[z.got.length] || ms > WRONG) act(function () { b.click(); }); return;
    }
    if (g.cross && !g.sweep && $('help2').hidden) { var c = g.cross, p = g.pads.find(function (q) { return q.r === c.row + 1 && q.n === v; }); if (p && c.seq.length && (v === c.seq[p.r] || ms > WRONG)) act(function () { g.stepOn(p); }); }
  }
  function pal() { var P = ISLE3D.pal; return P && P.on; }   /* 走近角色時的音鍵（pal.js）：不判對錯，也不問要不要開麥克風 */
  function holder() { var H = ISLE3D.now; return pal() ? ISLE3D.pal : H && H.on ? H : game.care; }   /* 現在是誰在等長音：雲羊或小龍 */
  function let_(q) { var H = ISLE3D.now; if (pal()) ISLE3D.pal.letGo(); else if (H && H.on) H.letGo(q); else game.letGo(q); }
  /* 分高低八度。關卡的五個音不會重複音名，直接對到那個音，大小陶笛都能吹。
     和角色玩時有 11 個音，要真的分高低：先當作中音陶笛，聽到更高或更低的音就換成小支或大支的來算 */
  var root = 72;
  function octave(v, m) {
    if (!v) return 0; var H = ISLE3D.now, k;
    if (pal()) { while (m > root + 18.5) root += 12; while (m < root - 3.5) root -= 12; return m > root + 11.5 && v < 5 ? v + 7 : v; }
    if (H && H.on && H.fit) for (k = 0; k < H.fit.length; k++) if ((H.fit[k] - 1) % 7 + 1 === v) return H.fit[k];
    return v;
  }
  function listen(now) {
    var sg = game.song; if (now < quiet && !held && !sg) { reset(); show(null); return; }
    an.getFloatTimeDomainData(buf); var s = 0; for (var i = 0; i < buf.length; i++) s += buf[i] * buf[i]; var rms = Math.sqrt(s / buf.length);
    var m = 0, r = rms < .012 ? null : detect(buf, an.context.sampleRate), v = 0;
    if (rms < peak * .45) { armed = true; fired = 0; peak = rms; hist = []; cur = 0; since = now; }   /* 收尾變小聲：從頭算起，餘音不會被當成第二下 */ peak = Math.max(rms, peak * .985);
    if (r && r.clarity >= .85) {
      hist.push(69 + 12 * Math.log2(r.freq / 440)); if (hist.length > 5) hist.shift(); if (hist.length < 3) return;
      m = hist.slice().sort(function (a, b) { return a - b; })[hist.length >> 1]; v = octave(PC[((Math.round(m) % 12) + 12) % 12] || 0, m); last = now; mid = m;
    } else if (now - last > 70) { hist = []; armed = true; fired = 0; }
    else return;
    if (v !== cur) { if (v && cur && fired && v !== fired) armed = true; cur = v; since = now; }   /* 換了音就算新的一個；同一個音要斷開 */
    show(v || null); if (sg) { if (v) sing(v); return; }
    var C = holder(); if (held) { if (v === C.note) ok = now; if (!C.hold) held = false; else if (now - ok > LOST) { held = false; let_(); } return; }
    ok = now; if (v) judge(v, now - since);
  }
  var ok = 0, lastP = 0, mid = 0;
  (function loop(now) { requestAnimationFrame(loop); if (!window.game) return; if (now - lastP > 120) { lastP = now; if (place()) { idle = now; moves(); ask(); } else if (stream && now - idle > 60000) set(PRESS); }   /* 一分鐘沒有要吹，就把麥克風關掉 */ if (stream && mode === BLOW && !box.hidden) listen(now); else if (held) { held = false; let_(); } })(0);
  ISLE3D.songTest = { armed: function () { return armed; }, quiet: function () { return quiet - performance.now(); } };
})();
