/* isle3d/species.js：島上的動物和植物（手寫檔，不會被同步蓋掉）。照《星島生態圖鑑》的文字和研究室的圖（../assets/biolab/i*／a5、p5）做，要改造型先對那兩份。
   world.js 的 furball／moonfish／bird／lily／星光草／彩虹苔會轉到這裡（見 tools/isle3d-sync.py）。
   SP.bake(node, stop)：把不會動的小零件合成一兩個，手機要畫的次數少很多；stop 裡的群組（會動的）不合。 */
(function () {
  'use strict';
  var T = window.THREE, W = window.World; if (!T || !W) return;
  var SP = window.SPECIES = {}, V = function (x, y, z) { return new T.Vector3(x, y, z); }, rnd = function (a, b) { return a + Math.random() * (b - a); }, PI = Math.PI;

  var MC = {};
  SP.bake = function (node, stop) {
    stop = stop || []; var G = {}, gone = [], I = new T.Matrix4();
    (function walk(o, M) { o.children.forEach(function (c) {
      if (stop.indexOf(c) >= 0 || c.userData.keep || !c.visible) return; c.updateMatrix(); var N = new T.Matrix4().multiplyMatrices(M, c.matrix), m = c.material;
      if (c.isMesh && !c.isInstancedMesh && m && !Array.isArray(m) && (m.isMeshStandardMaterial || m.isMeshBasicMaterial) && !m.transparent && !m.alphaTest) {
        var k = [m.type, m.map && m.map.uuid, m.emissiveMap && m.emissiveMap.uuid, m.side, m.roughness && m.roughness.toFixed(1), (m.metalness || 0).toFixed(1), m.emissive && m.emissive.getHexString(), m.emissiveIntensity, m.fog, m.vertexColors, m.userData.k, c.castShadow && c.scale.x > .02].join(); (G[k] = G[k] || []).push({ o: c, M: N }); }
      walk(c, N);
    }); })(node, I);
    Object.keys(G).forEach(function (k) {
      var L = G[k]; if (L.length < 2) return; var n = 0, q = 0; L.forEach(function (e) { var g = e.o.geometry; n += g.attributes.position.count; q += g.index ? g.index.count : g.attributes.position.count; });
      var P = new Float32Array(n * 3), Nn = new Float32Array(n * 3), U = new Float32Array(n * 2), C = new Float32Array(n * 3), X = n > 65535 ? new Uint32Array(q) : new Uint16Array(q), a = 0, b = 0, v = new T.Vector3(), nm = new T.Matrix3();
      L.forEach(function (e) { var g = e.o.geometry, p = g.attributes.position, s = g.attributes.normal, u = g.attributes.uv, h = g.attributes.color, c = e.o.material.color, j; nm.getNormalMatrix(e.M);
        for (j = 0; j < p.count; j++) { v.fromBufferAttribute(p, j).applyMatrix4(e.M); P.set([v.x, v.y, v.z], (a + j) * 3); v.fromBufferAttribute(s, j).applyMatrix3(nm).normalize(); Nn.set([v.x, v.y, v.z], (a + j) * 3); if (u) U.set([u.getX(j), u.getY(j)], (a + j) * 2); C.set(h && e.o.material.vertexColors ? [h.getX(j) * c.r, h.getY(j) * c.g, h.getZ(j) * c.b] : [c.r, c.g, c.b], (a + j) * 3); }
        if (g.index) for (j = 0; j < g.index.count; j++) X[b++] = g.index.getX(j) + a; else for (j = 0; j < p.count; j++) X[b++] = j + a; a += p.count; gone.push(e.o); });
      var B = new T.BufferGeometry(); B.setAttribute('position', new T.BufferAttribute(P, 3)); B.setAttribute('normal', new T.BufferAttribute(Nn, 3)); B.setAttribute('uv', new T.BufferAttribute(U, 2)); B.setAttribute('color', new T.BufferAttribute(C, 3)); B.setIndex(new T.BufferAttribute(X, 1));
      var m0 = L[0].o.material, isle = -1, src = null; W.tracked.forEach(function (t, n) { t.forEach(function (e) { if (e.m === m0) { isle = n; src = e; } }); });
      var id = isle + '|' + k, m = MC[id]; if (!m) { m = MC[id] = m0.clone(); m.onBeforeCompile = m0.onBeforeCompile; m.customProgramCacheKey = function () { return m.userData.k || ''; }; m.vertexColors = true; m.color.set('#ffffff'); if (src) W.tracked[isle].push({ m: m, full: m.color.clone(), e: src.e.clone() }); }   /* 顏色搬到每個點上；同樣質感的共用一個材質 */
      var o = new T.Mesh(B, m); o.castShadow = L[0].o.castShadow; o.receiveShadow = true; o.userData.keep = true; node.add(o);
    });
    gone.forEach(function (o) { if (o.children.length) { var g = new T.Group(); g.position.copy(o.position); g.quaternion.copy(o.quaternion); g.scale.copy(o.scale); o.children.slice().forEach(function (c) { g.add(c); }); o.parent.add(g); } o.parent.remove(o); });
    return node;
  };
  /* 同一種植物種很多棵：做一棵、合成幾個零件，再一次畫完 */
  SP.plant = function (g, make, list) { var t = new T.Group(); make(t); SP.bake(t); var L = []; t.updateMatrixWorld(true); t.traverse(function (o) { if (o.isMesh && !o.isInstancedMesh) { var q = o.geometry.clone().applyMatrix4(o.matrixWorld), im = W.inst(q, o.material, list, g, null); im.name = 'plant'; im.castShadow = false; L.push(im); } }); return L; };

  /* 花瓣／葉片：從原點往 +z 長，尖尾巴；curl 往上翹、cup 兩邊捲起來 */
  SP.petal = function (l, w, curl, cup, tip) {
    var g = new T.PlaneGeometry(1, 1, 4, 7), p = g.attributes.position; for (var k = 0; k < p.count; k++) { var u = p.getX(k) * 2, t = p.getY(k) + .5, q = Math.pow(Math.sin(PI * Math.pow(t * .96 + .03, tip || .75)), .8) * w / 2; p.setXYZ(k, u * q, curl * t * t + (cup || 0) * u * u * q, l * t); }
    g.computeVertexNormals(); return g;
  };
  var TX = {}; function grad(key, a, b, f) { return TX[key] || (TX[key] = W.tex(W.canvas(64, 128, function (c) { var q = c.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, b); q.addColorStop(1, a); c.fillStyle = q; c.fillRect(0, 0, 64, 128); if (f) f(c); }))); }
  function part(geo, mat, parent, x, y, z, rx, ry, rz, s) { var m = W.mesh(geo, mat, parent, x || 0, y || 0, z || 0); m.rotation.order = 'YXZ'; m.rotation.set(rx || 0, ry || 0, rz || 0); if (s) m.scale.setScalar(s); return m; }
  function ball(r, a, b) { return new T.SphereGeometry(r, a || 12, b || 9); }
  function smile(parent, r, x, y, z) { var m = part(new T.TorusGeometry(r, r * .22, 5, 12, PI), new T.MeshBasicMaterial({ color: '#4a2c22' }), parent, x, y, z, 0, 0, PI); m.castShadow = false; return m; }
  function eye(parent, r, x, y, z, ring, ry) {   /* 黑豆眼：可加一圈有顏色的眼珠 */
    var e = new T.Group(); e.position.set(x, y, z); e.rotation.y = ry || 0; parent.add(e); if (ring) part(ball(r * 1.32, 14, 10), new T.MeshBasicMaterial({ color: ring }), e, 0, 0, -r * .72).castShadow = false; part(ball(r, 14, 10), new T.MeshBasicMaterial({ color: '#211715' }), e).castShadow = false; [[.32, .36, .8, .33], [-.3, -.3, .86, .16]].forEach(function (h) { part(ball(r * h[3], 7, 5), new T.MeshBasicMaterial({ color: '#ffffff' }), e, r * h[0], r * h[1], r * h[2]).castShadow = false; }); return e;
  }
  function blush(parent, i, x, y, z, r) { [-1, 1].forEach(function (s) { var m = part(ball(r, 10, 7), W.mat('#f6a08e', i, { map: null }), parent, x * s, y, z, 0, s * .4); m.scale.z = .3; m.castShadow = false; }); }

  /* ---------- 1 星光草原：毛球精靈、星光草 ---------- */
  SP.furball = function (i) {   /* 奶油黃的圓毛球、黑豆眼、小短手和小短腳 */
    var g = new T.Group(), skin = W.mat('#f3d88e', i), geo = new T.SphereGeometry(.5, 26, 18), p = geo.attributes.position; for (var k = 0; k < p.count; k++) { var y = p.getY(k) / .5, f = 1.02 - .13 * y; p.setXYZ(k, p.getX(k) * f, y * .6, p.getZ(k) * f * .95); } geo.computeVertexNormals();
    part(geo, skin, g, 0, .68, 0); W.fur(geo, '#ffe9ae', i, g, .17, 9, 0, .68, 0); var arm = new T.SphereGeometry(.13, 12, 9); arm.scale(.8, 1.5, .8); [-1, 1].forEach(function (s) { var a = W.fur(arm, '#ffe4a0', i, g, .07, 4, s * .55, .6, .1); a.rotation.z = s * .5; var b = part(arm, skin, g, s * .55, .6, .1, 0, 0, s * .5); b.scale.setScalar(.96); var ft = part(ball(.13), W.mat('#e9c06a', i), g, s * .22, .07, .16); ft.scale.set(1, .6, 1.35); });
    eye(g, .083, -.2, .86, .56, null, -.3); eye(g, .083, .2, .86, .56, null, .3); part(ball(.035, 8, 6), W.mat('#b9785a', i), g, 0, .8, .65).scale.set(1.3, .8, .6); [-1, 1].forEach(function (s) { smile(g, .04, s * .038, .755, .645); }); blush(g, i, .32, .74, .55, .07); SP.bake(g); return g;
  };
  SP.starGrass = function (parent, i, s, lamp) {   /* 細長的草葉彎彎垂下，葉尖綴一粒金黃星粉 */
    var h = new T.Group(); h.scale.setScalar(s || 1); parent.add(h); var A = W.mat('#ffffff', i, { map: grad('sg', '#2f6b3e', '#a5d35c'), side: T.DoubleSide }), star = W.mat('#ffe58a', i, { emissive: '#e0a020', emissiveIntensity: 1.3, map: null }), sg = W.starGeo(.085, .025);
    for (var k = 0; k < 15; k++) { var in_ = k < 5, l = in_ ? rnd(1.15, 1.5) : rnd(.6, 1), c = in_ ? -.22 : -.5 * l, ry = k * 2.4, rx = -(in_ ? 1.35 : 1) + rnd(-.08, .08), b = part(SP.petal(l, .11, c, .4, .6), A, h, Math.sin(ry) * .05, 0, Math.cos(ry) * .05, rx, ry); if (in_ || k % 4 === 0) { var t = part(sg, star, b, 0, c, l * .985); t.rotation.set(PI / 2, 0, k); t.castShadow = false; } }
    part(W.blob(.24, .12, .28, 12), W.mat('#7a5b3e', i), h, 0, .01, 0); if (lamp) { var gl = W.glow('#ffd76a', 2.2, .35); gl.position.y = 1; h.add(gl); h.userData.gl = gl; } SP.bake(h); return h;
  };
  SP.glowgrass = function (parent, i, x, z) { var h = new T.Group(); h.position.set(x, 0, z); parent.add(h); var q = SP.starGrass(h, i, .95, true); h.userData.gl = q.userData.gl; return h; };

  /* ---------- 2 月光湖：月亮魚、月光睡蓮 ---------- */
  SP.moonfish = function (i) {   /* 銀白扁圓、額頭有彎月、紗裙一樣的尾鰭；頭朝 -x */
    var g = new T.Group(), b = new T.Group(); b.position.y = .7; g.add(b); var sc = TX.scale || (TX.scale = W.tex(W.canvas(256, 256, function (c) { c.fillStyle = '#eef3fb'; c.fillRect(0, 0, 256, 256); c.lineWidth = 2.5; for (var r = 0; r < 14; r++) for (var k = 0; k < 14; k++) { var x = k * 20 + r % 2 * 10, y = r * 20; c.strokeStyle = 'rgba(120,145,190,.42)'; c.beginPath(); c.arc(x, y, 11, .3, PI - .3); c.stroke(); c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x - 3, y + 2, 6, 3); } })));
    var bg = new T.SphereGeometry(.56, 30, 20), p = bg.attributes.position, k; for (k = 0; k < p.count; k++) { var x = p.getX(k) / .56, f = x > 0 ? 1 - .5 * x * x : 1; p.setXYZ(k, x * .62, p.getY(k) * .92 * f, p.getZ(k) * .52 * f); } bg.computeVertexNormals(); part(bg, W.mat('#ffffff', i, { map: sc, roughness: .35, emissive: '#26365e' }), b);
    var fin = grad('fin', '#dfe9fb', '#a9bfe6', function (c) { c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 2; for (var n = 0; n < 11; n++) { c.beginPath(); c.moveTo(32, 128); c.lineTo(n * 6.4, 0); c.stroke(); } }), F = W.mat('#ffffff', i, { map: fin, side: T.DoubleSide, roughness: .4, emissive: '#24355e' });
    var tl = new T.Group(); tl.position.x = .5; b.add(tl); [[1.05, .55, .5], [1.1, .5, -.42], [.8, .42, .05]].forEach(function (q) { var m = part(SP.petal(q[0], q[1], .12, 0, .55), F, tl); m.rotation.order = 'XYZ'; m.rotation.set(0, PI / 2, PI / 2); var h = new T.Group(); h.rotation.z = q[2]; tl.add(h); h.add(m); });
    var ds = new T.Group(); ds.position.set(-.08, .42, 0); b.add(ds); [[.5, .34, .95], [.42, .3, .62], [.34, .26, .35]].forEach(function (q, n) { var h = new T.Group(); h.position.x = n * .13; h.rotation.z = q[2]; ds.add(h); var m = part(SP.petal(q[0], q[1], 0, 0, .7), F, h); m.rotation.order = 'XYZ'; m.rotation.set(0, PI / 2, PI / 2); });
    [-1, 1].forEach(function (s) { var f = part(SP.petal(.42, .26, .1, .3, .7), F, b, -.08, -.1, s * .24, .45, s > 0 ? .75 : PI - .75); f = part(SP.petal(.36, .2, 0, 0, .7), F, b, .05, -.4, s * .08, .9, PI / 2); eye(b, .072, -.4, .08, s * .235, '#f0c65a', s > 0 ? -.35 : PI + .35); var mn = new T.Shape(); mn.absarc(0, 0, .1, -1.9, 1.9, false); mn.absarc(.055, 0, .082, 1.55, -1.55, true); part(new T.ShapeGeometry(mn, 12), new T.MeshBasicMaterial({ color: '#ffd35c', side: T.DoubleSide }), b, -.32, .3, s * .235, s * -.45, s > 0 ? -.2 : PI + .2).castShadow = false; });
    part(ball(.04, 9, 7), W.mat('#e79a9a', i), b, -.6, -.05, 0).scale.set(.6, .7, 1.3); SP.bake(tl); SP.bake(b, [tl]);
    b.children.concat(tl.children).forEach(function (m) { if (m.isMesh) m.onBeforeRender = function () { tl.rotation.y = .38 * Math.sin(performance.now() / 260); }; }); return g;
  };
  SP.lily = function (parent, i, x, z, s, small) {   /* 淺藍白的彎月花瓣、淡黃花心、有缺口的圓葉 */
    var h = new T.Group(); h.position.set(x, .24, z); h.scale.setScalar(s); parent.add(h); var pt = W.mat('#ffffff', i, { map: grad('ly', '#ffffff', '#d6e4fc'), side: T.DoubleSide, emissive: '#39446e' }), pad = W.mat('#6f9a68', i, { side: T.DoubleSide }), st = W.mat('#ffd873', i, { emissive: '#a87414' });
    [[.42, .2, .5, .4], [-.46, .1, .45, 2.4], [.05, -.48, .42, 4]].slice(0, small ? 2 : 3).forEach(function (q, n) { part(new T.CylinderGeometry(q[2], q[2] * .96, .035, 26, 1, false, .28, 5.75), pad, h, q[0], n * .012, q[1], 0, q[3]); });
    [[11, .6, .25, .2, -.1], [10, .53, .24, .17, -.5], [7, .32, .17, .09, -.8]].slice(0, small ? 2 : 3).forEach(function (L, r) { for (var k = 0; k < L[0]; k++) part(SP.petal(L[1], L[2], L[3], .5, .85), pt, h, 0, .06 + r * .03, 0, L[4], k / L[0] * 6.283 + r * .35); });
    for (var k = 0; k < (small ? 5 : 12); k++) part(new T.CylinderGeometry(.016, .01, .26, 5), st, h, Math.cos(k * 2.4) * .08, .24, Math.sin(k * 2.4) * .08, Math.sin(k * 2.4) * .45, 0, -Math.cos(k * 2.4) * .45).castShadow = false; part(ball(.11, 12, 8), st, h, 0, .14, 0); if (!small) { var q = W.glow('#fff0c0', 1.6, .32); q.position.y = .3; h.add(q); } SP.bake(h); return h;
  };

  /* ---------- 3 彩虹雲島：彩色小鳥、彩虹苔 ---------- */
  SP.bird = function (i) {   /* 圓胖、羽毛一路從紅橙黃到藍紫，尾巴拖著彩帶 */
    var g = new T.Group(), b = new T.Group(); g.add(b); var ft = TX.feather || (TX.feather = W.tex(W.canvas(256, 256, function (c) { c.fillStyle = '#fff'; c.fillRect(0, 0, 256, 256); W.strokes(c, 256, ['rgba(120,70,90,.22)', 'rgba(255,255,255,.9)'], 700, 18); }))), stops = [['#7d7fe0', -1], ['#58b4e4', -.62], ['#7bc98a', -.3], ['#ffd968', .05], ['#ffb15e', .4], ['#f6786a', .85]].map(function (s) { return [new T.Color(s[0]), s[1]]; }), cc = new T.Color();
    var hue = function (geo, f) { var p = geo.attributes.position, C = new Float32Array(p.count * 3); for (var k = 0; k < p.count; k++) { var t = Math.max(-1, Math.min(.849, f(p.getX(k), p.getY(k), p.getZ(k)))), j = 0; while (t > stops[j + 1][1]) j++; cc.copy(stops[j][0]).lerp(stops[j + 1][0], (t - stops[j][1]) / (stops[j + 1][1] - stops[j][1])); C.set([cc.r, cc.g, cc.b], k * 3); } geo.setAttribute('color', new T.BufferAttribute(C, 3)); return geo; }, M = W.mat('#ffffff', i, { map: ft, vertexColors: true, roughness: .8 });
    var bd = new T.SphereGeometry(.42, 28, 20); bd.scale(1, .95, 1.12); part(hue(bd, function (x, y, z) { return z * 2 - y * .9 + (y < -.18 ? -.5 : 0) + .12; }), M, b, 0, .5, 0, -.18); var hd = new T.SphereGeometry(.31, 24, 18); part(hue(hd, function (x, y, z) { return z > .08 && y < .12 ? .12 : z * 1.6 + .55 - Math.abs(y - .1) * .3 - (z < -.05 ? .5 : 0); }), M, b, 0, .92, .16);
    var bk = W.mat('#e8923c', i, { roughness: .5 }); part(new T.ConeGeometry(.075, .2, 10), bk, b, 0, .92, .51, 1.45); part(new T.ConeGeometry(.055, .13, 10), W.mat('#cf7428', i), b, 0, .86, .48, 1.75); eye(b, .058, -.17, .98, .41, null, -.45); eye(b, .058, .17, .98, .41, null, .45); blush(b, i, .23, .87, .37, .05);
    ['#f6786a', '#ffb15e', '#ffd968'].forEach(function (c, k) { var m = part(SP.petal(.24, .09, .06, .3), W.mat(c, i, { side: T.DoubleSide }), b, (k - 1) * .06, 1.18, .12, -1.2 - k * .12, PI + (k - 1) * .5); m.castShadow = false; });
    var w = []; [-1, 1].forEach(function (s) { var a = new T.Group(); a.position.set(.37 * s, .64, -.02); g.add(a); [['#7a6fd8', .7, -.17], ['#4a90dc', .6, -.1], ['#43b3c8', .47, -.04], ['#7cc98e', .32, .02]].forEach(function (f, k) { var m = part(SP.petal(f[1], .3 - k * .03, -.03, .25, .8), W.mat(f[0], i, { map: ft, side: T.DoubleSide }), a, s * (.03 + k * .015), .06 - k * .012, .12 - k * .02, .55, PI - s * .25); m.rotation.z = s * 1.25; }); SP.bake(a); w.push([a, s]); });
    ['#f6786a', '#ffb15e', '#ffd968', '#58b4e4', '#a583e0'].forEach(function (c, k) { var s = (k - 2) * .16, h = k % 2 ? 1.15 : .75, cv = new T.CatmullRomCurve3([V(s * .3, .5, -.36), V(s * 1.1, .52, -.75), V(s * 2, .62 + h * .25, -1.12), V(s * 2.6, .75 + h * .55, -1.2), V(s * 2.2, .7 + h * .7, -1)]), tg = new T.TubeGeometry(cv, 26, .055, 6), p = tg.attributes.position; for (var n = 0; n <= 26; n++) { var o = cv.getPoint(n / 26), q = (1 - n / 26 * .85) * (.55 + .45 * Math.sin(n / 26 * PI)); for (var j = 0; j <= 6; j++) { var e = n * 7 + j; p.setXYZ(e, o.x + (p.getX(e) - o.x) * q * 1.5, o.y + (p.getY(e) - o.y) * q * .5, o.z + (p.getZ(e) - o.z) * q); } } tg.computeVertexNormals(); part(tg, W.mat(c, i, { emissive: new T.Color(c).multiplyScalar(.15) }), b); });
    [-.13, .13].forEach(function (x) { part(new T.CylinderGeometry(.018, .02, .16, 6), bk, b, x, .09, .06); [-.5, 0, .5].forEach(function (a) { part(new T.CapsuleGeometry(.014, .1, 3, 5), bk, b, x + Math.sin(a) * .05, .015, .06 + Math.cos(a) * .06, PI / 2, a); }); }); SP.bake(b); g.userData.wings = w; return g;
  };
  SP.moss = function (parent, i) {   /* 石頭上軟綿綿的彩色苔，冒著彩虹微粒 */
    W.kit(parent, i, 'Rock_Medium_1', [{ x: 0, y: -.12, z: 0, s: .34, ry: .6 }]); part(W.blob(.6, .08, .4, 16), W.mat('#9a938c', i), parent, 0, .1, 0); var cols = ['#ef6b62', '#f79f4f', '#f8d755', '#7cc873', '#5aaae6', '#a67fe0'], L = cols.map(function (c, k) {
      var a = k * 1.05, m = new T.Group(); m.position.set(Math.cos(a) * .36, .16, Math.sin(a) * .3); parent.add(m); var geo = W.blob(.33, .09, .8, 14); part(geo, W.mat(c, i, { emissive: new T.Color(c).multiplyScalar(.14) }), m, 0, .24, 0); W.fur(geo, new T.Color(c).lerp(new T.Color('#fff'), .12), i, m, .11, 5, 0, .24, 0); return m; });
    var top = W.blob(.36, .08, .6, 14); part(top, W.mat('#bcd76a', i), parent, 0, .6, 0); W.fur(top, '#cfe37e', i, parent, .11, 5, 0, .6, 0); var bm = new T.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: .55, roughness: .05, metalness: .2, envMapIntensity: 2.2, depthWrite: false }), P = []; for (var k = 0; k < 13; k++) P.push({ x: Math.cos(k * 2.4) * (.2 + k * .035), y: .93 - k * .03 + (k % 3) * .05, z: Math.sin(k * 2.4) * (.2 + k * .03), s: rnd(.6, 1.2) }); var im = W.inst(ball(.06, 12, 9), bm, P, parent, null); im.castShadow = false; return L;
  };

  /* ---------- 4 棉花雲島：雲絮花 ---------- */
  SP.cottonFlower = function (parent, i, s, low) {   /* 花瓣是一朵朵小雲團、花心淡粉紅、寬葉子 */
    var h = new T.Group(); h.scale.setScalar(s || 1); parent.add(h); var stem = W.mat('#7fa56c', i), leaf = W.mat('#ffffff', i, { map: grad('cl', '#5d8f5c', '#a9cc8c'), side: T.DoubleSide }), white = W.mat('#fffaf6', i, { map: null, emissive: '#3a2a34' }), pink = W.mat('#ffc4cd', i, { map: null, emissive: '#5a2430' }), a = low ? 7 : 14, b = low ? 5 : 10;
    part(new T.CylinderGeometry(.025, .04, .9, 6), stem, h, 0, .45, 0); [[.18, 0, .5], [.3, 2.5, .46], [.45, 4.4, .36], [.4, 1.2, .34]].slice(0, low ? 2 : 4).forEach(function (l) { part(SP.petal(l[2], .24, .06, .3, .8), leaf, h, 0, l[0], 0, -.5, l[1]); });
    [[7, .24, 0, .17], [5, .15, .1, .15]].forEach(function (r) { for (var k = 0; k < r[0]; k++) { var t = k / r[0] * 6.283 + r[2] * 4, m = part(ball(r[3], a, b), white, h, Math.cos(t) * r[1], .97 + r[2], Math.sin(t) * r[1]); m.scale.y = .8; } }); part(ball(.13, a, b), pink, h, 0, 1.11, 0); if (!low) for (var k = 0; k < 6; k++) part(ball(.06, 9, 7), pink, h, Math.cos(k) * .1, 1.19, Math.sin(k) * .1); SP.bake(h); return h;
  };

  /* ---------- 5 山谷河流：螢火蟲、螢光蕨 ---------- */
  SP.bug = function (parent, s, i) {   /* 橄欖綠的圓頭、毛毛領、透明翅膀，肚子亮黃綠光 */
    var g = new T.Group(), b = new T.Group(); g.scale.setScalar(s); parent.add(g); g.add(b); b.position.y = .5; var olive = W.mat('#7d8a45', i, { roughness: .7, emissive: '#1c2408' }), face = W.mat('#a9a55c', i, { emissive: '#2a2a0c' }), dk = W.mat('#4d5a2c', i, { roughness: .5 }), leg = W.mat('#4a4a28', i);
    part(ball(.27, 24, 18), olive, b, 0, .22, .1).scale.set(1.06, .95, 1); part(ball(.225, 20, 14), face, b, 0, .2, .162).scale.set(1.02, .86, 1); eye(b, .06, -.11, .23, .345, null, -.25); eye(b, .06, .11, .23, .345, null, .25); smile(b, .04, 0, .155, .385); blush(b, i, .185, .16, .325, .038);
    W.fur(new T.SphereGeometry(.185, 16, 11), '#a5794c', i, b, .06, 4, 0, -.05, .02); part(ball(.185, 14, 10), W.mat('#7b5735', i), b, 0, -.05, .02); [-1, 1].forEach(function (q) { part(new T.TubeGeometry(new T.QuadraticBezierCurve3(V(q * .08, .44, .1), V(q * .1, .62, .14), V(q * .2, .68, .2)), 10, .016, 6), dk, b); part(ball(.032, 9, 7), dk, b, q * .2, .68, .2); [[.16, -.08, .12, .5], [.15, -.22, .1, .3]].forEach(function (l) { part(new T.CapsuleGeometry(.026, .13, 4, 7), leg, b, q * l[0], l[1], l[2], -.7, 0, q * l[3]); }); });
    var lt = TX.belly || (TX.belly = W.tex(W.canvas(64, 256, function (c) { c.fillStyle = '#ffffff'; c.fillRect(0, 0, 64, 256); for (var k = 1; k < 7; k++) { c.fillStyle = 'rgba(110,120,30,.6)'; c.fillRect(0, k * 36, 64, 6); c.fillStyle = 'rgba(255,255,220,.8)'; c.fillRect(0, k * 36 + 6, 64, 5); } }))), tl = W.mat('#e9ff7c', i, { map: lt, emissive: '#b6e23a', emissiveIntensity: .5, roughness: .4 }), ab = new T.Group(); ab.position.set(0, -.27, -.09); ab.rotation.x = .5; b.add(ab); var bl = part(ball(.235, 24, 18), tl, ab); bl.scale.set(1, 1.3, 1); bl.userData.keep = true; var sh = new T.SphereGeometry(.25, 20, 14, PI, PI, .35, 2); sh.scale(1.02, 1.3, 1.05); part(sh, W.mat('#5d6b30', i, { side: T.DoubleSide, roughness: .4 }), ab, 0, 0, -.015);
    var gl = W.glow('#cdf25a', 1.7, .3); gl.position.set(0, -.3, -.1); b.add(gl); var wt = TX.wing || (TX.wing = W.tex(W.canvas(64, 128, function (c) { c.fillStyle = '#f3f8d8'; c.fillRect(0, 0, 64, 128); c.strokeStyle = 'rgba(130,150,90,.8)'; c.lineWidth = 2; [8, 20, 32, 44, 56].forEach(function (x) { c.beginPath(); c.moveTo(32, 128); c.quadraticCurveTo(x, 70, x, 6); c.stroke(); }); }))), wm = new T.MeshBasicMaterial({ map: wt, transparent: true, opacity: .62, side: T.DoubleSide, depthWrite: false });
    var wings = [-1, 1].map(function (q) { var a = new T.Group(); a.position.set(q * .08, .03, -.1); b.add(a); [[.62, .27, -1.05, .5], [.44, .2, -.65, .95]].forEach(function (w) { var m = new T.Mesh(SP.petal(w[0], w[1], .03, 0, .5), wm); m.rotation.order = 'YXZ'; m.rotation.set(w[2], PI - q * w[3], 0); a.add(m); }); return [a, q]; }); SP.bake(b, [ab].concat(wings.map(function (w) { return w[0]; }))); return { g: g, b: b, tail: tl, gl: gl, wings: wings, lit: 0, shake: 0 };
  };
  SP.bud = function (parent, i, x, z, H, ry) {   /* 捲起來的新芽：深綠的莖，只有尖端亮幽綠光 */
    var h = new T.Group(); h.position.set(x, 0, z); h.rotation.y = ry || 0; parent.add(h); var P = []; for (var n = 0; n <= 30; n++) { var u = n / 30; if (u < .55) P.push(V(.04 * Math.sin(u * 5), u / .55 * H, 0)); else { var w = (u - .55) / .45, a = w * 9, r = .17 * (1 - w * .8); P.push(V(.17 - Math.cos(a) * r, H + Math.sin(a) * r, 0)); } }
    var cv = new T.CatmullRomCurve3(P); part(new T.TubeGeometry(cv, 46, .032, 6), W.mat('#3a6e48', i, { emissive: '#0a3322' }), h); for (n = 3; n < 15; n++) [-1, 1].forEach(function (s) { var o = cv.getPoint(n / 30); part(SP.petal(.12, .045, .02, 0), W.mat('#4a9460', i, { side: T.DoubleSide }), h, o.x, o.y, o.z, -.4, s * PI / 2).castShadow = false; }); var tip = part(ball(.055, 12, 9), W.mat('#c4ffd8', i, { emissive: '#35e09a', emissiveIntensity: 1.7, map: null }), h, .15, H, 0); tip.castShadow = false; return h;
  };

  SP.frond = function (parent, i, x, z, L, ry, lean) {   /* 羽狀的深綠蕨葉 */
    var h = new T.Group(); h.position.set(x, 0, z); h.rotation.y = ry; parent.add(h); var cv = new T.QuadraticBezierCurve3(V(0, 0, 0), V(0, L * .75, L * lean * .35), V(0, L * .8, L * lean)), G = W.mat('#3d6b42', i, { side: T.DoubleSide }), n = 11; part(new T.TubeGeometry(cv, 14, .014, 5), W.mat('#34543a', i), h);
    for (var k = 1; k <= n; k++) { var u = k / n, o = cv.getPoint(u), t = cv.getTangent(u), w = L * .34 * Math.sin(Math.PI * Math.min(1, u * .8 + .18)); [-1, 1].forEach(function (s) { var g = new T.PlaneGeometry(1, 1, 2, 2), p = g.attributes.position; for (var j = 0; j < 9; j++) { var a = p.getY(j) + .5; p.setXYZ(j, a * w, -a * a * w * .25, p.getX(j) * w * .34 * (1 - a * .8) + a * w * .3); } g.computeVertexNormals(); var m = part(g, G, h, o.x, o.y, o.z, -Math.atan2(t.y, t.z), 0); m.scale.x = s; }); } return h;
  };

  /* ---------- 6 燈籠森林：燈籠果 ---------- */
  var LF = function () { return TX.lf || (TX.lf = W.tex(W.canvas(256, 64, function (c) { for (var k = 0; k < 6; k++) { var q = c.createLinearGradient(k * 42.7, 0, k * 42.7 + 42.7, 0); q.addColorStop(0, '#c23510'); q.addColorStop(.5, '#ff9a3c'); q.addColorStop(1, '#c23510'); c.fillStyle = q; c.fillRect(k * 42.7, 0, 43, 64); } }))); };
  SP.lampFruit = function (parent, i) {   /* 橘紅橢圓果，一瓣一瓣的，下面有細鬚，裡面像有炭火 */
    var g = new T.Group(); parent.add(g); var geo = new T.SphereGeometry(.17, 24, 14), p = geo.attributes.position; for (var k = 0; k < p.count; k++) { var a = Math.atan2(p.getZ(k), p.getX(k)), f = .84 + .18 * Math.abs(Math.cos(a * 3)); p.setXYZ(k, p.getX(k) * f, p.getY(k) * 1.3, p.getZ(k) * f); } geo.computeVertexNormals();
    part(geo, W.mat('#ffffff', i, { map: LF(), emissive: '#ffffff', emissiveMap: LF(), emissiveIntensity: .55, roughness: .4 }), g, 0, -.3, 0).castShadow = false; for (k = 0; k < 5; k++) part(SP.petal(.13, .07, -.05, 0), W.mat('#7d9a4c', i, { side: T.DoubleSide }), g, 0, -.07, 0, .7, k * 1.257).castShadow = false; for (k = 0; k < 6; k++) part(new T.CylinderGeometry(.005, .003, .2, 3), W.mat('#ffd98a', i, { emissive: '#a86a10' }), g, Math.cos(k) * .045, -.6, Math.sin(k) * .045, Math.sin(k) * .25, 0, -Math.cos(k) * .25).castShadow = false; SP.bake(g); return g;
  };

  /* ---------- 7 星系燈塔：小貓頭鷹、星塵花 ---------- */
  SP.owl = function (parent, s, i) {   /* 灰棕圓胖、胸口有斑紋、大圓眼、兩撮羽角 */
    var g = new T.Group(), b = new T.Group(); g.scale.setScalar(s); parent.add(g); g.add(b); var br = W.mat('#94785a', i), cr = W.mat('#eadcc4', i), bk = W.mat('#5e5048', i, { roughness: .5 }), ft = W.mat('#c9a06c', i, { roughness: .6 });
    var body = TX.owl || (TX.owl = W.tex(W.canvas(512, 256, function (c) { c.fillStyle = '#94785a'; c.fillRect(0, 0, 512, 256); W.strokes(c, 512, ['#6f563f', '#b0926f', '#c9ab84'], 1300, 20); var q = c.createRadialGradient(128, 128, 30, 128, 128, 92); q.addColorStop(0, '#f1e6d0'); q.addColorStop(.8, '#e6d6ba'); q.addColorStop(1, 'rgba(230,214,186,0)'); c.fillStyle = q; c.fillRect(20, 20, 216, 236); c.fillStyle = '#8a7058'; for (var k = 0; k < 60; k++) { var x = 62 + (k * 47 + k * k * 13) % 134, y = 74 + (k * 29 + k * k * 5) % 168; c.beginPath(); c.ellipse(x, y, 2.6, 7, 0, 0, 7); c.fill(); } })));
    var bg = new T.SphereGeometry(.43, 28, 20); bg.scale(1, 1.14, .95); part(bg, W.mat('#ffffff', i, { map: body }), b, 0, .53, 0); var hd = new T.Group(); hd.position.y = .98; b.add(hd); var hg = new T.SphereGeometry(.37, 26, 18); hg.scale(1.08, .86, .92); part(hg, br, hd); W.fur(new T.SphereGeometry(.36, 20, 12, 0, 6.283, 0, 1.25), '#a88c6c', i, hd, .06, 5, 0, -.03, -.04);
    [-1, 1].forEach(function (q) { var d = part(ball(.185, 20, 14), cr, hd, q * .155, -.01, .2, 0, q * .3); d.scale.set(1, 1.05, .62); d.castShadow = false; eye(hd, .088, q * .155, .01, .33, '#d9913a', q * .22); var br2 = part(SP.petal(.27, .09, .05, .2), cr, hd, q * .03, .06, .33, -.62, q * 1.25); br2.castShadow = false; var t = part(new T.ConeGeometry(.095, .28, 8), br, hd, q * .27, .32, .02, 0, 0, q * -.38); part(new T.ConeGeometry(.05, .2, 7), W.mat('#c9b196', i), hd, q * .265, .3, .06, 0, 0, q * -.38); void t;
      [['#6b584a', .62, 0], ['#86705e', .5, .03], ['#a08975', .36, .06]].forEach(function (w) { var m = part(SP.petal(w[1], .34, .02, .3, .8), W.mat(w[0], i, { side: T.DoubleSide }), b, q * (.4 + w[2] * .5), .76, .1, 1.35, PI); m.rotation.z = q * 1.2; }); [-.4, 0, .4].forEach(function (a) { part(new T.CapsuleGeometry(.03, .1, 3, 7), ft, b, q * .16 + Math.sin(a) * .07, .03, .22 + Math.cos(a) * .06, PI / 2, a); }); });
    part(new T.ConeGeometry(.055, .17, 8), bk, hd, 0, -.07, .37, 2.75); SP.bake(hd); SP.bake(b, [hd]); return { g: g, b: b, hd: hd };
  };
  SP.stardust = function (parent, i, s, low) {   /* 六瓣深藍紫、銀色星點、金色花心，長在岩縫裡 */
    var h = new T.Group(); h.scale.setScalar(s || 1); parent.add(h); var pt = W.mat('#ffffff', i, { map: grad('sd', '#2c2478', '#5c62d8', function (c) { for (var n = 0; n < 34; n++) { c.fillStyle = 'rgba(240,244,255,' + rnd(.6, 1) + ')'; c.beginPath(); c.arc(rnd(4, 60), rnd(4, 124), rnd(.8, 2.4), 0, 7); c.fill(); } }), side: T.DoubleSide, emissive: '#2a2272' }), lf = W.mat('#ffffff', i, { map: grad('sl', '#1f4a55', '#4f8f8c'), side: T.DoubleSide }), gold = W.mat('#ffdf8a', i, { emissive: '#d89a28', map: null }), k;
    part(new T.CylinderGeometry(.03, .045, .62, 6), W.mat('#4b7f6d', i), h, 0, .31, 0); [[.12, .3, .55], [.16, 2.3, .5], [.22, 4.3, .44]].slice(0, low ? 2 : 3).forEach(function (l) { part(SP.petal(l[2], .22, .05, .3, .8), lf, h, 0, l[0], 0, -.55, l[1]); }); var fl = new T.Group(); fl.position.y = .64; fl.rotation.x = .75; h.add(fl);
    for (k = 0; k < 6; k++) part(SP.petal(.37, .22, .05, .35, .8), pt, fl, 0, k % 2 * .012, 0, -.18, k * 1.047); for (k = 0; k < (low ? 4 : 9); k++) { var a = k * 2.4; part(new T.CylinderGeometry(.007, .01, .17, 4), gold, fl, Math.cos(a) * .05, .1, Math.sin(a) * .05, Math.sin(a) * .5, 0, -Math.cos(a) * .5).castShadow = false; } part(ball(.05, 9, 7), gold, fl, 0, .05, 0); SP.bake(fl); SP.bake(h, [fl]); h.fl = fl; return h;
  };

  /* world.js 裡舊的造型轉到這裡 */
  ['furball', 'moonfish', 'bird'].forEach(function (n) { W[n] = SP[n]; });
})();
