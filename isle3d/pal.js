/* isle3d/pal.js：和島上角色互動（手寫檔，不會被同步蓋掉）。12/31 先用在第 4 島，喜歡再補到前三島與之後的島。
   不收音也完整能玩：走近就出現 1～5 音鍵；按哪個音，角色就用不同的動作回應（音低打滾、音高跳起來），按住會跟著變胖飄起來。
   直接點角色：從一整袋反應裡抽，抽完才重來，所以不會連著一樣。互動幾次後，牠會帶路去看一個藏起來的小驚喜。
   在家想用吹的，音鍵上方有「用吹的」，不會自己跳出來問。這裡不判對錯、不給糖、不存檔。
   PAL.add({ i 島, label 圖鑑標籤, g 模型, home [x,z], wall 障礙, mid 身體中心高度, treats [{ at:[x,z], say, run() }] }) */
(function () {
  'use strict';
  var T = window.THREE, W = window.World; if (!T || !W) return;
  var L = [], cur = null, clock = 0, box, PI2 = Math.PI * 2, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var sin = Math.sin, up = function (u) { return sin(Math.PI * u); }, ease = function (u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
  function bag(a) { var b = [], last; return function () { if (!b.length) { b = a.slice().sort(function () { return Math.random() - .5; }); if (b.length > 1 && b[b.length - 1] === last) b.unshift(b.pop()); } return last = b.pop(); }; }

  /* 動作：u 是 0～1 的進度；o.y 高度、o.x／o.z 位移、rx ry rz 轉動、s 胖瘦、q 壓扁 */
  var R = {
    roll: [1.1, function (u, o) { o.rz = -PI2 * ease(u); o.x = sin(PI2 * u) * .35; }],
    flop: [1.5, function (u, o) { var k = Math.min(1, u * 5) * Math.min(1, (1 - u) * 5); o.q = 1 - .42 * k; o.rz = .12 * sin(u * 20) * k; }],
    wiggle: [.9, function (u, o) { o.rz = .3 * sin(u * 25) * (1 - u); }],
    stomp: [.9, function (u, o) { o.y = Math.abs(sin(u * Math.PI * 3)) * .16; o.q = 1 - .12 * Math.abs(Math.cos(u * Math.PI * 3)); }],
    spin: [.9, function (u, o) { o.ry = PI2 * 2 * ease(u); o.y = up(u) * .25; }],
    nod: [1, function (u, o) { o.rx = .28 * Math.abs(sin(u * Math.PI * 3)); }],
    hop: [.9, function (u, o) { o.y = Math.abs(sin(u * PI2)) * .6; }],
    side: [1, function (u, o) { o.x = sin(u * PI2) * .6; o.y = Math.abs(sin(u * PI2 * 1.5)) * .35; o.rz = -.25 * Math.cos(u * PI2) * up(u); }],
    high: [1.2, function (u, o) { o.y = up(u) * 1.7; o.q = 1 + .15 * up(u); }],
    flip: [1.1, function (u, o) { o.y = up(u) * 1.35; o.rx = -PI2 * ease(u); }],
    sneeze: [1.5, function (u, o, p) { o.rx = u < .5 ? -.3 * ease(u * 2) : .35 * (1 - ease((u - .5) * 2)); o.s = 1 + (u < .5 ? .25 * ease(u * 2) : -.08 * up((u - .5) * 2)); if (u > .5 && !p.f) { p.f = 1; puff(p, 40); game.tone(5, 0, .08, .12); game.tone(2, .07, .18, .12); } }],
    shy: [2, function (u, o) { var k = Math.min(1, u * 5) * Math.min(1, (1 - u) * 5); o.ry = Math.PI * k + .5 * sin(u * 12) * k; o.q = 1 - .18 * k; }],
    balloon: [3, function (u, o, p) { o.s = 1 + .4 * Math.min(1, u * 4) * (u < .8 ? 1 : (1 - u) * 5); o.y = 1.5 * ease(u * 2.2) * (u < .8 ? 1 : 1 - ease((u - .8) * 5)); o.rz = .12 * sin(u * 14); if (u > .8 && !p.f) { p.f = 1; puff(p, 24); } }],
    chase: [2.4, function (u, o) { var a = PI2 * ease(u); o.x = sin(a) * 1.1; o.z = (Math.cos(a) - 1) * 1.1; o.y = Math.abs(sin(u * 22)) * .22; o.turn = a + Math.PI / 2; }],
    sing: [1.6, function (u, o, p) { o.rx = -.16 * up(u); o.y = Math.abs(sin(u * Math.PI * 3)) * .12; if (!p.f) { p.f = 1; var n = [[1, 3, 5], [5, 3, 1], [3, 5, 3], [2, 4, 2]][Math.random() * 4 | 0]; n.forEach(function (v, k) { game.tone(v, k * .4, .32, .13); }); notes(p, 3); } }],
    doze: [3.4, function (u, o) { var k = Math.min(1, u * 5) * Math.min(1, (1 - u) * 8); o.q = 1 - .25 * k; o.rx = .2 * k; o.s = 1 + .07 * sin(u * 20) * k; }]
  };
  var PITCH = [null, ['roll', 'flop'], ['wiggle', 'stomp'], ['spin', 'nod'], ['hop', 'side'], ['high', 'flip']].map(function (a) { return a && bag(a); });

  function spot(p, h) { return new T.Vector3(W.ISLES[p.i].x + p.x, (h || p.mid) + .2, W.ISLES[p.i].z + p.z); }
  function puff(p, n) { game.burst(spot(p), n); }
  /* 頭上飄出音符 */
  var noteT; function notes(p, n) {
    noteT = noteT || W.tex(W.canvas(64, 64, function (g) { g.fillStyle = '#fff3c4'; g.strokeStyle = '#8a5a2a'; g.lineWidth = 3; g.beginPath(); g.ellipse(24, 48, 11, 8, -.4, 0, 7); g.fill(); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(34, 46); g.lineTo(34, 12); g.quadraticCurveTo(48, 16, 50, 30); g.stroke(); }));
    for (var k = 0; k < n; k++) { var s = new T.Sprite(new T.SpriteMaterial({ map: noteT, transparent: true, depthWrite: false, fog: false })); s.scale.setScalar(.42); s.position.set(p.x, p.mid + .8, p.z); p.g.parent.add(s); p.notes.push({ s: s, t: -k * .35, a: (k - 1) * .5 }); }
  }
  function act(p, name) { p.a = { n: name, t: 0 }; p.f = 0; }
  /* 藏起來的小驚喜：第一次在第 3 次互動，之後隔 6～9 次 */
  function count(p) { if (p.lead || !p.treats.length || --p.left > 0) return false; p.left = 6 + (Math.random() * 4 | 0); var t = p.nextTreat(); p.lead = { t: t, st: 'go', w: 0 }; p.a = null; game.tone(3, 0, .15, .12); game.tone(5, .16, .3, .12); game.tip('牠想帶你去看什麼', 3000); return true; }

  var PAL = ISLE3D.pal = { on: false, hold: false, note: 0, panel: null, list: L };
  var stop = null, t0 = 0, seq = [];
  PAL.add = function (p) { p.x = p.home[0]; p.z = p.home[1]; p.mid = p.mid || .55; p.a = null; p.fat = 0; p.fly = 0; p.notes = []; p.left = 3; p.treats = p.treats || []; p.nextTreat = bag(p.treats); p.any = bag(p.moves || ['sneeze', 'shy', 'balloon', 'chase', 'sing', 'roll', 'flip', 'spin']); p.g.rotation.order = 'YXZ'; p.yaw = p.g.rotation.y; L.push(p); return p; };
  PAL.press = function (v) {
    var p = cur; if (!PAL.on || PAL.hold || !p) return; game.wake(); PAL.hold = true; PAL.note = v; t0 = clock; stop = ISLE3D.mic() ? null : game.voice(v);
    var b = box.querySelector('[data-v="' + v + '"]'); if (b) b.classList.add('down'); notes(p, 1);
    seq.push(v); if (seq.length > 5) seq.shift(); var s = seq.join('');
    if (/12345$/.test(s)) { seq = []; act(p, 'balloon'); game.burst(spot(p, 2.4), 60); [1, 3, 5, 8].forEach(function (n, k) { game.bell(n, .3 + k * .12, .1); }); }
    else if (/54321$/.test(s)) { seq = []; act(p, 'doze'); } else act(p, PITCH[v]());
  };
  PAL.letGo = function () {
    if (stop) { stop(); stop = null; } if (box) box.querySelectorAll('.down').forEach(function (b) { b.classList.remove('down'); }); if (!PAL.hold) return; PAL.hold = false; var p = cur; if (!p) return;
    if (clock - t0 > .7) puff(p, 14); else if (!ISLE3D.mic()) game.tone(PAL.note, .3, .22, .07);   /* 小聲跟著唱一次 */
    count(p);
  };
  PAL.tap = function (p) { if (p.lead || p.a && p.a.t < .5) return; game.wake(); if (count(p)) return; var n = p.any(); act(p, n); if (n !== 'sing' && n !== 'sneeze') game.tone(3 + (Math.random() * 3 | 0), 0, .16, .1); };

  /* 音鍵：和關卡裡同一種，只在走近角色時出現 */
  var css = document.createElement('style');
  css.textContent = '#pal{position:fixed;left:50%;bottom:14px;transform:translateX(-50%);width:min(440px,calc(100% - 20px));display:flex;gap:6px;padding:9px;z-index:1}#pal .btn{flex:1;min-width:0;height:72px;padding:0;flex-direction:column;gap:3px;line-height:1.1;letter-spacing:0;font-size:28px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}#pal .btn.down{background:var(--gold)}'
    + 'body.palling #act{bottom:112px;left:auto;right:10px;transform:none}body.palling #act:active{transform:translateY(2px)}body.palling #jump{bottom:190px}.guiding #pal{visibility:hidden}#pal #mode{bottom:calc(100% + 8px);right:auto;left:0}@media(min-width:900px) and (min-height:600px){#pal{width:620px}#pal .btn{height:96px;font-size:40px}body.palling #act{bottom:142px;right:calc(50% - 310px)}}@media(max-height:480px){#pal{width:min(400px,52%)}#pal .btn{height:52px;font-size:22px}body.palling #act{bottom:14px;right:104px}}';
  document.head.appendChild(css); box = document.createElement('div'); box.id = 'pal'; box.className = 'plate'; box.hidden = true; box.setAttribute('role', 'group'); box.setAttribute('aria-label', '按音鍵跟牠玩'); box.innerHTML = [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" class="btn" data-v="' + n + '">' + ISLE3D.key(n) + '</button>'; }).join(''); document.body.appendChild(box); PAL.panel = box;
  box.addEventListener('pointerdown', function (e) { var b = e.target.closest('[data-v]'); if (!b) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { } PAL.press(+b.dataset.v); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) { box.addEventListener(k, function () { if (!ISLE3D.mic()) PAL.letGo(); }); }); box.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  box.addEventListener('keydown', function (e) { var b = e.target.closest('[data-v]'); if (b && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) PAL.press(+b.dataset.v); } });
  addEventListener('keydown', function (e) { if (PAL.on && +e.key >= 1 && +e.key <= 5 && !e.repeat) PAL.press(+e.key); }); addEventListener('keyup', function (e) { if (PAL.hold && !ISLE3D.mic() && (+e.key || e.key === ' ' || e.key === 'Enter')) PAL.letGo(); }); addEventListener('blur', function () { PAL.letGo(); });
  /* 點角色 */
  var c = document.getElementById('c'), dn = null, fw = 0, hidElf = false, v3 = new T.Vector3(), v4 = new T.Vector3(); PAL.targets = [];
  c.addEventListener('pointerdown', function (e) { dn = [e.clientX, e.clientY, performance.now()]; });
  c.addEventListener('pointerup', function (e) {
    var d = dn, S = window.game && game.S; dn = null; if (!d || !S || !S.playing || S.quiz || S.talk || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 14 || performance.now() - d[2] > 400) return; var best = null, bd = 1;
    L.concat(PAL.targets).forEach(function (p) { if (!p.g.parent.visible) return; p.g.getWorldPosition(v3); v3.y += p.mid || .5; var far = v3.distanceTo(game.cam.position); if (far > 17) return; v3.project(game.cam); if (v3.z > 1) return; var r = Math.max(38, .95 * innerHeight / far), k = Math.hypot((v3.x + 1) / 2 * innerWidth - e.clientX, (1 - v3.y) / 2 * innerHeight - e.clientY) / r; if (k < bd) { bd = k; best = p; } });
    if (best) best.tap ? best.tap() : PAL.tap(best);
  });

  function walk(p, x, z, dt, v) { var dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d < .08) return true; var k = Math.min(1, v * dt / d); p.x += dx * k; p.z += dz * k; p.yaw = turn(p.yaw, Math.atan2(dx, dz), dt * 7); return false; }
  function turn(a, b, k) { var d = Math.atan2(sin(b - a), Math.cos(b - a)); return a + d * Math.min(1, k); }
  var tick0 = ISLE3D.growTick;
  ISLE3D.growTick = function (dt, cam, look) {
    tick0(dt, cam, look); clock += dt; var S = game.S, free = S.playing && !S.quiz && !S.talk && document.getElementById('end').hidden && !game.ride.on && !ISLE3D.hiding(), near = null;
    L.forEach(function (p) {
      if (!p.g.parent.visible) return; var I = W.ISLES[p.i], bx = game.pos.x - I.x, bz = game.pos.z - I.z, d = Math.hypot(bx - p.x, bz - p.z), o = { x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, q: 1 }, bob = calm ? 0 : sin(clock * 2.1 + p.i) * .02, step = false;
      if (p.soft && (!free || p.idle && d > 4.6 && !p.lead && !p.a && p.fly < .02)) { if (p.own) { p.own = false; p.a = null; p.fat = p.fly = 0; p.g.rotation.set(0, p.yaw, 0); p.g.scale.setScalar(p.size); p.g.position.y = 0; p.g.visible = true; } return; } p.own = true;
      if (free && d < (p.near || 2.7) && (!near || d < near.d)) near = { p: p, d: d };
      var G = p.lead; if (G) {   /* 帶路：太遠就停下來等，到了就表演，等孩子看完再走回家 */
        if (G.st === 'go') { if (d > 4.6) { p.yaw = turn(p.yaw, Math.atan2(bx - p.x, bz - p.z), dt * 5); o.y = Math.abs(sin(clock * 5)) * .3; if ((G.w += dt) > 25) { G.st = 'home'; } } else { step = true; G.w = 0; if (walk(p, G.t.at[0], G.t.at[1], dt, 2.1)) { G.st = 'show'; G.w = 0; } } }
        else if (G.st === 'show') { p.yaw = turn(p.yaw, Math.atan2(bx - p.x, bz - p.z), dt * 5); if (d < 4 && !G.run) { G.run = true; act(p, 'hop'); G.t.run(p); if (G.t.say) game.tip(G.t.say, 3600); } if ((G.w += dt) > (G.run ? 7 : 25)) G.st = 'home'; }
        else { step = true; if (walk(p, p.home[0], p.home[1], dt, 1.6)) p.lead = null; }
      } else p.yaw = turn(p.yaw, Math.atan2(bx - p.x, bz - p.z), dt * 3);
      if (step) { o.y += Math.abs(sin(clock * 9)) * .16; o.rz = sin(clock * 9) * .07; }
      if (p.a) { var A = R[p.a.n]; p.a.t += dt; var u = p.a.t / A[0]; if (u >= 1) p.a = null; else A[1](u, o, p); }
      var h = PAL.hold && cur === p && clock - t0 > .55; p.fat += ((h ? 1 : 0) - p.fat) * Math.min(1, dt * (h ? 1.1 : 3)); p.fly += ((h ? .3 + PAL.note * .27 : 0) - p.fly) * Math.min(1, dt * (h ? 1.6 : 3.4));   /* 按住：變胖，音越高飄越高 */
      o.s *= 1 + p.fat * .35; o.y += p.fly + p.fat * sin(clock * 5) * .05;
      var g = p.g, s = p.size * o.s, m = p.mid * s, cy = Math.cos(o.rz) * Math.cos(o.rx);   /* 以身體中心打滾，不是以腳 */
      g.rotation.set(o.rx, (o.turn === undefined ? p.yaw : o.turn) + o.ry, o.rz); g.scale.set(s * (2 - o.q) , s * (o.q + bob), s * (2 - o.q));
      g.position.set(p.x + o.x, (p.y === undefined ? W.bump(p.x, p.z) : p.y) + o.y + m * (1 - cy), p.z + o.z); if (p.pose) p.pose(p.a && p.a.n);
      g.visible = true; p.label.x = p.x; p.label.z = p.z; if (p.wall) { p.wall.x = I.x + p.x; p.wall.z = I.z + p.z; p.wall.r = p.lead ? -9 : p.r || .5; }
      p.notes = p.notes.filter(function (n) { n.t += dt; n.s.visible = n.t > 0; n.s.position.y += n.t > 0 ? dt * .9 : 0; n.s.position.x += n.a * dt * .6; n.s.material.opacity = Math.max(0, 1 - n.t / 1.5); if (n.t < 1.5) return true; n.s.parent.remove(n.s); n.s.material.dispose(); return false; });
    });
    /* 鏡頭：靠近一點、轉到側面，看得到孩子和角色；看小驚喜時把驚喜也放進畫面 */
    var fp = near && near.p, sh = null; if (free) L.forEach(function (p) { if (p.lead && p.lead.run && p.lead.st === 'show') { sh = p.lead.t.see; fp = p; } });
    if (sh) { hidElf = true; game.elf.visible = false; } else if (hidElf) { hidElf = false; game.elf.visible = game.boy.visible = true; }   /* 看驚喜時，擋在鏡頭前的先讓開 */
    fw += ((fp ? 1 : 0) - fw) * Math.min(1, dt * 2.5); if (fp) { var J = W.ISLES[fp.i], tall = innerHeight > innerWidth, bX = game.pos.x - J.x, bZ = game.pos.z - J.z, tx = sh ? sh[0] : fp.x, tz = sh ? sh[1] : fp.z, sd = tx >= bX ? 1 : -1, mx = (tx + bX) / 2, mz = (tz + bZ) / 2, K = Math.min(1, dt * 14 * fw);
      var q = sh && sh[4] || (tall ? 5.2 : 4.4); if (sh) { cam.position.lerp(v4.set(J.x + tx + Math.sin(sh[2]) * q, 2.3, J.z + tz + Math.cos(sh[2]) * q), K); look.lerp(v4.set(J.x + tx, sh[3] || .75, J.z + tz), K); game.boy.visible = game.boy.position.distanceTo(cam.position) > 4.8; }   /* see：[x, z, 從哪個方向看, 看多高, 離多遠] */
      else { cam.position.lerp(v4.set(J.x + mx + sd * 1.9, 2.7, J.z + Math.max(tz, bZ) + (tall ? 5 : 4)), K); look.lerp(v4.set(J.x + mx, tall ? -.15 : .45, J.z + mz), K); } }
    var on = !!near; if (PAL.on !== on || cur !== (near && near.p)) { if (PAL.hold) PAL.letGo(); cur = near ? near.p : null; PAL.on = on; box.hidden = !on; document.body.classList.toggle('palling', on); seq = []; }
  };
})();
