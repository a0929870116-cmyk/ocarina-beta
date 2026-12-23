// 五線譜爬樓梯：平面的「認識五線譜」。五條線就是樓梯，一律從最下面往上數
// 位置 p：0 是第一線，1 是第一間，2 是第二線……8 是第五線，-2 是樓梯下面
window.makeStairs = ({ $, S, say, ui, later, cancel, freq, finish }) => {
  const { wake, tone, bell, drum, hush } = Sound, N = '一二三四五', word = p => p % 2 ? '間' : '線', nth = p => N[p >> 1], title = p => `第${nth(p)}${word(p)}`, pick = a => a[Math.random() * a.length | 0];
  const box = $('stair'), svg = box.querySelector('svg'), man = $('climber'), img = man.querySelector('img'), LINES = [0, 2, 4, 6, 8], GAPS = [1, 3, 5, 7], ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  let G = {}, path = [], step = '', next = 0, at = -2, lit = null, names = new Set(), marks = new Map(), note = null;

  /* ----- 版面：讓出上方按鈕和說明卡的位置 ----- */
  function layout() {
    if (box.hidden) return; const w = innerWidth, h = innerHeight, wide = w / h > 1.1, t = $('tray').hidden ? 0 : 1, top = h < 430 ? 56 : 74, r = wide ? w - (t ? $('tray').offsetWidth : 0) - 36 : w, b = wide ? h - 12 : h - Math.max(S.trayH || 0, $('tray').offsetHeight) - 24;
    const gap = Math.min((b - top) / 6.3, r * .15), f = Math.max(13, Math.min(30, gap * .3)), lw = f * 3.5, eh = gap * 1.4, ew = eh * .8, x0 = 10 + lw + ew + gap * .3, x1 = r - 10 - lw - gap * .4;
    G = { r, gap, f, lw, eh, ew, base: (top + b) / 2 + gap * 2.25, x: p => x0 + (x1 - x0) * Math.max(0, p) / 8, y: p => G.base - p / 2 * gap, dot: Math.min(gap * .3, 24) }; draw();
  }
  function tagAt(p) { const { f, lw, r } = G, hh = f * 1.6, x = p % 2 ? r - 10 - lw : 10; return `<g class="${p % 2 ? 'gp' : 'ln'}"><rect class="tag" x="${x}" y="${G.y(p) - hh / 2}" width="${lw}" height="${hh}" rx="4"/><text x="${x + lw / 2}" y="${G.y(p)}" font-size="${f}">${title(p)}</text></g>`; }
  function draw() {
    const { gap, r, dot } = G, goal = path[next], y = G.y, on = p => p === lit || marks.has(p);
    svg.setAttribute('viewBox', `0 0 ${innerWidth} ${innerHeight}`);
    svg.innerHTML = GAPS.map(p => `<rect class="band${on(p) ? ' on' : ''}${p === goal ? ' go' : ''}" x="0" y="${y(p) - gap / 2}" width="${r}" height="${gap}"/>`).join('')
      + LINES.map(p => `<path class="bar${on(p) ? ' on' : ''}${p === goal ? ' go' : ''}" d="M0 ${y(p)}H${r}"/>`).join('')
      + (note === null ? '' : `<ellipse class="note" cx="${G.x(note)}" cy="${y(note)}" rx="${gap * .62}" ry="${gap * .44}" transform="rotate(-14 ${G.x(note)} ${y(note)})"/>`)
      + [...marks].map(([p, c]) => `<g class="${p % 2 ? 'gp' : 'ln'}"><circle class="dot" cx="${G.x(p)}" cy="${y(p)}" r="${dot}"/><text x="${G.x(p)}" y="${y(p)}" font-size="${dot * 1.15}">${c}</text></g>`).join('')
      + (goal === undefined ? '' : `<circle class="ring" cx="${G.x(goal)}" cy="${y(goal)}" r="${dot}"/>`) + [...names].map(tagAt).join('');
    const px = G.x(at) - G.dot - G.ew / 2 - (note === at ? gap * .35 : 2), py = at < 0 ? G.base + gap * .85 : y(at) + (at % 2 ? gap * .3 : 0); man.style.width = G.ew + 'px'; man.style.height = G.eh + 'px'; man.style.transform = `translate(${px - G.ew / 2}px,${py - G.eh}px)`;
  }
  function move(p, quiet) { at = p; lit = p < 0 ? null : p; if (p >= 0 && !quiet) { hush(); tone(freq(p), 0, .6, .2); } if (img.animate && !matchMedia('(prefers-reduced-motion:reduce)').matches) img.animate([{ transform: 'none' }, { transform: `translateY(${-G.gap * .35}px)` }, { transform: 'none' }], { duration: 340, easing: 'ease-out' }); draw(); }
  const chime = t => [1, 3, 5, 8].forEach((n, k) => bell(n, t + k * .1, .1));

  /* ----- 數線、數間、唸口訣：孩子從最下面一階一階點 ----- */
  const STEP = {
    line: { path: LINES, a: '五線譜有五條線', b: '從最下面往上點', done: '一共有五條線', then: () => climb('gap') },
    gap: { path: GAPS, a: '線和線中間，叫做間', b: '從最下面往上點', done: '一共有四個間', then: () => climb('chant') },
    chant: { path: ALL, a: '魔法口訣，線、間、線、間', b: '從最下面，邊唸邊往上爬', done: '你會唸口訣了', then: () => { S.qs = [pick([2, 4]), pick([3, 5])]; S.qs.push(pick(ALL.filter(p => !S.qs.includes(p)))); ask(); } }
  };
  function chant(k) { $('chant').hidden = k === null; [...$('chant').children].forEach((e, i) => e.className = (i % 2 ? 'gp' : 'ln') + (i < k ? ' on' : '')); }
  function climb(k) { step = S.phase = k; path = STEP[k].path; next = 0; marks.clear(); S.lock = false; say(STEP[k].a, STEP[k].b); chant(k === 'chant' ? 0 : null); ui(); layout(); move(-2); }
  function hop() {
    const p = path[next++], c = step === 'chant'; marks.set(p, c ? word(p) : nth(p)); names.add(p); if (c) chant(next); if (next === path.length) S.lock = true; move(p); if (!c) say(title(p), STEP[step].b);
    if (next < path.length) return; later(() => { say(STEP[step].done); chime(0); }, 900); later(STEP[step].then, 2900);
  }

  /* ----- 找位置：精靈在第幾線？點錯就從最下面數一次給他看 ----- */
  function clear() { path = []; next = 0; names.clear(); marks.clear(); }
  function ask() {
    const p = S.qs[S.q]; step = S.phase = 'find'; clear(); chant(null); note = p; move(p); say(`精靈在第幾${word(p)}？`, '從最下面往上數'); S.lock = false; choose(p); ui(); layout();
  }
  function choose(p) { $('pick').hidden = p === null; if (p === null) return; $('pick').className = 'acts ' + (p % 2 ? 'gp' : 'ln'); $('pick').innerHTML = (p % 2 ? GAPS : LINES).map(q => `<button class="btn" data-p="${q}">${nth(q)}</button>`).join(''); }
  function answer(q) {
    if (S.lock || step !== 'find') return; wake(); S.lock = true; const p = S.qs[S.q], all = [...$('pick').children]; all.forEach(b => { b.disabled = true; });
    if (q === p) { all.find(b => +b.dataset.p === q).className += ' on'; S.q++; names.add(p); move(p); say(`對了，這是${title(p)}`); chime(.6); ui(); later(() => { if (S.q < S.qs.length) return ask(); choose(null); finish(); }, 2500); return; }
    drum(0, false, .2); say('從最下面，一起數一次'); later(() => move(-2), 500); const seq = ALL.filter(k => k % 2 === p % 2 && k <= p); seq.forEach((k, i) => later(() => { marks.set(k, nth(k)); names.add(k); move(k); say(title(k), '從最下面往上數'); }, 1200 + i * 750)); later(ask, 1200 + seq.length * 750 + 1000);
  }
  $('pick').onclick = e => { const b = e.target.closest('button'); if (b) answer(+b.dataset.p); };
  function near(y) { return Math.abs(y - G.y(path[next])) <= Math.max(G.gap * (step === 'chant' ? .4 : .5), step === 'chant' ? 26 : 0); }
  box.addEventListener('pointerdown', e => {
    if (S.lock || step === 'find' || next >= path.length) return; wake(); if (near(e.clientY)) return hop();
    drum(0, false, .12); const g = svg.querySelector('.ring'); if (g && g.animate) g.animate([{ strokeWidth: 3 }, { strokeWidth: 9 }, { strokeWidth: 3 }], { duration: 500 });
    if (step !== 'chant') say(next ? `接著是${title(path[next])}` : '從最下面開始', '點亮亮的地方');
  });
  return {
    start() { box.hidden = false; clear(); note = null; at = -2; lit = null; S.q = 0; choose(null); climb('line'); },
    stop() { box.hidden = true; clear(); note = null; step = ''; choose(null); }, layout, up() { if (!S.lock && step !== 'find' && next < path.length) { wake(); hop(); } },
    get info() { return { step, next, goal: path[next], note, x: G.x && G.x(path[next] || 0), y: G.y && G.y(path[next] || 0), gap: G.gap }; }
  };
};
