/* try/ice：第 10 島的玩法試作（獨立小頁，遊戲進度不存；玩完一局給星星糖）。
   玩法概念參考「相同音符相撞，時值加倍」的推球遊戲；程式、圖、聲音都是自己做的。
   value＝拍數。?lv=1|2、?team=1 可直接開始。 */
(function () {
  'use strict';
  var T = window.THREE, $ = function (i) { return document.getElementById(i); }, PI = Math.PI, q = new URLSearchParams(location.search);
  var HW = 2.5, BACK = -4.6, LINE = 2.9, PAD = 4.15, MAXV = 15, SHOT = 11;
  var COL = { 0.5: '#f0a13a', 1: '#4fb27c', 1.5: '#3fa9b8', 2: '#4a86d8', 3: '#8a6fd6', 4: '#d9618c' };
  var RAD = { 0.5: .45, 1: .51, 1.5: .56, 2: .61, 3: .68, 4: .75 };
  var LV = [null,
    { name: '第一關', pool: [.5, .5, .5, 1, 1], start: [.5, 1, .5, 1, .5], want: [2, 1, 2, 4, 2], max: 22, mix: false, row: 2, every: 4, ice: [] },
    { name: '第二關', pool: [.5, .5, 1, 1, 1.5], start: [1, .5, 2, .5, 1], want: [1.5, 2, 3, 1.5, 4], max: 22, mix: true, row: 2, every: 4, ice: [[0, -1.5]] }];

  /* ---------- 聲音 ---------- */
  var ac = null, out = null, mute = false, SC = [523.25, 587.33, 659.25, 783.99, 880, 1046.5];
  function audio() { if (!ac) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = mute ? 0 : 1; out.connect(ac.destination); } if (ac.state !== 'running') ac.resume(); }
  function osc(type, f0, f1, at, len, vol) { if (!ac) return; var t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .03); }
  var BEAT = .55;
  function hold(f, beats) {   /* 合成的音：真的唱那麼多拍，每拍一聲輕輕的木魚 */
    if (!ac) return; var t = ac.currentTime + .02, L = beats * BEAT, g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .04); g.gain.setValueAtTime(.17, t + Math.max(.06, L - .09)); g.gain.linearRampToValueAtTime(0, t + L); g.connect(out);
    [[1, 1], [2, .09], [3, .05]].forEach(function (k) { var o = ac.createOscillator(), a = ac.createGain(); o.frequency.value = f * k[0]; a.gain.value = k[1]; o.connect(a).connect(g); o.start(t); o.stop(t + L + .05); });
    for (var b = 0; b < beats; b++) osc('triangle', 900, 700, b * BEAT, .07, .09);
  }
  function knock(v) { osc('sine', 1500 + Math.random() * 300, 900, 0, .07, Math.min(.16, v * .022)); osc('triangle', 320, 180, 0, .06, Math.min(.12, v * .016)); }

  /* ---------- 圖：音符、凱爾特編織圈 ---------- */
  function canvas(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; }
  function glyph(c, v, x, y, s, col) {   /* 音符自己畫，每支手機都一樣 */
    c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = c.strokeStyle = col; c.lineCap = 'round'; var dot = v === 1.5 || v === 3, b = dot ? v / 1.5 : v, open = b >= 2, ox = dot ? -7 : 0, hx = ox - (b === 4 ? 0 : 5), hy = b === 4 ? 0 : 22;
    c.save(); c.translate(hx, hy); c.rotate(-.35); c.beginPath(); c.ellipse(0, 0, b === 4 ? 21 : 16, b === 4 ? 13.5 : 11.5, 0, 0, 7); if (open) { c.lineWidth = 6.5; c.stroke(); } else c.fill(); c.restore();
    if (b < 4) { c.lineWidth = 5; c.beginPath(); c.moveTo(hx + 15.5, hy - 5); c.lineTo(hx + 15.5, -36); c.stroke(); }
    if (b < 1) { c.beginPath(); c.moveTo(hx + 14, -38); c.bezierCurveTo(hx + 18, -20, hx + 40, -18, hx + 29, 7); c.bezierCurveTo(hx + 33, -10, hx + 22, -14, hx + 14, -16); c.fill(); }
    if (dot) { c.beginPath(); c.arc(hx + 31, hy - 2, 5.5, 0, 7); c.fill(); } c.restore();
  }
  function knot(c, x, y, r, amp, n, w, dark, light) {   /* 兩股繩一上一下編成的圈 */
    var seg = n * 24, k, i; function P(s, u) { var a = u * 2 * PI, R = r + amp * Math.sin(a * n + s * PI); return [x + Math.cos(a) * R, y + Math.sin(a) * R]; }
    function run(s, a, b) { [[w + 4, dark], [w, light]].forEach(function (p) { c.lineWidth = p[0]; c.strokeStyle = p[1]; c.lineCap = 'butt'; c.beginPath(); for (i = a; i <= b; i++) { var o = P(s, i / seg); i === a ? c.moveTo(o[0], o[1]) : c.lineTo(o[0], o[1]); } c.stroke(); }); }
    run(0, 0, seg); run(1, 0, seg); for (k = 0; k < n * 2; k += 2) run(0, k * 12 - 5, k * 12 + 5);
  }
  function face(c, v, S) { var h = S / 2; c.clearRect(0, 0, S, S); c.fillStyle = COL[v]; c.beginPath(); c.arc(h, h, h, 0, 7); c.fill(); c.save(); c.scale(S / 256, S / 256); knot(c, 128, 128, 114, 6, 10, 4.5, 'rgba(40,40,80,.35)', '#fff6df'); c.fillStyle = '#FBF5E6'; c.beginPath(); c.arc(128, 128, 101, 0, 7); c.fill(); glyph(c, v, 128, 128, 2.15, '#33291f'); c.restore(); }

  /* ---------- 場景 ---------- */
  var R = new T.WebGLRenderer({ canvas: $('c'), antialias: true }); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  var S = new T.Scene(), cam = new T.PerspectiveCamera(34, 1, .1, 120); S.fog = new T.Fog('#4a4f9e', 36, 70);
  S.add(new T.HemisphereLight('#8f9cf0', '#4b4a94', .62)); var sun = new T.DirectionalLight('#ffd9a0', 1.0); sun.position.set(-6, 11, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 4; sun.shadow.bias = -.0006; var sc = sun.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 8; sc.bottom = -8; sc.far = 32; S.add(sun);
  function mat(c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .8 }, o || {})); }
  function mesh(g, m, p, x, y, z) { var o = new T.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = o.receiveShadow = true; (p || S).add(o); return o; }
  function tex(c) { var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
  function seed(n) { return function () { n = (n * 16807) % 2147483647; return n / 2147483647; }; } var rd = seed(77);

  var sky = new T.Mesh(new T.SphereGeometry(70, 24, 16), new T.MeshBasicMaterial({ side: T.BackSide, fog: false, toneMapped: false, map: tex(canvas(1024, 512, function (c) { var g = c.createLinearGradient(0, 0, 0, 300); g.addColorStop(0, '#1b2460'); g.addColorStop(.6, '#3a3f92'); g.addColorStop(.9, '#8077bd'); g.addColorStop(1, '#b9a0d2'); c.fillStyle = g; c.fillRect(0, 0, 1024, 512); for (var k = 0; k < 380; k++) { c.fillStyle = 'rgba(255,248,225,' + (.25 + rd() * .7) + ')'; c.beginPath(); c.arc(rd() * 1024, rd() * 250, .5 + rd() * 1.1, 0, 7); c.fill(); } })) })); S.add(sky);
  /* 不用 canvas 畫半透明漸層：iPhone 會加雜點 */
  function soft (w, h, f) { var d = new Uint8Array(w * h * 4), k = 0; for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) f((x + .5) / w, (y + .5) / h).forEach(function (v) { d[k++] = Math.max(0, Math.min(255, v * 255)); }); var t = new T.DataTexture(d, w, h, T.RGBAFormat); t.encoding = T.sRGBEncoding; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; }
  var aur = [], at = soft(256, 64, function (u, v) { var x = u * 512, a = Math.max(.05, .35 + .35 * Math.sin(x * .05) * Math.sin(x * .017 + 1) + .2 * Math.sin(x * .21)) * Math.min(1, Math.min(x, 511 - x) / 70), k = v < .14 ? v / .14 : v < .5 ? 1 - (v - .14) / .72 : .5 * (1 - (v - .5) * 2), m = Math.max(0, v - .14) * 1.15; return [.5 + m * .2, 1 - m * .5, .8 + m * .2, a * k]; });
  [[-2.6, 2.4, 0], [.6, 2, 2]].forEach(function (o) { var g = new T.PlaneGeometry(4.9, o[1], 40, 1), m = new T.Mesh(g, new T.MeshBasicMaterial({ map: at, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: false, toneMapped: false })); m.rotation.x = -PI / 2; m.position.set(0, .008, o[0]); m.userData.p = o[2]; g.userData = { y: g.attributes.position.array.slice() }; S.add(m); aur.push(m); });

  function oval(w, a, b, r) { var s = new T.Shape(); s.moveTo(-w + r, a); s.lineTo(w - r, a); s.quadraticCurveTo(w, a, w, a + r); s.lineTo(w, b - r); s.quadraticCurveTo(w, b, w - r, b); s.lineTo(-w + r, b); s.quadraticCurveTo(-w, b, -w, b - r); s.lineTo(-w, a + r); s.quadraticCurveTo(-w, a, -w + r, a); return s; }
  /* 雪地中間挖出冰湖，邊緣圓圓的 */
  var snow = mat('#8c97d8', { roughness: .95 }), sh = new T.Shape(); sh.absarc(0, 0, 26, 0, 2 * PI); var hole = oval(HW + .05, -5.15, -BACK + .05, .7); sh.holes.push(new T.Path(hole.getPoints(8))); var sg = new T.ExtrudeGeometry(sh, { depth: .34, bevelEnabled: true, bevelSize: .16, bevelThickness: .14, bevelSegments: 3, curveSegments: 24 }); sg.rotateX(-PI / 2); mesh(sg, snow, S, 0, -.22, 0);
  var it = tex(canvas(512, 1024, function (c) { var g = c.createLinearGradient(0, 0, 0, 1024); g.addColorStop(0, '#4d8fd0'); g.addColorStop(.5, '#74b6e4'); g.addColorStop(1, '#9fd4ec'); c.fillStyle = g; c.fillRect(0, 0, 512, 1024); var k, j; for (k = 0; k < 26; k++) { var x = rd() * 512, y = rd() * 1024, a = rd() * 7; c.strokeStyle = 'rgba(255,255,255,' + (.18 + rd() * .3) + ')'; c.lineWidth = .8 + rd() * 1.6; c.beginPath(); c.moveTo(x, y); for (j = 0; j < 6; j++) { a += (rd() - .5) * .9; x += Math.cos(a) * 34; y += Math.sin(a) * 34; c.lineTo(x, y); } c.stroke(); } for (k = 0; k < 60; k++) { c.fillStyle = 'rgba(255,255,255,' + rd() * .22 + ')'; c.beginPath(); c.arc(rd() * 512, rd() * 1024, 2 + rd() * 7, 0, 7); c.fill(); } c.globalAlpha = .5; knot(c, 256, 440, 118, 15, 8, 9, 'rgba(70,130,180,.35)', '#eefaff'); knot(c, 256, 440, 62, 11, 5, 7, 'rgba(70,130,180,.35)', '#eefaff'); }));
  var ice = mesh(new T.PlaneGeometry(HW * 2 + .5, 10.2), mat('#ffffff', { map: it, roughness: .18, metalness: .05 }), S, 0, 0, .25); ice.rotation.x = -PI / 2;
  var line = new T.Mesh(new T.PlaneGeometry(HW * 2, .3), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex(canvas(512, 32, function (c) { [0, 1].forEach(function (s) { c.beginPath(); for (var x = 0; x <= 512; x += 4) c.lineTo(x, 16 + 8 * Math.sin(x / 512 * 18 * PI + s * PI)); c.lineWidth = 6; c.strokeStyle = '#A63D2A'; c.stroke(); }); })) })); line.rotation.x = -PI / 2; line.position.set(0, .012, LINE); S.add(line);

  var ig = new T.OctahedronGeometry(.5), im = [mat('#cfeefa', { roughness: .15, emissive: '#3d6fa0', emissiveIntensity: .35, flatShading: true }), mat('#dccbf5', { roughness: .15, emissive: '#6a4f9c', emissiveIntensity: .3, flatShading: true })];
  function flower(p, x, z, s) { var g = new T.Group(); g.position.set(x, 0, z); g.scale.setScalar(s); p.add(g); [[8, .42, .95, .5], [6, .22, .5, .85]].forEach(function (L, n) { for (var k = 0; k < L[0]; k++) { var a = k / L[0] * 2 * PI + n * .3, h = new T.Group(); h.rotation.y = a; g.add(h); h.position.y = .62; var m = mesh(ig, im[(k + n) % 2], h, 0, .1 + n * .14, L[1]); m.scale.set(.3, L[2], .18); m.rotation.x = PI / 2 - L[3]; } }); var c = mesh(ig, im[0], g, 0, .95, 0); c.scale.set(.2, .5, .2); var st = mesh(new T.CylinderGeometry(.05, .09, .65, 6), im[0], g, 0, .3, 0); st.castShadow = false; mesh(new T.CylinderGeometry(.5, .56, .14, 7), im[0], g, 0, .07, 0); return g; }
  [[-3.7, -3.4, .8], [3.6, -1.6, .9], [-3.5, 1.2, .7], [3.9, 2.6, .65], [-4.8, -1.1, 1.1], [5, -3.9, 1]].forEach(function (f) { flower(S, f[0], f[1], f[2]).position.y = .25; });
  (function () { var tr = mat('#5b4a55'), gr = mat('#2d6474'), N = [[-5.6, -6.5, 1.3], [-7.6, -4.2, 1.6], [5.9, -6.9, 1.4], [7.9, -4.6, 1.7], [-3.9, -8.8, 1.1], [3.6, -9.2, 1.2], [0, -10.6, 1.35], [-8.8, 0, 1.5], [8.8, .4, 1.4], [-7, 4, 1.2], [7.2, 4.4, 1.2]]; N.forEach(function (n) { var g = new T.Group(); g.position.set(n[0], .2, n[1]); g.scale.setScalar(n[2]); S.add(g); mesh(new T.CylinderGeometry(.13, .18, .7, 7), tr, g, 0, .3, 0); [[1, 1.2, .95], [.78, 1.05, 1.6], [.52, .95, 2.2]].forEach(function (c) { mesh(new T.ConeGeometry(c[0], c[1], 9), gr, g, 0, c[2], 0); var w = mesh(new T.ConeGeometry(c[0] * .72, c[1] * .62, 9), snow, g, 0, c[2] + c[1] * .22, 0); w.castShadow = false; }); }); })();

  var gt = soft(64, 64, function (u, v) { var r = Math.min(1, Math.hypot(u - .5, v - .5) * 2); return [1, .8 - .12 * r, .47 - .15 * r, .34 * Math.pow(1 - r, 2.4)]; });
  [[-3.15, -4.3], [3.15, -4.3], [-3.2, 3.4], [3.2, 3.4]].forEach(function (p) {   /* 木燈柱：和其他島同一種暖光 */
    var g = new T.Group(), w = mat('#6b4630'); g.position.set(p[0], .2, p[1]); S.add(g); mesh(new T.CylinderGeometry(.06, .08, 1.3, 7), w, g, 0, .65, 0); var l = mesh(new T.CylinderGeometry(.17, .14, .32, 6), new T.MeshBasicMaterial({ color: '#ffdf94', toneMapped: false }), g, 0, 1.42, 0); l.castShadow = false; mesh(new T.ConeGeometry(.27, .2, 6), w, g, 0, 1.68, 0);
    var s = new T.Sprite(new T.SpriteMaterial({ map: gt, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); s.scale.setScalar(1.9); s.position.y = 1.42; g.add(s); var f = new T.Mesh(new T.PlaneGeometry(3.6, 3.6), new T.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })); f.rotation.x = -PI / 2; f.position.y = .15; g.add(f); });

  function penguin() {   /* 照圖鑑：深灰背、白臉白肚、粉頰、灰嘴 */
    var g = new T.Group(), b = new T.Group(), dk = mat('#2b2b38'), wh = mat('#fbf7ee'), gy = mat('#4a4652'); g.add(b); var bd = mesh(new T.SphereGeometry(.5, 24, 18), dk, b, 0, .56, 0); bd.scale.set(1, 1.1, .9); var be = mesh(new T.SphereGeometry(.45, 24, 18), wh, b, 0, .52, .1); be.scale.set(.95, 1.08, .9); var hd = mesh(new T.SphereGeometry(.4, 24, 18), dk, b, 0, 1.2, 0); hd.scale.set(1.08, 1, 1);
    [-1, 1].forEach(function (s) { var f = mesh(new T.SphereGeometry(.24, 18, 14), wh, b, s * .17, 1.15, .215); f.scale.set(1, 1.1, .82); mesh(new T.SphereGeometry(.055, 12, 9), new T.MeshBasicMaterial({ color: '#1f1a1c' }), b, s * .18, 1.21, .39); mesh(new T.SphereGeometry(.018, 8, 6), new T.MeshBasicMaterial({ color: '#fff' }), b, s * .18 + .02, 1.235, .44); var c = mesh(new T.SphereGeometry(.06, 10, 8), mat('#f5aea4'), b, s * .285, 1.1, .35); c.scale.z = .4; var w = new T.Group(); w.position.set(s * .45, .85, 0); b.add(w); var wm = mesh(new T.SphereGeometry(.3, 14, 10), dk, w, s * .07, -.22, 0); wm.scale.set(.28, 1, .6); w.rotation.z = s * .3; b.userData['w' + (s > 0 ? 1 : 0)] = w; var ft = mesh(new T.SphereGeometry(.15, 12, 8), gy, g, s * .2, .06, .2); ft.scale.set(1, .4, 1.3); });
    var bk = mesh(new T.ConeGeometry(.085, .2, 10), gy, b, 0, 1.12, .47); bk.rotation.x = PI / 2; bk.scale.y = 1; g.userData.b = b; return g;
  }
  var pens = [0, 1].map(function (k) { var g = penguin(); g.scale.setScalar(1.05); g.position.set(k ? 1.35 : -1.35, .2, BACK - .75); S.add(g); return { g: g, want: 0, hop: 0, wait: 0, x: k ? 1.35 : -1.35, gate: null, el: $('w' + k) }; });

  var ga = tex(canvas(256, 256, function (c) { var g = c.createRadialGradient(128, 128, 20, 128, 128, 120); g.addColorStop(0, 'rgba(255,226,150,.75)'); g.addColorStop(1, 'rgba(255,214,130,.12)'); c.fillStyle = g; c.beginPath(); c.arc(128, 128, 104, 0, 7); c.fill(); knot(c, 128, 128, 104, 12, 8, 8, '#7a5520', '#ffe9a8'); }));
  pens.forEach(function (p) { p.gate = new T.Mesh(new T.CircleGeometry(.98, 32, 0, PI), new T.MeshBasicMaterial({ map: ga, transparent: true, depthWrite: false, toneMapped: false })); p.gate.rotation.set(-PI / 2, 0, PI); p.gate.position.set(p.x, .02, BACK - .42); p.gate.scale.set(1, 1.25, 1); S.add(p.gate); });

  var prof = [[0, 0], [.9, 0], [1, .1], [1, .24], [.93, .32], [0, .32]].map(function (p) { return new T.Vector2(p[0], p[1]); }), pg = new T.LatheGeometry(prof, 36), fg = new T.CircleGeometry(.93, 36), MF = {}, MB = {}; fg.rotateX(-PI / 2);
  Object.keys(COL).forEach(function (v) { MF[v] = mat('#ffffff', { map: tex(canvas(256, 256, function (c) { face(c, +v, 256); })), roughness: .5 }); MB[v] = mat(COL[v], { roughness: .25, emissive: COL[v], emissiveIntensity: .18 }); });
  function disc(v) { var g = new T.Group(); mesh(pg, MB[v], g); var f = mesh(fg, MF[v], g, 0, .326, 0); f.castShadow = false; g.userData.r = RAD[v]; return g; }

  /* 碎冰、極光圈 */
  var NP = 90, pt = [], pm = new T.InstancedMesh(new T.OctahedronGeometry(.07), new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), NP), O = new T.Object3D(), pi = 0; pm.frustumCulled = false; S.add(pm); for (var i0 = 0; i0 < NP; i0++) { pt.push({ l: 0 }); pm.setColorAt(i0, new T.Color('#fff')); }
  function burst(x, z, c, n) { var C = new T.Color(c); for (var k = 0; k < n; k++) { var a = Math.random() * 7, s = 1 + Math.random() * 3; pt[pi] = { x: x, y: .4, z: z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 2 + Math.random() * 3, l: .9 }; pm.setColorAt(pi, k % 3 ? C : new T.Color('#fff8e0')); pi = (pi + 1) % NP; } pm.instanceColor.needsUpdate = true; }
  var rings = [0, 1, 2, 3].map(function () { var m = new T.Mesh(new T.RingGeometry(.9, 1, 48), new T.MeshBasicMaterial({ color: '#fff6c8', transparent: true, depthWrite: false, toneMapped: false })); m.rotation.x = -PI / 2; m.visible = false; S.add(m); return { m: m, t: 9, L: 1, b: null }; }), rk = 0;
  function ring(b) { var r = rings[rk++ % 4]; r.b = b; r.t = 0; r.L = b.v * BEAT; r.m.visible = true; }

  var dots = [], dg = new T.SphereGeometry(.07, 10, 8), dm = new T.MeshBasicMaterial({ color: '#3a4aa0', toneMapped: false }); for (i0 = 0; i0 < 9; i0++) { var d0 = new T.Mesh(dg, dm); d0.visible = false; S.add(d0); dots.push(d0); }
  var pad = new T.Mesh(new T.CircleGeometry(.85, 40), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex(canvas(256, 256, function (c) { knot(c, 128, 128, 104, 13, 8, 8, '#33528f', '#fff3d0'); })) })); pad.rotation.x = -PI / 2; pad.position.set(0, .015, PAD); S.add(pad);

  /* ---------- 規則 ---------- */
  var st = 'menu', lv = 1, team = false, turn = 0, score = [0, 0], hearts = 3, done = 0, wi = 0, bodies = [], cur = null, nxt = .5, shots = 0, left = SHOT, cool = 0, aim = null, slow = 0, shake = 0, blocks = [], first = true, chain = 0, stats = { merge: 0, max: 0 };
  function L() { return LV[lv]; }
  function pick(a) { return a[Math.random() * a.length | 0]; }
  function join(a, b) { if (a === b) { return a === 4 ? 'pop' : RAD[a * 2] ? a * 2 : a * 2 > 4 ? 'pop' : 0; } return L().mix && RAD[a + b] ? a + b : 0; }
  function add(v, x, z) { var g = disc(v); S.add(g); var b = { v: v, x: x, z: z, vx: 0, vz: 0, r: RAD[v], g: g, s: .2, sh: 0, live: true, n: 0 }; bodies.push(b); return b; }
  function kill(b) { b.live = false; S.remove(b.g); bodies.splice(bodies.indexOf(b), 1); }
  function say(t) { var e = $('say'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  function rest() { $('rest').textContent = team ? '' : '還有 ' + (L().max - shots) + ' 顆'; }
  function load() { rest(); cur = disc(nxt); cur.userData.v = nxt; cur.position.set(0, 0, PAD); cur.scale.setScalar(.01); S.add(cur); nxt = pick(L().pool); face($('nx').getContext('2d'), nxt, 128); left = SHOT; }
  function nextWant(p) { p.want = 0; p.el.hidden = true; if (team || wi < L().want.length) { var w = L().want, n = w[wi % w.length], o = pens[0] === p ? pens[1] : pens[0]; if (n === o.want) { for (var k = 1; k < w.length && n === o.want; k++) n = team ? w[(wi + k) % w.length] : n; } wi++; p.want = n; p.wait = .7; } }
  function hud() {
    var e = $('info'); e.hidden = false; if (team) e.innerHTML = '<span class="t0">紅隊 <b>' + score[0] + '</b></span><span>' + (turn ? '▶' : '◀') + '</span><span class="t1"><b>' + score[1] + '</b> 藍隊</span>';
    else { var h = ''; for (var k = 0; k < 3; k++) h += '<svg viewBox="0 0 24 24" style="' + (k < hearts ? 'color:#2f6fa8' : 'opacity:.22') + '"><path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M9 4l3 2 3-2M9 20l3-2 3 2"/></svg>'; e.innerHTML = '<span>企鵝 <b>' + done + '／' + L().want.length + '</b></span><span aria-label="還有 ' + hearts + ' 次機會">' + h + '</span>'; }
  }
  function start(n, t) {
    audio(); lv = n; team = t; turn = 0; score = [0, 0]; hearts = 3; done = 0; wi = 0; shots = 0; first = true; chain = 0; stats = { merge: 0, max: 0 }; aim = null; bodies.slice().forEach(kill); if (cur) S.remove(cur); blocks.forEach(function (b) { S.remove(b.g); });
    blocks = L().ice.map(function (p) { var g = flower(S, p[0], p[1], .62); return { x: p[0], z: p[1], r: .34, g: g, k: 0 }; });
    L().start.forEach(function (v, k) { add(v, -1.8 + k * .9 + (Math.random() - .5) * .12, -2.7 + (k % 2) * 1.05); }); pens.forEach(nextWant); nxt = L().pool[0]; load(); st = 'play'; $('mask').hidden = true; $('next').hidden = $('clock').style.display = ''; $('next').hidden = false; $('clock').removeAttribute('hidden'); hud(); fit(); if (n === 2) say('不一樣的，也能合？');
  }
  function fire(dx, dz, p) {
    if (!cur || st !== 'play') return; var b = add(cur.userData.v, cur.position.x, PAD); b.s = 1; b.vx = dx * p; b.vz = dz * p; b.fresh = true; S.remove(cur); cur = null; shots++; cool = 1.1; chain = 0; first = false; osc('sine', 240, 620, 0, .2, .12);
  }
  function wave() {   /* 冰面往前漂一排，後面補新的 */
    bodies.forEach(function (b) { b.sh += .85; }); var n = L().row, k; for (k = 0; k < n; k++) { var b = add(pick(L().pool), (k - (n - 1) / 2) * (n > 2 ? 1.6 : 2.6) + (Math.random() - .5) * .8, BACK + .55); b.s = .05; } say('冰面漂過來了'); osc('triangle', 130, 70, 0, .5, .25); shake = .25;
  }
  function serve(b) {   /* 有企鵝在等這個長度，就來接走 */
    for (var k = 0; k < 2; k++) { var p = pens[k]; if (p.want === b.v && !b.go && p.wait <= 0 && Math.abs(b.x - p.x) < GATE && b.z < BACK + b.r + .2) { b.go = p; b.hold = .25; hold(SC[4], b.v); p.want = 0; p.el.hidden = true; p.hop = 1.6; done++; if (team) score[turnOf]++; hud(); return true; } } return false;
  }
  var turnOf = 0, GATE = .95;
  function pull(dt) {   /* 長度對了又靠近企鵝：冰面輕輕把它帶過去 */
    bodies.forEach(function (b) { if (b.go) return; pens.forEach(function (p) { if (p.want !== b.v || p.wait > 0) return; var dx = p.x - b.x, dz = BACK + b.r - b.z, d = Math.hypot(dx, dz); if (d < 2.3 && d > .02) { b.vx += dx / d * 9 * dt; b.vz += dz / d * 9 * dt; } }); });
  }
  function merge(a, b, v) {
    var x = (a.x * a.v + b.x * b.v) / (a.v + b.v), z = (a.z * a.v + b.z * b.v) / (a.v + b.v), vx = (a.vx + b.vx) * .32, vz = (a.vz + b.vz) * .32; kill(a); kill(b); stats.merge++; chain++; slow = .07;
    if (v === 'pop') { burst(x, z, '#8affd0', 40); shake = .35; bodies.forEach(function (o) { var dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz) || 1; if (d < 2.6) { o.vx += dx / d * (3 - d) * 2.4; o.vz += dz / d * (3 - d) * 2.4; } }); [0, 2, 4, 5].forEach(function (k, n) { osc('sine', SC[k], SC[k], n * .08, .6, .13); }); say('太長了，化成極光'); return; }
    var n = add(v, x, z); n.vx = vx; n.vz = vz; n.s = 1.5; stats.max = Math.max(stats.max, v); burst(x, z, COL[v], 16); ring(n); hold(SC[Math.min(5, chain)], v); if (chain > 1) say('連合 ' + chain + ' 次');
  }
  function end(win) { if (st !== 'play') return; st = 'end'; if (window.OLMPlay) OLMPlay.done('ice'); setTimeout(function () { card(win ? 'win' : 'lose'); }, win ? 900 : 700); [0, 2, 3, 5].forEach(function (k, n) { osc('sine', win ? SC[k] : SC[3 - Math.min(3, n)] / 2, win ? SC[k] : SC[3 - Math.min(3, n)] / 2, n * .14, .5, .14); }); }

  function phys(h) {
    var i, j, k, a, b, dx, dz, d, m;
    for (i = 0; i < bodies.length; i++) { b = bodies[i]; if (b.go) continue; if (b.sh > 0) { m = Math.min(b.sh, h * 1.6); b.sh -= m; b.z += m; } var sp = Math.hypot(b.vx, b.vz), ns = Math.max(0, sp * Math.exp(-.62 * h) - 1.5 * h); if (sp) { b.vx *= ns / sp; b.vz *= ns / sp; } b.x += b.vx * h; b.z += b.vz * h;
      if (b.x < -HW + b.r) { b.x = -HW + b.r; if (b.vx < 0) { knock(-b.vx); b.vx *= -.74; } } if (b.x > HW - b.r) { b.x = HW - b.r; if (b.vx > 0) { knock(b.vx); b.vx *= -.74; } } if (b.z < BACK + b.r) { b.z = BACK + b.r; if (b.vz < 0) { knock(-b.vz); b.vz *= -.5; } }
      for (k = 0; k < blocks.length; k++) { a = blocks[k]; dx = b.x - a.x; dz = b.z - a.z; d = Math.hypot(dx, dz); if (d < a.r + b.r) { dx /= d || 1; dz /= d || 1; b.x = a.x + dx * (a.r + b.r); b.z = a.z + dz * (a.r + b.r); m = b.vx * dx + b.vz * dz; if (m < 0) { b.vx -= 1.6 * m * dx; b.vz -= 1.6 * m * dz; knock(-m); if (m < -1) { a.k = 1; osc('sine', 1800, 1800, 0, .5, .05); } } } } }
    for (i = 0; i < bodies.length; i++) for (j = i + 1; j < bodies.length; j++) { a = bodies[i]; b = bodies[j]; if (a.go || b.go) continue; dx = b.x - a.x; dz = b.z - a.z; d = Math.hypot(dx, dz) || .001; var rr = a.r + b.r; if (d > rr + .01) continue; var v = join(a.v, b.v); if (v) { merge(a, b, v); return; }
      dx /= d; dz /= d; var ma = a.r * a.r, mb = b.r * b.r, ov = rr - d; if (ov > 0) { a.x -= dx * ov * mb / (ma + mb); a.z -= dz * ov * mb / (ma + mb); b.x += dx * ov * ma / (ma + mb); b.z += dz * ov * ma / (ma + mb); } m = (b.vx - a.vx) * dx + (b.vz - a.vz) * dz; if (m < 0) { var J = -1.9 * m / (1 / ma + 1 / mb); a.vx -= J * dx / ma; a.vz -= J * dz / ma; b.vx += J * dx / mb; b.vz += J * dz / mb; if (m < -.3) knock(-m); } }
  }
  function moving() { return bodies.some(function (b) { return !b.go && (b.sh > .01 || Math.hypot(b.vx, b.vz) > .06); }); }

  function step(dt) {
    if (st !== 'play') return; if (slow > 0) { slow -= dt; dt *= .25; } turnOf = turn; for (var n = 0; n < 4; n++) phys(dt / 4);
    bodies.slice().forEach(function (b) { if (!b.go) return; b.hold -= dt; if (b.hold > 0) return; var p = b.go, dx = p.x - b.x, dz = BACK + .2 - b.z, d = Math.hypot(dx, dz), m = Math.min(d, dt * 9); b.x += dx / (d || 1) * m; b.z += dz / (d || 1) * m; if (d < .25) { burst(b.x, b.z, '#ffd977', 18); kill(b); p.hop = 1; osc('sine', 1046, 1568, 0, .25, .12); nextWant(p); } });
    pens.forEach(function (p) { if (p.wait > 0) { p.wait -= dt; if (p.wait <= 0 && p.want) { p.el.innerHTML = p.want + '<small>拍</small>'; p.el.hidden = false; } } });
    pull(dt); bodies.slice().forEach(serve);
    var busy = bodies.some(function (b) { return b.go; });
    if (!team && done >= L().want.length && !busy) return end(true); if (team && Math.max(score[0], score[1]) >= 4 && !busy) return end(true);
    if (!cur) { cool -= dt; if (cool <= 0 && !moving()) {
      var over = bodies.filter(function (b) { return !b.go && b.z > LINE - .05; }); if (over.length) { over.forEach(function (b) { burst(b.x, b.z, '#bfe6ff', 12); kill(b); }); shake = .3; osc('sine', 420, 90, 0, .5, .2); say('越過紅線，沉下去了'); if (!team) { hearts--; hud(); if (!hearts) return end(false); } cool = .7; return; }
      if (shots && shots % L().every === 0 && !wave.done) { wave.done = true; wave(); cool = .6; return; } wave.done = false; if (!team && shots >= L().max) { if (busy || bodies.some(function (b) { return b.sh > .01; })) return; return end(false); } if (team && shots) { turn = 1 - turn; hud(); } load(); } }
    else { var s = cur.scale.x / RAD[cur.userData.v]; cur.scale.setScalar(RAD[cur.userData.v] * Math.min(1, s + dt * 5)); if (!first) left -= dt; if (left <= 0) { var p = aim && aim.p > 2 ? aim : { dx: 0, dz: -1, p: 5 }; aim = null; say('滑出去了'); fire(p.dx, p.dz, p.p); } }
  }

  /* ---------- 操作：往後拉再放手；電腦也可用 ← → 和空白鍵 ---------- */
  var ray = new T.Raycaster(), gp = new T.Plane(new T.Vector3(0, 1, 0), 0), hit = new T.Vector3(), from = null, key = { a: 0, p: -1 };
  function at3(e) { ray.setFromCamera({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }, cam); return ray.ray.intersectPlane(gp, hit) ? { x: hit.x, z: hit.z } : null; }
  $('c').addEventListener('pointerdown', function (e) { audio(); if (st !== 'play' || !cur) return; from = at3(e); if (from) { try { $('c').setPointerCapture(e.pointerId); } catch (x) { } } });
  $('c').addEventListener('pointermove', function (e) { if (!from || !cur) return; var p = at3(e); if (!p) return; var dx = from.x - p.x, dz = from.z - p.z, d = Math.hypot(dx, dz); if (d < .12 || dz > -.03) { aim = null; return; } aim = { dx: dx / d, dz: dz / d, p: Math.min(MAXV, 3 + d * 6.5) }; });
  function up(e) { if (from && aim && cur && e.type === 'pointerup') fire(aim.dx, aim.dz, aim.p); from = null; aim = null; } $('c').addEventListener('pointerup', up); $('c').addEventListener('pointercancel', up);
  addEventListener('keydown', function (e) { if (st !== 'play' || e.target.tagName === 'BUTTON' || !cur) return; if (e.key === 'ArrowLeft') key.a = Math.max(-1.2, key.a - .05); else if (e.key === 'ArrowRight') key.a = Math.min(1.2, key.a + .05); else if (e.key === ' ') { if (key.p < 0) { audio(); key.p = 0; } } else return; e.preventDefault(); keyAim(); });
  function keyAim() { aim = { dx: Math.sin(key.a), dz: -Math.cos(key.a), p: key.p < 0 ? 6 : 3 + 12 * (.5 - .5 * Math.cos(key.p * 2.4)) }; }
  addEventListener('keyup', function (e) { if (e.key === ' ' && key.p >= 0) { keyAim(); if (cur && st === 'play') fire(aim.dx, aim.dz, aim.p); key.p = -1; aim = null; } });

  /* ---------- 說明卡 ---------- */
  function pic() {   /* 圖：拉、推、合（音符用真的棋子畫） */
    var D = document.createElement('canvas'); D.id = 'pic'; D.width = 680; D.height = 250; var c = D.getContext('2d'); function st1(v, x, y, s) { c.drawImage(canvas(256, 256, function (k) { face(k, v, 256); }), x - s, y - s, s * 2, s * 2); }
    c.fillStyle = '#8cc6ea'; [0, 232, 464].forEach(function (x) { c.fillRect(x, 10, 216, 230); }); c.strokeStyle = c.fillStyle = '#3B2F24'; c.lineWidth = 6; c.lineCap = c.lineJoin = 'round';
    function arrow(x, y, a, n) { c.save(); c.translate(x, y); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.lineTo(n, 0); c.moveTo(n - 12, -11); c.lineTo(n, 0); c.lineTo(n - 12, 11); c.stroke(); c.restore(); }
    st1(1, 100, 130, 42); arrow(122, 76, -1.1, 44); c.setLineDash([2, 13]); c.beginPath(); c.moveTo(82, 178); c.lineTo(66, 206); c.stroke(); c.setLineDash([]); c.save(); c.translate(56, 204); c.fillStyle = '#F4ECD8'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(9, -20); c.quadraticCurveTo(20, -24, 20, -12); c.lineTo(15, 6); c.quadraticCurveTo(34, 10, 30, 28); c.lineTo(-8, 28); c.quadraticCurveTo(-22, 18, -14, 4); c.closePath(); c.fill(); c.stroke(); c.restore(); c.lineWidth = 6;
    st1(1, 302, 62, 36); st1(1, 376, 62, 36); arrow(339, 108, PI / 2, 26); st1(2, 339, 188, 44);
    c.fillStyle = '#2b2b38'; c.beginPath(); c.ellipse(572, 80, 42, 54, 0, 0, 7); c.fill(); c.fillStyle = '#fbf7ee'; c.beginPath(); c.ellipse(560, 62, 14, 17, 0, 0, 7); c.ellipse(584, 62, 14, 17, 0, 0, 7); c.fill(); c.beginPath(); c.ellipse(572, 102, 29, 29, 0, 0, 7); c.fill(); c.fillStyle = '#1f1a1c'; c.beginPath(); c.arc(561, 61, 4, 0, 7); c.arc(583, 61, 4, 0, 7); c.fill(); c.beginPath(); c.moveTo(566, 70); c.lineTo(578, 70); c.lineTo(572, 78); c.fill(); st1(2, 572, 204, 32); arrow(620, 200, -PI / 2, 60); return D;
  }
  function card(k) {
    var e = $('card'); $('mask').hidden = false; $('next').hidden = true; $('clock').setAttribute('hidden', ''); pens.forEach(function (p) { p.el.hidden = true; });
    if (k === 'menu') { e.innerHTML = '<h1>冰湖推音符</h1><p>往後拉，放手推出去。<br>合成企鵝要的長度，推到牠面前。</p><div class="row"><button class="btn main" data-l="1">第一關</button><button class="btn" data-l="2">第二關</button></div><div class="row" style="margin-top:10px"><button class="btn" data-l="1" data-t="1">兩隊輪流推</button></div><p class="note">第 10 島玩法試作</p>'; e.querySelector('p').after(pic()); }
    else if (k === 'win') e.innerHTML = '<h1>' + (team ? (score[0] > score[1] ? '紅隊' : '藍隊') + '先送到 4 隻' : '企鵝都拿到了') + '</h1><p>推了 ' + shots + ' 顆，合成 ' + stats.merge + ' 次。</p><div class="row">' + (team ? '<button class="btn main" data-l="' + lv + '" data-t="1">再比一次</button><button class="btn" data-l="' + (3 - lv) + '" data-t="1">換第' + (lv === 1 ? '二' : '一') + '關比</button>' : lv === 1 ? '<button class="btn main" data-l="2">第二關</button><button class="btn" data-l="1">再玩一次</button>' : '<button class="btn main" data-l="2">再玩一次</button>') + '</div>';
    else e.innerHTML = '<h1>' + (hearts ? '音符推完了' : '冰面擠滿了') + '</h1><p>有 ' + done + ' 隻企鵝拿到音符。</p><div class="row"><button class="btn main" data-l="' + lv + '">再試一次</button><button class="btn" data-m="1">回選單</button></div>';
  }
  $('card').addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; b.dataset.m ? menu() : start(+b.dataset.l, !!b.dataset.t); b.blur(); });
  function menu() { st = 'menu'; $('info').hidden = true; aim = null; card('menu'); } $('menu').onclick = function () { this.blur(); menu(); }; $('snd').onclick = function () { this.blur(); audio(); mute = !mute; if (out) out.gain.value = mute ? 0 : 1; $('wave').setAttribute('d', mute ? 'M17 9.5l5 5M22 9.5l-5 5' : 'M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11'); };

  /* ---------- 鏡頭：冰湖整個要看得到 ---------- */
  var base = new T.Vector3(), look = new T.Vector3();
  function fit() { var w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, Math.sqrt(1.9e6 / (w * h)), 2)); R.setSize(w, h, false); cam.aspect = w / h; var tall = w < h, el = tall ? .98 : .7, tz = -.2; look.set(0, 0, tz); var pts = [[-HW - .15, 0, PAD + .8], [HW + .15, 0, PAD + .8], [-HW - .3, 0, BACK], [HW + .3, 0, BACK], [0, 1.9, BACK - .7]], v = new T.Vector3(), d, k; for (d = 8; d < 45; d += .4) { cam.position.set(0, Math.sin(el) * d, tz + Math.cos(el) * d); cam.lookAt(look); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); var ok = true; for (k = 0; k < 5; k++) { v.set(pts[k][0], pts[k][1], pts[k][2]).project(cam); if (Math.abs(v.x) > .99 || v.y < -.97 || v.y > 1 - 2 * (tall ? 106 : 44) / h) ok = false; } if (ok) break; } base.copy(cam.position); cam.far = 130; cam.updateProjectionMatrix(); }
  addEventListener('resize', fit);

  var last = 0, time = 0, v3 = new T.Vector3();
  function draw(dt) {
    time += dt; var k;
    bodies.forEach(function (b) { b.s += (1 - b.s) * Math.min(1, dt * 11); b.g.position.set(b.x, b.go && b.hold <= 0 ? .25 : 0, b.z); var s = b.r * b.s; b.g.scale.set(s, .55 + .12 * (b.s - 1), s); var hot = b.z > LINE - .9 && !b.go; b.g.rotation.z = hot ? Math.sin(time * 30) * .03 : 0; });
    if (cur) { var px = 0, pz = 0; if (aim) { var f = (aim.p - 3) / 12; px = -aim.dx * f * .5; pz = -aim.dz * f * .5; } cur.position.set(px, .02, PAD + pz); cur.scale.y = .55; } if (key.p >= 0) { key.p += dt; keyAim(); }
    for (k = 0; k < 9; k++) { var on = !!(aim && cur), dd = .75 + k * (.14 + (on ? aim.p : 0) * .028); dots[k].visible = on; if (on) { var x = aim.dx * dd, z = PAD + aim.dz * dd; while (x > HW - .1 || x < -HW + .1) x = x > 0 ? 2 * (HW - .1) - x : -2 * (HW - .1) - x; dots[k].position.set(x, .08, z); dots[k].scale.setScalar(1.25 - k * .08); } }
    rings.forEach(function (r) { if (!r.m.visible) return; r.t += dt; if (r.t >= r.L || !r.b.live) { r.m.visible = false; return; } var bt = r.t / BEAT % 1; r.m.position.set(r.b.x, .03, r.b.z); r.m.scale.setScalar(r.b.r * (1.1 + bt * .7)); r.m.material.opacity = 1 - bt; });
    blocks.forEach(function (b) { b.k *= Math.exp(-5 * dt); b.g.rotation.z = Math.sin(time * 34) * .12 * b.k; });
    pens.forEach(function (p, n) { p.hop = Math.max(0, p.hop - dt); p.gate.material.opacity = p.want && p.wait <= 0 ? .8 + .2 * Math.sin(time * 3 + n) : .25; var b = p.g.userData.b, h = p.hop > 0 ? Math.abs(Math.sin(p.hop * 9)) * .32 : 0, w = .3 + (p.hop > 0 ? .9 * Math.abs(Math.sin(time * 14)) : .06 * Math.sin(time * 2)); p.g.position.y = .24 + h; b.rotation.z = Math.sin(time * 1.7 + n * 2) * .05; b.userData.w0.rotation.z = -w; b.userData.w1.rotation.z = w; if (!p.el.hidden) { v3.set(p.x, 1.95 + h, BACK - .75).project(cam); p.el.style.transform = 'translate(' + ((v3.x + 1) / 2 * innerWidth) + 'px,' + ((1 - v3.y) / 2 * innerHeight) + 'px) translate(-50%,-100%)'; } });
    for (k = 0; k < NP; k++) { var q0 = pt[k]; if (q0.l > 0) { q0.l -= dt; q0.vy -= 9 * dt; q0.x += q0.vx * dt; q0.z += q0.vz * dt; q0.y = Math.max(.05, q0.y + q0.vy * dt); O.position.set(q0.x, q0.y, q0.z); O.rotation.set(q0.l * 6, q0.l * 9, 0); O.scale.setScalar(Math.max(.001, q0.l)); } else O.scale.setScalar(.0001); O.updateMatrix(); pm.setMatrixAt(k, O.matrix); } pm.instanceMatrix.needsUpdate = true;
    aur.forEach(function (m) { var p = m.geometry.attributes.position; for (var j = 0; j < p.count; j++) p.setY(j, m.geometry.userData.y[j * 3 + 1] + .5 * Math.sin(p.getX(j) * 1.3 + time * .5 + m.userData.p)); p.needsUpdate = true; m.material.opacity = .4 + .15 * Math.sin(time * .7 + m.userData.p); });
    line.material.opacity = bodies.some(function (b) { return !b.go && b.z > LINE - 1.2; }) ? .65 + .35 * Math.sin(time * 7) : .6; pad.rotation.z = time * .12; pad.material.opacity = cur ? 1 : .4; dm.color.set(team ? (turn ? '#2f5f9e' : '#A63D2A') : '#3a4aa0');
    if (st === 'play') $('arc').style.strokeDashoffset = first ? 0 : 151 * (1 - Math.max(0, cur ? left / SHOT : 1)); shake = Math.max(0, shake - dt); cam.position.set(base.x + Math.sin(time * 60) * shake * .25, base.y, base.z); cam.lookAt(look); R.render(S, cam);
  }
  function loop(t) { var dt = Math.min(.04, (t - last) / 1000 || 0); last = t; step(dt); draw(dt); requestAnimationFrame(loop); }
  window.__ice = { step: step, draw: draw, fire: fire, start: start, get: function () { return { st: st, cur: cur && cur.userData.v, next: nxt, want: pens.map(function (p) { return p.want; }), hearts: hearts, done: done, shots: shots, score: score.slice(), b: bodies.map(function (b) { return { v: b.v, x: b.x, z: b.z, r: b.r, go: !!b.go }; }), cam: cam }; }, join: join, LV: LV };
  fit(); menu(); if (q.get('lv')) start(+q.get('lv') === 2 ? 2 : 1, !!q.get('team')); requestAnimationFrame(loop);
})();
