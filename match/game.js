/* 指法對對碰（1/1）：指法圖配簡譜數字，同一個音就消除；牌後面藏著一座還沒亮的島，清完就亮。
   指法只用 fingering.js（OLM_FING），這裡不另外寫。一局三盤，一次只有 6 張（3 對），挑戰 9 張（4 對＋1 張沒有伴的數字）：看洞很花時間，太多記不完（1/1 使用者）。答錯不扣分。
   四種難度都可以直接選。攤開找：牌會一張一張自己蓋起來（越難越快）；翻牌記：先看一眼再蓋。困難以上，配錯會有兩張牌換位置。
   別頁要打開它：match/index.html?embed=1&lv=1～4&mode=open|flip&hole=6|12|99&isle=1～12
   → 直接開始、不發星星糖；結束時 postMessage({type:'olm-match',done:true})，中途離開 done:false。 */
(() => {
  const $ = id => document.getElementById(id), Q = new URLSearchParams(location.search), EMBED = Q.get('embed') === '1';
  const { tone, bell, drum, wake, hush } = Sound, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  /* 音：簡譜數字、唱名、有沒有高音點 */
  const NOTE = { 72: [1, 'Do'], 74: [2, 'Re'], 76: [3, 'Mi'], 77: [4, 'Fa'], 79: [5, 'Sol'], 81: [6, 'La'], 83: [7, 'Si'], 84: [1, 'Do', 1], 86: [2, 'Re', 1], 88: [3, 'Mi', 1], 89: [4, 'Fa', 1] };
  const A = [72, 74, 76, 77, 79], B = [72, 74, 76, 77, 79, 81, 83, 84], C = Object.keys(NOTE).map(Number), TOP = [81, 83, 84, 86, 88, 89];
  /* 難度：n 幾對；odd 多一張沒有伴的數字牌；t 每盤 [優先出的音（佔三分之二）, 其他音]；cover 攤開找時幾毫秒蓋一張；look 翻牌記時每張先看幾毫秒；swap 配錯後換幾組位置；tip 連錯幾次給提示；pal 有沒有朋友幫忙 */
  const LV = {
    1: { n: 3, odd: 0, t: [[[], A], [[], A], [[], A]], cover: 10000, look: 1100, swap: 0, tip: 3, pal: 1 },
    2: { n: 3, odd: 0, t: [[[], A], [[81, 83, 84], A], [[], B]], cover: 7000, look: 850, swap: 0, tip: 0, pal: 1 },
    3: { n: 3, odd: 0, t: [[TOP, B], [TOP, B], [TOP, B]], cover: 4500, look: 650, swap: 1, tip: 0, pal: 1 },
    4: { n: 4, odd: 1, t: [[TOP, B], [TOP, B], [TOP, B]], cover: 3500, look: 600, swap: 1, tip: 0, pal: 0 } };
  const hz = m => 440 * 2 ** ((m - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a), wait = ms => new Promise(r => setTimeout(r, ms));
  const mix = a => { a = a.slice(); for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const set = { get: k => OLMSave.raw.get('olm_set_match_' + k), put: (k, v) => OLMSave.raw.set('olm_set_match_' + k, String(v)) };
  const num = m => '<span class="num' + (NOTE[m][2] ? ' hi' : '') + '">' + NOTE[m][0] + '</span>', name = m => (NOTE[m][2] ? '高音 ' : '') + NOTE[m][0];
  const BACK = { f: '<svg class="ic" viewBox="0 7 32 18">' + OLM_OCA.ICON + '</svg>', n: '<svg class="ic" viewBox="0 0 24 24"><path d="M9 18V5l10-2v13"/><ellipse cx="6.4" cy="18" rx="2.7" ry="2.1"/><ellipse cx="16.4" cy="16" rx="2.7" ry="2.1"/></svg>' };
  const PAL = ['ph', 'p2', 'p4'].map(x => '../train/img/' + x + '.webp'), pic = (n, k) => '../assets/scene/i' + n + k + '.webp';
  let hole = 6, lv = 2, mode = 'open', run = 0, round = 0, isles = [], cards = [], sel = null, busy = false, combo = 0, miss = 0, lucky = 0, used = {};

  const face = (k, m) => k === 'f' ? OLM_FING.svg(hole, m) : num(m);
  const say = t => { $('say').textContent = t; };
  const GRID = { 6: [2, 3], 9: [3, 3] };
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
    const { n, odd, pal } = LV[lv], [must, pool] = LV[lv].t[round], fresh = L => mix(L).sort((x, y) => (used[x] | 0) - (used[y] | 0));   /* 這局還沒出過的音先出 */
    const a = fresh(must).slice(0, Math.ceil(n * 2 / 3)); fresh(pool).forEach(m => { if (a.length < n + odd && !a.includes(m)) a.push(m); }); a.forEach(m => used[m] = (used[m] | 0) + 1);
    const lone = odd ? a.pop() : 0; cards = mix(a.flatMap(m => [{ k: 'f', m }, { k: 'n', m }]).concat(lone ? [{ k: 'n', m: lone, lone: true }] : [])); lucky = pal ? a[Math.random() * n | 0] : 0; sel = null; busy = false; miss = 0;
    const b = $('board'), i = isles[round]; b.className = ''; b.innerHTML = '<div class="pic" id="picA"></div><div class="pic" id="picB"></div>';
    $('picA').style.backgroundImage = 'url(' + pic(i, 'a') + ')'; $('picB').style.backgroundImage = 'url(' + pic(i, 'b') + ')';
    cards.forEach((c, q) => {
      const e = c.el = document.createElement('button'); e.className = 'card ' + c.k; e.type = 'button'; e.dataset.m = c.m; e.dataset.k = c.k;
      e.innerHTML = '<span class="in"><span class="face f">' + face(c.k, c.m) + '</span>' + '<span class="face b">' + BACK[c.k] + '</span>' + '</span>';
      label(c); e.onclick = () => tap(c); b.append(e); if (!calm) e.animate([{ opacity: 0, transform: 'translateY(-46px) rotate(' + rnd(-9, 9) + 'deg)' }, { opacity: 1, transform: 'none' }], { duration: 340, delay: q * 38, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'backwards' });
    });
    wide(); hudIsles(); say(LV[lv].odd ? '小心，有一張數字沒有伴' : mode === 'flip' ? '先記住牌的位置' : '快找！牌會慢慢蓋起來');
    mode === 'flip' ? peek(run) : cover(run, round);
  }
  async function peek(id) { busy = true; await wait(700 + cards.length * LV[lv].look); for (const c of cards) { if (id !== run) return; c.home = true; flip(c, true); await wait(40); } await wait(300); if (id !== run) return; busy = false; say('翻一張指法，再翻一張數字'); }
  /* 攤開找：每隔一下就有一張自己蓋起來，記不記得剛剛看過？ */
  async function cover(id, at) {
    const ok = () => id === run && at === round && !$('board').classList.contains('lit'); await wait(2500 + LV[lv].cover);
    while (ok()) { const L = cards.filter(c => !c.gone && !c.home && c !== sel); if (!L.length && !sel) return; if (L.length && !busy && $('help').hidden) { const c = L[Math.random() * L.length | 0]; c.home = true; flip(c, true); drum(0, true, .07); } await wait(LV[lv].cover); }
  }
  /* 困難以上：配錯了，兩張牌換位置（走音怪搗蛋） */
  async function swap(id) {
    const L = mix(cards.filter(c => !c.gone)), n = Math.min(LV[lv].swap, L.length >> 1); if (!n || L.length < 4) return; say('走音怪把牌換位置了！');
    const mv = []; for (let i = 0; i < n; i++) mv.push([L[2 * i], L[2 * i + 1]]);
    mv.forEach(([a, b], i) => { const p = mid(a.el), q = mid(b.el), go = (e, x, y) => e.animate([{ transform: 'none', zIndex: 4 }, { transform: 'translate(' + x / 2 + 'px,' + (y / 2 - 26) + 'px) scale(1.08)', zIndex: 4, offset: .5 }, { transform: 'translate(' + x + 'px,' + y + 'px)', zIndex: 4 }], { duration: 620, easing: 'ease-in-out' }); go(a.el, q[0] - p[0], q[1] - p[1]); go(b.el, p[0] - q[0], p[1] - q[1]); bell(330, i * .1, .07); bell(247, .2 + i * .1, .07); });
    await wait(600); if (id !== run) return; mv.forEach(([a, b]) => { const t = document.createElement('i'); a.el.replaceWith(t); b.el.replaceWith(a.el); t.replaceWith(b.el); });
  }
  /* 牌面：給報讀軟體的名字；蓋著的時候不能說出答案 */
  function label(c) { c.el.setAttribute('aria-label', (c.k === 'f' ? '指法' : '數字') + (c.down ? '牌，蓋著' : c.k === 'f' ? '圖' : name(c.m))); }
  function flip(c, down) { c.down = down; c.el.classList.toggle('down', down); label(c); }
  function hudIsles() { $('isles').innerHTML = isles.map((i, k) => '<i class="' + (k === round ? 'now' : '') + '" style="background-image:url(' + pic(i, k < round ? 'b' : 'a') + ')"></i>').join(''); $('isles').setAttribute('aria-label', '點亮 ' + round + ' 座島，共 3 座'); }
  function pick(c) { if (sel) { sel.el.classList.remove('sel'); if (sel.home && !sel.gone && sel !== c) flip(sel, true); } cards.forEach(x => x.el.classList.remove('tip', 'off')); sel = c; if (!c) return; c.el.classList.add('sel');
    if (mode === 'flip') cards.forEach(x => x !== c && x.k === c.k && x.el.classList.add('off'));
    if (LV[lv].tip && miss >= LV[lv].tip && mode === 'open') { const t = cards.find(x => !x.gone && x.k !== c.k && x.m === c.m); if (t) t.el.classList.add('tip'); } }   /* 簡單才有：連錯三次就提示 */

  function tap(c) {
    wake(); if (busy || c.gone) return; const id = run;
    if (c === sel) { tone(hz(c.m), 0, .5); if (mode === 'open') pick(null); return; }
    if (sel && sel.k === c.k) { if (mode === 'flip') { shake(c); say(c.k === 'f' ? '這次翻數字牌' : '這次翻指法牌'); return; } }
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
    miss = 0; combo++; busy = true; vanish(a, c, 12 + Math.min(combo, 5) * 4); say(combo > 1 ? '連續配對 ' + combo + ' 次！' : '配對成功！是' + (NOTE[a.m][2] ? '' : ' ') + name(a.m));
    if (combo > 1) for (let i = 0; i < Math.min(combo, 5); i++) bell([1047, 1319, 1568, 2093, 2637][i], .5 + i * .07, .05);
    await wait(460); if (id !== run) return;
    /* 驚喜：有一對牌後面躲著朋友，跳出來把蓋住的牌全部掀開，再看一眼 */
    const left = cards.filter(x => !x.gone);
    if (a.m === lucky && left.length) { lucky = 0; await wait(300); if (id !== run) return; const [x, y] = mid(a.el), shut = left.filter(x => x.down);
      say(shut.length ? '朋友來了，再看一眼！' : '朋友來幫你加油！'); put('<img class="pal" src="' + PAL[Math.random() * 3 | 0] + '" alt="">', '', x, y, [{ s: 0, r: -20 }, { s: 1.15, y: -24, offset: .2 }, { s: 1, offset: .3 }, { s: 1.05, y: -30, r: 8, offset: .5 }, { s: 1, offset: .65 }, { s: 1.05, y: -20, r: -8, offset: .8 }, { s: .3, y: -160, opacity: 0 }], 1900, 'ease-in-out'); [5, 6, 8].forEach((n, i) => tone(n, i * .11, .14, .13));
      shut.forEach(x => flip(x, false)); await wait(shut.length ? 2600 : 900); if (id !== run) return; if (mode === 'flip') shut.forEach(x => flip(x, true)); else shut.forEach(x => { x.home = false; }); }
    busy = false; if (cards.every(x => x.gone || x.lone)) clear(id);
  }
  async function clear(id) {
    busy = true; const o = cards.find(x => !x.gone); if (o) { flip(o, false); say('沒有伴的是 ' + name(o.m)); await wait(1100); if (id !== run) return; o.gone = true; o.el.animate([{ opacity: 1 }, { opacity: 0, transform: 'scale(.6)' }], { duration: 300, fill: 'forwards' }); }
    $('board').classList.add('lit'); say('小島亮了！'); [[1, 0], [3, .14], [5, .28], [8, .42]].forEach(([n, t]) => { tone(n, t, n === 8 ? .9 : .2, .2); bell(n, t, .08); });
    const r = $('board').getBoundingClientRect(); for (let i = 0; i < 3; i++) setTimeout(() => id === run && burst(r.left + r.width * rnd(.25, .75), r.top + r.height * rnd(.25, .6), 16), 250 + i * 330);
    round++; const last = round === LV[lv].t.length; round < 3 ? hudIsles() : ($('isles').innerHTML = isles.map(i => '<i style="background-image:url(' + pic(i, 'b') + ')"></i>').join(''));
    await wait(2700); if (id !== run) return; last ? finish() : deal();
  }
  function finish() {
    if (EMBED) { parent.postMessage({ type: 'olm-match', done: true }, '*'); return; }
    $('won').innerHTML = isles.map(i => '<img src="' + pic(i, 'b') + '" alt="">').join(''); const r = window.OLMPlay ? OLMPlay.give('match') : null, t = r ? OLMPlay.text(r) : '';
    $('candy').innerHTML = (r && r.got ? OLMPlay.ICON : '') + '<span></span>'; $('candy').lastChild.textContent = t; $('candy').hidden = !t; $('end').hidden = false; $('endA').focus({ preventScroll: true });
  }

  /* ---------- 進出 ---------- */
  function start() {
    run++; round = 0; combo = 0; used = {}; const open = Math.max(3, Math.min(12, OLMSave.read(OLMSave.K.TEST).open | 0)), one = +Q.get('isle');   /* 只用開過的島，不先破梗 */
    isles = mix(Array.from({ length: open }, (_, i) => i + 1)).slice(0, 3); if (one >= 1 && one <= 12) isles = [one, one, one];
    isles.forEach(i => { new Image().src = pic(i, 'b'); }); $('start').hidden = $('end').hidden = true; $('game').hidden = false; deal();
  }
  function home() { run++; hush(); $('fx').innerHTML = ''; if (EMBED) { parent.postMessage({ type: 'olm-match', done: false }, '*'); return; } $('game').hidden = $('end').hidden = true; $('start').hidden = false; }
  let then = null;
  function help(next) {
    const card = (k, m) => '<span class="mini card ' + k + '"><span class="face f">' + face(k, m) + '</span></span>';
    $('d1').innerHTML = card('f', 76) + '<svg class="ic" width="34" height="24" viewBox="0 0 34 24" style="color:var(--soft)"><path d="M3 12h27M22 4l8 8-8 8"/></svg>' + card('n', 76); $('d2').innerHTML = card('f', 76) + card('n', 76);
    then = next; $('help').hidden = false; $('ok').focus({ preventScroll: true });
  }
  $('ok').onclick = () => { $('help').hidden = true; set.put('seen', 1); const f = then; then = null; if (f) f(); };
  $('guide').onclick = () => help(null); $('homeB').onclick = home; $('endH').onclick = home; $('endA').onclick = () => { wake(); start(); };
  $('hole').onchange = e => { hole = +e.target.value; set.put('hole', hole); }; $('lv').onchange = e => { lv = +e.target.value; set.put('lv', lv); };
  document.querySelectorAll('[data-m]').forEach(b => { if (b.closest('.menu')) b.onclick = () => { wake(); mode = b.dataset.m; set.get('seen') === '1' ? start() : help(start); }; });

  hole = +(Q.get('hole') || set.get('hole') || OLM_OCA.hole) || 6; if (![6, 12, 99].includes(hole)) hole = 6;
  lv = +(Q.get('lv') || set.get('lv')) || 2; if (!LV[lv]) lv = 2; $('hole').value = hole; $('lv').value = lv;
  if (EMBED) { mode = Q.get('mode') === 'flip' ? 'flip' : 'open'; $('start').hidden = true; set.get('seen') === '1' ? start() : help(start); }
  window.olmMatch = { get cards() { return cards; }, get busy() { return busy; }, get round() { return round; } };   /* 自動測試用 */
})();
