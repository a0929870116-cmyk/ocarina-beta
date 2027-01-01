/* try/goat：第 11 島的玩法試作（獨立小頁，遊戲進度不存；玩完一局給星星糖）。
   先聽一句節奏，再按住蓄力、放開起跳：按多久就跳多遠，長度對了才踩得到岩石。兩隊同時比，先到旗子得一面旗，三面旗獲勝。
   分隊賽跑、整句節奏當跑道的概念參考別人的節奏賽跑；程式、圖、聲音都是自己做的。 */
(function () {
  'use strict';
  var T = window.THREE, K = window.Kit, $ = function (i) { return document.getElementById(i); }, PI = Math.PI, q = new URLSearchParams(location.search);
  var BEAT = .8, U = 1.75, X0 = -3.5, WIN = 3, FLY = .36, SC = [523.25, 587.33, 659.25, 783.99, 880], CL = ['#A63D2A', '#2f5f9e'];
  var LV = [null,
    { name: '第一關', beat: .8, tol: .36, see: 1, P: [[1, 1, 2], [2, 1, 1], [1, 2, 1], [1, 1, 1, 1], [3, 1], [1, 3]], sd: .2, re: .55 },
    { name: '第二關', beat: .74, tol: .24, see: 0, P: [[1.5, .5, 2], [1, 1.5, .5, 1], [.5, .5, 1, 2], [1.5, .5, 1, 1], [2, 1.5, .5], [1, .5, .5, 2]], sd: .14, re: .4 }];

  /* ---------- 場景 ---------- */
  var R = K.render($('c')), S = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 160), rd = K.seed(31), mat = K.mat, mesh = K.mesh; S.fog = new T.Fog('#4c4f9e', 30, 95);
  S.add(new T.HemisphereLight('#a9b4ff', '#5a5298', .75)); var sun = new T.DirectionalLight('#ffe0b0', 1.1); sun.position.set(-5, 12, 9); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -.0006; var sc = sun.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 9; sc.bottom = -7; sc.far = 34; S.add(sun);
  S.add(new T.Mesh(new T.SphereGeometry(120, 24, 16), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, toneMapped: false, map: K.tex(K.canvas(1024, 512, function (c) { var g = c.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#151c55'); g.addColorStop(.36, '#30378b'); g.addColorStop(.5, '#7a70bb'); g.addColorStop(.56, '#c6a4cf'); g.addColorStop(1, '#6a63ae'); c.fillStyle = g; c.fillRect(0, 0, 1024, 512); for (var k = 0; k < 520; k++) { c.fillStyle = 'rgba(255,248,225,' + (.25 + rd() * .7) + ')'; c.beginPath(); c.arc(rd() * 1024, rd() * 235, .4 + rd() * 1, 0, 7); c.fill(); } })) })));
  var rock = mat('#6d6c8c', { flatShading: true }), rock2 = mat('#565a86', { flatShading: true }), snow = mat('#dfe4fa', { flatShading: true, roughness: .95 }), gold = mat('#ffd970', { emissive: '#d59a28', emissiveIntensity: .6 });
  function rough(g, a) { var p = g.attributes.position, m = {}; for (var k = 0; k < p.count; k++) { var id = [p.getX(k).toFixed(2), p.getY(k).toFixed(2), p.getZ(k).toFixed(2)].join(); var o = m[id] || (m[id] = [(rd() - .5) * a, (rd() - .5) * a * .5, (rd() - .5) * a]); p.setXYZ(k, p.getX(k) + o[0], p.getY(k) + o[1], p.getZ(k) + o[2]); } g.computeVertexNormals(); return g; }
  [[-13, -30, 15, 19], [2, -38, 19, 27], [15, -31, 14, 18], [-25, -42, 20, 24], [28, -44, 20, 25]].forEach(function (m) { var g = new T.Group(); g.position.set(m[0], -9, m[1]); S.add(g); var a = mesh(rough(new T.ConeGeometry(m[2] * .62, m[3], 9, 4), 1.6), rock2, g, 0, m[3] / 2, 0); a.castShadow = false; var h = m[3] * .42, t = mesh(rough(new T.ConeGeometry(m[2] * .62 * .46, h, 9, 2), .7), snow, g, 0, m[3] - h / 2 + .4, 0); t.castShadow = false; });
  var moon = new T.Sprite(new T.SpriteMaterial({ map: K.soft(128, 128, function (u, v) { var d = Math.hypot(u - .5, v - .5) * 2; return [1, .93, .76, d < .3 ? 1 : d < .34 ? 1 - (d - .3) * 16 : Math.max(0, .36 * (1 - (d - .34) / .64))]; }), fog: false, toneMapped: false, depthWrite: false, transparent: true })); moon.position.set(-5, 17, -34); moon.scale.setScalar(9); S.add(moon);
  var pt = K.soft(64, 64, function (u, v) { var a = 1; [[.5, .45, .34], [.31, .4, .24], [.7, .4, .24], [.44, .6, .24], [.62, .57, .2]].forEach(function (b) { var d = Math.hypot(u - b[0], v - b[1]) / b[2]; if (d < 1) a *= 1 - .75 * (1 - d) * (1 - d * .4); }); return [1, 1, 1, 1 - a]; });
  function puff(x, y, z, s, o) { var m = new T.Sprite(new T.SpriteMaterial({ map: pt, transparent: true, opacity: o, depthWrite: false, color: '#e9e6ff', fog: false })); m.position.set(x, y, z); m.scale.set(s * 1.5, s, 1); S.add(m); return m; }
  for (var i0 = 0; i0 < 16; i0++) puff(-11 + i0 * 1.5, -3.6 - rd() * 1.4, -7 + rd() * 9, 3.6 + rd() * 2.4, .6);

  function lotus(p, x, y, z, s) { var g = new T.Group(), a = mat('#fff6dc', { side: T.DoubleSide }), b = mat('#8fae9b', { side: T.DoubleSide }); g.position.set(x, y, z); g.scale.setScalar(s); p.add(g); var pg = new T.SphereGeometry(.3, 8, 6); [[7, .42, .12, .25, b, .42], [8, .34, .2, .7, a, .36], [6, .2, .32, 1.05, a, .32]].forEach(function (L, n) { for (var k = 0; k < L[0]; k++) { var h = new T.Group(); h.rotation.y = k / L[0] * 2 * PI + n * .4; g.add(h); var m = mesh(pg, L[4], h, 0, L[2], L[1]); m.rotation.x = PI / 2 - L[3]; m.scale.set(.38, L[5] * 2.6, .16); m.castShadow = false; } }); mesh(new T.SphereGeometry(.12, 10, 8), gold, g, 0, .42, 0); return g; }
  function goat(col) {   /* 照圖鑑：奶白長毛、彎角、垂耳、小鬍子；圍巾是隊伍顏色 */
    var g = new T.Group(), b = new T.Group(), w = mat('#fbf4e4', { roughness: 1 }), w2 = mat('#efe4cd', { roughness: 1 }), hn = mat('#b98a55'), hf = mat('#5b4636'), dk = new T.MeshBasicMaterial({ color: '#241b18' }); g.add(b); var wool = function (r, x, y, z, m) { return mesh(rough(new T.IcosahedronGeometry(r, 2), r * .16), m || w, b, x, y, z); };
    wool(.34, 0, .62, 0).scale.set(1.25, 1, 1); wool(.25, -.24, .6, 0); wool(.24, .22, .66, 0); [[-.1, .44, .1], [.14, .44, -.08], [-.28, .48, -.04], [.3, .5, .05]].forEach(function (p) { wool(.18, p[0], p[1], p[2], w2); }); var tl = wool(.1, -.5, .78, 0); tl.scale.set(.8, 1.5, .8); tl.rotation.z = .5;
    var hd = new T.Group(); hd.position.set(.42, 1.02, 0); hd.rotation.y = -.62; b.add(hd); var H = function (geo, m, x, y, z) { return mesh(geo, m, hd, x, y, z); }; H(new T.SphereGeometry(.25, 20, 14), w, 0, 0, 0).scale.set(.95, 1, .92); H(new T.SphereGeometry(.14, 16, 12), w, .19, -.07, 0).scale.set(1, .8, .95); H(rough(new T.IcosahedronGeometry(.14, 1), .04), w, .05, .22, 0); H(new T.ConeGeometry(.07, .2, 7), w2, .17, -.24, 0).rotation.x = PI; H(new T.SphereGeometry(.035, 8, 6), mat('#e59a8d'), .33, -.04, 0);
    [-1, 1].forEach(function (s) { H(new T.SphereGeometry(.04, 10, 8), dk, .195, .05, s * .12); H(new T.SphereGeometry(.013, 6, 5), new T.MeshBasicMaterial({ color: '#fff' }), .228, .067, s * .115); var ch = H(new T.SphereGeometry(.04, 8, 6), mat('#f4b3a4'), .19, -.045, s * .15); ch.scale.x = .5; var e = H(new T.SphereGeometry(.12, 10, 8), w2, -.03, .02, s * .32); e.scale.set(.35, .5, 1.1); e.rotation.x = s * .35; var cv = new T.CatmullRomCurve3([new T.Vector3(0, .18, s * .09), new T.Vector3(-.06, .36, s * .14), new T.Vector3(-.2, .47, s * .19), new T.Vector3(-.33, .44, s * .22)]); H(new T.TubeGeometry(cv, 10, .045, 7), hn, 0, 0, 0); H(new T.SphereGeometry(.045, 7, 6), hn, -.33, .44, s * .22); });
    var sf = mesh(new T.TorusGeometry(.2, .065, 8, 18), mat(col), b, .34, .83, 0); sf.rotation.set(PI / 2, -.5, 0); var s2 = mesh(new T.BoxGeometry(.1, .3, .04), mat(col), b, .4, .66, .22); s2.rotation.z = .15;
    var legs = [[.24, .15], [.24, -.15], [-.26, .15], [-.26, -.15]].map(function (p) { var l = new T.Group(); l.position.set(p[0], .42, p[1]); g.add(l); mesh(new T.CylinderGeometry(.07, .06, .36, 8), w, l, 0, -.18, 0); mesh(new T.CylinderGeometry(.065, .075, .08, 8), hf, l, 0, -.38, 0); return l; }); g.userData = { b: b, legs: legs, hd: hd }; g.scale.setScalar(1.08); return g;
  }

  /* 一條山路：y 是高度；兩隊一條在上、一條在下 */
  var gl = K.glow(.5), lgeo = rough(new T.CylinderGeometry(.44, .2, 1.15, 9, 2), .08), cgeo = rough(new T.CylinderGeometry(.47, .44, .16, 11), .04), bgeo = rough(new T.CylinderGeometry(.8, .35, 1.7, 10, 2), .12), bcap = rough(new T.CylinderGeometry(.83, .8, .18, 12), .05);
  var MN = {}; function note(v, k) { var id = v + '|' + k; return MN[id] || (MN[id] = new T.MeshBasicMaterial({ toneMapped: false, transparent: true, map: K.tex(K.canvas(256, 256, function (c) { K.face(c, v, 256, CL[k]); })) })); }
  var fl = new T.Shape(); fl.moveTo(0, 0); fl.lineTo(.62, -.2); fl.lineTo(0, -.42); var fgeo = new T.ShapeGeometry(fl);
  /* 長度尺：一格一拍，短線是半拍。按住時顏色條跟著變長 */
  var rl = K.tex(K.canvas(1024, 96, function (c) { c.fillStyle = '#F4ECD8'; c.fillRect(0, 0, 1024, 96); c.strokeStyle = '#B8925A'; c.lineWidth = 8; c.strokeRect(4, 4, 1016, 88); c.fillStyle = '#3B2F24'; for (var n = 0; n <= 8; n++) { var b = n % 2 === 0, x = Math.max(8, Math.min(1016, n * 128)); c.fillRect(x - (b ? 5 : 3), b ? 0 : 54, b ? 10 : 6, 96); } })), SL = Math.atan(.28 / U), RW = 4 * U / Math.cos(SL);
  function ruler(L) { var g = new T.Group(); g.position.set(X0, L.y - 1.32, L.z + 1.02); g.rotation.z = SL; S.add(g); var m = new T.Mesh(new T.PlaneGeometry(RW, .46), new T.MeshBasicMaterial({ map: rl, toneMapped: false, fog: false })); m.position.x = RW / 2; g.add(m); L.bars = []; for (var n = 0; n < 6; n++) { var f = new T.Mesh(new T.PlaneGeometry(1, .24), new T.MeshBasicMaterial({ toneMapped: false, fog: false })); f.position.set(0, .06, .01); f.visible = false; g.add(f); L.bars.push(f); } }
  function bar(L, n, a, d, c) { var f = L.bars[n], u = RW / 4; if (!f) return; d = Math.min(d, 4 - a); f.visible = d > .02; f.scale.x = Math.max(.01, d * u - .05); f.position.x = (a + d / 2) * u; f.material.color.set(c); }
  function wipe(L) { L.bars.forEach(function (f) { f.visible = false; }); }
  var SH = [['#A63D2A', '#d4795f'], ['#2f5f9e', '#6f9fd8']];

  function lane(k) {
    var y = k ? 0 : 4.1, z = k ? 0 : -1.5, L = { k: k, y: y, z: z, g: new T.Group(), goat: goat(CL[k]), led: [], cloud: [], flags: 0, i: 0, mode: 'idle', t: 0, x: X0, cy: y, fails: 0 }; S.add(L.g); S.add(L.goat); [0, 4].forEach(function (b) { var h = new T.Group(); h.position.set(X0 + b * U + (b ? .25 : -.25), y + b * .28, z); S.add(h); mesh(bgeo, rock, h, 0, -.95, 0); mesh(bcap, snow, h, 0, -.08, 0); lotus(h, b ? .5 : -.5, 0, -.3, .7); if (b) { mesh(new T.CylinderGeometry(.03, .035, 1.5, 7), mat('#7a5236'), h, .25, .75, -.1); L.flag = mesh(fgeo, mat(CL[k], { side: T.DoubleSide }), h, .27, 1.5, -.1); } });
    for (var n = 0; n < 13; n++) L.cloud.push(puff(X0 + .85 + n * .44, y + .1 + n * .07, z + .55, 1.25, .9)); ruler(L); return L;
  } var A = [lane(0), lane(1)];
  function top(L, b) { return L.y + b * .28; }
  function pave(L, P, see) { L.led.forEach(function (o) { L.g.remove(o.g); }); L.led = []; var b = 0; P.forEach(function (v, n) { b += v; var last = n === P.length - 1, g = new T.Group(); g.position.set(X0 + b * U, top(L, b), L.z); L.g.add(g); if (!last) { mesh(lgeo, rock, g, 0, -.68, 0); mesh(cgeo, snow, g, 0, -.07, 0); } var m = new T.Mesh(new T.CircleGeometry(.37, 32), note(v, L.k)); m.position.set(0, last ? -.62 : -.5, last ? .86 : .5); g.add(m); m.visible = false; L.led.push({ g: g, b: b, v: v, m: m, up: see ? 1 : 0, s: see ? 1 : 0, last: last }); if (!see && !last) g.visible = false; }); L.fog = !see; L.i = 0; L.b = 0; L.mode = 'idle'; L.x = X0; L.cy = L.y; L.fails = 0; L.hint = 0; wipe(L); }

  /* ---------- 進行 ---------- */
  var st = 'menu', lv = 1, team = true, P = [], tune = [], rn = 0, clock = 0, next = 0, tick = 0, timers = [], last = -1, over = 0, tries = 0;
  function at(s, f) { timers.push([s, f]); }
  function hud() { var h = function (k) { var t = ''; for (var n = 0; n < WIN; n++) t += '<i class="' + (n < A[k].flags ? 'on' : '') + '"></i>'; return t; }; $('info').hidden = false; $('info').innerHTML = '<span class="t0">' + (team ? '紅隊' : '對手') + ' ' + h(0) + '</span><span class="t1">' + h(1) + ' ' + (team ? '藍隊' : '你') + '</span>'; }
  function start(n, t) { K.audio(); lv = n; team = t; rn = 0; A.forEach(function (L) { L.flags = 0; rel(L, true); }); st = 'play'; $('mask').hidden = true; document.body.classList.toggle('solo', !t); $('p0').hidden = !t; $('p1').hidden = $('beat').hidden = false; $('n1').textContent = t ? '藍隊' : '你'; hud(); fit(); round(); }
  function round() { timers = []; var L = LV[lv].P, k; do k = Math.random() * L.length | 0; while (k === last); last = k; P = L[k]; tune = P.map(function () { return SC[Math.random() * 5 | 0]; }); tries = 0; A.forEach(function (l) { rel(l, true); pave(l, P, rn < LV[lv].see); }); rn++; listen(); }
  /* 節拍器從唱句子開始一直不停：第 1 小節聽、第 2 小節預備（1 2 3 4）、第 3 小節開始跳 */
  var mt = -1, bn = -1, metro = false;
  function listen() { st = 'listen'; A.forEach(wipe); K.say('聽'); BEAT = LV[lv].beat; mt = -.9; bn = -1; metro = true; lamps(-1); var b = 0; P.forEach(function (v, n) { at(.9 + b * BEAT, function () { K.sing(tune[n], 0, v * BEAT - .05, .2); pulse = 1; }); b += v; }); }
  function lamps(n) { var L = $('beat').children; for (var k = 0; k < 4; k++) L[k].className = k === n ? 'on' : ''; }
  function beat(n) { var b = n % 4; lamps(b); K.hit('square', b ? 1150 : 1650, b ? 1000 : 1500, 0, .045, st === 'listen' && n < 4 ? .05 : .075); K.drum(0, b === 0, st === 'race' ? .1 : .07); if (n >= 4 && n < 8 && st === 'listen') { if (n === 4) A.forEach(wipe); $('say').classList.add('big'); K.say(String(b + 1)); K.drum(0, true, .2); } if (n === 8 && st === 'listen') { $('say').classList.remove('big'); K.say('跳！'); st = 'race'; clock = 0; A[0].wait = .25 + Math.random() * .25; } }
  function press(k) { K.audio(); var L = A[k]; L.down = true; if (st === 'race' && L.mode === 'idle') hold(L); }
  function hold(L) { L.mode = 'hold'; L.t = 0; if (L.stop) L.stop(); L.stop = K.sing(tune[L.i] / (L.k ? 1 : 2), 0, 0, .13); }
  function rel(L, off) { L.down = false; if (L.mode !== 'hold') return; if (L.stop) { L.stop(); L.stop = null; } if (off) { L.mode = 'idle'; if (L.bars[L.i]) L.bars[L.i].visible = false; return; } jump(L, L.t / BEAT); }
  function jump(L, d) { var o = L.led[L.i]; d = Math.max(.15, d); var e = d - o.v, ok = Math.abs(e) <= LV[lv].tol; L.mode = 'jump'; L.t = 0; L.ok = ok; L.e = e; L.fx = L.x; L.fy = L.cy; L.d = Math.min(ok ? o.v : d, 4.6 - L.b); K.hit('sine', 300, 720, 0, .16, .1); }
  function land(L) {
    if (L.ok) { var o = L.led[L.i]; bar(L, L.i, L.b, o.v, SH[L.k][L.i % 2]); L.b = o.b; L.x = X0 + o.b * U; L.cy = top(L, o.b); L.i++; L.fails = 0; L.hint = 0; o.up = 1; o.g.visible = true; o.m.visible = true; L.mode = 'idle'; K.hit('triangle', 520, 260, 0, .1, .2); spark(L.x, L.cy, L.z, CL[L.k]); if (o.last) return arrive(L); if (L.down && st === 'race') hold(L); }
    else { L.mode = 'fall'; L.t = 0; L.fails++; L.miss = L.x; K.hit('sine', 520, 120, 0, .45, .14); tip(L, L.e < 0 ? '太短' : '太長'); }
  }
  function back(L) { L.bars[L.i].visible = false; L.x = X0 + L.b * U; L.cy = top(L, L.b); L.mode = 'idle'; if (L.fails >= 2) { var o = L.led[L.i]; L.hint = 1; K.sing(tune[L.i] / (L.k ? 1 : 2), .1, o.v * BEAT - .05, .12); } if (L.down && (team || L.k)) hold(L); }
  function arrive(L) { if (st !== 'race') return; L.flags++; hud(); st = 'rest'; metro = false; lamps(-1); L.mode = 'joy'; L.t = 0; A.forEach(function (o) { rel(o, true); }); [0, 2, 3, 4].forEach(function (n, k) { K.hit('sine', SC[n], SC[n], k * .11, .5, .14); }); for (var k = 0; k < 3; k++) spark(L.x, L.cy + .6, L.z, k % 2 ? '#ffe08a' : CL[L.k]); K.say((team ? (L.k ? '藍隊' : '紅隊') : L.k ? '你' : '對手') + '拿到旗子'); A.forEach(function (o) { o.led.forEach(function (e) { e.up = 1; e.g.visible = true; e.m.visible = true; }); }); at(2.6, L.flags >= WIN ? function () { end(L); } : round); }
  function end(L) { st = 'end'; if (window.OLMPlay) OLMPlay.done('goat'); card(L.k || team ? 'win' : 'lose', L); }

  /* ---------- 小特效 ---------- */
  var NP = 60, ps = [], pm = new T.InstancedMesh(new T.OctahedronGeometry(.07), new T.MeshBasicMaterial({ toneMapped: false }), NP), O = new T.Object3D(), pi = 0, pulse = 0; pm.frustumCulled = false; S.add(pm); for (i0 = 0; i0 < NP; i0++) { ps.push({ l: 0 }); pm.setColorAt(i0, new T.Color('#fff')); }
  function spark(x, y, z, c) { var C = new T.Color(c); for (var k = 0; k < 9; k++) { var a = Math.random() * 7; ps[pi] = { x: x, y: y + .1, z: z + .3, vx: Math.cos(a) * 1.8, vy: 1 + Math.random() * 2.4, l: .7 }; pm.setColorAt(pi, k % 2 ? C : new T.Color('#fff6d8')); pi = (pi + 1) % NP; } pm.instanceColor.needsUpdate = true; }
  var tips = [0, 1].map(function () { var e = document.createElement('div'); e.className = 'plate'; e.style.cssText = 'position:fixed;left:0;top:0;padding:2px 14px;font-weight:700;pointer-events:none;opacity:0;transition:opacity .2s;white-space:nowrap'; document.body.insertBefore(e, $('say')); return { e: e, t: 0 }; }), v3 = new T.Vector3();
  function tip(L, t) { var p = tips[L.k]; p.e.textContent = t; p.t = 1; v3.set(L.x, L.cy + 1.5, L.z).project(cam); p.e.style.left = Math.max(40, Math.min(innerWidth - 40, (v3.x + 1) / 2 * innerWidth)) + 'px'; p.e.style.top = (1 - v3.y) / 2 * innerHeight + 'px'; p.e.style.transform = 'translate(-50%,-50%)'; }

  function step(dt) {
    timers.slice().forEach(function (e) { e[0] -= dt; if (e[0] <= 0) { var n = timers.indexOf(e); if (n >= 0) { timers.splice(n, 1); e[1](); } } });
    if (metro && st !== 'menu') { mt += dt; var nb = Math.floor(mt / BEAT + 1e-6); if (nb > bn && nb >= 0) { bn = nb; beat(nb); } if (st === 'listen' && mt > 0 && mt < 4 * BEAT && (rn <= LV[lv].see)) { var e0 = 0; P.forEach(function (v, n) { var d = Math.min(v, mt / BEAT - e0); if (d > 0) A.forEach(function (L) { bar(L, n, e0, d, n % 2 ? '#e8b650' : '#c98a1e'); }); e0 += v; }); } }
    if (st === 'race') { clock += dt;
      if (!team) { var C = A[0]; if (C.mode === 'idle') { C.wait -= dt; if (C.wait <= 0) { hold(C); var r = Math.random() + Math.random() + Math.random() - 1.5; C.goal = (C.led[C.i].v + r * 2 * LV[lv].sd) * BEAT; } } else if (C.mode === 'hold' && C.t >= C.goal) { rel(C); C.wait = LV[lv].re + Math.random() * .25; } }
      if (clock > 22 && !A.some(function (L) { return L.mode === 'hold' || L.mode === 'jump'; })) { A.forEach(function (L) { rel(L, true); }); listen(); } }
    A.forEach(function (L) { L.t += dt; if (L.mode === 'hold') bar(L, L.i, L.b, L.t / BEAT, SH[L.k][L.i % 2]); if (L.mode === 'hold' && L.t > 4.3 * BEAT) rel(L); else if (L.mode === 'jump') { var u = Math.min(1, L.t / FLY), e = top(L, L.b + L.d) - (L.ok ? 0 : .1); L.x = L.fx + L.d * U * u; L.cy = L.fy + (e - L.fy) * u + Math.sin(u * PI) * (.7 + L.d * .25); if (u >= 1) land(L); } else if (L.mode === 'fall') { L.cy -= (1.2 + L.t * 9) * dt; if (L.t > .62) back(L); } });
  }

  /* ---------- 操作 ---------- */
  [0, 1].forEach(function (k) { var b = $('p' + k); b.addEventListener('pointerdown', function (e) { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { } b.classList.add('on'); press(k); }); ['pointerup', 'pointercancel'].forEach(function (n) { b.addEventListener(n, function () { b.classList.remove('on'); rel(A[k]); }); }); b.addEventListener('contextmenu', function (e) { e.preventDefault(); }); });
  function kk(e) { var c = e.code; return !team && (c === 'Space' || c === 'KeyL' || c === 'KeyA') ? 1 : c === 'KeyA' ? 0 : c === 'KeyL' ? 1 : -1; }
  addEventListener('keydown', function (e) { var k = kk(e); if (k < 0 || $('mask').hidden === false) return; e.preventDefault(); if (e.repeat) return; $('p' + k).classList.add('on'); press(k); }); addEventListener('keyup', function (e) { var k = kk(e); if (k < 0 || $('mask').hidden === false) return; $('p' + k).classList.remove('on'); rel(A[k]); }); addEventListener('blur', function () { A.forEach(function (L) { rel(L, true); }); });

  /* ---------- 卡片 ---------- */
  function pic() {   /* 按短跳近、按長跳遠 */
    var D = document.createElement('canvas'); D.id = 'pic'; D.width = 680; D.height = 230; var c = D.getContext('2d'); [0, 1].forEach(function (n) {
      c.save(); c.translate(n * 350, 0); c.fillStyle = '#8f95d6'; c.fillRect(0, 0, 330, 230); c.fillStyle = '#565a86'; c.strokeStyle = '#3B2F24'; c.lineWidth = 5; c.lineCap = c.lineJoin = 'round'; var x2 = n ? 268 : 168; [60, x2].forEach(function (x) { c.beginPath(); c.moveTo(x - 36, 128); c.lineTo(x + 36, 128); c.lineTo(x + 18, 172); c.lineTo(x - 18, 172); c.fill(); c.fillStyle = '#F4ECD8'; c.fillRect(x - 38, 120, 76, 12); c.fillStyle = '#565a86'; });
      c.setLineDash([3, 13]); c.beginPath(); c.moveTo(60, 84); c.quadraticCurveTo((60 + x2) / 2, n ? -22 : 14, x2, 84); c.stroke(); c.setLineDash([]); c.beginPath(); c.moveTo(x2 - 15, 70); c.lineTo(x2, 88); c.lineTo(x2 + 8, 66); c.stroke();
      c.fillStyle = '#fbf4e4'; c.beginPath(); c.ellipse(56, 92, 25, 17, 0, 0, 7); c.fill(); c.beginPath(); c.arc(80, 72, 13, 0, 7); c.fill(); c.lineWidth = 7; c.strokeStyle = '#fbf4e4'; c.beginPath(); c.moveTo(42, 100); c.lineTo(42, 117); c.moveTo(70, 100); c.lineTo(70, 117); c.stroke(); c.strokeStyle = '#a5743f'; c.lineWidth = 5; c.beginPath(); c.moveTo(78, 60); c.quadraticCurveTo(74, 46, 62, 46); c.stroke(); c.fillStyle = '#241b18'; c.beginPath(); c.arc(84, 70, 2.6, 0, 7); c.fill();
      c.fillStyle = '#2f5f9e'; c.strokeStyle = '#F4ECD8'; c.lineWidth = 4; var w = n ? 200 : 76; c.fillRect(40, 190, w, 22); c.strokeRect(40, 190, w, 22); c.restore(); }); return D;
  }
  function card(k, L) {
    var e = $('card'); $('mask').hidden = false; $('p0').hidden = $('p1').hidden = $('beat').hidden = true;
    if (k === 'menu') { e.innerHTML = '<h1>山羊跳節奏</h1><p>先聽一句節奏，照著長短跳過去。<br>按越久，跳越遠。</p><div class="row"><button class="btn main" data-l="1" data-t="1">兩隊比賽</button><button class="btn" data-l="1">一個人玩</button></div><div class="row" style="margin-top:10px"><button class="btn" data-l="2" data-t="1">第二關・兩隊</button><button class="btn" data-l="2">第二關・一個人</button></div><p class="note">電腦鍵盤：紅隊按 A，藍隊按 L<br>第 11 島玩法試作</p>'; e.querySelector('p').after(pic()); }
    else e.innerHTML = '<h1>' + (team ? (L.k ? '藍隊' : '紅隊') + '登上山頂' : k === 'win' ? '你先登上山頂' : '對手先到山頂') + '</h1><p>旗子 ' + A[0].flags + '：' + A[1].flags + '</p><div class="row"><button class="btn main" data-l="' + lv + '"' + (team ? ' data-t="1"' : '') + '>再比一次</button><button class="btn" ' + (lv === 1 && k === 'win' ? 'data-l="2"' + (team ? ' data-t="1"' : '') + '>第二關' : 'data-m="1">回選單') + '</button></div>';
  }
  $('card').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; b.blur(); b.dataset.m ? menu() : start(+b.dataset.l, !!b.dataset.t); });
  function menu() { st = 'menu'; timers = []; metro = false; $('beat').hidden = true; $('say').classList.remove('big'); A.forEach(function (L) { rel(L, true); }); $('info').hidden = true; card('menu'); } $('menu').onclick = function () { this.blur(); menu(); }; K.sound($('snd'));

  var base = new T.Vector3(), look = new T.Vector3();
  function fit() { K.size(R, cam); var w = innerWidth, h = innerHeight, tall = w < h, pad = tall ? Math.min(210, h * .25) + 74 : 8, pts = [[-4.9, -1.7, .9], [4.9, -1, .9], [-4.9, 7.6, -1.5], [4.7, 7.2, -1.5]], v = new T.Vector3(), d, k, ok, y; for (d = 11; d < 60; d += .5) { var best = false; for (y = -4; y < 7; y += .5) { look.set(0, y, -.7); cam.position.set(0, y + d * .16, d); cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); ok = true; for (k = 0; k < 4; k++) { v.set(pts[k][0], pts[k][1], pts[k][2]).project(cam); if (Math.abs(v.x) > 1 || v.y < -1 + 2 * pad / h || v.y > 1 - 2 * (tall ? 66 : 8) / h) ok = false; } if (ok) { best = true; break; } } if (best) break; } base.copy(cam.position); S.fog.near = base.z + 5; S.fog.far = base.z + 70; }
  addEventListener('resize', fit);

  var lt = 0, time = 0;
  function draw(dt) {
    time += dt; pulse = Math.max(0, pulse - dt * 2.2); moon.scale.setScalar(9 + pulse * 3.5);
    A.forEach(function (L) { var G = L.goat, u = G.userData, hop = L.mode === 'joy' ? Math.abs(Math.sin(L.t * 7)) * .5 : 0; G.position.set(L.x, L.cy + hop, L.z + .08); G.visible = true; var sq = L.mode === 'hold' ? Math.min(.26, L.t * .3) : 0; u.b.scale.set(1 + sq * .35, 1 - sq, 1 + sq * .35); u.b.rotation.z = L.mode === 'jump' ? .32 - L.t / FLY * .6 : L.mode === 'fall' ? -L.t * 5 : .02 * Math.sin(time * 3 + L.k); u.legs.forEach(function (l, n) { l.scale.y = 1 - sq * .8; l.rotation.z = L.mode === 'jump' ? (n < 2 ? .8 : -.8) : 0; }); u.b.position.y = -sq * .25; u.hd.rotation.z = .05 * Math.sin(time * 2 + L.k);
      L.led.forEach(function (o, n) { o.s += ((o.up || (L.hint && n === L.i) ? 1 : 0) - o.s) * Math.min(1, dt * 9); if (!o.last) { if (L.hint && n === L.i) o.g.visible = true; o.g.scale.setScalar(Math.max(.001, o.s)); } o.m.rotation.y = 0; });
      L.cloud.forEach(function (m, n) { var cx = X0 + .85 + n * .44, near = L.led.some(function (o, j) { return !o.last && (o.up || (L.hint && j === L.i)) && Math.abs(o.g.position.x - cx) < .42; }), aim = L.fog && !near ? .92 : 0; m.material.opacity += (aim - m.material.opacity) * Math.min(1, dt * 5); m.position.y = L.y + .0 + n * .077 + Math.sin(time * 1.3 + n) * .05; m.visible = m.material.opacity > .02; });
      L.flag.rotation.y = .25 * Math.sin(time * 3 + L.k); });
    tips.forEach(function (p) { p.t = Math.max(0, p.t - dt); p.e.style.opacity = p.t > 0 ? 1 : 0; });
    for (var k = 0; k < NP; k++) { var o = ps[k]; if (o.l > 0) { o.l -= dt; o.vy -= 7 * dt; o.x += o.vx * dt; o.y += o.vy * dt; O.position.set(o.x, o.y, o.z); O.rotation.set(o.l * 7, o.l * 9, 0); O.scale.setScalar(Math.max(.001, o.l * 1.3)); } else O.scale.setScalar(.0001); O.updateMatrix(); pm.setMatrixAt(k, O.matrix); } pm.instanceMatrix.needsUpdate = true;
    cam.position.set(base.x + Math.sin(time * .3) * .25, base.y, base.z); cam.lookAt(look); R.render(S, cam);
  }
  function loop(t) { var dt = Math.min(.05, (t - lt) / 1000 || 0); lt = t; step(dt); draw(dt); requestAnimationFrame(loop); }
  window.__goat = { step: step, start: start, press: press, rel: function (k) { rel(A[k]); }, get BEAT() { return BEAT; }, get: function () { return { st: st, bn: bn, P: P, A: A.map(function (L) { return { i: L.i, m: L.mode, t: L.t, f: L.flags, fails: L.fails }; }) }; } };
  pave(A[0], [1, 1, 2], true); pave(A[1], [1, 1, 2], true); fit(); menu(); if (q.get('lv')) start(+q.get('lv') === 2 ? 2 : 1, !!q.get('team')); requestAnimationFrame(loop);
})();
