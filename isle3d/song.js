/* isle3d/song.js：兩座島的音怎麼顯示、怎麼回答（手寫檔，不會被同步蓋掉）。
   顯示：一律唱名，按鍵下方附小小的簡譜數字。
   回答：按唱名／用吹的（開麥克風）；石陣多一個「用聽的」（不顯示答案，只聽聲音）。
   判音和 pitch-test.html 同一套（MPM，音量 .012、清晰度 .85），只看音名、不分高低八度，所以大小陶笛都能吹。
   播放任何聲音時都不收音（heard()），免得把示範音當成答案。game.js 由 tools/isle3d-sync.py 換成呼叫這裡。 */
(function () {
  'use strict';
  var KEY = 'ocarina3d-in', SEEN = 'ocarina3d-blow', DO = ['', 'Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do'];
  var PC = { 0: 1, 2: 2, 4: 3, 5: 4, 7: 5, 9: 6, 11: 7 }, PRESS = 0, BLOW = 1, EAR = 2;
  var RIGHT = 180, WRONG = 480, LOST = 300, TAIL = 450;   /* 毫秒：吹對多久算數、吹錯多久才算錯、長音斷多久算停、聲音播完後再等多久才收音 */
  var $ = function (id) { return document.getElementById(id); };
  var mode = Math.max(0, Math.min(2, ISLE3D.store.getItem(KEY) | 0)), stream = null, src = null, an = null, buf = null, blew = false, quiet = 0, asking = false;
  if (mode === BLOW) mode = PRESS;   /* 麥克風每次都要由孩子自己打開 */

  ISLE3D.nm = function (n) { return DO[n] || n; };
  ISLE3D.key = function (n) { return DO[n] + '<small>' + n + '</small>'; };
  ISLE3D.ear = function () { return mode === EAR; };
  ISLE3D.mic = function () { return !!stream; };
  ISLE3D.blew = function () { return blew; };
  ISLE3D.verb = function () { return mode === BLOW ? '吹 ' : '按住 '; };
  ISLE3D.heard = function (s) { var t = performance.now() + s * 1000 + TAIL; quiet = s < 0 ? performance.now() + TAIL : Math.max(quiet, t); };
  ISLE3D.session = function () { return stream || asking ? 'play-and-record' : 'playback'; };

  var css = document.createElement('style');
  css.textContent = '.btn small{font-size:.62em;line-height:1;opacity:.6;letter-spacing:0}#rkeys .btn{flex-direction:column;gap:5px;letter-spacing:0}#opts .btn[data-v]:has(small){flex-direction:column;letter-spacing:0}#rkeys .btn{font-size:19px}#opts .btn[data-v]:has(small){line-height:1.1;gap:3px;padding:0 6px}'
    + '#rslots b{font-size:18px;letter-spacing:0}#slots b{width:46px;font-size:20px;letter-spacing:0}'
    + '#mode{position:absolute;right:0;bottom:calc(100% + 10px);display:flex;padding:4px;z-index:2}#mode button{height:44px;padding:0 12px;border:0;background:none;color:var(--ink);font-size:16px;border-radius:2px;white-space:nowrap}#mode button[aria-pressed=true]{background:var(--ink);color:var(--paper)}#mode .blow{min-width:82px}#mode .blow.on{background:var(--gold)!important;color:var(--ink)!important}'
    + '#mode.free{position:fixed;right:auto;left:50%;bottom:auto;top:140px;transform:translateX(-50%)}'
    + '#mc{z-index:7;align-content:center}#mc .plate{width:min(340px,100%);padding:22px 20px}#mc svg{display:block;width:100%;height:auto}#mc p{margin:14px 0 16px;font-size:19px;line-height:1.6}#mc .row{display:flex;gap:10px}#mc .btn{flex:1;min-width:0;padding:0 8px}'
    + '@media(max-width:360px){#mode button{padding:0 8px;font-size:15px}#mode .blow{min-width:68px}#rkeys .btn{font-size:17px}#rq{font-size:15px}#mc p{font-size:17px}}'
    + '@media(max-height:480px){#mode button{height:36px}#mode.free{top:66px}#quiz #mode{right:calc(100% + 10px);bottom:0;flex-direction:column}#rkeys .btn{flex-direction:row;gap:6px}#opts .btn[data-v]:has(small){flex-direction:row;gap:6px}#mc .plate{width:min(560px,100%);display:grid;grid-template-columns:200px 1fr;column-gap:18px;align-items:center}#mc svg{grid-row:1/3}#mc p{margin:0 0 12px}}';
  document.head.appendChild(css);

  /* ----- 切換鈕：跟著目前開著的面板走 ----- */
  var box = document.createElement('div'); box.id = 'mode'; box.className = 'plate'; box.hidden = true; box.setAttribute('role', 'group'); box.setAttribute('aria-label', '怎麼回答');
  var B = ['按唱名', '用吹的', '用聽的'].map(function (t, k) { var b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = function () { pick(k); }; box.appendChild(b); return b; });
  B[BLOW].className = 'blow'; box.style.display = 'none'; document.body.appendChild(box);
  function place() {
    var g = window.game, S = g && g.S, h = null; if (S && S.playing) h = g.ring.on ? $('ring') : S.quiz ? (S.quiz.q && S.quiz.q.say ? $('quiz') : null) : g.care.on ? $('care') : g.cross && !g.sweep && $('help2').hidden ? document.body : null;
    if (h && box.parentNode !== h) h.appendChild(box); box.classList.toggle('free', h === document.body); box.style.display = h ? '' : 'none'; box.hidden = !h;
    B[EAR].hidden = h !== $('ring'); B[EAR].style.display = h === $('ring') ? '' : 'none';
    B.forEach(function (b, k) { b.setAttribute('aria-pressed', k === mode || k === PRESS && mode === EAR && h !== $('ring')); });
    return h;
  }
  function refresh() { var g = window.game; place(); if (!g) return; if (g.ring.on) g.ringUi(); if (g.care.on && !g.care.hold) g.careUi(g.care.rest > 0 ? '' : ISLE3D.breath(g.care.beats)); }
  ISLE3D.breath = function (n) { return '吸一口氣，' + (mode === BLOW ? '吹滿 ' : '按住 ') + n + ' 拍'; };
  function set(k) { mode = k; ISLE3D.store.setItem(KEY, k === BLOW ? PRESS : k); if (k !== BLOW) micOff(); refresh(); }
  function pick(k) { if (k !== BLOW) return set(k); if (stream) return set(BLOW); if (ISLE3D.store.getItem(SEEN) === '1') return micOn(); card.hidden = false; }

  /* ----- 第一次用吹的：說明卡，按下去才問麥克風 ----- */
  var card = document.createElement('div'); card.id = 'mc'; card.className = 'cover'; card.hidden = true; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', '用吹的怎麼玩');
  card.innerHTML = '<div class="plate"><svg viewBox="0 0 300 130" aria-hidden="true"><rect width="300" height="130" rx="8" fill="#cdd3ee"/><path d="M28 74c4-26 34-24 48-42 8-8 18-2 16 8l10 6c16 10 12 38-8 46-26 10-70 8-66-18z" fill="#e08a60" stroke="#4a3026" stroke-width="2"/><g fill="#4a3026"><circle cx="56" cy="72" r="4"/><circle cx="72" cy="66" r="4"/><circle cx="62" cy="86" r="4"/><circle cx="80" cy="80" r="4"/></g><g fill="none" stroke="#B8925A" stroke-width="4" stroke-linecap="round"><path d="M126 52q10 14 0 28M142 42q16 24 0 48M158 32q22 34 0 68"/></g><rect x="196" y="38" width="80" height="54" rx="4" fill="#B8925A" stroke="#4a3026" stroke-width="2"/><text x="236" y="75" text-anchor="middle" font-size="28" fill="#3b2f24">Mi</text></svg><p>對著手機，吹出答案。<br>聽到什麼音，按鈕就寫什麼。</p><div class="row"><button type="button" class="btn">先用按的</button><button type="button" class="btn main">打開麥克風</button></div></div>';
  document.body.appendChild(card);
  var C = card.querySelectorAll('button'); C[0].onclick = function () { card.hidden = true; }; C[1].onclick = function () { card.hidden = true; micOn(); };
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !card.hidden) { e.stopImmediatePropagation(); card.hidden = true; } }, true);

  /* ----- 麥克風 ----- */
  function say(t) { game.tip(t, 3600); }
  function micOn() {
    if (stream || asking) return; var md = navigator.mediaDevices; if (!window.isSecureContext || !md || !md.getUserMedia) return say('這裡不能收音，先用按的');
    asking = true; B[BLOW].textContent = '等一下'; game.wake();   /* 先切成「邊播邊收」，再開麥克風 */
    var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
    md.getUserMedia({ audio: { echoCancellation: ios, noiseSuppression: false, autoGainControl: false } }).then(function (s) {
      asking = false; if (document.hidden || !place()) { s.getTracks().forEach(function (t) { t.stop(); }); B[BLOW].textContent = '用吹的'; return game.wake(); }
      var ac = game.audio().ac; stream = s; src = ac.createMediaStreamSource(s); an = ac.createAnalyser(); an.fftSize = 2048; src.connect(an); buf = new Float32Array(an.fftSize);
      s.getTracks()[0].onended = function () { if (stream === s) set(PRESS); };
      B[BLOW].textContent = '吹吹看'; ISLE3D.store.setItem(SEEN, 1); game.wake(); reset(); set(BLOW);
    }).catch(function (e) { asking = false; micOff(); set(PRESS); game.wake(); say(e && e.name === 'NotAllowedError' ? '麥克風沒打開，先用按的' : '麥克風打不開，先用按的'); });
  }
  function micOff() { if (stream) { stream.getTracks().forEach(function (t) { t.onended = null; t.stop(); }); try { src.disconnect(); } catch (e) { } } var was = stream; stream = src = an = null; show(null); B[BLOW].textContent = '用吹的'; if (window.game) { if (held) { held = false; game.letGo(true); } if (was) game.wake(); } }
  addEventListener('pagehide', micOff); document.addEventListener('visibilitychange', function () { if (document.hidden && stream) set(PRESS); });
  var open = ISLE3D.open; ISLE3D.open = function (s) { if (!s.run && stream) set(PRESS); return open(s); };   /* 小火車、五線譜有自己的聲音 */

  /* 與 pitch-test.html 的 detectPitch 相同 */
  function detect(b, sr) {
    var n = b.length, lo = Math.max(2, Math.floor(sr / 2200)), hi = Math.min(n - 2, Math.floor(sr / 180)), f = new Float32Array(hi + 2), lag, i;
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
  function show(v) { if (v === shown) return; shown = v; B[BLOW].classList.toggle('on', !!v); if (stream) B[BLOW].textContent = v ? DO[v] : '吹吹看'; }
  function act(f) { blew = true; try { f(); } finally { blew = false; } armed = false; fired = cur; }
  function judge(v, ms) {
    var g = game, S = g.S, z = S.quiz;
    if (g.care.on) { if (!g.care.hold && armed && v === g.care.note && ms > 120) { g.press(); if (g.care.hold) { held = true; armed = false; } } return; }
    if (!armed || ms < RIGHT) return;
    if (g.ring.on) { if (g.ring.wait || !$('help4').hidden || v > 6) return; var want = g.OLD[g.ring.ph][g.ring.k]; if (v === want || ms > WRONG) act(function () { g.ringNote(v); }); return; }
    if (z) {
      if (z.lock || !z.q || !z.q.say || !$('help').hidden) return; var b = $('opts').querySelector('[data-v="' + v + '"]'); if (!b || b.disabled) return;   /* 選項裡沒有的音不算錯，只顯示聽到什麼 */
      if (v === z.q.ans[z.got.length] || ms > WRONG) act(function () { b.click(); }); return;
    }
    if (g.cross && !g.sweep && $('help2').hidden) { var c = g.cross, p = g.pads.find(function (q) { return q.r === c.row + 1 && q.n === v; }); if (p && c.seq.length && (v === c.seq[p.r] || ms > WRONG)) act(function () { g.stepOn(p); }); }
  }
  function listen(now) {
    if (now < quiet && !held) { reset(); show(null); return; }
    an.getFloatTimeDomainData(buf); var s = 0; for (var i = 0; i < buf.length; i++) s += buf[i] * buf[i]; var rms = Math.sqrt(s / buf.length);
    var r = rms < .012 ? null : detect(buf, an.context.sampleRate), v = 0;
    if (rms < peak * .45) { armed = true; fired = 0; peak = rms; hist = []; cur = 0; since = now; }   /* 收尾變小聲：從頭算起，餘音不會被當成第二下 */ peak = Math.max(rms, peak * .985);
    if (r && r.clarity >= .85) {
      hist.push(69 + 12 * Math.log2(r.freq / 440)); if (hist.length > 5) hist.shift(); if (hist.length < 3) return;
      var m = hist.slice().sort(function (a, b) { return a - b; })[hist.length >> 1]; v = PC[((Math.round(m) % 12) + 12) % 12] || 0; last = now;
    } else if (now - last > 70) { hist = []; armed = true; fired = 0; }
    else return;
    if (v !== cur) { if (v && cur && fired && v !== fired) armed = true; cur = v; since = now; }   /* 換了音就算新的一個；同一個音要斷開 */
    show(v || null);
    if (held) { if (v === game.care.note) ok = now; if (!game.care.hold) held = false; else if (now - ok > LOST) { held = false; game.letGo(); } return; }
    ok = now; if (v) judge(v, now - since);
  }
  var ok = 0, lastP = 0;
  (function loop(now) { requestAnimationFrame(loop); if (!window.game) return; if (now - lastP > 120) { lastP = now; if (place()) idle = now; else if (stream && now - idle > 60000) set(PRESS); }   /* 一分鐘沒有要吹，就把麥克風關掉 */ if (stream && mode === BLOW && !box.hidden) listen(now); else if (held) { held = false; game.letGo(); } })(0);
  ISLE3D.songTest = { armed: function () { return armed; }, quiet: function () { return quiet - performance.now(); } };
})();
