/* isle3d/isle10.js：第 10 島「極光冰原」（手寫檔）。玩法「冰湖推音符」：使用者 1/1 試過 try/ice 後選的，規則從那頁搬來，那頁不動。
   往後拉再放手，把音符推上冰湖；一樣的相撞會變長（中間以上，不一樣的也能加起來）。推到企鵝面前，長度剛好就被接走。
   想的時間有限；每推幾顆，冰面就漂過來一排；越過紅線會沉下去，沉三次就清空重來，中間以上再退一格。
   座標：冰湖裡用試作頁原本的單位（LAKE 群組縮小 K 倍），物理只在裡面算。只用手，不收音；投影時可以請孩子輪流上台推。 */
(function () {
  'use strict';
  if (!window.THREE || !window.World || !ISLE3D.addIsle) return;
  var T = window.THREE, W = window.World, C = ISLE3D.craft, rnd = C.rnd, near = C.near, i = 9, PI = Math.PI, out = function () { return game.world; };
  var LX = -2.7, LZ = .1, TOP = .2, K = .84, HW = 2.5, BACK = -4.6, FRONT = 5.15, LINE = 2.9, PAD = 4.15, MAXV = 15, GATE = .95, BEAT = .55;
  var COL = { .5: '#f0a13a', 1: '#4fb27c', 1.5: '#3fa9b8', 2: '#4a86d8', 3: '#8a6fd6', 4: '#d9618c' }, RAD = { .5: .45, 1: .51, 1.5: .56, 2: .61, 3: .68, 4: .75 }, SC = [5, 6, 7, 8, 9, 10];
  var LV = [
    { pool: [.5, .5, .5, 1, 1], start: [.5, 1, .5, 1, .5], want: [2, 1, 2, 4, 2], mix: false, row: 2, every: 4, ice: [], time: 14 },
    { pool: [.5, .5, 1, 1, 1.5], start: [1, .5, 2, .5, 1], want: [1.5, 2, 3, 1.5, 4], mix: true, row: 2, every: 4, ice: [[0, -1.5]], time: 10 },
    { pool: [.5, 1, 1, 1.5], start: [.5, 1.5, 1, .5, 2], want: [3, 1.5, 4, 2, 3], mix: true, row: 3, every: 4, ice: [[-1.1, -1.2], [1.1, -1.2]], time: 7 }];
  var lake = null, pens = [], pet = null, aur = [], iceAur = [], blooms = [], lampsT = [], pads = null, line = null, dots = [], rings = [], pm = null, pt = [], pi = 0, NP = 90, O = new T.Object3D(), MF = {}, MB = {}, pg = null, fg = null, bcol = {}, glad = 0, swarm = null;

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
  function face(c, v, S) { var h = S / 2; c.clearRect(0, 0, S, S); c.fillStyle = COL[v]; c.beginPath(); c.arc(h, h, h, 0, 7); c.fill(); c.save(); c.scale(S / 256, S / 256); knot(c, 128, 128, 114, 6, 10, 4.5, 'rgba(40,40,80,.35)', '#fff6df'); c.fillStyle = '#FBF5E6'; c.beginPath(); c.arc(128, 128, 101, 0, 7); c.fill(); glyph(c, v, 128, 128, 2.15, '#33291f'); c.restore(); }
  function glass(m) { m.userData.keep = true; return m; }   /* 會動、會換材質的不要被合併 */
  function oval(w, a, b, r) { var s = new T.Shape(); s.moveTo(-w + r, a); s.lineTo(w - r, a); s.quadraticCurveTo(w, a, w, a + r); s.lineTo(w, b - r); s.quadraticCurveTo(w, b, w - r, b); s.lineTo(-w + r, b); s.quadraticCurveTo(-w, b, -w, b - r); s.lineTo(-w, a + r); s.quadraticCurveTo(-w, a, -w + r, a); return s; }
  /* 積雪：朝上的面變白 */
  function snowy(m, a, b) { return W.hook(m, 'snow' + a, function (x) { x.fragmentShader = x.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.72,.78,.95),smoothstep(' + a.toFixed(2) + ',' + b.toFixed(2) + ',dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz))));'); }); }

  /* 走到冰面上：腳踩在冰上，不會陷下去 */
  ISLE3D.deck = function (x, z) { return Math.abs(x - d.x - LX) < HW * K + .25 && z > d.z + LZ + BACK * K - .2 && z < d.z + LZ + FRONT * K + .25 ? TOP : -9; };
  var onIce = function (x, z, p) { return Math.abs(x - LX) < HW * K + p && z > LZ + BACK * K - p && z < LZ + FRONT * K + p; };

  function build(k) {
    var g = k.g, at = W.at, wall = k.wall, kit = function (n, L, c) { return W.kit(g, i, n, L, c); }, j, a;
    var LANE = [[-.4, 11], [.2, 7.4], [1.3, 4], [1.5, 0], [1.3, -4], [.5, -7.5], [.2, -11]], lx = function (z) { for (var q = 0; q < LANE.length - 1; q++) if (z <= LANE[q][1] && z >= LANE[q + 1][1]) { var u = (LANE[q][1] - z) / (LANE[q][1] - LANE[q + 1][1]); return LANE[q][0] + (LANE[q + 1][0] - LANE[q][0]) * u; } return 0; }, lane = function (x, z, w) { return Math.abs(x - lx(z)) < (w || .95); };
    W.ground(i, g, function (c, S, u) {
      c.fillStyle = '#a7b4de'; c.fillRect(0, 0, S, S); W.strokes(c, S, ['#b9c5ea', '#97a5d6', '#c6d1ef', '#a3b0dd'], 5200);
      for (var n = 0; n < 30; n++) { var x = rnd(0, S), y = rnd(0, S), r = rnd(50, 130), q = c.createRadialGradient(x, y, 1, x, y, r), h = n % 2 ? '150,170,226' : '214,190,236'; q.addColorStop(0, 'rgba(' + h + ',.34)'); q.addColorStop(1, 'rgba(' + h + ',0)'); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); }
      c.lineCap = c.lineJoin = 'round'; [['#cdb58e', 92, .5], ['#d9c49c', 66, .8]].forEach(function (p) { c.strokeStyle = p[0]; c.lineWidth = p[1]; c.globalAlpha = p[2]; c.beginPath(); LANE.forEach(function (L, n) { c[n ? 'lineTo' : 'moveTo'](u(L[0]), u(L[1])); }); c.stroke(); }); c.globalAlpha = 1;
      for (var z = 9; z > -10; z -= .86) { x = lx(z) + Math.sin(z * 3.1) * .22; c.save(); c.translate(u(x), u(z)); c.rotate(Math.sin(z * 5) * .5); c.beginPath(); for (n = 0; n <= 9; n++) { a = n / 9 * 2 * PI; r = 21 + 5 * Math.sin(n * 2.3 + z); c[n ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 1.35, Math.sin(a) * r * .8); } c.fillStyle = '#6f9fd2'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#5b80bb'; c.stroke(); c.globalAlpha = .55; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(-14, -5); c.lineTo(2, 2); c.lineTo(15, -4); c.stroke(); c.restore(); }
    });

    /* 冰湖：雪堆的邊、有裂紋的冰面、編織紋 */
    lake = new T.Group(); lake.position.set(LX, TOP, LZ); lake.scale.setScalar(K); g.add(lake);
    var sh = oval(HW + .62, -FRONT - .55, -BACK + 1.5, 1.2); sh.holes.push(new T.Path(oval(HW + .04, -FRONT, -BACK + .04, .6).getPoints(8))); var sg = new T.ExtrudeGeometry(sh, { depth: .2, bevelEnabled: true, bevelSize: .16, bevelThickness: .13, bevelSegments: 4, curveSegments: 20 }); sg.rotateX(-PI / 2); W.mesh(sg, W.mat('#aebbe4', i, { roughness: 1 }), lake, 0, -.24, 0);
    var it = W.tex(W.canvas(512, 1024, function (c) { var q = c.createLinearGradient(0, 0, 0, 1024), n, m; q.addColorStop(0, '#2a62ab'); q.addColorStop(.5, '#3f83c4'); q.addColorStop(1, '#62a5d4'); c.fillStyle = q; c.fillRect(0, 0, 512, 1024); for (n = 0; n < 30; n++) { var x = rnd(0, 512), y = rnd(0, 1024), b = rnd(0, 7); c.strokeStyle = 'rgba(255,255,255,' + rnd(.18, .46) + ')'; c.lineWidth = rnd(.8, 2.4); c.beginPath(); c.moveTo(x, y); for (m = 0; m < 6; m++) { b += rnd(-.45, .45); x += Math.cos(b) * 34; y += Math.sin(b) * 34; c.lineTo(x, y); } c.stroke(); } for (n = 0; n < 70; n++) { c.fillStyle = 'rgba(255,255,255,' + rnd(0, .22) + ')'; c.beginPath(); c.arc(rnd(0, 512), rnd(0, 1024), rnd(2, 9), 0, 7); c.fill(); } c.globalAlpha = .5; knot(c, 256, 430, 118, 15, 8, 9, 'rgba(60,110,170,.35)', '#eefaff'); knot(c, 256, 430, 62, 11, 5, 7, 'rgba(60,110,170,.35)', '#eefaff'); }));
    var ice = W.mesh(new T.PlaneGeometry(HW * 2 + .3, FRONT - BACK + .3), W.mat('#ffffff', i, { map: it, roughness: .55, metalness: 0, envMapIntensity: .35 }), lake, 0, 0, (FRONT + BACK) / 2); ice.rotation.x = -PI / 2; ice.castShadow = false;
    line = glass(new T.Mesh(new T.PlaneGeometry(HW * 2, .3), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: W.tex(W.canvas(512, 32, function (c) { [0, 1].forEach(function (s) { c.beginPath(); for (var x = 0; x <= 512; x += 4) c.lineTo(x, 16 + 8 * Math.sin(x / 512 * 18 * PI + s * PI)); c.lineWidth = 6; c.strokeStyle = '#A63D2A'; c.stroke(); }); })) }))); line.rotation.x = -PI / 2; line.position.set(0, .012, LINE); lake.add(line);
    pads = glass(new T.Mesh(new T.CircleGeometry(.85, 40), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, map: W.tex(W.canvas(256, 256, function (c) { knot(c, 128, 128, 104, 13, 8, 8, '#33528f', '#fff3d0'); })) }))); pads.rotation.x = -PI / 2; pads.position.set(0, .015, PAD); lake.add(pads);

    /* 等音符的兩隻企鵝和牠們面前的光 */
    var ga = W.tex(W.canvas(256, 256, function (c) { c.fillStyle = '#ffdc8c'; c.globalAlpha = .5; c.beginPath(); c.arc(128, 128, 104, 0, 7); c.fill(); c.globalAlpha = 1; knot(c, 128, 128, 104, 12, 8, 8, '#7a5520', '#ffe9a8'); }));
    pens = [-1.35, 1.35].map(function (x, n) { var p = SPECIES.penguin(lake, 1.05, i); p.g.position.set(x, .2, BACK - .75); p.x = x; p.want = p.hop = p.wait = 0; p.gate = new T.Mesh(new T.CircleGeometry(.98, 32, 0, PI), new T.MeshBasicMaterial({ map: ga, transparent: true, depthWrite: false, toneMapped: false })); p.gate.rotation.set(-PI / 2, 0, PI); p.gate.position.set(x, .02, BACK - .42); p.gate.scale.set(1, 1.25, 1); lake.add(p.gate); p.el = document.createElement('div'); p.el.className = 'plate want10'; p.el.hidden = true; document.body.appendChild(p.el); return p; });
    ISLE3D.pal.targets.push.apply(ISLE3D.pal.targets, pens.map(function (p, n) { return { g: p.g, mid: .7, tap: function () { game.wake(); p.hop = 1; game.tone([3, 5][n], 0, .16, .14); game.tone([5, 6][n], .16, .22, .14); } }; }));
    wall(LX - 1.35 * K, LZ + (BACK - .75) * K, .5); wall(LX + 1.35 * K, LZ + (BACK - .75) * K, .5);

    /* 音符棋子、碎冰、節拍圈、瞄準的點 */
    pg = new T.LatheGeometry([[0, 0], [.9, 0], [1, .1], [1, .24], [.93, .32], [0, .32]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 36); fg = new T.CircleGeometry(.93, 36); fg.rotateX(-PI / 2);
    Object.keys(COL).forEach(function (v) { MF[v] = new T.MeshStandardMaterial({ map: W.tex(W.canvas(256, 256, function (c) { face(c, +v, 256); })), roughness: .5 }); MB[v] = new T.MeshStandardMaterial({ color: COL[v], roughness: .25, emissive: COL[v], emissiveIntensity: .18 }); bcol[v] = new T.Color(COL[v]); });
    pm = new T.InstancedMesh(new T.OctahedronGeometry(.07), new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }), NP); pm.frustumCulled = false; lake.add(pm); for (j = 0; j < NP; j++) { pt.push({ l: 0 }); pm.setColorAt(j, new T.Color('#fff')); }
    rings = [0, 1, 2, 3].map(function () { var m = glass(new T.Mesh(new T.RingGeometry(.9, 1, 48), new T.MeshBasicMaterial({ color: '#fff6c8', transparent: true, depthWrite: false, toneMapped: false }))); m.rotation.x = -PI / 2; m.visible = false; lake.add(m); return { m: m, t: 9, L: 1, b: null }; });
    var dg = new T.SphereGeometry(.07, 10, 8), dm = new T.MeshBasicMaterial({ color: '#2f3f9a', toneMapped: false }); for (j = 0; j < 9; j++) { var o = new T.Mesh(dg, dm); o.visible = false; lake.add(o); dots.push(o); }

    /* 極光：天上三片布幕，冰面映著兩片 */
    var am = function (n, low) { return new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, fog: false, uniforms: { wt: out() ? out().wind : k.out.wind, k: { value: 0 }, s: { value: n * 2.3 } },
      vertexShader: 'uniform float wt,s;varying vec2 u;void main(){u=uv;vec3 p=position;' + (low ? 'p.y+=sin(p.x*1.3+wt*.5+s)*.5;' : 'p.z+=sin(p.x*.32+wt*.25+s)*2.2+sin(p.x*.8+s)*.6;p.y+=sin(p.x*.21+wt*.18+s)*1.3;') + 'gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',
      fragmentShader: 'uniform float wt,k,s;varying vec2 u;void main(){float r=.55+.25*sin(u.x*23.+s*3.+wt*.3)+.2*sin(u.x*71.+s-wt*.5);float h=smoothstep(0.,.1,u.y)*pow(1.-u.y,1.35);float e=smoothstep(0.,.18,u.x)*smoothstep(1.,.82,u.x);vec3 c=mix(vec3(.28,1.,.68),vec3(.78,.36,.95),smoothstep(.18,.85,u.y+.2*sin(u.x*6.+s)));gl_FragColor=vec4(c,h*e*max(r,0.)*k);}' }); };
    aur = [[-3, 8.6, -17, 34, 11], [6, 10.5, -21, 30, 12], [-10, 11, -24, 28, 11]].map(function (p, n) { var m = new T.Mesh(new T.PlaneGeometry(p[3], p[4], 60, 1), am(n)); m.position.set(p[0], p[1], p[2]); m.frustumCulled = false; m.renderOrder = -1; g.add(m); return m; });
    iceAur = [[-2.6, 2.3, 4], [.7, 2, 6]].map(function (p) { var m = new T.Mesh(new T.PlaneGeometry(HW * 2 - .1, p[1], 40, 1), am(p[2], true)); m.rotation.x = -PI / 2; m.position.set(0, .008, p[0]); lake.add(m); return m; });

    /* 極光冰花：會發光的三株在星星旁，其餘種在四周 */
    blooms = [[2.9, -4.2, 1.05], [5.1, -3.6, .9], [4.6, -5.3, 1.15]].map(function (p) { var h = new T.Group(); h.position.set(p[0], W.bump(p[0], p[1]), p[1]); g.add(h); SPECIES.iceFlower(h, i, p[2]); var q = W.glow('#a8e8ff', 2.6, .2); q.position.y = 1.15 * p[2]; h.add(q); h.q = q; h.on = 0; wall(p[0], p[1], .4); return h; }); d.label({ x: 4.6, z: -4.6, h: 2, r: 2, n: '極光冰花', f: 19, id: 'iceflower' });
    ISLE3D.pal.targets.push.apply(ISLE3D.pal.targets, blooms.map(function (h, n) { return { g: h, mid: 1, tap: function () { game.wake(); h.on = 1.6; game.bell([3, 5, 8][n], 0, .14); game.bell([5, 8, 10][n], .14, .09); } }; }));
    SPECIES.plant(g, function (o) { SPECIES.iceFlower(o, i, 1, true); }, [[-6.1, 1.2, .62], [-5.9, -2.6, .7], [-6.9, .1, .5], [-5.7, 3.9, .55], [-4.8, -5.8, .8], [-.6, -6.3, .7], [7.3, -1.4, .75], [3.4, 4.3, .5], [4.9, 4.9, .7], [3.2, 6.7, .6], [-2.6, 6.6, .6], [-4.3, 6.9, .7], [-7.3, 4.4, .65], [7.7, -2.3, .7], [3.1, -7.6, .7], [-1.6, 8.3, .55], [-.2, 5.1, .42]].map(function (p) { return { x: p[0], y: W.bump(p[0], p[1]) - .02, z: p[1], s: p[2], ry: rnd(0, 6) }; }));

    /* 雪松、石頭、燈、草花、冰柱 */
    var pine = [[-6.9, -4.6, .5, 1], [-4.1, -7.4, .58, 3], [-1.1, -8.3, .5, 5], [6.6, -5.9, .55, 1], [9, -1.4, .5, 3], [6.3, 7.3, .44, 5], [-8.5, -1.5, .5, 3], [-8.4, 3, .42, 1], [3.9, -8.7, .44, 5]]; [1, 3, 5].forEach(function (n) { kit('Pine_' + n, pine.filter(function (p) { return p[3] === n; }).map(function (p) { return at(p[0], p[1], p[2]); }), '#7fb0a4').forEach(function (m) { snowy(m.material, .3, .95); }); }); pine.forEach(function (p) { wall(p[0], p[1], .55); });
    var li = []; pine.forEach(function (p) { for (var n = 0; n < 16; n++) { var u = n / 16, r = (1 - u) * 1.9 * p[2] + .12, b = n * 1.1; li.push({ x: p[0] + Math.cos(b) * r, y: W.bump(p[0], p[1]) + (1.2 + u * 5) * p[2], z: p[1] + Math.sin(b) * r, s: 1 }); } }); W.inst(new T.SphereGeometry(.05, 7, 5), W.mat('#ffe9a8', i, { emissive: '#ffb640', emissiveIntensity: 2, map: null }), li, g, null).castShadow = false;
    [[-8.7, .8, 1.1], [7.7, 3.2, .9], [8.6, 2.2, 1], [-6.2, 6.3, 1], [2.2, -8.9, .8], [-2.6, -9, .9], [5.9, 6.2, .8]].forEach(function (p, n) { kit('Rock_Medium_' + (n % 3 + 1), [at(p[0], p[1], p[2] * .33, undefined, -.06)]).forEach(function (m) { snowy(m.material, .25, .8); }); wall(p[0], p[1], p[2] * .6); });
    lampsT = [C.post(g, i, -1.1, 7, .95, 1), C.post(g, i, 3.1, 6.2, .95, -1), C.post(g, i, -.3, -5.6, .9, 1), C.post(g, i, -6.1, -1, .9, -1)];
    var base = function (x, z) { return lane(x, z, .9) || onIce(x, z, .6) || onIce(x, z + 1, .3) || near(x, z, d.star[0], d.star[1], 1.1); }, busy = function (x, z) { return base(x, z) || lane(x, z, 1.25) || onIce(x, z, 1); };
    W.turf(g, i, 1500, function (x, z) { return base(x, z) || Math.sin(x * 1.7 + 2) * Math.cos(z * 1.4) < .1; }, ['#8fb9cf', '#eaf5ff']); var F = W.scatter(i, 72, busy); [['#9fdcff', '#7fb8f0'], ['#ffb6d2', '#f58fb4'], ['#cdb2ff', '#a98cf0'], ['#ffe08c', '#f7c260']].forEach(function (n, q) { SPECIES.plant(g, function (o) { SPECIES.iceFlower(o, i, 1, true, n); }, F.filter(function (_, m) { return m % 4 === q; }).map(function (p) { return { x: p.x, y: W.bump(p.x, p.z) - .03, z: p.z, s: rnd(.24, .4), ry: rnd(0, 6) }; })); });
    W.inst(new T.ConeGeometry(.16, 1, 7).rotateX(PI).translate(0, -.5, 0), W.mat('#bfe2f7', i, { roughness: .15, emissive: '#2c5484', emissiveIntensity: .5 }), Array.apply(null, Array(70)).map(function (_, n) { a = n / 70 * 2 * PI + rnd(-.03, .03); var r = W.edge(i, a) - .12; return { x: Math.cos(a) * r, y: -.12, z: Math.sin(a) * r, s: rnd(.5, 1.5) }; }), g, null).castShadow = false;
    var fl = []; for (j = 0; j < 90; j++) { a = rnd(0, 6.283); var rr = Math.sqrt(Math.random()) * 10; fl.push([Math.cos(a) * rr, rnd(.4, 6), Math.sin(a) * rr]); } swarm = C.flies(g, fl, '#e9f4ff', 110);

    /* 會跟孩子玩的小企鵝 */
    pet = SPECIES.penguin(g, 1, i); pet.g.position.set(5.7, 0, 2); out().isles[i].pet = pet.g; var lab = d.label({ x: 5.7, z: 2, h: 1.9, r: 2.5, n: '小企鵝', f: 20, pet: pet.g, id: 'penguin' }), kids = null, notes = null;
    ISLE3D.pal.add({ i: i, label: lab, g: pet.g, size: 1, home: [5.7, 2], wall: wall(5.7, 2, .5), mid: .75, treats: [
      { at: [1.3, .6], see: [LX, LZ, .2], say: '企鵝寶寶在溜冰', run: function () { kids = kids || [0, 1, 2, 3].map(function () { var b = SPECIES.penguin(g, .45, i); b.g.visible = false; return b; }); C.tune([5, 5, 6, 5, 8], .2); C.anim(6.5, function (u) { kids.forEach(function (b, n) { var v = u * 1.3 - n * .09; b.g.visible = v > 0 && v < 1 && u < 1; var q = v * 9; b.g.position.set(LX + Math.sin(q) * 1.5, TOP + .12, LZ - 2.4 + v * 5.4); b.g.rotation.set(1.25, Math.atan2(Math.cos(q) * 13.5, 5.4), 0, 'YXZ'); }); }); } },
      { at: [1.4, -2.4], see: [4.3, -4.5, .8], say: '冰花聽到歌，亮起來了', run: function () { C.tune([3, 5, 8, 5, 6, 8, 10], .32, 1); [0, 1, 2, 0, 1, 2].forEach(function (n, q) { setTimeout(function () { blooms[n].on = 1.6; }, q * 340); }); } },
      { at: [2.2, 1.2], see: [1, -12, 6], say: '快看，極光在跳舞', run: function () { C.tune([1, 3, 5, 8, 6, 5, 8], .4, 1); C.anim(7, function (u) { glad = Math.sin(PI * u); }); } }] });
  }

  /* ---------- 規則和物理（和試作頁一樣） ---------- */
  var bodies = [], cur = null, nxt = .5, shots = 0, cool = 0, aim = null, slow = 0, blocks = [], first = true, chain = 0, hearts = 3, wi = 0, waved = false, stall = 0, L = LV[0];
  function pick(a) { return a[Math.random() * a.length | 0]; }
  function join(a, b) { if (a === b) return a === 4 ? 'pop' : RAD[a * 2] ? a * 2 : a * 2 > 4 ? 'pop' : 0; return L.mix && RAD[a + b] ? a + b : 0; }
  function disc(v) { var g = new T.Group(); W.mesh(pg, MB[v], g).receiveShadow = false; var f = W.mesh(fg, MF[v], g, 0, .36, 0); f.castShadow = f.receiveShadow = false; lake.add(g); return g; }
  function add(v, x, z) { var b = { v: v, x: x, z: z, vx: 0, vz: 0, r: RAD[v], g: disc(v), s: .2, sh: 0, live: true }; bodies.push(b); return b; }
  function kill(b) { b.live = false; lake.remove(b.g); bodies.splice(bodies.indexOf(b), 1); }
  function burst(x, z, c, n) { var q = new T.Color(c), w = new T.Color('#fff8e0'); for (var k = 0; k < n; k++) { var a = Math.random() * 7, s = 1 + Math.random() * 3; pt[pi] = { x: x, y: .4, z: z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: 2 + Math.random() * 3, l: .9 }; pm.setColorAt(pi, k % 3 ? q : w); pi = (pi + 1) % NP; } pm.instanceColor.needsUpdate = true; }
  var rk = 0; function ring(b) { var r = rings[rk++ % 4]; r.b = b; r.t = 0; r.L = b.v * BEAT; r.m.visible = true; }
  function osc(type, f0, f1, at, len, vol) { var A = game.audio(), ac = A && A.ac; if (!ac) return; var t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(A.bus); o.start(t); o.stop(t + len + .03); }
  function knock(v) { osc('sine', 1500 + Math.random() * 300, 900, 0, .07, Math.min(.16, v * .022)); osc('triangle', 320, 180, 0, .06, Math.min(.12, v * .016)); }
  function hold(n, beats) { game.tone(n, 0, beats * BEAT, .2); for (var b = 0; b < beats; b++) osc('triangle', 900, 700, b * BEAT, .07, .09); }   /* 唱滿那麼多拍，每拍一聲木魚 */
  function nextWant(p) { p.want = 0; p.el.hidden = true; var o = pens[0] === p ? pens[1] : pens[0], w = L.want, n = w[wi % w.length]; for (var k = 1; k < w.length && n === o.want; k++) n = w[(wi + k) % w.length]; wi++; p.want = n; p.wait = .7; }
  /* 還缺幾份就補幾位客人點餐（退一格之後也要補，不然會沒人點餐） */
  function refill(P) { var go = bodies.filter(function (b) { return b.go; }), left = L.want.length - P.n - go.length - pens.filter(function (p) { return p.want; }).length; pens.forEach(function (p) { if (left > 0 && !p.want && !go.some(function (b) { return b.go === p; })) { nextWant(p); left--; } }); }
  function hud(P) { var h = '<span class="nx10">下一顆<canvas width="96" height="96"></canvas></span><span class="hp10" role="img" aria-label="還有 ' + hearts + ' 次機會">'; for (var k = 0; k < 3; k++) h += '<svg viewBox="0 0 24 24"' + (k < hearts ? '' : ' class="off"') + '><path d="M12 2v20M3.3 7l17.4 10M20.7 7 3.3 17M9 4l3 2 3-2M9 20l3-2 3 2"/></svg>'; P.slots(h + '</span>'); face(P.panel.querySelector('.nx10 canvas').getContext('2d'), nxt, 96); }
  function load(P) { cur = disc(nxt); cur.v = nxt; cur.position.set(0, 0, PAD); cur.scale.setScalar(.01); nxt = pick(L.pool); hud(P); if (!first) P.limit(L.time, function () { var q = aim && aim.p > 2 ? aim : { dx: 0, dz: -1, p: 5 }; P.say('時間到，它自己滑出去了'); fire(P, q.dx, q.dz, q.p); }); }
  function clear() { bodies.slice().forEach(kill); if (cur) { lake.remove(cur); cur = null; } blocks.forEach(function (b) { lake.remove(b.g); }); blocks = []; aim = null; from = null; }
  function setup(P) { clear(); blocks = L.ice.map(function (p) { var g = new T.Group(); g.position.set(p[0], 0, p[1]); lake.add(g); SPECIES.iceFlower(g, i, .6); return { x: p[0], z: p[1], r: .36, g: g, k: 0 }; }); L.start.forEach(function (v, k) { add(v, -1.8 + k * .9 + (Math.random() - .5) * .12, -2.7 + (k % 2) * 1.05); }); hearts = 3; shots = 0; cool = 0; chain = 0; slow = 0; waved = false; nxt = L.pool[0]; load(P); }
  function fire(P, dx, dz, p) { if (!cur || P.scene !== 'play') return; P.unlimit(); var b = add(cur.v, cur.position.x, PAD); b.s = 1; b.vx = dx * p; b.vz = dz * p; lake.remove(cur); cur = null; aim = null; shots++; cool = 1.1; stall = 0; chain = 0; first = false; osc('sine', 240, 620, 0, .2, .12); }
  function wave(P) { bodies.forEach(function (b) { b.sh += .85; }); for (var n = L.row, k = 0; k < n; k++) { var b = add(pick(L.pool), (k - (n - 1) / 2) * (n > 2 ? 1.6 : 2.6) + (Math.random() - .5) * .8, BACK + .55); b.s = .05; } P.say('冰面漂過來了，小心紅線'); osc('triangle', 130, 70, 0, .5, .25); }
  function serve(b) { for (var k = 0; k < 2; k++) { var p = pens[k]; if (p.want === b.v && !b.go && p.wait <= 0 && Math.abs(b.x - p.x) < GATE && b.z < BACK + b.r + .2) { b.go = p; b.hold = .25; hold(8, b.v); p.want = 0; p.el.hidden = true; p.hop = 1.6; return; } } }
  function pull(dt) { bodies.forEach(function (b) { if (b.go) return; pens.forEach(function (p) { if (p.want !== b.v || p.wait > 0) return; var dx = p.x - b.x, dz = BACK + b.r - b.z, q = Math.hypot(dx, dz); if (q < 2.3 && q > .02) { b.vx += dx / q * 9 * dt; b.vz += dz / q * 9 * dt; } }); }); }   /* 長度對了又靠近企鵝：冰面輕輕帶過去 */
  function merge(P, a, b, v) {
    var x = (a.x * a.v + b.x * b.v) / (a.v + b.v), z = (a.z * a.v + b.z * b.v) / (a.v + b.v), vx = (a.vx + b.vx) * .32, vz = (a.vz + b.vz) * .32; kill(a); kill(b); chain++; slow = .07;
    if (v === 'pop') { burst(x, z, '#8affd0', 40); glad = 1; bodies.forEach(function (o) { var dx = o.x - x, dz = o.z - z, q = Math.hypot(dx, dz) || 1; if (q < 2.6) { o.vx += dx / q * (3 - q) * 2.4; o.vz += dz / q * (3 - q) * 2.4; } }); [1, 3, 5, 8].forEach(function (k, n) { game.bell(k, n * .08, .12); }); P.say('太長了，化成一道極光'); return; }
    var n = add(v, x, z); n.vx = vx; n.vz = vz; n.s = 1.5; burst(x, z, COL[v], 16); ring(n); hold(SC[Math.min(5, chain)], v); P.say(chain > 1 ? '連合 ' + chain + ' 次' : '合起來，變長了');
  }
  function phys(P, h) {
    var n, j, k, a, b, dx, dz, q, m;
    for (n = 0; n < bodies.length; n++) { b = bodies[n]; if (b.go) continue; if (b.sh > 0) { m = Math.min(b.sh, h * 1.6); b.sh -= m; b.z += m; } var sp = Math.hypot(b.vx, b.vz), ns = Math.max(0, sp * Math.exp(-.62 * h) - 1.5 * h); if (sp) { b.vx *= ns / sp; b.vz *= ns / sp; } b.x += b.vx * h; b.z += b.vz * h;
      if (b.x < -HW + b.r) { b.x = -HW + b.r; if (b.vx < 0) { knock(-b.vx); b.vx *= -.74; } } if (b.x > HW - b.r) { b.x = HW - b.r; if (b.vx > 0) { knock(b.vx); b.vx *= -.74; } } if (b.z < BACK + b.r) { b.z = BACK + b.r; if (b.vz < 0) { knock(-b.vz); b.vz *= -.5; } }
      for (k = 0; k < blocks.length; k++) { a = blocks[k]; dx = b.x - a.x; dz = b.z - a.z; q = Math.hypot(dx, dz); if (q < a.r + b.r) { dx /= q || 1; dz /= q || 1; b.x = a.x + dx * (a.r + b.r); b.z = a.z + dz * (a.r + b.r); m = b.vx * dx + b.vz * dz; if (m < 0) { b.vx -= 1.6 * m * dx; b.vz -= 1.6 * m * dz; knock(-m); if (m < -1) { a.k = 1; game.bell(10, 0, .05); } } } } }
    for (n = 0; n < bodies.length; n++) for (j = n + 1; j < bodies.length; j++) { a = bodies[n]; b = bodies[j]; if (a.go || b.go) continue; dx = b.x - a.x; dz = b.z - a.z; q = Math.hypot(dx, dz) || .001; var rr = a.r + b.r; if (q > rr + .01) continue; var v = join(a.v, b.v); if (v) { merge(P, a, b, v); return; }
      dx /= q; dz /= q; var ma = a.r * a.r, mb = b.r * b.r, ov = rr - q; if (ov > 0) { a.x -= dx * ov * mb / (ma + mb); a.z -= dz * ov * mb / (ma + mb); b.x += dx * ov * ma / (ma + mb); b.z += dz * ov * ma / (ma + mb); } m = (b.vx - a.vx) * dx + (b.vz - a.vz) * dz; if (m < 0) { var J = -1.9 * m / (1 / ma + 1 / mb); a.vx -= J * dx / ma; a.vz -= J * dz / ma; b.vx += J * dx / mb; b.vz += J * dz / mb; if (m < -.3) knock(-m); } }
  }
  function moving() { return bodies.some(function (b) { return !b.go && (b.sh > .01 || Math.hypot(b.vx, b.vz) > .06); }); }
  function step(P, dt) {
    if (slow > 0) { slow -= dt; dt *= .25; } for (var n = 0; n < 4; n++) phys(P, dt / 4);
    bodies.slice().forEach(function (b) { if (!b.go) return; b.hold -= dt; if (b.hold > 0) return; var p = b.go, dx = p.x - b.x, dz = BACK + .2 - b.z, q = Math.hypot(dx, dz), m = Math.min(q, dt * 9); b.x += dx / (q || 1) * m; b.z += dz / (q || 1) * m; if (q < .25) { burst(b.x, b.z, '#ffd977', 18); kill(b); p.hop = 1; game.bell(8, 0, .12); game.bell(10, .1, .1); P.say('剛剛好，謝謝你'); if (!P.step()) { clear(); pens.forEach(function (e) { e.want = 0; e.el.hidden = true; e.hop = 4; }); } } });
    if (P.scene !== 'play') return;
    pens.forEach(function (p) { if (p.wait > 0) { p.wait -= dt; if (p.wait <= 0 && p.want) { p.el.innerHTML = '<b>' + p.want + '</b> 拍'; p.el.hidden = false; } } }); if (!P.busy()) refill(P); pull(dt); bodies.slice().forEach(serve); if (cur) return; cool -= dt; stall += dt; if (cool > 0 || moving() && stall < 5 || bodies.some(function (b) { return b.go; })) return;
    var over = bodies.filter(function (b) { return b.z > LINE - .05; }); if (over.length) { over.forEach(function (b) { burst(b.x, b.z, '#bfe6ff', 12); kill(b); }); osc('sine', 420, 90, 0, .5, .2); hearts--; cool = .9; if (hearts) { P.say('越過紅線，沉下去了'); hud(P); } else { P.back(); setup(P); P.say('沒關係，冰面清空再來'); } return; }
    if (shots && shots % L.every === 0 && !waved) { waved = true; wave(P); cool = .6; return; } waved = false; load(P);
  }

  /* ---------- 操作：往後拉再放手；電腦用 ← → 瞄準，按住空白鍵集氣 ---------- */
  var ray = new T.Raycaster(), gp = new T.Plane(new T.Vector3(0, 1, 0), -TOP), hit = new T.Vector3(), from = null, key = { a: 0, p: -1 };
  function at3(e) { ray.setFromCamera({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }, game.cam); return ray.ray.intersectPlane(gp, hit) ? { x: (hit.x - d.x - LX) / K, z: (hit.z - d.z - LZ) / K } : null; }
  function ready(P) { return P.on && P.scene === 'play' && !P.busy() && cur; }
  function keyAim() { aim = { dx: Math.sin(key.a), dz: -Math.cos(key.a), p: key.p < 0 ? 6 : 3 + 12 * (.5 - .5 * Math.cos(key.p * 2.4)) }; }
  function bind(P) {
    var c = document.getElementById('c'); c.addEventListener('pointerdown', function (e) { if (!ready(P)) return; game.wake(); from = at3(e); if (from) { try { c.setPointerCapture(e.pointerId); } catch (x) { } } });
    c.addEventListener('pointermove', function (e) { if (!from || !cur) return; var p = at3(e); if (!p) return; var dx = from.x - p.x, dz = from.z - p.z, q = Math.hypot(dx, dz); aim = q < .12 || dz > -.03 ? null : { dx: dx / q, dz: dz / q, p: Math.min(MAXV, 3 + q * 6.5) }; });
    var up = function (e) { if (from && aim && ready(P) && e.type === 'pointerup') fire(P, aim.dx, aim.dz, aim.p); from = null; aim = null; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    addEventListener('keydown', function (e) { if (!ready(P) || e.target.tagName === 'BUTTON') return; if (e.key === 'ArrowLeft') key.a = Math.max(-1.2, key.a - .05); else if (e.key === 'ArrowRight') key.a = Math.min(1.2, key.a + .05); else if (e.key === ' ') { if (key.p < 0) { game.wake(); key.p = 0; } } else return; e.preventDefault(); keyAim(); });
    addEventListener('keyup', function (e) { if (e.key !== ' ' || key.p < 0) return; keyAim(); if (ready(P)) fire(P, aim.dx, aim.dz, aim.p); key.p = -1; aim = null; });
  }
  var css = document.createElement('style'); css.textContent = '.want10{position:fixed;left:0;top:0;z-index:2;padding:2px 14px 4px;font-size:16px;line-height:1.35;white-space:nowrap;pointer-events:none}.want10 b{font-size:25px}.ice10 .ky{display:none}.ice10 .sl{justify-content:space-between;margin:0;min-height:44px}.nx10,.hp10{display:flex;align-items:center;gap:8px;font-size:16px}.nx10 canvas{width:42px;height:42px}.hp10 svg{width:24px;height:24px;color:#2f6fa8}.hp10 .off{opacity:.22}'
    + '@media(orientation:landscape){.stg.ice10:not([hidden]){display:block;left:12px;transform:none;width:min(290px,32vw);bottom:12px;padding:12px 14px}.stg.ice10 .top{display:flex}.stg.ice10 .pr{margin-right:auto}.stg.ice10 .q{text-align:center;text-wrap:balance;font-size:19px;margin:8px 0;min-height:2.9em}.stg.ice10 .lim{margin:0 0 8px}}'; document.head.appendChild(css);

  /* 鏡頭：整座冰湖、兩隻企鵝和牠們頭上的牌子都要看得到，下面留給面板 */
  var tc = null, fitW = '';
  function fit(P) {
    var w = innerWidth, h = innerHeight, tall = h > w, ph = tall ? P.panel.offsetHeight + 26 : 10; if (fitW === w + 'x' + h + 'x' + ph) return; fitW = w + 'x' + h + 'x' + ph; tc = tc || new T.PerspectiveCamera(); tc.fov = game.cam.fov; tc.aspect = w / h; tc.updateProjectionMatrix();
    var el = tall ? 1 : .86, pts = [[-HW - .2, 0, PAD + .95], [HW + .2, 0, PAD + .95], [-HW - .3, 0, BACK], [HW + .3, 0, BACK], [0, 1.95, BACK - .7]], v = new T.Vector3(), q, k, s;
    for (q = 5; q < 40; q += .3) for (s = -1.5; s < 3.5; s += .25) { var z = LZ + s; tc.position.set(d.x + LX, TOP + Math.sin(el) * q, d.z + z + Math.cos(el) * q); tc.lookAt(d.x + LX, TOP, d.z + z); tc.updateMatrixWorld(); var ok = true; for (k = 0; k < 5 && ok; k++) { v.set(d.x + LX + pts[k][0] * K, TOP + pts[k][1] * K, d.z + LZ + pts[k][2] * K).project(tc); if (Math.abs(v.x) > .98 || v.y < -1 + 2 * ph / h || v.y > 1 - 2 * 62 / h) ok = false; } if (ok) { d.view.look[0] = LX; d.view.look[1] = z; d.view.tall = d.view.wide = [LX, TOP + Math.sin(el) * q, z + Math.cos(el) * q, TOP]; return; } }
  }

  var v3 = new T.Vector3(), d = {
    n: 10, name: '極光冰原', x: 1, z: -267, R: 10.5, star: [4, -1.9], spot: [1.6, 2.4], lane: [[.2, 7.4], [1.3, 4], [1.5, 0], [1.3, -4], [.5, -7.5]], view: { look: [LX, LZ], tall: [LX, 12, 8, TOP], wide: [LX, 9, 7, TOP] }, mood: { sky: '#8f9be0', fog: '#5a63b0', sun: 1.05, tint: '#ffe2bd', hemi: .34 },
    title: '冰湖推音符', pic: 'spot-isle10.jpg', help: ['往後拉再放手，把音符推出去。', '相撞會變長，送到企鵝面前。'], icon: 'M12 3a5 6 0 015 6v5a5 6 0 01-10 0V9a5 6 0 015-6zM7 11l-3 4M17 11l3 4M9 20h-2M15 20h2M11 9h2l-1 2z', keys: [1], raw: true, total: 5, candy: 'ice',   /* 和遊樂場的冰湖推音符同一個代號，一起算每天次數 */
    build: build,
    start: function (P) { if (!P.bound) { P.bound = true; bind(P); P.panel.classList.add('ice10'); } L = LV[P.lv]; wi = 0; first = true; key.a = 0; key.p = -1; fitW = ''; pens.forEach(nextWant); setup(P); P.say('往後拉，再放手'); },
    cue: function (P) { P.say(P.lv ? '不一樣長的，也能合' : '一樣的音符，會合起來'); },
    press: function () { },
    tick: function (P, dt) { if (P.scene !== 'play') return; fit(P); step(P, Math.min(dt, .05)); if (key.p >= 0) { key.p += dt; keyAim(); } },
    endText: '整片極光都醒了', endTime: 4.2, end: function (P, u) { glad = 1; var n = Math.floor(u * 4.2 / .42), t = [1, 3, 5, 8, 6, 5, 8, 9, 10]; if (P.sung !== n && t[n]) { P.sung = n; game.tone(t[n], 0, .5, .16); game.bell(t[n], 0, .09); blooms[n % 3].on = 1.2; pens[n % 2].hop = .6; } if (u >= 1) P.sung = -1; },
    stop: function () { clear(); pens.forEach(function (p) { p.want = p.wait = 0; p.el.hidden = true; }); game.elf.visible = game.boy.visible = true; },
    pose: function (L0, a) { bodies.slice().forEach(kill); L0.forEach(function (b) { var o = add(b[0], b[1], b[2]); o.s = 1; }); first = true; d.P.unlimit(); aim = a || null; },   /* 拍說明圖用 */
    dbg: function () { return { cool: cool, stall: stall, slow: slow, b: bodies.map(function (b) { return [b.v, !!b.go, b.hold, b.sh, b.x, b.z, b.vx]; }), busy: d.P.busy(), blocks: blocks.length }; },
    bot: function () { var P = d.P; if (!ready(P) || first && !cur) return; var g = bodies.filter(function (b) { return !b.go && join(cur.v, b.v); }), b = pick(g.length ? g : bodies.concat([{ x: pick([-2, 0, 2]), z: BACK }])), dx = b.x - cur.position.x, dz = b.z - PAD, q = Math.hypot(dx, dz); fire(P, dx / q, dz / q, 9 + Math.random() * 6); },   /* 給自動測試用 */
    get state() { return { hearts: hearts, shots: shots, n: d.P.n, want: pens.map(function (p) { return p.want; }), b: bodies.map(function (b) { return [b.v, +b.x.toFixed(1), +b.z.toFixed(1)]; }), cur: cur && cur.v }; },
    live: function (kk, dt, t) {
      var P = d.P, k, h = game.pos, far = Math.hypot(h.x - d.x, h.z - d.z), vis = Math.max(0, Math.min(1, (34 - far) / 12)); if (P.on && P.scene === 'play') game.elf.visible = game.boy.visible = false; else if (P.on) game.elf.visible = game.boy.visible = true;
      glad = Math.max(0, glad - dt * .25); aur.forEach(function (m, n) { var u = m.material.uniforms.k; u.value += (vis * ((d.done ? .95 : .55) + glad * .6) - u.value) * Math.min(1, dt * 2); m.visible = u.value > .01; }); iceAur.forEach(function (m, n) { m.material.uniforms.k.value = .28 + .1 * Math.sin(t * .7 + n) + glad * .3; });
      bodies.forEach(function (b) { b.s += (1 - b.s) * Math.min(1, dt * 11); b.g.position.set(b.x, b.go && b.hold <= 0 ? .25 : 0, b.z); var s = b.r * b.s; b.g.scale.set(s, .55 + .12 * (b.s - 1), s); b.g.rotation.z = b.z > LINE - .9 && !b.go ? Math.sin(t * 30) * .03 : 0; });
      if (cur) { var px = 0, pz = 0, r = RAD[cur.v]; cur.s = Math.min(1, (cur.s || 0) + dt * 5); if (aim) { var f = (aim.p - 3) / 12; px = -aim.dx * f * .5; pz = -aim.dz * f * .5; } cur.position.set(px, .02, PAD + pz); cur.scale.set(r * cur.s, .55, r * cur.s); }
      for (k = 0; k < 9; k++) { var on = !!(aim && cur), dd = .75 + k * (.14 + (on ? aim.p : 0) * .028); dots[k].visible = on; if (on) { var x = aim.dx * dd, z = PAD + aim.dz * dd; while (x > HW - .1 || x < -HW + .1) x = x > 0 ? 2 * (HW - .1) - x : -2 * (HW - .1) - x; dots[k].position.set(x, .08, z); dots[k].scale.setScalar(1.25 - k * .08); } }
      rings.forEach(function (r) { if (!r.m.visible) return; r.t += dt; if (r.t >= r.L || !r.b.live) { r.m.visible = false; return; } var bt = r.t / BEAT % 1; r.m.position.set(r.b.x, .03, r.b.z); r.m.scale.setScalar(r.b.r * (1.1 + bt * .7)); r.m.material.opacity = 1 - bt; });
      blocks.forEach(function (b) { b.k *= Math.exp(-5 * dt); b.g.rotation.z = Math.sin(t * 34) * .12 * b.k; });
      pens.forEach(function (p, n) { p.hop = Math.max(0, p.hop - dt); p.gate.material.opacity = p.want && p.wait <= 0 ? .8 + .2 * Math.sin(t * 3 + n) : P.on ? .25 : .12; var y = p.hop > 0 ? Math.abs(Math.sin(p.hop * 9)) * .32 : 0; p.g.position.y = .14 + y; p.b.rotation.z = Math.sin(t * 1.7 + n * 2) * .05; flap(p, t, p.hop); if (!p.el.hidden) { p.el.style.visibility = P.busy() ? 'hidden' : ''; v3.set(d.x + LX + p.x * K, TOP + (1.75 + y) * K, d.z + LZ + (BACK - .75) * K).project(game.cam); p.el.style.transform = 'translate(' + ((v3.x + 1) / 2 * innerWidth) + 'px,' + ((1 - v3.y) / 2 * innerHeight) + 'px) translate(-50%,-100%)'; } });
      var any = false; for (k = 0; k < NP; k++) { var q = pt[k]; if (q.l > 0) { any = true; q.l -= dt; q.vy -= 9 * dt; q.x += q.vx * dt; q.z += q.vz * dt; q.y = Math.max(.05, q.y + q.vy * dt); O.position.set(q.x, q.y, q.z); O.rotation.set(q.l * 6, q.l * 9, 0); O.scale.setScalar(Math.max(.001, q.l)); } else O.scale.setScalar(.0001); O.updateMatrix(); pm.setMatrixAt(k, O.matrix); } if (any || pm.visible) pm.instanceMatrix.needsUpdate = true; pm.visible = any;
      line.visible = P.on; line.material.opacity = bodies.some(function (b) { return !b.go && b.z > LINE - 1.2; }) ? .65 + .35 * Math.sin(t * 7) : .6; pads.rotation.z = t * .12; pads.material.opacity = cur ? 1 : .4;
      blooms.forEach(function (h, n) { h.on = Math.max(0, h.on - dt); h.q.material.opacity = .16 + .06 * Math.sin(t * 1.6 + n) + Math.min(1, h.on) * .7; h.scale.setScalar(1 + .07 * Math.min(1, h.on)); }); flap(pet, t, 0); lampsT.forEach(function (l, n) { l.rotation.z = Math.sin(t * 1.3 + n) * .07; });
    }
  };
  function flap(p, t, hop) { var w = .28 + (hop > 0 ? .9 * Math.abs(Math.sin(t * 14)) : .06 * Math.sin(t * 2)); p.wings[0].rotation.z = -w; p.wings[1].rotation.z = w; }
  ISLE3D.addIsle(d);
})();
