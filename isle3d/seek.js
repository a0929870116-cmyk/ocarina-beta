/* isle3d/seek.js：星星一開始藏起來，問島上的動物、用聽和看把它找出來（手寫檔，1/1 使用者提議；第 4 島在 isle4.js，第 5～9 島在 hides.js）。
   每座島有幾個會唱歌的地方，各唱一個音；只有離主角最近的那個會唱，所以不會好幾個音一起響。
   每隻動物只講一個線索，合起來才知道是哪一個。和第 1 島的捉迷藏不同：那裡比遠近，這裡比線索和音的高低。
   使用者 1/1 試玩：「不好找到，那朵雲會被畫面限制」→ 會唱歌的東西走近時鏡頭會拉開，把它和主角一起放進畫面；
   聽完線索鏡頭先帶去看一眼；不在畫面裡的，畫面邊緣有箭頭指路（只指沒看過的，不說哪個是答案）。
   不會卡住：30 秒還沒找到（三個線索都問過就 18 秒），精靈帶路；「關卡」也可以直接到。找到過就記住，下次星星直接看得到。
   用法：ON 加島的編號，蓋島時呼叫 ISLE3D.seek.add({ i, spots: [{ x, z, r, v 唱的音, how 唱法, o 模型 }]（第一個就是星星的位置）, pets: [PAL 的角色], say: [每隻的線索], pair: 最後兩個分不出來的（鏡頭會帶去，一個一個唱）, act, name, miss, tip }) */
(function () {
  'use strict';
  var T = window.THREE, W = window.World; if (!T || !W || !ISLE3D.pal) return;
  var ON = [3], Q = {}, clock = 0, hum = 0, hush = 0, wait = 0, mark = {};
  function key(i) { return 'ocarina3d-f' + (i + 1); }
  function found(i) { if (mark[i] === undefined) mark[i] = ISLE3D.store.getItem(key(i)) == 1; var g = ISLE3D.stages[i]; return mark[i] || !!(g && g.done); }
  function hid(i) { return ON.indexOf(i) >= 0 && !found(i); }
  function at(i, x, y, z) { return new T.Vector3(W.ISLES[i].x + x, y, W.ISLES[i].z + z); }
  /* 唱歌時頭上冒一個音符，沒開聲音也看得到是誰在唱 */
  var nt = null; function note(s) { if (!s.n) { nt = nt || W.tex(W.canvas(96, 96, function (c) { c.fillStyle = '#ffd873'; c.beginPath(); c.arc(48, 48, 44, 0, 7); c.fill(); c.fillStyle = c.strokeStyle = '#4a2f14'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.ellipse(41, 64, 11, 8, -.35, 0, 7); c.fill(); c.beginPath(); c.moveTo(51, 61); c.lineTo(51, 25); c.stroke(); c.lineWidth = 7; c.beginPath(); c.moveTo(52, 27); c.quadraticCurveTo(56, 38, 66, 42); c.stroke(); })); s.n = new T.Sprite(new T.SpriteMaterial({ map: nt, transparent: true, depthTest: false })); s.n.renderOrder = 7; s.o.parent.add(s.n); } s.nt = 1.3; }
  /* 唱法：echo 回音、two 兩聲、up／down 滑音、long／short 長短、three 往上爬三個音；沒寫就唱一聲 */
  function slide(a, b) { var A = game.audio(), ac = A && A.ac; if (!ac) return; var t = ac.currentTime + .01; [[1, .17], [2, .02]].forEach(function (k) { var o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(a * k[0], t); o.frequency.exponentialRampToValueAtTime(b * k[0], t + .75); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(k[1], t + .05); g.gain.setValueAtTime(k[1], t + .7); g.gain.linearRampToValueAtTime(0, t + .9); o.connect(g).connect(A.bus); o.start(t); o.stop(t + .95); }); }
  var HOW = { echo: function (v) { game.tone(v, 0, .45, .18); game.tone(v, .62, .4, .07); game.tone(v, 1.15, .35, .03); }, two: function (v) { game.tone(v, 0, .2, .18); game.tone(v, .32, .2, .18); }, up: function () { slide(523, 1047); }, down: function () { slide(1047, 523); }, long: function (v) { game.tone(v, 0, 1.5, .17); }, short: function (v) { game.tone(v, 0, .22, .18); }, three: function (v) { [0, 2, 4].forEach(function (k, n) { game.tone(v + k, n * .32, .28, .17); }); } };
  function sing(q, s) { note(s); s.b = .6; if (s.how) HOW[s.how](s.v); else game.tone(s.v, 0, .55, .17); }
  function peek(q, k) {   /* 看看裡面：不是這個就晃一晃，再聽聽看 */
    var s = q.spots[k]; if (!hid(q.i)) return; game.wake(); if (!k) return reveal(q.i); s.b = 1.2; s.seen = true; hush = 2.6; game.tone(s.v, 0, .25, .14); game.burst(at(q.i, s.x, 1, s.z), 16); game.tip(q.miss, 2600);
  }
  function reveal(i, quiet) {
    if (!hid(i)) return; mark[i] = true; ISLE3D.store.setItem(key(i), 1); var q = Q[i], A = game.world.isles[i]; show(i); if (q) { q.t = 0; q.labels.forEach(function (l) { l.hide = true; }); } if (quiet) { if (q) q.t = 9; return; }
    var I = W.ISLES[i]; game.burst(at(i, I.star[0], 1.4, I.star[1]), 80); [1, 3, 5, 8].forEach(function (n, k) { game.bell(n, k * .13, .11); }); game.tip('找到星星了，把它點亮', 3600); game.jump(); A.star.parent.scale.setScalar(.01);
  }
  function show(i) { var A = game.world.isles[i], v = !hid(i); A.star.parent.visible = v; game.world.labels.forEach(function (l) { if (l.id === 'star' + (i + 1)) l.hide = !v; }); }
  function here() { var p = game.pos; for (var k = 0; k < ON.length; k++) { var I = W.ISLES[ON[k]]; if (I && Math.hypot(p.x - I.x, p.z - I.z) < I.R) return ON[k]; } return -1; }
  function card(i) { var I = W.ISLES[i]; return { s: { name: '找星星', pic: 'spot-seek' + (i + 1) + '.jpg', x: I.star[0], z: I.star[1], r: 2.7, at: [I.star[0] + (I.star[0] > 0 ? -.9 : .9), I.star[1] + 1.9], go: function () { reveal(i); } }, x: I.x + I.star[0] + (I.star[0] > 0 ? -.9 : .9), z: I.z + I.star[1] + 1.9 }; }

  ISLE3D.seek = {
    fx: function (x) { return shot && shot.t > 0 ? game.cam.position.x : fc ? fc.w.x : x; },   /* 鏡頭正在看的東西在哪（擋在前面的燈柱會讓開） */
    on: function (i) { if (ON.indexOf(i) < 0) ON.push(i); },
    hid: hid, reveal: reveal, card: card,
    /* 羅盤：星星藏著時，指向還沒問過的動物 */
    ask: function (i) { var q = Q[i]; if (!q || !hid(i)) return null; var p = q.pets.find(function (p) { return !p.asked; }) || q.pets[0]; return p.label; },
    add: function (q) {
      Q[q.i] = q; q.t = 9; q.labels = q.spots.map(function (s, k) { s.b = 0; s.w = { x: W.ISLES[q.i].x + s.x, z: W.ISLES[q.i].z + s.z, r: k || hid(q.i) ? s.r : -9 }; game.world.obstacles.push(s.w); ISLE3D.pal.targets.push({ g: s.o, mid: .5, tap: function () { game.wake(); if (hid(q.i) && Math.hypot(game.pos.x - s.w.x, game.pos.z - s.w.z) < s.r + 2) peek(q, k); else if (s.o.visible) sing(q, s); } });
        var l = { i: q.i, x: s.x, z: s.z, h: 1.7, r: s.r + 1.9, n: q.name, id: 'seek' + k, act: q.act, hide: !hid(q.i), spot: { run: function () { peek(q, k); } } }; game.world.labels.push(l); return l; });
      if (!hid(q.i)) q.spots[0].o.visible = false;
      q.pets.forEach(function (p, k) { p.ask = function () { if (!hid(q.i)) return null; p.asked = true; wait = 0; hush = 2.4; shot = { q: q, k: k, t: -1.5, n: 0, x: game.pos.x, z: game.pos.z }; return q.say[k]; }; });
    }
  };

  /* ---------- 鏡頭和箭頭 ---------- */
  var ew = 0, eT = new T.Vector3(), shot = null, cp = null, lp = null, fc = null, bk = new T.Vector3(), va = new T.Vector3(), vb = new T.Vector3();
  /* 把這幾個點一起放進畫面：算好要退多遠，直式比較窄就退多一點 */
  function frame(L, cam, side, high) {
    var tall = innerHeight > innerWidth, x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; L.forEach(function (p) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); });
    var h = Math.tan(cam.fov * Math.PI / 360), D = Math.max(tall ? 7.6 : 6.6, ((x1 - x0) / 2 + 1.35) / (h * cam.aspect) * .96, (z1 - z0) * .5 + (tall ? 6.5 : 6.2)), up = (tall ? 4.6 : 3.7) + Math.max(0, D - 7.6) * .3 + (z1 - z0) * .22 + (high || 0); va.set((x0 + x1) / 2 + side, up, z1 + D * .96); vb.set((x0 + x1) / 2, tall ? .7 : .9, (z0 + z1) / 2 - .4);
  }
  function lens(on, cam, look, dt, v) { if (!on) { cp = lp = null; return; } if (!cp) { cp = cam.position.clone(); lp = look.clone(); } var k = 1 - Math.exp(-dt * v); cp.lerp(va, k); lp.lerp(vb, k); cam.position.copy(cp); look.copy(lp); }
  var ar = document.createElement('div'); ar.id = 'seekTo'; ar.hidden = true; ar.setAttribute('aria-hidden', 'true'); ar.innerHTML = '<i><svg viewBox="0 0 24 24"><path d="M12 2l7 10H5z"/></svg></i><svg viewBox="0 0 24 24"><path d="M10 17V5.500c1 2.500 5 2.500 5.500 6M10 17a3 2.400 0 11-6 0 3 2.400 0 016 0z"/></svg>'; document.body.appendChild(ar);
  var css = document.createElement('style'); css.textContent = '#seekTo{position:fixed;left:0;top:0;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;background:#F4EBDA;border:2px solid #C79A5B;box-shadow:0 3px 10px rgba(40,25,60,.35);display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:4}#seekTo[hidden]{display:none}#seekTo>svg{width:30px;height:30px;fill:#E0A23C;stroke:#3B2F24;stroke-width:1.600}#seekTo i{position:absolute;inset:-21px;display:block}#seekTo i svg{position:absolute;left:50%;top:0;width:24px;height:24px;margin-left:-12px;fill:#E0A23C;stroke:#3B2F24;stroke-width:1.600}'; document.head.appendChild(css);
  function arrow(q, cam) {
    var n = q ? q.pets.filter(function (p) { return p.asked; }).length : 0, s = null, d = 1e9; if (n && !shot && !ISLE3D.goal()) q.spots.forEach(function (o, k) { if (o.seen || n > 1 && q.pair && q.pair.indexOf(k) < 0) return; var e = Math.hypot(game.pos.x - o.w.x, game.pos.z - o.w.z); if (e < d) { d = e; s = o; } });
    if (!s) { ar.hidden = true; return; } var w = innerWidth, h = innerHeight, tall = h > w, c = va.set(s.w.x, .8, s.w.z).applyMatrix4(cam.matrixWorldInverse), t = Math.tan(cam.fov * Math.PI / 360), z = Math.max(.1, -c.z), x = c.x / (t * cam.aspect * z), y = c.y / (t * z), back = c.z > -.5;
    if (!back && Math.abs(x) < .84 && y > -.72 && y < .8) { ar.hidden = true; return; } var mx = tall ? 46 : 140, tp = tall ? 196 : 124, bt = tall ? 270 : 80, a = Math.atan2(s.w.z - game.pos.z, s.w.x - game.pos.x), cx = w / 2, cy = (tp + h - bt) / 2, r = Math.min((w / 2 - mx) / Math.max(.001, Math.abs(Math.cos(a))), ((h - bt - tp) / 2) / Math.max(.001, Math.abs(Math.sin(a)))), b = 1 + Math.sin(clock * 5) * .06;
    ar.hidden = false; ar.style.transform = 'translate(' + (cx + Math.cos(a) * r).toFixed(1) + 'px,' + (cy + Math.sin(a) * r).toFixed(1) + 'px) scale(' + b.toFixed(3) + ')'; ar.firstChild.style.transform = 'rotate(' + (a + Math.PI / 2).toFixed(3) + 'rad)';
  }

  var tick0 = ISLE3D.growTick;
  ISLE3D.growTick = function (dt, cam, look) {
    bk.copy(cam.position); tick0(dt, cam, look); var busy = bk.distanceToSquared(cam.position) > 1e-10; clock += dt; var S = game.S; ON.forEach(function (i) { if (game.world.isles[i]) { var g = ISLE3D.stages[i]; if (hid(i) && g && (g.P && g.P.on || ISLE3D.sheep && i === 3 && ISLE3D.sheep.on)) reveal(i, true); show(i); } });
    Object.keys(Q).forEach(function (i) {   /* 找到那一刻：蓋住的東西散開，星星彈出來 */
      var q = Q[i], s0 = q.spots[0], A = game.world.isles[i]; if (q.t < 2) { q.t += dt; var u = Math.min(1, q.t / 1.1), e = 1 - Math.pow(1 - u, 3) * Math.cos(u * 9); A.star.parent.scale.setScalar(q.t >= 2 ? 1 : Math.max(.01, e)); s0.o.scale.setScalar((s0.size || 1) * Math.max(.001, 1 + Math.sin(u * 3.14) * .25 - u)); if (u >= 1) s0.o.visible = false; } s0.w.r = hid(+i) ? s0.r : -9;
      q.spots.forEach(function (s, k) { s.b = Math.max(0, s.b - dt); if (s.n) { s.nt = Math.max(0, s.nt - dt); s.n.visible = s.nt > 0; s.n.position.set(s.x, (s.top || 2.2) + (1.3 - s.nt) * .45, s.z); s.n.scale.setScalar(.62 * Math.min(1, (1.3 - s.nt) * 6)); s.n.material.opacity = Math.min(1, s.nt * 2); } if (s.live && s.o.visible) s.live(clock); if (!k && q.t < 2) return; var v = s.b > 0 ? Math.sin(Math.min(1, s.b / .6) * 3.1416) : 0; var z = s.size || 1; s.o.scale.set(z * (1 + v * .07), z * (1 + v * .13), z * (1 + v * .07)); s.o.rotation.z = s.b > .6 ? Math.sin(clock * 34) * .07 : 0; });
    });
    hush = Math.max(0, hush - dt); var i = here(), q = Q[i]; if (i < 0 || !q || !hid(i) || !S.playing || S.talk || S.quiz) { if (i < 0) wait = 0; shot = fc = null; lens(false); ar.hidden = true; return; }
    wait += dt; if (wait > (q.pets.every(function (p) { return p.asked; }) ? 18 : 30) && !ISLE3D.goal()) { wait = 0; ISLE3D.goTo(card(i)); game.tip('精靈聽到了，跟著牠走', 4000); }
    var best = null, bd = 4.6; q.spots.forEach(function (s) { var d = Math.hypot(game.pos.x - s.w.x, game.pos.z - s.w.z); if (d < bd) { bd = d; best = s; } });
    /* 聽完線索：鏡頭帶去看一眼，一個一個唱給孩子聽；孩子開始走就還給他 */
    if (shot) { shot.t += dt; var L = (shot.k ? q.pair || [] : q.spots.map(function (_, k) { return k; }).filter(function (k) { return k < 4; })).map(function (k) { return q.spots[k]; }), gap = q.spots[0].how ? 2 : 1.1, end = shot.k ? 1.6 + gap * 2 : 3.4; if (shot.t > end || Math.hypot(game.pos.x - shot.x, game.pos.z - shot.z) > .5 || !L.length) shot = null; else if (shot.t > 0) { hush = .6; var m = Math.floor((shot.t - .9) / (shot.k ? gap : .6)); if (m >= shot.n && shot.n < L.length) { var s = L[shot.n++]; if (shot.k) sing(q, s); else { s.b = .6; note(s); } } frame(L.map(function (s) { return s.w; }), cam, 0, 3.4); lens(true, cam, look, dt, 3.2); return arrow(null); } }
    /* 走近會唱歌的東西：鏡頭拉開，把它和主角一起放進畫面 */
    if (!busy && best && (bd < 4.2 || fc === best)) { fc = best; var gx = best.w.x - game.pos.x, gz = best.w.z - game.pos.z; frame([game.pos, best.w], cam, gz < 0 && Math.abs(gx) < 1.6 ? (gx > 0 ? 1 : -1) * (1.7 - Math.abs(gx)) : 0); lens(true, cam, look, dt, 3); } else { fc = null; lens(false); }
    ew += ((fc && !ISLE3D.goal() ? 1 : 0) - ew) * Math.min(1, dt * 2.5); if (ew > .02) { if (fc) { var gl = Math.hypot(gx, gz) || 1; eT.set(game.pos.x - gx / gl * 1.3 - (Math.abs(gx) < .6 ? .9 : 0), 0, game.pos.z - Math.abs(gz) / gl * .5); } var ep = game.elf.position; ep.x += (eT.x - ep.x) * ew; ep.z += (eT.z - ep.z) * ew; }   /* 精靈站到另一邊，不擋住 */
    arrow(q, cam); if (best && !hush && (hum -= dt) <= 0) { hum = best.how ? 2.8 : 1.9; sing(q, best); }
  };
})();
