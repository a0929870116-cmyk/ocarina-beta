/* 指法對對碰（1/1）：指法圖配簡譜數字，同一個音就消除；三盤都清完就拿星星糖。
   不放點亮島嶼：那是星星罐開島的事，會搞混（1/1 使用者）。
   指法只用 fingering.js（OLM_FING），這裡不另外寫。一局三盤，答錯不扣分。看洞很花時間，太多記不完，所以（1/1 使用者）：
   簡單＝6 張，音到高音 1，時間條走的時候就可以配；困難＝8 張，音到高音 4，時間條走的時候只能記，配錯會有兩張牌換位置。
   兩種都一樣：上面的時間條走完 → 倒數 3、2、1 → 牌一起蓋起來（1/1 使用者）。
   開始畫面照所有遊戲的通則：一句說明、選項最多兩組、不寫長說明。美術：3D 島拍的圖在 assets/play/match/，框用 assets/ui/celt.css。
   別頁要打開它：match/index.html?embed=1&lv=1|2&hole=6|12|99
   → 直接開始、不發星星糖；結束時 postMessage({type:'olm-match',done:true})，中途離開 done:false。 */
(() => {
  const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), EMBED = Q.get('embed') === '1';
  const { tone, bell, drum, wake, hush } = Sound, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* 音：簡譜數字、唱名、有沒有高音點 */
  const NOTE = { 72: [1, 'Do'], 74: [2, 'Re'], 76: [3, 'Mi'], 77: [4, 'Fa'], 79: [5, 'Sol'], 81: [6, 'La'], 83: [7, 'Si'], 84: [1, 'Do', 1], 86: [2, 'Re', 1], 88: [3, 'Mi', 1], 89: [4, 'Fa', 1] };
  const A = [72, 74, 76, 77, 79], B = [72, 74, 76, 77, 79, 81, 83, 84], C = Object.keys(NOTE).map(Number), TOP = [81, 83, 84, 86, 88, 89];
  /* n 幾對；t 每盤 [優先出的音（佔三分之二）, 其他音]；time 時間條幾毫秒（之後再倒數 3 秒）；lock＝這段時間只能看、不能配；swap 配錯後換幾組位置；pal 有沒有朋友幫忙 */
  const LV = {
    1: { n: 3, t: [[[], A], [[81, 83, 84], A], [[], B]], time: 12000, swap: 0, pal: 1 },
    2: { n: 4, t: [[TOP, B], [TOP, B], [TOP, B]], time: 8000, lock: 1, swap: 1, pal: 0 } };
  const hz = m => 440 * 2 ** ((m - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a), wait = ms => new Promise(r => setTimeout(r, ms));
  const mix = a => { a = a.slice(); for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const set = { get: k => OLMSave.raw.get('olm_set_match_' + k), put: (k, v) => OLMSave.raw.set('olm_set_match_' + k, String(v)) };
  const num = m => '<span class="num' + (NOTE[m][2] ? ' hi' : '') + '">' + NOTE[m][0] + '</span>', name = m => (NOTE[m][2] ? '高音 ' : '') + NOTE[m][0];
  const BACK = { f: '<img src="../train/img/elf.webp" alt="">', n: '<svg viewBox="0 0 32 32"><path d="M12 6.500c0-1 .6-1.700 1.600-1.900l11-2.300c1.300-.3 2.400.6 2.400 1.900V21a4.600 4 0 1 1-3.600-3.900V9.700l-7.800 1.600V24.500A4.600 4 0 1 1 12 20.600z"/></svg>' };
  const PAL = ['match/bee', 'echo/sing'].map(x => '../assets/play/' + x + '.webp');
  let hole = 6, lv = 1, lock = false, run = 0, round = 0, cards = [], sel = null, busy = false, combo = 0, miss = 0, lucky = 0, used = {}, shut = false;   /* shut＝牌蓋過了 */

  /* 牌上的指法圖只留圖、不留字（1/1 使用者）；字拿掉後把框裁緊，圖才會大 */
  const CROP = { 6: '3 2 104 106', 99: '0 2 170 152' };
  /* 12 孔的外形（1/1 使用者：參考網路的形狀，再流暢一點）：斜斜一筆畫完，自己畫的，只有這裡用。
     H 的順序＝左手食中無小、右手食中無小、左右小孔、左右拇指，和 fingering.js 畫圈的順序一樣；按不按一律讀 fingering.js 的結果 */
  const O12 = 'M9 75C15 58 52 38 92 23C116 14 138 8 154 5C163 3.5 166 9 161 16C149 34 138 48 125 64C111 81 102 96 97 113C95 120 94 126 92 132C90 138 85 140 78 139C71 138 67 135 68 128C70 116 73 106 66 98C58 89 41 88 24 85.500C12 83.500 7 81 9 75Z',
    H12 = [[28, 71, 7.5], [46, 62, 7.5], [63, 51, 7.5], [80, 39.5, 7], [93, 76, 7.5], [105, 60, 7.5], [120, 44, 7.2], [136, 27, 6.8], [54, 77, 4], [93, 52, 4], [38, 118, 9], [126, 118, 9]];
  const draw12 = m => { const on = [...OLM_FING.svg(12, m).matchAll(/<circle[^>]*fill="(#[0-9A-Fa-f]+)"/g)].map(x => x[1]); return '<svg viewBox="3 0 164 143" aria-hidden="true"><path d="' + O12 + '" fill="#E3AE4C" stroke="#3A2A1A" stroke-width="2.8" stroke-linejoin="round"/>' + H12.map(([x, y, q], i) => '<circle cx="' + x + '" cy="' + y + '" r="' + q + '" fill="' + on[i] + '" stroke="#3A2A1A" stroke-width="2.2"/>').join('') + '</svg>'; };
  const face = (k, m) => k !== 'f' ? num(m) : hole === 12 ? draw12(m) : OLM_FING.svg(hole, m).replace(/<text[^>]*>[^<]*<\/text>/g, '').replace(/viewBox="[^"]*"/, 'viewBox="' + CROP[hole] + '"');
  const say = (t, hop) => { $('say').textContent = t; if (hop) { const e = $('talk'); e.classList.remove('hop'); void e.offsetWidth; e.classList.add('hop'); } };
  const GRID = { 6: [2, 3], 8: [2, 4] };
  const wide = () => { const r = $('mid').getBoundingClientRect(), w = r.width > r.height * 1.1, g = GRID[cards.length], b = $('board'); b.classList.toggle('w', w); b.style.setProperty('--c', g[w ? 1 : 0]); b.style.setProperty('--r', g[w ? 0 : 1]); };
  addEventListener('resize', () => cards.length && wide());

  /* ---------- 特效 ---------- */
  const mid = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  function put(html, cls, x, y, frames, ms, ease) {
    const e = document.createElement('div'); e.className = cls || ''; e.innerHTML = html; $('fx').append(e);
    const at = f => Object.assign({}, f, { transform: 'translate(' + (x + (f.x || 0)) + 'px,' + (y + (f.y || 0)) + 'px) translate(-50%,-50%) rotate(' + (f.r || 0) + 'deg) scale(' + (f.s ?? 1) + ')' });
    e.animate(frames.map(f => { const o = at(f); delete o.x; delete o.y; delete o.r; delete o.s; return o; }), { duration: ms, easing: ease || 'ease-out', fill: 'both' }); setTimeout(() => e.remove(), ms);
  }
  const STAR = c => '<svg width="26" height="26" viewBox="0 0 32 32"><path d="M16 2L20 12L30 13L22 19.500L25 30L16 24L7 30L10 19.500L2 13L12 12Z" fill="' + c + '" stroke="#3A2A1A" stroke-width="1.5"/></svg>';
  function burst(x, y, n) { if (calm) return; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + rnd(-.2, .2), d = rnd(70, 190); put(STAR(['#ffd35c', '#fff1b8', '#ff9f6b', '#9be0d0'][i % 4]), '', x, y, [{ s: .3, opacity: 1 }, { x: Math.cos(a) * d, y: Math.sin(a) * d, s: rnd(.7, 1.3), r: rnd(-200, 200), opacity: 1, offset: .55 }, { x: Math.cos(a) * d * 1.15, y: Math.sin(a) * d + 70, s: .2, r: 300, opacity: 0 }], rnd(650, 1000)); } }
  function shake(c) { c.el.animate([0, -9, 8, -5, 0].map(x => ({ transform: 'translateX(' + x + 'px)' })), 320); }

  /* ---------- 一盤 ---------- */
  function deal() {
    const { n, pal } = LV[lv], [must, pool] = LV[lv].t[round], fresh = L => mix(L).sort((x, y) => (used[x] | 0) - (used[y] | 0));   /* 這局還沒出過的音先出 */
    const a = fresh(must).slice(0, Math.ceil(n * 2 / 3)); fresh(pool).forEach(m => { if (a.length < n && !a.includes(m)) a.push(m); }); a.forEach(m => used[m] = (used[m] | 0) + 1);
    cards = mix(a.flatMap(m => [{ k: 'f', m }, { k: 'n', m }])); lucky = pal ? a[Math.random() * n | 0] : 0; sel = null; busy = false; miss = 0;
    const b = $('board'); b.className = ''; b.innerHTML = '';
    cards.forEach((c, q) => {
      const e = c.el = document.createElement('button'); e.className = 'card ' + c.k; e.type = 'button'; e.dataset.m = c.m; e.dataset.k = c.k;
      e.innerHTML = '<span class="in"><span class="face f">' + face(c.k, c.m) + '</span>' + '<span class="face b">' + BACK[c.k] + '</span>' + '</span>';
      label(c); e.onclick = () => tap(c); b.append(e); if (!calm) e.animate([{ opacity: 0, transform: 'translateY(-46px) rotate(' + rnd(-9, 9) + 'deg)' }, { opacity: 1, transform: 'none' }], { duration: 340, delay: q * 38, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' });
    });
    wide(); steps(); say(lock ? '先記住牌的位置' : '快找！時間到會蓋牌');
    clock(run, round);
  }
  /* 時間條走完 → 3、2、1 → 一起蓋牌。這盤提早清完就收掉 */
  async function clock(id, at) {
    const ok = () => id === run && at === round && cards.some(c => !c.gone), T = LV[lv].time, bar = $('bar'), go = bar.firstElementChild; shut = false; if (lock) busy = true;
    bar.className = ''; go.getAnimations().forEach(x => x.cancel()); go.animate([{ transform: 'none' }, { transform: 'translateX(-100%)' }], { duration: T, fill: 'forwards' });
    for (let t = 0; t < T; t += 100) { await wait(100); if (!ok()) { if (id === run && at === round) bar.className = 'off'; return; } }
    bar.className = 'end';
    for (const n of [3, 2, 1]) { const q = $('mid').getBoundingClientRect(); say(n + '…'); tone(hz(72), 0, .16, .16); put('<b>' + n + '</b>', 'pop count', q.left + q.width / 2, q.top + q.height / 2, [{ s: 1.5, opacity: 0 }, { s: 1, opacity: 1, offset: .2 }, { s: .95, opacity: 1, offset: .75 }, { s: .7, opacity: 0 }], 950); await wait(1000); if (!ok()) { if (id === run && at === round) bar.className = 'off'; return; } }
    while (!lock && busy) { await wait(60); if (!ok()) return; }   /* 剛好在配對：等動作做完再蓋 */
    bar.className = 'off'; shut = true; tone(hz(84), 0, .4, .16);
    for (const c of cards) { if (c.gone) continue; c.home = true; if (c !== sel) flip(c, true); await wait(35); if (!ok()) return; }
    if (lock) { await wait(300); if (!ok()) return; busy = false; } if (!sel) say('翻一張指法，再翻一張數字');
  }
  /* 困難：配錯了，兩張牌換位置（走音怪搗蛋） */
  async function swap(id) {
    const L = mix(cards.filter(c => !c.gone)), n = Math.min(LV[lv].swap, L.length >> 1); if (!n || L.length < 4) return; say('走音怪把牌換位置了！');
    const mv = []; for (let i = 0; i < n; i++) mv.push([L[2 * i], L[2 * i + 1]]);
    mv.forEach(([a, b], i) => { const p = mid(a.el), q = mid(b.el), go = (e, x, y) => e.animate([{ transform: 'none', zIndex: 4 }, { transform: 'translate(' + x / 2 + 'px,' + (y / 2 - 26) + 'px) scale(1.08)', zIndex: 4, offset: .5 }, { transform: 'translate(' + x + 'px,' + y + 'px)', zIndex: 4 }], { duration: 620, easing: 'ease-in-out' }); go(a.el, q[0] - p[0], q[1] - p[1]); go(b.el, p[0] - q[0], p[1] - q[1]); bell(330, i * .1, .07); bell(247, .2 + i * .1, .07); });
    await wait(600); if (id !== run) return; mv.forEach(([a, b]) => { const t = document.createElement('i'); a.el.replaceWith(t); b.el.replaceWith(a.el); t.replaceWith(b.el); });
  }
  /* 牌面：給報讀軟體的名字；蓋著的時候不能說出答案 */
  function label(c) { c.el.setAttribute('aria-label', (c.k === 'f' ? '指法' : '數字') + (c.down ? '牌，蓋著' : c.k === 'f' ? '圖' : name(c.m))); }
  function flip(c, down) { c.down = down; c.el.classList.toggle('down', down); label(c); }
  function steps() { $('step').textContent = Math.min(round + 1, 3) + '/3'; $('step').setAttribute('aria-label', '第 ' + Math.min(round + 1, 3) + ' 盤，共 3 盤'); }
  function pick(c) { if (sel) { sel.el.classList.remove('sel'); if (sel.home && !sel.gone && sel !== c) flip(sel, true); } cards.forEach(x => x.el.classList.remove('off')); sel = c; if (!c) return; c.el.classList.add('sel');
    if (shut) cards.forEach(x => x !== c && x.k === c.k && x.el.classList.add('off')); }

  function tap(c) {
    wake(); if (busy || c.gone) return; const id = run;
    if (c === sel) { tone(hz(c.m), 0, .5); if (!shut) pick(null); return; }
    if (sel && sel.k === c.k) { if (shut) { shake(c); say(c.k === 'f' ? '這次翻數字牌' : '這次翻指法牌'); return; } }
    if (c.down) flip(c, false);
    tone(hz(c.m), 0, .5);
    if (!sel || sel.k === c.k) { pick(c); say(c.k === 'f' ? '這個指法，是哪個數字？' : name(c.m) + ' 的指法是哪一張？'); return; }
    const a = sel; if (a.m === c.m) { a.gone = true; pick(null); match(a, c, id); } else wrong(a, c, id);
  }
  async function wrong(a, c, id) {
    combo = 0; miss++; busy = true; const hid = a.home || c.home; c.el.classList.add('sel'); drum(.42, false, .2); await wait(hid ? 700 : 380); if (id !== run) return;
    shake(a); shake(c); say(hid ? '不一樣，記住它們' : '不是這一對'); await wait(hid ? 550 : 330); if (id !== run) return;
    c.el.classList.remove('sel'); pick(null); if (c.home) flip(c, true); if (hid) await wait(300); if (id !== run) return;
    if (LV[lv].swap) { await swap(id); if (id !== run) return; } busy = false;
  }
  function vanish(a, c, n) {   /* 兩張撞在一起，炸成星星 */
    a.gone = c.gone = true; const p = mid(a.el), q = mid(c.el), x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2;
    [[a, p], [c, q]].forEach(([e, o]) => { e.el.disabled = true; e.el.style.zIndex = 3; e.el.animate([{ transform: 'none' }, { transform: 'scale(1.12)', offset: .3 }, { transform: 'translate(' + (x - o[0]) + 'px,' + (y - o[1]) + 'px) scale(.9)', opacity: 1, offset: .85 }, { transform: 'translate(' + (x - o[0]) + 'px,' + (y - o[1]) + 'px) scale(.2)', opacity: 0 }], { duration: calm ? 1 : 380, easing: 'ease-in', fill: 'forwards' }); setTimeout(() => e.el.classList.add('gone'), 380); });
    setTimeout(() => { burst(x, y, n); put('<b class="' + (NOTE[a.m][2] ? 'hi' : '') + '">' + NOTE[a.m][0] + '</b><span>' + NOTE[a.m][1] + '</span>', 'pop', x, y, [{ s: .3, opacity: 0 }, { s: 1.15, opacity: 1, offset: .25 }, { s: 1, opacity: 1, offset: .7 }, { s: 1, y: -50, opacity: 0 }], 950); tone(hz(a.m), 0, .6, .24); bell(hz(a.m) * 2, 0, .07); }, calm ? 0 : 340);
  }
  async function match(a, c, id) {
    miss = 0; combo++; busy = true; vanish(a, c, 12 + Math.min(combo, 5) * 4); say(combo > 1 ? '連續配對 ' + combo + ' 次！' : '配對成功！是' + (NOTE[a.m][2] ? '' : ' ') + name(a.m), true);
    if (combo > 1) for (let i = 0; i < Math.min(combo, 5); i++) bell([1047, 1319, 1568, 2093, 2637][i], .5 + i * .07, .05);
    await wait(460); if (id !== run) return;
    /* 驚喜：有一對牌後面躲著朋友，跳出來把蓋住的牌全部掀開，再看一眼 */
    const left = cards.filter(x => !x.gone);
    if (a.m === lucky && left.length) { lucky = 0; await wait(300); if (id !== run) return; const [x, y] = mid(a.el), hid = left.filter(x => x.down);
      say(hid.length ? '朋友來了，再看一眼！' : '朋友來幫你加油！'); put('<img class="pal" src="' + PAL[Math.random() * PAL.length | 0] + '" alt="">', '', x, y, [{ s: 0, r: -20 }, { s: 1.15, y: -24, offset: .2 }, { s: 1, offset: .3 }, { s: 1.05, y: -30, r: 8, offset: .5 }, { s: 1, offset: .65 }, { s: 1.05, y: -20, r: -8, offset: .8 }, { s: .3, y: -160, opacity: 0 }], 1900, 'ease-in-out'); [5, 6, 8].forEach((n, i) => tone(n, i * .11, .14, .13));
      hid.forEach(x => flip(x, false)); await wait(hid.length ? 2600 : 900); if (id !== run) return; hid.forEach(x => flip(x, true)); }
    busy = false; if (cards.every(x => x.gone)) clear(id);
  }
  async function clear(id) {
    busy = true; say(round < 2 ? '清空了，換下一盤！' : '全部配完了！', true); [[1, 0], [3, .14], [5, .28], [8, .42]].forEach(([n, t]) => { tone(n, t, n === 8 ? .9 : .2, .2); bell(n, t, .08); });
    const r = $('board').getBoundingClientRect(); for (let i = 0; i < 3; i++) setTimeout(() => id === run && burst(r.left + r.width * rnd(.25, .75), r.top + r.height * rnd(.25, .6), 16), 100 + i * 260);
    round++; const last = round === LV[lv].t.length; steps();
    await wait(1500); if (id !== run) return; last ? finish() : deal();
  }
  function finish() {
    if (EMBED) { parent.postMessage({ type: 'olm-match', done: true }, '*'); return; }
    const r = window.OLMPlay ? OLMPlay.give('match') : null, t = r ? OLMPlay.text(r) : '';
    $('won').innerHTML = r && r.got ? OLMPlay.ICON.repeat(r.got) : ''; $('won').hidden = !$('won').innerHTML; $('candy').textContent = t; $('candy').hidden = !t; $('end').hidden = false; $('endA').focus({ preventScroll: true }); if (r && r.got) [[8, 0], [10, .16], [12, .32]].forEach(([n, d]) => bell(hz(72 + n), d, .1));
  }

  /* ---------- 進出 ---------- */
  function start() {
    run++; lock = !!LV[lv].lock; shut = false;  round = 0; combo = 0; used = {}; $('start').hidden = $('end').hidden = true; $('game').hidden = false; deal();
  }
  function home() { run++; hush(); $('fx').innerHTML = ''; if (EMBED) { parent.postMessage({ type: 'olm-match', done: false }, '*'); return; } $('game').hidden = $('end').hidden = true; $('start').hidden = false; }
  let then = null;
  function help(next) {
    const card = (k, m) => '<span class="mini card ' + k + '"><span class="face f">' + face(k, m) + '</span></span>';
    $('d1').innerHTML = card('f', 76) + '<svg class="ic" width="34" height="24" viewBox="0 0 34 24" style="color:var(--soft)"><path d="M3 12h27M22 4l8 8-8 8"/></svg>' + card('n', 76); $('d2').innerHTML = card('f', 76) + card('n', 76);
    then = next; $('help').hidden = false; $('ok').focus({ preventScroll: true });
  }
  const chips = () => [['hole', hole], ['lv', lv]].forEach(([g, v]) => $(g).querySelectorAll('.chip').forEach(c => { const on = +c.dataset.v === v; c.classList.toggle('on', on); c.setAttribute('aria-pressed', on); }));
  $('ok').onclick = () => { $('help').hidden = true; set.put('seen', 1); const f = then; then = null; if (f) f(); };
  $('q').onclick = () => help(null); $('homeB').onclick = home; $('endA').onclick = () => { wake(); start(); };
  $('hole').onclick = e => { const c = e.target.closest('.chip'); if (c) { hole = +c.dataset.v; set.put('hole', hole); chips(); } };
  $('lv').onclick = e => { const c = e.target.closest('.chip'); if (c) { lv = +c.dataset.v; set.put('hard', lv); chips(); } };
  $('go').onclick = () => { wake(); set.get('seen') === '1' ? start() : help(start); };

  /* 陶笛：這裡選過的 → 練習頁選過的 → 遊樂場選過複管 → 6 孔 */
  hole = +(Q.get('hole') || set.get('hole') || OLM_OCA.hole || (OLMSave.raw.get('olm_set_play_oca') === 'tube' ? 99 : 6)); if (![6, 12, 99].includes(hole)) hole = 6;
  lv = +(Q.get('lv') || set.get('hard')) || 1; if (!LV[lv]) lv = 1; chips();
  if (EMBED) { $('start').hidden = true; set.get('seen') === '1' ? start() : help(start); }
  window.olmMatch = { face, get cards() { return cards; }, get busy() { return busy; }, get shut() { return shut; }, get round() { return round; } };   /* 自動測試用 */
})();
