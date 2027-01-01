/* isle3d/isle5.js：第 5 島「山谷河流」（手寫檔）。玩法「螢火蟲接龍」：螢火蟲唱一句，孩子照順序接回去；每接對一次，句子就多一個音，山谷會跟著回音。
   一隻螢火蟲固定唱一個音，音越高飛得越高，所以用看的、用聽的都能接。共用的面板、鏡頭、給糖在 isles.js。 */
(function () {
  'use strict';
  if (!window.THREE || !window.World || !ISLE3D.addIsle) return;
  var T = window.THREE, W = window.World, K = ISLE3D.craft, rnd = K.rnd, ease = K.ease, near = K.near, bugs = [], fern = null, swarm = null, pet = null, echo = null;
  var RV = [[-3.9, -5.6], [-2.9, -4.3], [-.4, -3.7], [2.3, -3], [4.3, -.6], [3.9, 2.2], [4.9, 5], [7.4, 8.1]], WD = 1.7;
  var TUNES = [[1, 2, 3, 5, 3, 1], [5, 3, 1, 2, 3, 5], [3, 5, 5, 3, 2, 1], [1, 3, 2, 4, 3, 5], [5, 4, 3, 4, 5, 1]];
  var AT = function (n) { return [(n - 3) * 1.02, .95 + n * .34, -2.5 - Math.abs(n - 3) * .1]; };

  var bug = function (parent, s) { return SPECIES.bug(parent, s, 4); };
  function flap(o, t, v) { o.wings.forEach(function (w) { w[0].rotation.z = w[1] * (.15 + .4 * Math.abs(Math.sin(t * 24 + o.g.id))); }); o.tail.emissiveIntensity = .45 + 1.7 * v; o.gl.material.opacity = .28 + .65 * v; o.gl.scale.setScalar(1.6 + 1.8 * v); }

  function build(k) {
    var g = k.g, i = 4, at = W.at, kit = function (n, L, c, grey) { W.kit(g, i, n, L, c, grey); }, wall = k.wall, j;
    var LANE = [[1, 11], [.4, 7], [-.3, 3], [-.7, -1], [-.8, -3.8], [.2, -7], [1.3, -11]], lx = function (z) { for (var q = 0; q < LANE.length - 1; q++) if (z <= LANE[q][1] && z >= LANE[q + 1][1]) { var u = (LANE[q][1] - z) / (LANE[q][1] - LANE[q + 1][1]); return LANE[q][0] + (LANE[q + 1][0] - LANE[q][0]) * u; } return 1; }, lane = function (x, z, w) { return Math.abs(x - lx(z)) < (w || .95); };
    W.ground(i, g, function (c, S, u) {
      c.fillStyle = '#7ba95f'; c.fillRect(0, 0, S, S); W.strokes(c, S, ['#5e9152', '#94c06b', '#6a9e58', '#4f8350'], 9000);
      c.lineCap = 'round'; c.lineJoin = 'round'; [['#b7a886', 118], ['#8f8674', 98]].forEach(function (q) { c.strokeStyle = q[0]; c.lineWidth = q[1]; c.beginPath(); RV.forEach(function (p, n) { c[n ? 'lineTo' : 'moveTo'](u(p[0]), u(p[1])); }); c.stroke(); });
      W.path(c, LANE.map(function (p) { return [u(p[0]), u(p[1])]; }), 74); W.strokes(c, S, ['#9ccb76'], 700, 14); for (var n = 0; n < 260; n++) { c.fillStyle = ['#ff9a6a', '#ffd86a', '#c49af0', '#fff', '#ff8fb8'][n % 5]; c.globalAlpha = .55; c.beginPath(); c.arc(rnd(0, S), rnd(0, S), rnd(2, 5), 0, 7); c.fill(); } c.globalAlpha = 1;
    });
    var cv = W.stream(g, RV, WD), sp = cv.getSpacedPoints(46), wet = function (x, z, r) { return sp.some(function (p) { return near(x, z, p.x, p.z, r); }); }; W.falls(g, i, .83, 1.6); W.falls(g, i, 2.5, .6);
    sp.forEach(function (p, n) { if (n % 2 === 0 && !lane(p.x, p.z, 1.15)) wall(p.x, p.z, .72); });
    /* 兩岸的石頭 */
    var bk = []; sp.forEach(function (p, n) { if (n % 2 || n < 2) return; [-1, 1].forEach(function (q) { var t = cv.getTangent(n / 46), x = p.x - t.z * q * 1.02, z = p.z + t.x * q * 1.02; if (!lane(x, z, 1.1) && Math.hypot(x, z) < 9.6) bk.push([x + rnd(-.1, .1), z + rnd(-.1, .1), rnd(.35, .85)]); }); }); W.rocks(g, i, bk);
    /* 小木橋 */
    var br = new T.Group(), wood = W.mat('#9a6c45', i, { map: W.bark }); br.position.set(-.8, .06, -3.85); br.rotation.y = -.05; g.add(br); for (j = 0; j < 9; j++) { var pl = W.mesh(new T.BoxGeometry(1.75, .07, .27), wood, br, rnd(-.03, .03), .03 + .16 * Math.sin((j + .5) / 9 * Math.PI) * .5, -1.2 + j * .3); pl.rotation.y = rnd(-.03, .03); } [-1, 1].forEach(function (q) { [-1.15, 0, 1.15].forEach(function (z) { W.mesh(new T.CylinderGeometry(.05, .065, .75, 8), wood, br, q * .9, .38, z); }); var r = W.mesh(new T.CylinderGeometry(.035, .035, 2.5, 8), wood, br, q * .9, .68, 0); r.rotation.x = Math.PI / 2; });
    /* 山：左右各一座大的，中間讓出山谷 */
    [[-6.1, -6.6, 3.5, 7.6, 1.3], [5.9, -7, 3.4, 8.6, 4.2], [-8.4, -3, 2.1, 4.4, 2.6], [8.5, -3.6, 2, 4.8, 5.7], [-3.2, -9, 1.7, 3.4, .4], [4, -9.6, 1.5, 3.2, 3.3]].forEach(function (m) { K.mountain(g, i, m[0], m[1], m[2], m[3], m[4]); wall(m[0], m[1], m[2] * .8); });
    /* 瀑布：從左邊的山落進河裡 */
    var cf = W.tex(W.canvas(64, 256, function (c) { c.fillStyle = 'rgba(150,208,242,.72)'; c.fillRect(0, 0, 64, 256); for (var n = 0; n < 90; n++) { c.strokeStyle = ['rgba(190,232,255,.8)', '#ffffff', 'rgba(140,205,245,.8)'][n % 3]; c.lineWidth = rnd(1, 5); var x = rnd(4, 60), y = rnd(0, 256), l = rnd(40, 120); [0, -256].forEach(function (o) { c.beginPath(); c.moveTo(x, y + o); c.lineTo(x, y + l + o); c.stroke(); }); } })); cf.wrapT = T.RepeatWrapping; var fg = new T.PlaneGeometry(1.25, 3.4, 4, 12), fp = fg.attributes.position; for (j = 0; j < fp.count; j++) { var v = Math.max(0, (1.7 - fp.getY(j)) / 3.4); fp.setZ(j, .95 * Math.sqrt(v) - .12 * Math.pow(fp.getX(j), 2)); fp.setX(j, fp.getX(j) * (.6 + .5 * v)); } fg.computeVertexNormals(); fall = new T.Mesh(fg, new T.MeshBasicMaterial({ map: cf, transparent: true, side: T.DoubleSide, depthWrite: false })); fall.position.set(-4.45, 1.65, -6.05); fall.rotation.y = .55; g.add(fall);
    mist = [0, 1, 2, 3].map(function (n) { var m = W.glow('#dff4ff', 1.3, .35); m.position.set(-3.85 + n * .22, .3, -5.1 + n * .1); g.add(m); return m; });
    W.rocks(g, i, [[-4.9, -4.8, 1.3], [-3, -5.6, 1.2], [-5.4, -4.3, .9], [6.2, -3.9, 1.2], [5.4, -4.5, .8]]);
    /* 樹 */
    [['Pine_1', -8, .5, .62], ['Pine_5', -7.1, -1.2, .5], ['Pine_3', 7.7, .4, .6], ['Pine_1', 7, -1.7, .5], ['CommonTree_1', -7.2, 4.4, .58], ['CommonTree_5', 7.9, 4, .5], ['CommonTree_2', -4.6, 8, .46], ['Pine_5', 8.6, 2, .46]].forEach(function (t, n) { kit(t[0], [at(t[1], t[2], t[3], undefined, -.1)], n > 3 && n < 7 ? '#c8dfa6' : '#a9d0b4'); wall(t[1], t[2], .5); });
    lamps = [K.post(g, i, -5.8, 4.7, .92, 1), K.post(g, i, -3.7, 7, .92, 1), K.post(g, i, 2, -5.3, .85, -1)];
    /* 草地、蕨、花 */
    var base = function (x, z) { return lane(x, z, .85) || wet(x, z, .98) || near(x, z, -3.6, -.9, 1.05) || near(x, z, -6.1, -6.6, 3) || near(x, z, 5.9, -7, 2.9); }, busy = function (x, z) { return base(x, z) || lane(x, z, 1.2) || near(x, z, -3.9, 2.2, 1) || near(x, z, 1.7, 1.6, .8); };
    W.turf(g, i, 4800, base, ['#3f7a48', '#93c768']); kit('Grass_Common_Short', W.scatter(i, 150, busy).map(function (p) { return at(p.x, p.z, rnd(.3, .46)); }), '#a9d79a'); kit('Grass_Wispy_Tall', W.scatter(i, 26, function (x, z) { return busy(x, z) || Math.hypot(x, z) < 5; }).map(function (p) { return at(p.x, p.z, rnd(.34, .5)); }));
    var F = W.scatter(i, 85, busy); [['Flower_3_Group', '#ffb08a', .44], ['Flower_4_Group', '#d3b0ff', .42], ['Flower_3_Group', '#ffffff', .42], ['Flower_4_Group', '#ffc4d8', .4], ['Clover_1', '#ffffff', .52]].forEach(function (n, q) { kit(n[0], F.filter(function (_, m) { return m % 5 === q; }).map(function (p) { return at(p.x, p.z, n[2] * rnd(.85, 1.2)); }), n[1]); });
    W.ferns(g, i, [[-6.2, 2.4, 1.5], [-5.5, 6.2, 1.3], [-7.9, 2.5, 1.4], [6.3, 2.2, 1.3], [6.4, 6.6, 1.2], [-2.6, 8.6, 1.1], [-5.8, -1, 1.2], [6.2, .2, 1.2], [3, 8.4, 1], [-6.7, 6.3, 1.4], [8.3, 5.4, 1.2], [-4.7, -2.3, 1]]);
    kit('Bush_Common_Flowers', [at(-7.8, 5.9, .8), at(7.1, 5.9, .7), at(-5.4, .8, .5)]); kit('Bush_Common', [at(-8.9, 1.8, .7), at(8.8, .9, .65), at(4.6, 8, .55)], '#a8cf98'); kit('Plant_1_Big', [at(-6.8, 3.5, .22), at(6.8, 3.6, .2)]);
    /* 可以觀察的螢光蕨：捲曲的新芽，會跟著音跳 */
    fern = new T.Group(); fern.position.set(-3.9, W.bump(-3.9, 2.2), 2.2); g.add(fern); W.kit(fern, i, 'Fern_1', [{ x: 0, y: -.05, z: 0, s: .3, ry: 1 }, { x: .25, y: -.05, z: -.3, s: .22, ry: 3 }], '#5fae78'); [[.95, .5], [.8, .8], [.9, .45], [.75, .9], [.9, .6], [.7, .95], [.85, .7], [.7, .9]].forEach(function (p, n) { SPECIES.frond(fern, i, Math.sin(n * .785) * .12, Math.cos(n * .785) * .12, p[0] * 1.15, n * .785, p[1]); }); SPECIES.bake(fern); SPECIES.plant(g, function (o) { SPECIES.bud(o, i, 0, 0, 1, 0); SPECIES.bud(o, i, .22, .16, .72, 2); SPECIES.bud(o, i, -.2, .14, .58, 4); }, [[-5.4, 2.7], [-5.9, 5.6], [-7.4, 3.2], [6.1, 1.7], [6, 6], [-2.4, 7.9], [-5.3, -1.6], [2.7, 7.8], [5.7, -.4], [-4.2, 5.2], [1.6, -5.9], [7.7, 4.9]].map(function (p) { return at(p[0], p[1], rnd(.62, .9)); })); fern.buds = [[0, .1, 1.25], [.42, .25, .95], [-.45, .15, 1.05], [.15, .5, .72], [-.22, -.35, .85]].map(function (p) { var h = SPECIES.bud(fern, i, p[0], p[1], p[2], rnd(-.6, .6)); SPECIES.bake(h); var q = W.glow('#6dffc0', 1, .4); q.position.set(.15, p[2], 0); h.add(q); h.q = q; return h; });
    wall(-3.9, 2.2, .6); out(k).labels.push({ i: i, x: -3.9, z: 2.2, h: 1.7, r: 2.1, n: '螢光蕨', f: 9, id: 'glowfern' });
    /* 螢火蟲：五位合唱團員，和一大群小光點 */
    for (j = 1; j <= 5; j++) { var b = bug(g, .95), p = AT(j); b.n = j; b.g.position.set(p[0], p[1], p[2]); b.y = p[1]; bugs.push(b); }
    ISLE3D.pal.targets.push.apply(ISLE3D.pal.targets, bugs.map(function (b) { return { g: b.g, mid: .5, tap: function () { game.wake(); b.lit = 1.6; game.tone(b.n + UP, 0, .6, .18); } }; }));
    var pts = []; for (j = 0; j < 70; j++) { var a = rnd(0, 6.283), r = Math.sqrt(Math.random()) * 9; pts.push([Math.cos(a) * r, rnd(.4, 3.6), Math.sin(a) * r]); } swarm = K.flies(g, pts, '#d9f06a', 170); W.shafts(g, [[-1.6, 4.4, -6.5, 1.8, .14], [2.6, 4.6, -5.6, 1.5, .12]]);
    /* 會跟孩子玩的螢火蟲 */
    pet = bug(g, 1.15); pet.g.position.set(1.7, 0, 1.6); out(k).isles[i].pet = pet.g; var lab = d.label({ x: 1.7, z: 1.6, h: 1.7, r: 2.5, n: '螢火蟲', f: 10, pet: pet.g, id: 'firefly', act: '螢火蟲接龍', spot: { run: function () { d.P.open(); } } });
    ISLE3D.pal.add({ i: i, label: lab, g: pet.g, size: 1.15, home: [1.7, 1.6], wall: wall(1.7, 1.6, .45), mid: .6, y: .14, treats: [
      { at: [-2.7, 2.7], see: [-3.9, 2.2, .35], say: '螢光蕨會跟著音跳舞', run: function () { K.tune([1, 3, 2, 4, 3, 5, 3, 1], .32, 1); fern.t = 6; } },
      { at: [1.9, 3.3], see: [3.7, 2.6, -.55], say: '螢火蟲寶寶學發光', run: function () { babies().forEach(function (f, q) { f(6.6 - q * .3); }); K.tune([5, 6, 8, 5, 6, 8], .4, 1); K.anim(6.6, function (u) { babies.L.forEach(function (o, q) { flap(o, clockOf(), .5 + .5 * Math.sin(u * 26 + q * 1.5)); }); }); } },
      { at: [-1.2, -1.5], see: [-.2, -6, .03, 3.4, 8.5], say: '光點排成一顆星星', run: function () { starry(g); K.tune([1, 3, 5, 8, 5, 8], .3, 1); } }] });
    function babies() { return babies.f = babies.f || (babies.L = [[3.1, 2.3], [3.75, 2.75], [4.4, 2.5]].map(function (p) { var o = bug(g, .55); o.g.position.set(p[0], 0, p[1]); o.g.rotation.y = -.5; return o; })).map(function (o) { return K.pop(o.g, -.9, .35); }); }
  }
  function clockOf() { return performance.now() / 1000; }
  var fall = null, mist = [], lamps = [], sg = null; function out() { return game.world; }
  function starry(g) { if (!sg) { var L = []; for (var n = 0; n < 40; n++) { var e = n / 40 * 10, m = e | 0, f = e - m, P = function (m) { var a = Math.PI / 2 + m * Math.PI / 5, r = m % 2 ? .8 : 1.9; return [Math.cos(a) * r, Math.sin(a) * r]; }, a = P(m), b = P(m + 1); var s = W.glow('#ffe98a', .55, 0); s.position.set(-.2 + a[0] + (b[0] - a[0]) * f, 4.9 + a[1] + (b[1] - a[1]) * f, -6); g.add(s); L.push(s); } sg = L; } K.anim(6.5, function (u) { sg.forEach(function (s, n) { s.material.opacity = Math.max(0, Math.min(1, u * 9 - n / 14, (1 - u) * 6)) * (.75 + .25 * Math.sin(u * 40 + n)); }); }); }

  /* ---------- 接龍 ---------- */
  var UP = 0, KEY5 = function () { return [1, 2, 3, 4, 5].map(function (n) { return n + UP; }); };   /* UP：這一局往上移幾個音；螢火蟲還是五隻，只是換音 */
  var seq = [], at = 0, ph = '', miss = 0, last = -1, len0 = 3, showT = 0;
  function sing(P) { ph = 'cue'; at = 0; paint(P); P.say(P.n ? '多一個音，聽聽看' : '聽螢火蟲唱'); var g = P.lv === 2 ? .52 : .66; seq.forEach(function (n, q) { P.later(function () { if (P.lv === 0 || P.lv === 1 && !P.n) bugs[n - 1 - UP].lit = 1; game.tone(n, 0, g * .9, .24); showT = q + 1; paint(P); }, .35 + q * g); }); P.later(function () { ph = 'go'; P.say(ISLE3D.mic() ? '換你，照順序吹' : '換你，照順序接回去'); next(P); P.limit([3.5, 2.8, 2][P.lv] + seq.length * [1.3, 1, .8][P.lv], function () { late(P); }); }, .35 + seq.length * g + .15); }
  function late(P) { ph = 'wait'; P.hint(0); P.note = 0; miss = 0; if (P.back()) { seq = P.tune.slice(0, len0 + P.n); P.say('時間到，退一步再來'); } else P.say('時間到，再聽一次'); at = 0; paint(P); P.later(function () { sing(P); }, 1.2); }
  function next(P) { P.note = ph === 'go' ? seq[at] : 0; P.hint(miss > 1 ? seq[at] : 0); paint(P); }
  function paint(P) { P.slots(seq.map(function (n, q) { var ok = ph !== 'cue' && q < at, see = ok || P.lv === 0 && (!q || ISLE3D.mic()) || miss > 1 && q === at;   /* 第一個音先給，其他用聽的；錯兩次才翻下一個 */
     return '<b class="' + (ok ? 'ok' : ph === 'go' && q === at ? 'now' : '') + '">' + (see ? ISLE3D.key(n) : '?') + '</b>'; }).join('')); }
  var d = {
    n: 5, name: '山谷河流', x: -2, z: -117, R: 10.5, star: [-3.6, -.9], spot: [-.2, 2.6], lane: [[.4, 7], [-.3, 1], [-.8, -2.3], [-.8, -5.4], [.2, -7]], view: { look: [0, -2.4], tall: [0, 4.6, 9.3, .35], wide: [.2, 3.3, 7.4, .5] }, mood: { sky: '#c6cdee', fog: '#8792c4', sun: 1.35, tint: '#ffd9b0', hemi: .34 },
    title: '螢火蟲接龍', pic: 'spot-isle5.jpg', help: ['螢火蟲唱一句，你照順序接回去。', '接對了，句子會變長一點。'], icon: 'M12 3a4 4 0 014 4v6a4 4 0 01-8 0V7a4 4 0 014-4zM8 9L4 6M16 9l4-3M8 13h8', keys: [1, 2, 3, 4, 5], total: 4,
    build: build,
    start: function (P) { var q; do q = Math.random() * TUNES.length | 0; while (q === last); last = q; UP = ISLE3D.span(5); P.keys(KEY5()); P.tune = TUNES[q].map(function (n) { return n + UP; }); len0 = 3; seq = P.tune.slice(0, len0); at = 0; miss = 0; showT = 0; ph = 'cue'; paint(P); P.say('聽螢火蟲唱'); P.upped = false; bugs.forEach(function (b) { b.lit = 0; b.off = 0; }); },
    cue: function (P) { sing(P); },
    press: function (P, v) {
      var b = bugs[v - 1 - UP]; if (!b) return; b.lit = .8; if (ph !== 'go') return;
      if (v !== seq[at]) { if (!miss) P.unlimit(); miss++; b.shake = .5; P.say(miss > 1 ? '跟著亮框的音走' : '差一點，再聽一次'); if (miss === 1) P.later(function () { if (ph === 'go') sing(P); }, .8); else next(P); return; }
      at++; miss = 0; if (at < seq.length) return next(P); ph = 'wait'; P.unlimit(); P.hint(0); paint(P); P.note = 0; P.say('山谷也跟著唱'); var s = seq.slice(); s.forEach(function (n, q) { P.later(function () { game.tone(n, 0, .5, .09); bugs[n - 1 - UP].lit = .7; }, .7 + q * .36); }); game.burst(P.at(0, 2, -2.4), 24);
      P.later(function () { if (!P.step()) return; seq = P.tune.slice(0, len0 + P.n); showT = 0; sing(P); }, 1.1 + s.length * .36);
    },
    endText: '整座山谷一起唱', endTime: 4.2,
    end: function (P, u) { var s = P.star(), n = Math.floor(u * 4.2 / .5); if (P.sung !== n && P.tune[n]) { P.sung = n; game.tone(P.tune[n], 0, .6, .2); game.bell(P.tune[n], .22, .07); } bugs.forEach(function (b, q) { var a = q * 1.2566 + u * 7, r = 1.5 * (1 - u * .4), e = ease(u * 2.4), p = AT(b.n); b.lit = 1; b.g.position.set(p[0] + (s.x + 2 + Math.cos(a) * r - p[0]) * e, p[1] + (1.9 + u * .7 - p[1]) * e, p[2] + (s.z + 117 + Math.sin(a) * r - p[2]) * e); }); if (u >= 1 && P.sung !== -1) { P.sung = -1; if (!P.upped) { P.upped = true; ISLE3D.spanUp(5); } } },
    live: function (k, dt, t) {
      var P = d.P; fall.material.map.offset.y -= -dt * .9; mist.forEach(function (m, n) { m.scale.setScalar(1.2 + .3 * Math.sin(t * 2 + n * 2)); }); swarm.material.uniforms.k.value += ((d.done ? 1 : .45) - swarm.material.uniforms.k.value) * dt;
      bugs.forEach(function (b) { b.lit = Math.max(0, b.lit - dt * 1.5); b.shake = Math.max(0, b.shake - dt); flap(b, t, Math.min(1, b.lit)); if (P.scene !== 'end') { var p = AT(b.n), q = Math.min(1, dt * 3); b.g.position.x += (p[0] - b.g.position.x) * q + (b.shake ? Math.sin(t * 45) * .03 : 0); b.g.position.y += (p[1] + Math.sin(t * 1.7 + b.n) * .07 + Math.min(1, b.lit) * .16 - b.g.position.y) * Math.min(1, dt * 6); b.g.position.z += (p[2] - b.g.position.z) * q; } b.g.rotation.y = Math.sin(t * .7 + b.n) * .2; });
      flap(pet, t, .35 + .25 * Math.sin(t * 2)); fern.t = Math.max(0, (fern.t || 0) - dt); fern.buds.forEach(function (h, n) { var v = fern.t > 0 ? Math.abs(Math.sin(t * 9.8 + n * 1.3)) : 0; h.scale.y = 1 + .35 * v; h.rotation.z = .08 * Math.sin(t * 1.3 + n) + .22 * v * (n % 2 ? 1 : -1); h.q.material.opacity = .32 + .5 * v; });
      lamps.forEach(function (l, n) { l.rotation.z = Math.sin(t * 1.2 + n) * .05; });
    }
  };
  ISLE3D.addIsle(d);
})();
