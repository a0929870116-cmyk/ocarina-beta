/* isle3d/isle11.js：第 11 島「山頂星峰」（手寫檔）。玩法「山羊跳節奏」：使用者 1/1 試過 try/goat 後選的，規則從那頁搬來，那頁不動。
   先聽一句節奏，再按住蓄力、放開起跳：按多久就跳多遠，長度對了才踩得到岩石。三面旗先到手就登頂。
   可以兩隊同時比（投影時紅隊、藍隊各派一人），也可以一個人和對手比。只用按的，不收音。
   使用者要求要保留：節拍器、長度尺、寫出來的預備拍（1 2 3 4）。
   座標：山壁上用試作頁原本的單位（STAGE 群組縮小 K 倍），規則只在裡面算。 */
(function () {
  'use strict';
  if (!window.THREE || !window.World || !ISLE3D.addIsle) return;
  var T = window.THREE, W = window.World, C = ISLE3D.craft, rnd = C.rnd, near = C.near, i = 10, PI = Math.PI, out = function () { return game.world; };
  var K = .72, SX = -2.3, SY = 1.85, SZ = -.95, PX = -2.4;   /* 山壁上的舞台；PX＝山的中心 */
  var BEAT = .8, U = 1.75, X0 = -3.5, WIN = 3, FLY = .36, SC = [523.25, 587.33, 659.25, 783.99, 880], CL = ['#A63D2A', '#2f5f9e'], SH = [['#A63D2A', '#d4795f'], ['#2f5f9e', '#6f9fd8']];
  /* beat 一拍幾秒；tol 差多少拍以內算對；see 前幾輪看得到岩石；sd、re 對手有多準、多快 */
  var LV = [
    { beat: .8, tol: .36, see: 1, P: [[1, 1, 2], [2, 1, 1], [1, 2, 1], [1, 1, 1, 1], [3, 1], [1, 3]], sd: .2, re: .55 },
    { beat: .74, tol: .24, see: 0, P: [[1.5, .5, 2], [1, 1.5, .5, 1], [.5, .5, 1, 2], [1.5, .5, 1, 1], [2, 1.5, .5], [1, .5, .5, 2]], sd: .14, re: .4 },
    { beat: .66, tol: .2, see: 0, P: [[.5, .5, 1, 1.5, .5], [1.5, .5, 1.5, .5], [.5, 1, .5, 2], [.5, 1.5, 1, 1], [1, .5, .5, 1.5, .5], [.5, .5, .5, .5, 2]], sd: .1, re: .3 }];
  var stage = null, pet = null, lotus = [], lampsT = [], swarm = null, peak = null, A = [], pm = null, pt = [], pi = 0, NP = 60, O = new T.Object3D(), flare = 0, MN = {}, lgeo, cgeo, rock, snow, kids = null;

  /* ---------- 音符和編織圈（自己畫，每支手機都一樣） ---------- */
  function glyph(c, v, x, y, s, col) {
    c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = c.strokeStyle = col; c.lineCap = 'round'; var dot = v === 1.5 || v === 3, b = dot ? v / 1.5 : v, open = b >= 2, ox = dot ? -7 : 0, hx = ox - (b === 4 ? 0 : 5), hy = b === 4 ? 0 : 22;
    c.save(); c.translate(hx, hy); c.rotate(-.35); c.beginPath(); c.ellipse(0, 0, b === 4 ? 21 : 16, b === 4 ? 13.5 : 11.5, 0, 0, 7); if (open) { c.lineWidth = 6.5; c.stroke(); } else c.fill(); c.restore();
    if (b < 4) { c.lineWidth = 5; c.beginPath(); c.moveTo(hx + 15.5, hy - 5); c.lineTo(hx + 15.5, -36); c.stroke(); }
    if (b < 1) { c.beginPath(); c.moveTo(hx + 14, -38); c.bezierCurveTo(hx + 18, -20, hx + 40, -18, hx + 29, 7); c.bezierCurveTo(hx + 33, -10, hx + 22, -14, hx + 14, -16); c.fill(); }
    if (dot) { c.beginPath(); c.arc(hx + 31, hy - 2, 5.5, 0, 7); c.fill(); } c.restore();
  }
  function knot(c, x, y, r, amp, n, w, dark, light) {
    var seg = n * 24, k, j; function P(s, u) { var a = u * 2 * PI, R = r + amp * Math.sin(a * n + s * PI); return [x + Math.cos(a) * R, y + Math.sin(a) * R]; }
    function run(s, a, b) { [[w + 4, dark], [w, light]].forEach(function (p) { c.lineWidth = p[0]; c.strokeStyle = p[1]; c.lineCap = 'butt'; c.beginPath(); for (j = a; j <= b; j++) { var o = P(s, j / seg); j === a ? c.moveTo(o[0], o[1]) : c.lineTo(o[0], o[1]); } c.stroke(); }); }
    run(0, 0, seg); run(1, 0, seg); for (k = 0; k < n * 2; k += 2) run(0, k * 12 - 5, k * 12 + 5);
  }
  function note(v, k) { var id = v + '|' + k; return MN[id] || (MN[id] = new T.MeshBasicMaterial({ toneMapped: false, transparent: true, map: W.tex(W.canvas(256, 256, function (c) { c.fillStyle = CL[k]; c.beginPath(); c.arc(128, 128, 128, 0, 7); c.fill(); knot(c, 128, 128, 114, 6, 10, 4.5, 'rgba(40,40,80,.35)', '#fff6df'); c.fillStyle = '#FBF5E6'; c.beginPath(); c.arc(128, 128, 101, 0, 7); c.fill(); glyph(c, v, 128, 128, 2.15, '#33291f'); })) })); }
  function rough(g, a) { var p = g.attributes.position, m = {}; for (var k = 0; k < p.count; k++) { var id = [p.getX(k).toFixed(2), p.getY(k).toFixed(2), p.getZ(k).toFixed(2)].join(), o = m[id] || (m[id] = [rnd(-.5, .5) * a, rnd(-.25, .25) * a, rnd(-.5, .5) * a]); p.setXYZ(k, p.getX(k) + o[0], p.getY(k) + o[1], p.getZ(k) + o[2]); } g.computeVertexNormals(); return g; }
  /* 雲：半透明的漸層不用 canvas，iPhone 才不會有雜點 */
  var puffT = null; function puff(p, x, y, z, s, o) {
    if (!puffT) { var n = 64, D = new Uint8Array(n * n * 4).fill(255); for (var k = 0; k < n * n; k++) { var u = (k % n + .5) / n, v = ((k / n | 0) + .5) / n, a = 1; [[.5, .45, .34], [.31, .4, .24], [.7, .4, .24], [.44, .6, .24], [.62, .57, .2]].forEach(function (b) { var q = Math.hypot(u - b[0], v - b[1]) / b[2]; if (q < 1) a *= 1 - .75 * (1 - q) * (1 - q * .4); }); D[k * 4 + 3] = Math.round(255 * (1 - a)); } puffT = new T.DataTexture(D, n, n, T.RGBAFormat); puffT.magFilter = puffT.minFilter = T.LinearFilter; puffT.needsUpdate = true; }
    var m = new T.Sprite(new T.SpriteMaterial({ map: puffT, transparent: true, opacity: o, depthWrite: false, color: '#efeaff', fog: false })); m.position.set(x, y, z); m.scale.set(s * 1.5, s, 1); p.add(m); return m;
  }

  /* ---------- 蓋島 ---------- */
  var H = 10.4, face = function (y) { return -1.25 - .36 * y; }, wide = function (y) { return y < 5.6 ? 4.9 - y * .2 : 3.78 * Math.pow(Math.max(0, 1 - (y - 5.6) / (H - 5.6)), .82); };
  function hill(w0, h0, f) {   /* 一座岩山：f(y) 給 [寬, 前緣 z, 後緣 z] */
    var R = 20, N = 52, P = [], X = [], r, k; for (r = 0; r <= R; r++) for (k = 0; k <= N; k++) { var y = r / R * h0, q = f(y), a = k / N * 2 * PI, c = Math.cos(a), s = Math.sin(a), e = .62, x = Math.sign(c) * Math.pow(Math.abs(c), e), z = Math.sign(s) * Math.pow(Math.abs(s), e), kk = k % N, rib = Math.abs(Math.sin(kk * .62 + Math.sin(y * .5 + kk) * .22)), n = (.5 - rib * .62) * (1 - r / R * .8) + .07 * Math.sin(kk * 3.1 + r * 2.3); P.push(x * (q[0] - n), y + (r && r < R ? .12 * Math.sin((k % N) * 2.2 + r) : 0), (q[1] + q[2]) / 2 + z * ((q[1] - q[2]) / 2 - n * .7)); }
    for (r = 0; r < R; r++) for (k = 0; k < N; k++) { var a0 = r * (N + 1) + k, b0 = a0 + N + 1; X.push(a0, b0, a0 + 1, b0, b0 + 1, a0 + 1); } var U0 = []; for (k = 0; k < P.length / 3; k++) U0.push((k % (N + 1)) / N * 6, (k / (N + 1) | 0) / R * 3); var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U0, 2)); g.setIndex(X); g.computeVertexNormals(); return g;
  }
  /* 朝上的岩面長苔、越高越多雪；岩縫顏色深 */
  function mossy(m, key, moss, hi) { return W.hook(m, 'moss' + key, function (x) { x.vertexShader = 'varying vec3 vMs;\n' + x.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvMs=(modelMatrix*vec4(position,1.)).xyz;'); x.fragmentShader = 'varying vec3 vMs;\n' + x.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{float up=dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz));float n=.5+.5*sin(vMs.x*2.1+sin(vMs.y*1.3+vMs.z))*sin(vMs.y*1.1+vMs.x*.7);float cr=sin(vMs.x*5.3+sin(vMs.y*1.9)*.9+sin(vMs.y*6.1)*.25);float st=sin(vMs.y*7.+sin(vMs.x*2.3)*1.4);diffuseColor.rgb*=.84+.2*n-.2*smoothstep(.86,1.,cr)-.07*smoothstep(.7,1.,st);diffuseColor.rgb=mix(diffuseColor.rgb,' + moss + ',smoothstep(.3,.62,up+.5*n-.38+.5*(1.-smoothstep(.2,1.6,vMs.y)))*(1.-smoothstep(5.,7.2,vMs.y)));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.88,.97),smoothstep(' + hi.toFixed(1) + ',' + (hi + 1.6).toFixed(1) + ',vMs.y+1.3*up+.9*n));}'); }); }

  function build(k) {
    var g = k.g, at = W.at, wall = k.wall, kit = function (n, L, c) { return W.kit(g, i, n, L, c); }, j, a, wood = W.mat('#9a6a45', i, { map: W.bark });
    var LANE = [[-.2, 11], [1, 7.4], [2.9, 4], [3.9, .6], [4.1, -3.4], [2.9, -7], [.6, -9.2], [.2, -11]], lx = function (z) { for (var q = 0; q < LANE.length - 1; q++) if (z <= LANE[q][1] && z >= LANE[q + 1][1]) { var u = (LANE[q][1] - z) / (LANE[q][1] - LANE[q + 1][1]); return LANE[q][0] + (LANE[q + 1][0] - LANE[q][0]) * u; } return 0; }, lane = function (x, z, w) { return Math.abs(x - lx(z)) < (w || .95); };
    W.ground(i, g, function (c, S, u) {
      c.fillStyle = '#82a866'; c.fillRect(0, 0, S, S); W.strokes(c, S, ['#64935a', '#9dc182', '#739f62', '#5a8654'], 9000);
      for (var n = 0; n < 22; n++) { var x = rnd(0, S), y = rnd(0, S), r = rnd(50, 120), q = c.createRadialGradient(x, y, 1, x, y, r), h = n % 2 ? '250,222,150' : '176,170,232'; q.addColorStop(0, 'rgba(' + h + ',.34)'); q.addColorStop(1, 'rgba(' + h + ',0)'); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); }
      W.path(c, LANE.map(function (p) { return [u(p[0]), u(p[1])]; }), 72); W.strokes(c, S, ['#c3dc9a'], 600, 14); c.globalAlpha = .7; for (n = 0; n < 420; n++) { c.fillStyle = ['#f6b7d8', '#fff', '#ffe08a', '#a9c3ff'][n % 4]; c.beginPath(); c.arc(rnd(0, S), rnd(0, S), rnd(1.5, 4), 0, 7); c.fill(); } c.globalAlpha = 1;
    });

    /* 星峰：大山在中間，兩邊靠著矮一點的岩柱，山頂有一顆八角星 */
    var rm = mossy(W.mat('#a5928c', i, { normalMap: null }), 'a', 'vec3(.34,.47,.24)', 8.4), mt = new T.Group(); mt.position.set(PX, 0, 0); g.add(mt); W.mesh(hill(0, H, function (y) { return [wide(y), face(y), -7.1 + .24 * y]; }), rm, mt);
    [[-4.6, -4.6, 1.7, 5.4], [3.9, -4.9, 1.5, 4.6], [-2.6, -6.3, 1.9, 7.2], [2.3, -6.5, 1.6, 6.4]].forEach(function (p) { var m = W.mesh(rough(new T.ConeGeometry(p[2], p[3], 9, 5), .36), rm, mt, p[0], p[3] / 2 - .2, p[1]); m.rotation.y = p[0]; });
    [[-6.6, -2.4, 1.1], [-7.6, -4.4, 1.3], [-4.6, -3.8, 2.3], [-.4, -3.8, 2.4], [-2.5, -3.5, 2.3], [-3.4, -6, 2], [-.6, -6, 1.9], [1.5, -3.4, 1.3], [1.7, -5.2, 1.2]].forEach(function (p) { wall(p[0], p[1], p[2]); });
    peak = new T.Group(); peak.position.set(PX, H + .75, -4.8); g.add(peak); var sh = new T.Shape(); for (j = 0; j < 16; j++) { a = PI / 2 + j * PI / 8; var r0 = j % 2 ? .34 : j % 4 ? .72 : 1.05; sh[j ? 'lineTo' : 'moveTo'](Math.cos(a) * r0, Math.sin(a) * r0); } sh.closePath(); var sg = new T.ExtrudeGeometry(sh, { depth: .14, bevelEnabled: true, bevelSize: .06, bevelThickness: .07, bevelSegments: 2 }); sg.center(); var sm = W.mat('#ffe7a0', i, { map: null, emissive: '#e8a52c', emissiveIntensity: .9 }); peak.star = W.mesh(sg, sm, peak); peak.mat = sm; peak.halo = W.glow('#ffdf9a', 5.5, .5); peak.add(peak.halo);
    peak.rays = Array.apply(null, Array(10)).map(function (_, n) { var m = new T.Mesh(new T.PlaneGeometry(.07, 1), new T.MeshBasicMaterial({ color: '#ffe6a0', transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, toneMapped: false, fog: false })); m.userData.keep = true; m.a = n / 10 * 2 * PI + .3; peak.add(m); return m; });

    /* 山腳的木階梯、半山腰的花草和小燈 */
    for (j = 0; j < 9; j++) { var wz = 6.9 - j * .34, wx = lx(wz); W.mesh(new T.BoxGeometry(1.5, .1, .24), wood, g, wx, W.bump(wx, wz) + .05, wz).rotation.y = -.45; }

    /* 舞台：山壁上兩條岩石路 */
    stage = new T.Group(); stage.position.set(SX, SY, SZ); stage.scale.setScalar(K); g.add(stage); rock = mossy(W.mat('#948390', i, { flatShading: true }), 'b', 'vec3(.34,.47,.24)', 30); snow = W.mat('#86b062', i, { flatShading: true }); lgeo = rough(new T.CylinderGeometry(.44, .2, 1.15, 9, 2), .08); cgeo = rough(new T.CylinderGeometry(.47, .44, .16, 11), .04);
    A = [lane11(0), lane11(1)]; pm = new T.InstancedMesh(new T.OctahedronGeometry(.07), new T.MeshBasicMaterial({ toneMapped: false }), NP); pm.frustumCulled = false; stage.add(pm); for (j = 0; j < NP; j++) { pt.push({ l: 0 }); pm.setColorAt(j, new T.Color('#fff')); }
    ISLE3D.pal.targets.push.apply(ISLE3D.pal.targets, A.map(function (L) { return { g: L.goat.g, mid: .7, tap: function () { game.wake(); L.pop = 1; baa(L.k ? 1 : 1.2); } }; }));
    [[-6.2, .4, 1.1], [-7.1, 1.9, .9], [1.9, 1.1, .8]].forEach(function (p) { puff(g, p[0], .55, p[1], p[2] * 2.2, .5); }); [[-7.6, 5.4, -3, 3], [3, 6.4, -6, 3.4], [-6.4, 8, -6.4, 2.6]].forEach(function (p) { puff(g, p[0], p[1], p[2], p[3], .75); });

    /* 星峰雪蓮：星星旁三朵大的會亮，其餘貼著石頭 */
    lotus = [[6.9, -3.5, 1], [5.9, -4.8, .85], [7.8, -2.3, .8]].map(function (p) { var h = SPECIES.snowLotus(g, i, p[2]); h.position.set(p[0], W.bump(p[0], p[1]), p[1]); h.rotation.y = rnd(0, 6); var q = W.glow('#ffe9a8', 2.2, .15); q.position.y = .5; h.add(q); h.q = q; h.on = 0; h.s0 = p[2]; wall(p[0], p[1], .5); return h; }); d.label({ x: 6.9, z: -3.4, h: 1.5, r: 2, n: '星峰雪蓮', f: 19, id: 'snowlotus' });
    ISLE3D.pal.targets.push.apply(ISLE3D.pal.targets, lotus.map(function (h, n) { return { g: h, mid: .5, tap: function () { game.wake(); h.on = 1.6; game.bell([3, 5, 8][n], 0, .14); game.bell([5, 8, 10][n], .14, .09); } }; }));
    SPECIES.plant(g, function (o) { SPECIES.snowLotus(o, i, 1, true); }, [[-7.4, .9, .62], [-8.1, -.6, .7], [5.5, 4.6, .6], [7.9, 1.6, .6], [-4.9, 7.2, .6], [4.6, -7.6, .65], [-.6, 7.9, .5]].map(function (p) { return { x: p[0], y: W.bump(p[0], p[1]), z: p[1], s: p[2], ry: rnd(0, 6) }; }));

    /* 樹、石頭、燈、草花 */
    [['Pine_1', -8.4, -2.2, .4], ['Pine_3', 7.9, -5.6, .46], ['Pine_5', 8.9, .2, .4], ['Pine_1', -6.6, -7.2, .44], ['Pine_3', 5.9, -7.9, .36]].forEach(function (t) { kit(t[0], [at(t[1], t[2], t[3], undefined, -.1)], '#b6dcae'); wall(t[1], t[2], .5); });
    W.rocks(g, i, [[-8.9, 1.9, 1], [8.3, 3.3, 1], [-6.9, 5.9, .9], [2.3, 8.7, .9], [6.4, 6.3, .9], [-2.9, 9, .8]]); lampsT = [C.post(g, i, 2.9, 7.6, .95, -1), C.post(g, i, 7.8, 4.4, .95, -1), C.post(g, i, 5.5, -2.9, .9, -1), C.post(g, i, -7.4, 3.6, .95, 1)];
    var base = function (x, z) { return lane(x, z, .9) || near(x, z, d.star[0], d.star[1], 1.05) || Math.abs(x - PX) < 4.9 && z < -1.1 && z > -7.2; }, busy = function (x, z) { return base(x, z) || lane(x, z, 1.25) || Math.abs(x - PX) < 5.6 && z < -.5 && z > -7.8 || near(x, z, 6.4, 2.6, 1.25) || near(x, z, 6.9, -3.5, 1.1); }, tall = function (x, z) { return busy(x, z) || Math.abs(x - SX) < 4.2 && z < 7; };
    W.turf(g, i, 4600, base, ['#4f8a4c', '#b0d684']); kit('Grass_Common_Short', W.scatter(i, 120, busy).map(function (p) { return at(p.x, p.z, rnd(.28, .44)); }), '#bfe096'); [['#f7a8d0', '#ffe27a'], ['#a8c0ff', '#fff2b0'], ['#ffffff', '#ffd35e']].forEach(function (c) { SPECIES.plant(g, function (o) { for (var q = 0; q < 5; q++) { var b = W.mesh(new T.SphereGeometry(.1, 7, 5), W.mat(c[0], i, { map: null }), o, Math.cos(q * 1.257) * .12, .24, Math.sin(q * 1.257) * .12); b.scale.set(1, .35, .7); b.rotation.y = -q * 1.257; } W.mesh(new T.SphereGeometry(.07, 7, 5), W.mat(c[1], i, { map: null }), o, 0, .27, 0); W.mesh(new T.CylinderGeometry(.014, .018, .26, 4), W.mat('#5c8a48', i), o, 0, .11, 0); }, W.scatter(i, 34, busy).map(function (p) { return { x: p.x, y: p.y, z: p.z, s: rnd(.75, 1.2), ry: rnd(0, 6) }; })); }); var F = W.scatter(i, 120, tall); [['Flower_4_Group', '#ff8fc0', .36], ['Flower_3_Group', '#ffffff', .36], ['Flower_3_Group', '#8fa8ff', .36], ['Flower_4_Group', '#ffe08a', .33], ['Flower_3_Group', '#c79bff', .36]].forEach(function (n, q) { kit(n[0], F.filter(function (_, m) { return m % 5 === q; }).map(function (p) { return at(p.x, p.z, n[2] * rnd(.85, 1.25)); }), n[1]); });
    kit('Bush_Common_Flowers', [at(-7.9, -5.6, .6), at(8.7, -1.6, .6), at(-4.4, 8.4, .5), at(3.9, -8.4, .5), at(7.3, 4.9, .5)], '#b5dc9c'); W.ferns(g, i, [[-7.7, 3.1, 1], [6.9, .9, .9], [1.9, -8.4, 1]]);
    var fl = []; for (j = 0; j < 70; j++) { a = rnd(0, 6.283); var rr = Math.sqrt(Math.random()) * 9.6; fl.push([Math.cos(a) * rr, rnd(.5, 7), Math.sin(a) * rr]); } swarm = C.flies(g, fl, '#ffe19a', 140);

    /* 會跟孩子玩的雪山羊 */
    pet = SPECIES.goat(g, 1, i); pet.g.position.set(6.4, 0, 2.6); out().isles[i].pet = pet.g; var lab = d.label({ x: 6.4, z: 2.6, h: 2, r: 2.5, n: '雪山羊', f: 20, pet: pet.g, id: 'goat' });
    ISLE3D.pal.add({ i: i, label: lab, g: pet.g, size: 1, home: [6.4, 2.6], wall: wall(6.4, 2.6, .55), mid: .8, treats: [
      { at: [3, 2.4], see: [SX, -1, 2], say: '小羊排隊爬山', run: function () { kids = kids || [0, 1, 2, 3].map(function () { var b = SPECIES.goat(g, .5, i, null, true); b.g.visible = false; return b; }); C.tune([1, 3, 5, 6, 8, 6, 5, 8], .3); C.anim(7, function (u) { kids.forEach(function (b, n) { var v = u * 5.6 - n * .45, q = Math.max(0, Math.min(3.999, v)), e = q - Math.floor(q); b.g.visible = v > 0 && v < 4.4 && u < 1; b.g.position.set(SX + (X0 + q * U) * K, SY + (q * .28) * K + Math.sin(e * PI) * .55, SZ + .05); b.g.rotation.set(0, 1.35, 0); legs(b, Math.sin(e * PI) * .8); }); A[1].goat.g.visible = u >= 1 || u <= 0; }); } },
      { at: [5.3, -2.2], see: [6.8, -3.6, .6], say: '雪蓮聽到歌，亮起來了', run: function () { C.tune([3, 5, 8, 5, 6, 8, 10], .32, 1); [0, 1, 2, 0, 1, 2].forEach(function (n, q) { setTimeout(function () { lotus[n].on = 1.6; }, q * 340); }); } },
      { at: [5, 3.8], see: [PX, -4.8, 8.6], say: '快看，山頂的星星', run: function () { C.tune([1, 3, 5, 8, 10, 8], .45, 1); C.anim(6, function (u) { flare = Math.max(flare, Math.sin(PI * u)); }); } }] });
    pave(A[0], [1, 1, 2], true); pave(A[1], [1, 1, 2], true); A.forEach(function (L) { L.ruler.visible = false; });
  }

  /* 長度尺：一格一拍，短線是半拍。按住時顏色條跟著變長 */
  var SL = Math.atan(.28 / U), RW = 4 * U / Math.cos(SL), rl = null, fgeo = null, bgeo = null, bcap = null;
  function lane11(k) {
    var y = k ? 0 : 4.1, z = k ? 0 : -1.95, L = { k: k, y: y, z: z, g: new T.Group(), led: [], cloud: [], flags: 0, i: 0, b: 0, mode: 'idle', t: 0, x: X0, cy: y, fails: 0, pop: 0 }, n; stage.add(L.g); bgeo = bgeo || rough(new T.CylinderGeometry(.8, .35, 1.7, 10, 2), .12); bcap = bcap || rough(new T.CylinderGeometry(.83, .8, .18, 12), .05);
    L.goat = SPECIES.goat(stage, 1.02, i, CL[k]); if (!fgeo) { var fs = new T.Shape(); fs.moveTo(0, 0); fs.lineTo(.62, -.2); fs.lineTo(0, -.42); fgeo = new T.ShapeGeometry(fs); }
    [0, 4].forEach(function (b) { var h = new T.Group(); h.position.set(X0 + b * U + (b ? .25 : -.25), y + b * .28, z); stage.add(h); W.mesh(bgeo, rock, h, 0, -.95, 0); W.mesh(bcap, snow, h, 0, -.08, 0); var lo = SPECIES.snowLotus(h, i, .62, true); lo.position.set(b ? .5 : -.5, 0, -.32); if (b) { W.mesh(new T.CylinderGeometry(.03, .035, 1.5, 7), W.mat('#7a5236', i), h, .25, .75, -.1); L.flag = W.mesh(fgeo, W.mat(CL[k], i, { side: T.DoubleSide, map: null }), h, .27, 1.5, -.1); } });
    for (n = 0; n < 13; n++) { var c = puff(stage, X0 + .85 + n * .44, y + .1 + n * .07, z + .55, 1.25, 0); c.visible = false; L.cloud.push(c); }
    rl = rl || W.tex(W.canvas(1024, 96, function (c) { c.fillStyle = '#F4ECD8'; c.fillRect(0, 0, 1024, 96); c.strokeStyle = '#B8925A'; c.lineWidth = 8; c.strokeRect(4, 4, 1016, 88); c.fillStyle = '#3B2F24'; for (var n = 0; n <= 8; n++) { var b = n % 2 === 0, x = Math.max(8, Math.min(1016, n * 128)); c.fillRect(x - (b ? 5 : 3), b ? 0 : 54, b ? 10 : 6, 96); } }));
    var r = L.ruler = new T.Group(); r.position.set(X0, y - 1.32, z + 1.02); r.rotation.z = SL; stage.add(r); var m = new T.Mesh(new T.PlaneGeometry(RW, .46), new T.MeshBasicMaterial({ map: rl, toneMapped: false, fog: false })); m.position.x = RW / 2; r.add(m); L.bars = []; for (n = 0; n < 6; n++) { var f = new T.Mesh(new T.PlaneGeometry(1, .24), new T.MeshBasicMaterial({ toneMapped: false, fog: false })); f.position.set(0, .06, .01); f.visible = false; r.add(f); L.bars.push(f); } return L;
  }
  function bar(L, n, a, q, c) { var f = L.bars[n], u = RW / 4; if (!f) return; q = Math.min(q, 4 - a); f.visible = q > .02; f.scale.x = Math.max(.01, q * u - .05); f.position.x = (a + q / 2) * u; f.material.color.set(c); }
  function wipe(L) { L.bars.forEach(function (f) { f.visible = false; }); }
  function top(L, b) { return L.y + b * .28; }
  function pave(L, P, see) { L.led.forEach(function (o) { L.g.remove(o.g); }); L.led = []; var b = 0; P.forEach(function (v, n) { b += v; var last = n === P.length - 1, g = new T.Group(); g.position.set(X0 + b * U, top(L, b), L.z); L.g.add(g); if (!last) { W.mesh(lgeo, rock, g, 0, -.68, 0); W.mesh(cgeo, snow, g, 0, -.07, 0); } var m = new T.Mesh(new T.CircleGeometry(.37, 32), note(v, L.k)); m.position.set(0, last ? -.62 : -.5, last ? .9 : .52); g.add(m); m.visible = false; L.led.push({ g: g, b: b, v: v, m: m, up: see ? 1 : 0, s: see ? 1 : 0, last: last }); if (!see && !last) g.visible = false; }); L.fog = !see; L.i = 0; L.b = 0; L.mode = 'idle'; L.x = X0; L.cy = L.y; L.fails = 0; L.hint = 0; wipe(L); }

  /* ---------- 聲音 ---------- */
  function osc(type, f0, f1, at, len, vol) { var B = game.audio(), ac = B && B.ac; if (!ac) return; var t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(B.bus); o.start(t); o.stop(t + len + .03); }
  function sing(f, at, len, vol) {   /* 像陶笛的長音；回傳 stop()。給 len 就自己停 */
    var B = game.audio(), ac = B && B.ac, N = function () { }; if (!ac) return N; var t = ac.currentTime + at + .01, g = ac.createGain(), L = []; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .035); g.connect(B.bus); [[1, 1], [2, .1], [3, .05]].forEach(function (k) { var o = ac.createOscillator(), a = ac.createGain(); o.frequency.value = f * k[0]; a.gain.value = k[1]; o.connect(a).connect(g); o.start(t); L.push(o); });
    function stop(x) { g.gain.cancelScheduledValues(x); g.gain.setValueAtTime(vol, x); g.gain.linearRampToValueAtTime(0, x + .05); L.forEach(function (o) { o.stop(x + .07); }); } if (len) { stop(t + len - .05); return N; } return function () { stop(ac.currentTime + .005); };
  }
  function drum(hi, vol) { osc('triangle', hi ? 420 : 210, hi ? 260 : 95, 0, .13, vol); }
  function baa(p) { [0, .07, .14, .21].forEach(function (t) { osc('triangle', 430 * p, 380 * p, t, .09, .1); }); }

  /* ---------- 進行（規則和試作頁一樣） ---------- */
  var st = 'off', lv = 0, team = false, P = [], tune = [], rn = 0, clock = 0, timers = [], last = -1, mt = -1, bn = -1, metro = false, pulse = 0, auto = false, V = null, el = {};
  function later(s, f) { timers.push([s, f]); }
  function say(t) { d.P.say(t); }
  function big(t, n) { el.big.textContent = t; el.big.className = 'big11' + (n ? ' num' : ''); void el.big.offsetWidth; el.big.classList.add('on'); }
  function hud() { var h = function (k) { var s = ''; for (var n = 0; n < WIN; n++) s += '<i class="' + (n < A[k].flags ? 'on' : '') + '"></i>'; return s; }; el.pr.innerHTML = '<span class="t0">' + (team ? '紅隊' : '對手') + h(0) + '</span><span class="t1">' + (team ? '藍隊' : '你') + h(1) + '</span>'; el.pr.setAttribute('aria-label', (team ? '紅隊 ' : '對手 ') + A[0].flags + ' 面旗，' + (team ? '藍隊 ' : '你 ') + A[1].flags + ' 面旗'); }
  function ask() { st = 'ask'; timers = []; metro = false; A.forEach(function (L) { L.flags = 0; rel(L, true); pave(L, [1, 1, 2], true); }); el.pr.innerHTML = ''; d.P.slots('<button type="button" class="btn main" data-w="1">一個人玩</button><button type="button" class="btn" data-w="2">兩隊比賽</button>'); el.pads.hidden = true; say('想怎麼玩？'); }
  function go(two) { game.wake(); team = two; rn = 0; A.forEach(function (L) { L.flags = 0; rel(L, true); }); el.pads.hidden = false; el.pads.classList.toggle('solo', !two); el.p[1].firstChild.textContent = two ? '藍隊' : '按住，放開就跳'; el.p[1].lastChild.textContent = two ? '按住・放開' : ''; d.P.slots('<span class="mt11" aria-label="節拍器"><i>1</i><i>2</i><i>3</i><i>4</i></span>'); hud(); fitW = ''; round(); }
  function round() { timers = []; var L = LV[lv].P, k; do k = Math.random() * L.length | 0; while (k === last); last = k; P = L[k]; tune = P.map(function () { return SC[Math.random() * 5 | 0]; }); A.forEach(function (l) { rel(l, true); pave(l, P, rn < LV[lv].see); }); rn++; listen(); }
  /* 節拍器從唱句子開始一直不停：第 1 小節聽、第 2 小節預備（1 2 3 4）、第 3 小節開始跳 */
  function listen() { st = 'listen'; A.forEach(wipe); say('先聽節奏，記住長短'); big('聽'); BEAT = LV[lv].beat; mt = -.9; bn = -1; metro = true; lamps(-1); var b = 0; P.forEach(function (v, n) { later(.9 + b * BEAT, function () { sing(tune[n], 0, v * BEAT - .05, .2); pulse = 1; }); b += v; }); }
  function lamps(n) { var L = d.P.panel.querySelectorAll('.mt11 i'); for (var k = 0; k < L.length; k++) L[k].className = k === n ? 'on' : ''; }
  function beat(n) { var b = n % 4; lamps(b); osc('square', b ? 1150 : 1650, b ? 1000 : 1500, 0, .045, st === 'listen' && n < 4 ? .04 : .06); drum(b === 0, st === 'race' ? .1 : .07); if (n >= 4 && n < 8 && st === 'listen') { if (n === 4) { A.forEach(wipe); say('預備，等一下一起跳'); } big(String(b + 1), true); drum(true, .2); } if (n === 8 && st === 'listen') { big('跳！'); say('按多久，就跳多遠'); st = 'race'; clock = 0; A[0].wait = .25 + Math.random() * .25; } }
  function press(k) { if (!d.P.on || d.P.busy()) return; game.wake(); var L = A[k]; L.down = true; if (st === 'race' && L.mode === 'idle') hold(L); }
  function hold(L) { L.mode = 'hold'; L.t = 0; if (L.stop) L.stop(); L.stop = sing(tune[L.i] / (L.k ? 1 : 2), 0, 0, .13); }
  function rel(L, off) { L.down = false; if (L.mode !== 'hold') return; if (L.stop) { L.stop(); L.stop = null; } if (off) { L.mode = 'idle'; if (L.bars[L.i]) L.bars[L.i].visible = false; return; } jump(L, L.t / BEAT); }
  function jump(L, q) { var o = L.led[L.i]; q = Math.max(.15, q); var e = q - o.v, ok = Math.abs(e) <= LV[lv].tol; L.mode = 'jump'; L.t = 0; L.ok = ok; L.e = e; L.fx = L.x; L.fy = L.cy; L.d = Math.min(ok ? o.v : q, 4.6 - L.b); osc('sine', 300, 720, 0, .16, .1); }
  function land(L) {
    if (L.ok) { var o = L.led[L.i]; bar(L, L.i, L.b, o.v, SH[L.k][L.i % 2]); L.b = o.b; L.x = X0 + o.b * U; L.cy = top(L, o.b); L.i++; L.fails = 0; L.hint = 0; o.up = 1; o.g.visible = true; o.m.visible = true; L.mode = 'idle'; osc('triangle', 520, 260, 0, .1, .2); spark(L.x, L.cy, L.z, CL[L.k]); if (o.last) return arrive(L); if (L.down && st === 'race') hold(L); }
    else { L.mode = 'fall'; L.t = 0; L.fails++; osc('sine', 520, 120, 0, .45, .14); tip(L, L.e < 0 ? '太短' : '太長'); }
  }
  /* 同一個地方掉下去兩次：岩石先露出來，再唱一次那個音 */
  function back(L) { L.bars[L.i].visible = false; L.x = X0 + L.b * U; L.cy = top(L, L.b); L.mode = 'idle'; if (L.fails >= 2) { var o = L.led[L.i]; L.hint = 1; sing(tune[L.i] / (L.k ? 1 : 2), .1, o.v * BEAT - .05, .12); } if (L.down && (team || L.k)) hold(L); }
  function arrive(L) {
    if (st !== 'race') return; L.flags++; hud(); st = 'rest'; metro = false; lamps(-1); L.mode = 'joy'; L.t = 0; A.forEach(function (o) { rel(o, true); o.led.forEach(function (e) { e.up = 1; e.g.visible = true; e.m.visible = true; }); }); [0, 2, 3, 4].forEach(function (n, k) { osc('sine', SC[n], SC[n], k * .11, .5, .14); }); for (var k = 0; k < 3; k++) spark(L.x, L.cy + .6, L.z, k % 2 ? '#ffe08a' : CL[L.k]);
    var who = team ? (L.k ? '藍隊' : '紅隊') : L.k ? '你' : '對手'; say(who + '拿到一面旗'); later(2.4, L.flags < WIN ? round : function () { if (team || L.k) { win = L.k; d.P.n = d.P.total - 1; if (team) d.endText = who + '先登上山頂'; d.P.step(); st = 'end'; } else { say('對手先登頂，再比一次'); A.forEach(function (o) { o.flags = 0; }); hud(); rn = 0; later(1.6, round); } });
  }
  var win = 1;

  function spark(x, y, z, c) { var q = new T.Color(c), w = new T.Color('#fff6d8'); for (var k = 0; k < 9; k++) { var a = Math.random() * 7; pt[pi] = { x: x, y: y + .1, z: z + .3, vx: Math.cos(a) * 1.8, vy: 1 + Math.random() * 2.4, l: .7 }; pm.setColorAt(pi, k % 2 ? q : w); pi = (pi + 1) % NP; } pm.instanceColor.needsUpdate = true; }
  var v3 = new T.Vector3(); function screen(x, y, z) { v3.set(d.x + SX + x * K, SY + y * K, d.z + SZ + z * K).project(game.cam); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; }
  function tip(L, t) { var p = el.tips[L.k], s = screen(L.x, L.cy + 1.6, L.z); p.textContent = t; p.t = 1; p.style.left = Math.max(44, Math.min(innerWidth - 44, s[0])) + 'px'; p.style.top = s[1] + 'px'; }

  function step(dt) {
    timers.slice().forEach(function (e) { e[0] -= dt; if (e[0] <= 0) { var n = timers.indexOf(e); if (n >= 0) { timers.splice(n, 1); e[1](); } } });
    if (metro) { mt += dt; var nb = Math.floor(mt / BEAT + 1e-6); if (nb > bn && nb >= 0) { bn = nb; beat(nb); } if (st === 'listen' && mt > 0 && mt < 4 * BEAT && rn <= LV[lv].see) { var e0 = 0; P.forEach(function (v, n) { var q = Math.min(v, mt / BEAT - e0); if (q > 0) A.forEach(function (L) { bar(L, n, e0, q, n % 2 ? '#e8b650' : '#c98a1e'); }); e0 += v; }); } }
    if (st === 'race') { clock += dt;
      if (!team) { var R = A[0]; if (R.mode === 'idle') { R.wait -= dt; if (R.wait <= 0) { hold(R); var r = Math.random() + Math.random() + Math.random() - 1.5; R.goal = (R.led[R.i].v + r * 2 * LV[lv].sd) * BEAT; } } else if (R.mode === 'hold' && R.t >= R.goal) { rel(R); R.wait = LV[lv].re + Math.random() * .25; } }
      if (auto) { var Y = A[1]; if (Y.mode === 'idle') press(1); else if (Y.mode === 'hold' && Y.t >= (Y.led[Y.i].v - .03) * BEAT) rel(Y); }
      if (clock > 22 && !A.some(function (L) { return L.mode === 'hold' || L.mode === 'jump'; })) { A.forEach(function (L) { rel(L, true); }); listen(); } }
    A.forEach(function (L) { L.t += dt; if (L.mode === 'hold') bar(L, L.i, L.b, L.t / BEAT, SH[L.k][L.i % 2]); if (L.mode === 'hold' && L.t > 4.3 * BEAT) rel(L); else if (L.mode === 'jump') { var u = Math.min(1, L.t / FLY), e = top(L, L.b + L.d) - (L.ok ? 0 : .1); L.x = L.fx + L.d * U * u; L.cy = L.fy + (e - L.fy) * u + Math.sin(u * PI) * (.7 + L.d * .25); if (u >= 1) land(L); } else if (L.mode === 'fall') { L.cy -= (1.2 + L.t * 9) * dt; if (L.t > .5) back(L); } });
  }

  /* ---------- 面板和操作 ---------- */
  function bind(Q) {
    var box = Q.panel; box.classList.add('goat11'); el.pr = box.querySelector('.pr'); el.pads = document.createElement('div'); el.pads.className = 'pd11'; el.pads.hidden = true; el.pads.innerHTML = '<button type="button"><span>紅隊</span><small>按住・放開</small></button><button type="button"><span>藍隊</span><small>按住・放開</small></button>'; box.appendChild(el.pads); el.p = [].slice.call(el.pads.children);
    el.big = document.createElement('div'); el.big.className = 'big11'; el.big.setAttribute('aria-hidden', 'true'); document.body.appendChild(el.big); el.tips = [0, 1].map(function () { var e = document.createElement('div'); e.className = 'plate tip11'; e.t = 0; document.body.appendChild(e); return e; });
    box.querySelector('.sl').addEventListener('click', function (e) { var b = e.target.closest('[data-w]'); if (b && !Q.busy()) go(b.dataset.w === '2'); });
    el.p.forEach(function (b, k) { b.addEventListener('pointerdown', function (e) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { } b.classList.add('on'); press(k); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { b.addEventListener(n, function () { b.classList.remove('on'); rel(A[k]); }); }); b.addEventListener('contextmenu', function (e) { e.preventDefault(); }); });
    var kk = function (e) { var c = e.code; return !team && (c === 'Space' || c === 'KeyL' || c === 'KeyA') ? 1 : c === 'KeyA' ? 0 : c === 'KeyL' ? 1 : -1; }, live = function () { return Q.on && !Q.busy() && !el.pads.hidden; };
    addEventListener('keydown', function (e) { var k = kk(e); if (k < 0 || !live()) return; e.preventDefault(); if (e.repeat) return; el.p[k].classList.add('on'); press(k); }); addEventListener('keyup', function (e) { var k = kk(e); if (k < 0 || !live()) return; e.preventDefault(); el.p[k].classList.remove('on'); rel(A[k]); }); addEventListener('blur', function () { A.forEach(function (L) { rel(L, true); }); });
  }
  var css = document.createElement('style'); css.textContent = '.goat11 .ky,.goat11 .lim{display:none!important}.goat11 .pr{flex:1;justify-content:space-between;gap:10px;margin-right:12px;font-size:16px}.goat11 .pr span{display:flex;align-items:center;gap:5px;white-space:nowrap}.goat11 .pr .t0{color:#A63D2A}.goat11 .pr .t1{color:#2f5f9e}.goat11 .pr i{width:13px;height:18px;background:currentColor;opacity:.25;clip-path:polygon(0 0,100% 30%,0 60%,0 100%)}.goat11 .pr i.on{opacity:1}.goat11 .sl .btn{flex:1;min-height:56px;padding:0 10px}'
    + '.mt11{display:flex;gap:10px}.stg .sl .mt11 i{width:36px;height:36px;border:2px solid var(--gold);border-radius:50%;display:grid;place-items:center;font-style:normal;font-weight:700;line-height:1;font-size:18px}.stg .sl .mt11 i.on{background:#e0a52c;border-color:var(--ink);transform:scale(1.18)}.stg .sl .mt11 i:first-child.on{background:var(--red);color:#fff}'
    + '.pd11{display:flex;gap:10px}.pd11[hidden]{display:none}.pd11 button{flex:1;height:116px;border:2px solid #F4ECD8;outline:1.5px solid var(--ink);border-radius:14px;color:#fff;font:700 21px/1.3 inherit;font-family:inherit;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;display:flex;flex-direction:column;align-items:center;justify-content:center;box-shadow:0 6px 0 #0003}.pd11 button small{font-size:15px;font-weight:500}.pd11 button small:empty{display:none}.pd11 button:first-child{background:#A63D2A}.pd11 button:last-child{background:#2f5f9e}.pd11.solo button:first-child{display:none}.pd11 button.on{transform:translateY(5px);box-shadow:0 1px 0 #0003;filter:brightness(1.18)}'
    + '.big11{position:fixed;left:50%;top:34%;transform:translate(-50%,-50%);z-index:3;color:#fff6dc;font-size:54px;font-weight:700;text-shadow:0 2px 14px #1a1f55,0 0 4px #1a1f55;pointer-events:none;opacity:0}.big11.num{font-size:104px;color:#ffe08a}.big11.on{animation:big11 .7s ease-out}@keyframes big11{0%{opacity:0;transform:translate(-50%,-50%) scale(1.35)}18%{opacity:1;transform:translate(-50%,-50%) scale(1)}70%{opacity:1}100%{opacity:0}}@media(prefers-reduced-motion:reduce){@keyframes big11{0%,80%{opacity:1}100%{opacity:0}}}.tip11{position:fixed;z-index:2;padding:2px 14px;font-weight:700;pointer-events:none;opacity:0;transition:opacity .2s;white-space:nowrap;transform:translate(-50%,-50%)}'
    + '@media(orientation:landscape){.stg.goat11:not([hidden]){display:block;left:12px;transform:none;width:min(300px,33vw);bottom:12px;padding:12px 14px}.stg.goat11 .top{display:flex}.stg.goat11 .pr{margin-right:8px;font-size:15px;gap:4px}.stg.goat11 .q{text-align:center;text-wrap:balance;font-size:19px;margin:8px 0}.goat11 .sl{flex-wrap:wrap}.stg.goat11 .sl{margin-bottom:10px}.pd11 button{height:110px}.goat11 .sl .btn{flex:1 1 100%}}@media(max-height:480px){.pd11 button{height:84px}.stg.goat11 .q{font-size:17px;margin:2px 0 6px}.goat11 .sl .btn{min-height:46px}}'; document.head.appendChild(css);

  /* 鏡頭：兩條岩石路、山羊和旗子都要看得到，下面（橫式是左邊）留給面板 */
  var tc = null, fitW = '';
  function fit(Q) {
    var w = innerWidth, h = innerHeight, tall = h > w, r = Q.panel.getBoundingClientRect(), ph = tall ? h - r.top + 8 : 8, pl = tall ? 0 : r.right + 6, key = [w, h, ph | 0, pl | 0].join(); if (fitW === key) return; fitW = key; tc = tc || new T.PerspectiveCamera(); tc.fov = game.cam.fov; tc.aspect = w / h; tc.updateProjectionMatrix();
    var pts = [[-4.75, -1.75, .9], [4.75, -.9, .9], [-4.7, 6, -1.95], [4.7, 7.1, -1.95]], v = new T.Vector3(), q, k, s, x;
    for (q = 6; q < 46; q += .4) for (x = 0; x > (tall ? -.1 : -7); x -= .3) for (s = -3; s < 6; s += .3) { var cx = d.x + SX + x, cy = SY + s; tc.position.set(cx, cy + q * .12, d.z + SZ + q); tc.lookAt(cx, cy, d.z + SZ); tc.updateMatrixWorld(); var ok = true; for (k = 0; k < 4 && ok; k++) { v.set(d.x + SX + pts[k][0] * K, SY + pts[k][1] * K, d.z + SZ + pts[k][2] * K).project(tc); if (v.x > .98 || v.x < -.98 + 2 * pl / w || v.y < -1 + 2 * ph / h || v.y > 1 - 2 * (tall ? 62 : 8) / h) ok = false; } if (ok) { d.view.look[0] = SX + x; d.view.look[1] = SZ; d.view.tall = d.view.wide = [SX + x, cy + q * .12, SZ + q, cy]; return; } }
  }
  function legs(G, j) { G.legs.forEach(function (l, n) { l.rotation.x = j * (n < 2 ? -1 : 1); }); }

  var d = {
    n: 11, name: '山頂星峰', x: -1, z: -297, R: 10.5, star: [6.1, -1.1], spot: [2.2, 2.6], lane: [[1, 7.4], [2.9, 4], [3.9, .6], [4.1, -3.4], [2.9, -7], [.6, -9.2]], view: { look: [SX, SZ], tall: [SX, 5, 14, 3], wide: [SX, 5, 12, 3] }, mood: { sky: '#8f93dc', fog: '#6a6bb8', sun: 1.1, tint: '#ffe0b4', hemi: .4 },
    title: '山羊跳節奏', pic: 'spot-isle11.jpg', help: ['先聽節奏，記住每個音多長。', '按住再放開，按越久跳越遠。'], icon: 'M6 21V3l11 4-11 4', keys: [1], raw: true, total: WIN, candy: 'goat',   /* 和遊樂場的山羊跳節奏同一個代號，一起算每天次數 */
    build: build,
    start: function (Q) { if (!Q.bound) { Q.bound = true; bind(Q); } lv = Q.lv; d.endText = '星峰亮起來了'; fitW = ''; A.forEach(function (L) { L.ruler.visible = true; }); ask(); },
    cue: function () { }, press: function () { },
    tick: function (Q, dt) { if (Q.scene !== 'play') return; fit(Q); if (st !== 'ask' && st !== 'end') step(Math.min(dt, .05)); },
    endTime: 4.2, end: function (Q, u) { flare = 1; var n = Math.floor(u * 4.2 / .42), t = [1, 3, 5, 8, 6, 5, 8, 9, 10]; if (Q.sung !== n && t[n]) { Q.sung = n; game.tone(t[n], 0, .5, .16); game.bell(t[n], 0, .09); lotus[n % 3].on = 1.2; A[win].pop = 1; } if (u >= 1) Q.sung = -1; },
    stop: function () { st = 'off'; auto = false; timers = []; metro = false; A.forEach(function (L) { rel(L, true); L.flags = 0; pave(L, [1, 1, 2], true); L.ruler.visible = false; }); el.pads.hidden = true; el.tips.forEach(function (e) { e.t = 0; }); game.elf.visible = game.boy.visible = true; },
    bot: function () { if (st === 'ask' && !d.P.busy()) { go(false); auto = true; } },   /* 給自動測試用：一個人玩，照長短按 */
    get state() { return { st: st, bn: bn, lv: lv, P: P, team: team, A: A.map(function (L) { return { i: L.i, m: L.mode, f: L.flags, fails: L.fails, x: +L.x.toFixed(2) }; }) }; },
    go: go, touch: function (k, on) { on ? press(k) : rel(A[k]); },
    live: function (kk, dt, t) {
      var Q = d.P, n; if (Q.on && Q.scene === 'play') game.elf.visible = game.boy.visible = false; else if (Q.on) game.elf.visible = game.boy.visible = true; pulse = Math.max(0, pulse - dt * 2.2); flare = Math.max(0, flare - dt * .3);
      var lit = (d.done ? .55 : 0) + flare * .8 + pulse * .5; peak.star.rotation.z = Math.sin(t * .5) * .12; peak.star.scale.setScalar(1 + .04 * Math.sin(t * 2) + .22 * pulse + .2 * flare); peak.mat.emissiveIntensity = .5 + lit * .8; peak.halo.material.opacity = .28 + .35 * Math.min(1, lit); peak.halo.scale.setScalar(5 + 2.5 * Math.min(1.4, lit)); peak.rays.forEach(function (m, k) { var a = m.a + t * .15, r = 1.5 + .25 * Math.sin(t * 3 + k * 2) + flare * .7; m.visible = lit > .02; m.material.opacity = Math.min(.85, lit); m.position.set(Math.cos(a) * r, Math.sin(a) * r, 0); m.rotation.z = a - PI / 2; m.scale.y = .35 + .5 * lit * (k % 2 ? 1 : .6); });
      A.forEach(function (L) { var G = L.goat, sq = L.mode === 'hold' ? Math.min(.24, L.t * .3) : 0, hop = L.mode === 'joy' ? Math.abs(Math.sin(L.t * 7)) * .5 : 0; if (L.pop > 0) { L.pop = Math.max(0, L.pop - dt * 1.6); hop = Math.sin(L.pop * PI) * .45; } G.g.position.set(L.x, L.cy + hop, L.z + .08); G.g.rotation.y = .95; G.b.scale.set(1 + sq * .35, 1 - sq, 1 + sq * .35); G.b.position.y = -sq * .1; G.b.rotation.x = L.mode === 'jump' ? -.34 + L.t / FLY * .6 : L.mode === 'fall' ? L.t * 5 : .02 * Math.sin(t * 3 + L.k); legs(G, L.mode === 'jump' ? .8 : 0); G.legs.forEach(function (l) { l.scale.y = 1 - sq * .7; }); G.hd.rotation.x = .05 * Math.sin(t * 2 + L.k);
        L.led.forEach(function (o, n) { var h = L.hint && n === L.i; o.s += ((o.up || h ? 1 : 0) - o.s) * Math.min(1, dt * 9); if (!o.last) { if (h) o.g.visible = true; o.g.scale.setScalar(Math.max(.001, o.s)); } });
        L.cloud.forEach(function (m, n) { var cx = X0 + .85 + n * .44, open = L.led.some(function (o, j) { return !o.last && (o.up || (L.hint && j === L.i)) && Math.abs(o.g.position.x - cx) < .42; }), aim = L.fog && !open ? .92 : 0; m.material.opacity += (aim - m.material.opacity) * Math.min(1, dt * 5); m.position.y = L.y + n * .077 + Math.sin(t * 1.3 + n) * .05; m.visible = m.material.opacity > .02; }); L.flag.rotation.y = .25 * Math.sin(t * 3 + L.k); });
      if (el.tips) el.tips.forEach(function (e) { e.t = Math.max(0, e.t - dt); e.style.opacity = e.t > 0 ? 1 : 0; });
      var any = false; for (n = 0; n < NP; n++) { var o = pt[n]; if (o.l > 0) { any = true; o.l -= dt; o.vy -= 7 * dt; o.x += o.vx * dt; o.y += o.vy * dt; O.position.set(o.x, o.y, o.z); O.rotation.set(o.l * 7, o.l * 9, 0); O.scale.setScalar(Math.max(.001, o.l * 1.3)); } else O.scale.setScalar(.0001); O.updateMatrix(); pm.setMatrixAt(n, O.matrix); } if (any || pm.visible) pm.instanceMatrix.needsUpdate = true; pm.visible = any;
      lotus.forEach(function (h, n) { h.on = Math.max(0, h.on - dt); h.q.material.opacity = .12 + .05 * Math.sin(t * 1.6 + n) + Math.min(1, h.on) * .6; h.scale.setScalar(h.s0 * (1 + .08 * Math.min(1, h.on))); }); lampsT.forEach(function (l, n) { l.rotation.z = Math.sin(t * 1.3 + n) * .07; }); pet.hd.rotation.x = .05 * Math.sin(t * 1.8);
    }
  };
  ISLE3D.addIsle(d);
})();
