/* isle3d/isle4.js：第 4 島「棉花雲島」（手寫檔，不會被同步蓋掉）。12/31 樣品，只在測試站。
   樣子照 2D 的 assets/grow/i4_3.webp：粉橘色的雲朵地面、大雲丘、毛球花、燈籠；另加小小國的雲朵屋。
   玩法「吹飽雲羊」：五隻雲羊睡著了，各打一個音的呼嚕（1～5）。聽是哪個音，按住（或吹長音）把牠吹飽，牠就飄起來；
   音越高飄得越高，五隻排成階梯，男孩踩上去點亮星星。按錯不扣，再聽一次。
   難度：簡單會亮出要按的音；中間只看羊身上的數字；困難看不到，只能聽。
   進度：ocarina3d-i4（1＝點亮過）。要先走完前三島（S.done 到 3），橋才會亮。加新島可以照這個檔的寫法。 */
(function () {
  'use strict';
  var T = window.THREE, W = window.World; if (!T || !W || ISLE3D.max < 4) return;
  var N = 3, KEY = 'ocarina3d-i4', IS = { name: '棉花雲島', x: 2, z: -87, R: 10.5, star: [2.9, -3] };
  W.ISLES.push(IS);
  var done = ISLE3D.store.getItem(KEY) == 1, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  var $ = function (s) { return document.getElementById(s); }, out = null, clock = 0, sheep = [], puffs = [], tufts = null, built = false;
  var ease = function (u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }, rnd = function (a, b) { return a + Math.random() * (b - a); };
  var SPOT = [-.45, 3.6], ROW = function (k) { return { x: -2.7 + k * 1.12, z: -1.5 - k * .22 }; }, UP = function (k) { return .55 + k * .52; };   /* 第 k 隻羊睡的位置、飄起來的高度 */

  /* ---------- 材質：蓬鬆的雲 ---------- */
  function flat(m) { return W.hook(m, 'flat', function (x) { x.fragmentShader = x.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.;vec3 normal = normalize( vNormal );vec3 geometryNormal = normal;'); }); }
  function shade(m, low) { var c = new T.Color(low), s = 'vec3(' + [c.r, c.g, c.b].map(function (v) { return v.toFixed(3); }).join() + ')'; return W.hook(m, 'shade' + low, function (x) { x.fragmentShader = x.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ndiffuseColor.rgb*=mix(' + s + ',vec3(1.),smoothstep(-.55,.65,dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz))));'); }); }   /* 上面亮、底下帶顏色 */
  var tuftG = new T.PlaneGeometry(1, 1), Z = new T.Vector3(0, 0, 1);
  var gPuff = {};
  function cloud(parent, balls, col, low, n) {   /* 積雲：每顆大球表面再長出 n 顆小球，一團一團的。balls：{x,y,z,s} */
    var L = [], big = gPuff.b || (gPuff.b = W.blob(1, .03, .92, 14)), small = gPuff.s || (gPuff.s = W.blob(1, .02, .95, 9));
    balls.forEach(function (b) { for (var k = 0; k < n; k++) { var y = 1 - 1.5 * (k + .5) / n, r = Math.sqrt(1 - y * y), a = k * 2.4 + b.x * 7, s = b.s * rnd(.26, .5); L.push({ x: b.x + Math.cos(a) * r * b.s * .78, y: b.y + y * b.s * .74, z: b.z + Math.sin(a) * r * b.s * .78, s: s, ry: k }); } });
    var m = shade(W.mat(col, N, { map: null, envMapIntensity: .6 }), low); W.inst(big, m, balls, parent, null); var im = W.inst(small, m, L, parent, null); im.castShadow = false; return im;
  }

  /* ---------- 小雲羊：毛茸茸的一朵雲，灰藍色的臉、小蹄子 ---------- */
  var gWool, gCurl, gFace, gLeg, gEar, gNap;
  function lamb(parent, s) {
    if (!gWool) { gWool = new T.SphereGeometry(.44, 22, 15); var p = gWool.attributes.position; for (var k = 0; k < p.count; k++) { var x = p.getX(k) / .44, y = p.getY(k) / .44, z = p.getZ(k) / .44, f = 1 + .07 * (Math.sin(x * 7) * Math.sin(y * 7 + 1) + Math.sin(z * 8)); p.setXYZ(k, x * .44 * f * 1.02, y * .41 * f, z * .5 * f); } gWool.computeVertexNormals(); gCurl = new T.SphereGeometry(.17, 13, 9); gFace = W.blob(.2, .015, .98, 20); gLeg = new T.CapsuleGeometry(.055, .14, 4, 10); gEar = new T.SphereGeometry(.09, 12, 8); gEar.scale(1.5, .5, .8); gNap = new T.TorusGeometry(.04, .011, 6, 12, Math.PI); }
    var g = new T.Group(), body = new T.Group(), wool = W.mat('#fff4e6', N, { emissive: '#3a2c36', map: null }), skin = W.mat('#98a8c8', N, { roughness: .75 }), hoof = W.mat('#4d5a7c', N), dark = new T.MeshBasicMaterial({ color: '#27304a' }); g.scale.setScalar(s); parent.add(g); g.add(body); body.position.y = .5;
    W.mesh(gWool, wool, body); W.fur(gWool, '#fff4e6', N, body, .13, 8);
    var head = new T.Group(); head.position.set(0, .13, .47); body.add(head); W.mesh(gFace, skin, head); W.mesh(gCurl, wool, head, 0, .17, -.03); W.fur(gCurl, '#fff4e6', N, head, .08, 4, 0, .17, -.03);
    [-1, 1].forEach(function (q) { var e = W.mesh(gEar, skin, head, q * .25, .04, -.03); e.rotation.z = q * -.35; var ck = W.mesh(new T.SphereGeometry(.045, 10, 8), W.mat('#f29aa8', N), head, q * .12, -.055, .15); ck.scale.z = .4; ck.castShadow = false; });
    var ms = W.mesh(new T.SphereGeometry(.085, 14, 10), W.mat('#bccbe2', N), head, 0, -.075, .155); ms.scale.set(1.15, .8, .6); ms.castShadow = false; var no = W.mesh(new T.SphereGeometry(.024, 10, 8), dark, head, 0, -.045, .21); no.scale.set(1.3, .8, .6); no.castShadow = false;
    var open = new T.Group(), nap = new T.Group(); head.add(open, nap); W.eyes(open, .085, .035, .168, .034);
    [-1, 1].forEach(function (q) { var n = W.mesh(gNap, dark, nap, q * .085, .04, .18); n.rotation.z = Math.PI; n.castShadow = false; });
    [[.17, .19], [-.17, .19], [.17, -.2], [-.17, -.2]].forEach(function (p) { W.mesh(gLeg, skin, body, p[0], -.4, p[1]); W.mesh(new T.CylinderGeometry(.06, .068, .07, 10), hoof, body, p[0], -.5, p[1]); });
    SPECIES.bake(open); SPECIES.bake(head, [open, nap]); body.children.forEach(function (m) { if (m.material === wool) m.userData.keep = true; }); SPECIES.bake(body, [head]);
    return { g: g, body: body, head: head, open: open, nap: nap, wool: wool };
  }

  /* ---------- 雲朵孩子的小屋：灰泥牆、木框圓門、霜淇淋一樣的屋頂 ---------- */
  function house(g, x, z, s, ry, c1, c2) {
    var i = N, h = new T.Group(); h.position.set(x, W.bump(x, z) - .04, z); h.rotation.y = ry; h.scale.setScalar(s); g.add(h); out.obstacles.push({ x: IS.x + x, z: IS.z + z, r: 1.05 * s });
    var wood = W.mat('#94643f', i, { map: W.bark }), P = function (a) { return a.map(function (p) { return new T.Vector2(p[0], p[1]); }); };
    var plaster = W.tex(W.canvas(256, 256, function (c) { c.fillStyle = '#fbeed8'; c.fillRect(0, 0, 256, 256); W.strokes(c, 256, ['#f1dcbb', '#fff8ea', '#e6cba6'], 900, 16); for (var k = 0; k < 9; k++) { var X = rnd(0, 256), Y = rnd(30, 230); c.fillStyle = 'rgba(196,142,104,.5)'; for (var j = 0; j < 3; j++) { c.fillRect(X + j % 2 * 9, Y + j * 8, 17, 6); } } var q = c.createLinearGradient(0, 150, 0, 256); q.addColorStop(0, 'rgba(150,110,130,0)'); q.addColorStop(1, 'rgba(150,110,130,.45)'); c.fillStyle = q; c.fillRect(0, 0, 256, 256); }));
    W.mesh(new T.LatheGeometry(P([[.84, 0], [.9, .25], [.88, .7], [.8, 1.1], [.76, 1.25]]), 36), W.mat('#ffffff', i, { map: plaster }), h);
    var tile = W.tex(W.canvas(512, 256, function (c) { c.fillStyle = c2; c.fillRect(0, 0, 512, 256); for (var r = 9; r >= 0; r--) for (var k = 0; k < 17; k++) { var X = (k + (r % 2) * .5) * 32 - 16, Y = r * 28; c.fillStyle = c1; c.globalAlpha = rnd(.72, 1); c.beginPath(); c.moveTo(X, Y - 6); c.lineTo(X + 30, Y - 6); c.lineTo(X + 30, Y + 16); c.quadraticCurveTo(X + 15, Y + 36, X, Y + 16); c.fill(); c.globalAlpha = .35; c.strokeStyle = '#fff'; c.lineWidth = 2; c.beginPath(); c.moveTo(X + 3, Y + 15); c.quadraticCurveTo(X + 15, Y + 30, X + 27, Y + 15); c.stroke(); } c.globalAlpha = 1; }));
    var rf = new T.LatheGeometry(P([[1.24, 1.02], [1.2, 1.16], [.98, 1.42], [.74, 1.74], [.5, 2.12], [.27, 2.5], [.1, 2.78], [0, 2.86]]), 40), p = rf.attributes.position; for (var k = 0; k < p.count; k++) { var y = p.getY(k), b = Math.max(0, y - 1.5); p.setX(k, p.getX(k) + b * b * .22); } rf.computeVertexNormals(); W.mesh(rf, W.mat('#ffffff', i, { map: tile, side: T.DoubleSide }), h);
    var rim = []; for (k = 0; k < 15; k++) { var a = k / 15 * 6.283; rim.push({ x: Math.cos(a) * 1.13, y: 1.1, z: Math.sin(a) * 1.13, s: rnd(.17, .27) }); } rim.push({ x: .42, y: 2.88, z: 0, s: .2 }); cloud(h, rim, '#fff6ee', '#a58fd0', 6);
    var dt = W.tex(W.canvas(128, 192, function (c) { c.fillStyle = c1; c.fillRect(0, 0, 128, 192); for (var k = 0; k < 5; k++) { c.fillStyle = 'rgba(40,24,40,.38)'; c.fillRect(k * 32 - 2, 0, 3, 192); } W.strokes(c, 192, ['rgba(255,255,255,.35)', 'rgba(60,30,50,.2)'], 120, 30); c.fillStyle = '#ffe9a8'; c.beginPath(); c.arc(64, 62, 17, 0, 7); c.fill(); })), ds = new T.Shape(); ds.moveTo(-.25, 0); ds.lineTo(.25, 0); ds.lineTo(.25, .5); ds.absarc(0, .5, .25, 0, Math.PI, false); ds.lineTo(-.25, 0); var dg = new T.ShapeGeometry(ds, 14), uv = dg.attributes.uv; for (k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k) * 2 + .5, uv.getY(k) / .75); W.mesh(dg, W.mat('#ffffff', i, { map: dt, roughness: .6 }), h, 0, .03, .925).castShadow = false;
    var fr = []; for (k = 0; k <= 16; k++) { var q = k / 16; fr.push(q < .3 ? new T.Vector3(-.28, .03 + q / .3 * .5, .91) : q > .7 ? new T.Vector3(.28, .53 - (q - .7) / .3 * .5, .91) : new T.Vector3(-Math.cos((q - .3) / .4 * Math.PI) * .28, .53 + Math.sin((q - .3) / .4 * Math.PI) * .28, .91)); } W.mesh(new T.TubeGeometry(new T.CatmullRomCurve3(fr), 40, .045, 8), wood, h); W.mesh(new T.SphereGeometry(.03, 10, 8), W.mat('#f2c65a', i, { roughness: .3 }), h, .16, .36, .95);
    [-.92, .92].forEach(function (a) { var w = new T.Group(); w.rotation.y = a; w.position.y = .72; h.add(w); var gl = W.mesh(new T.CircleGeometry(.17, 22), W.mat('#ffdf9a', i, { emissive: '#ff9f3a', emissiveIntensity: 1.7, map: null }), w, 0, 0, .9); gl.castShadow = false; W.mesh(new T.TorusGeometry(.18, .035, 8, 24), wood, w, 0, 0, .9); W.mesh(new T.BoxGeometry(.34, .025, .03), wood, w, 0, 0, .91); W.mesh(new T.BoxGeometry(.025, .34, .03), wood, w, 0, 0, .91); W.mesh(new T.BoxGeometry(.42, .1, .13), wood, w, 0, -.25, .95); var f = W.glow('#ffb45a', 1.1, .38); f.position.set(0, 0, 1.05); w.add(f); W.inst(W.blob(.06, .2, 1, 8), W.mat('#ff9fbe', i), [-.14, -.05, .05, .14].map(function (x, k) { return { x: x, y: -.16 + k % 2 * .03, z: .97, s: 1 }; }), w, null); });
    W.mesh(new T.CylinderGeometry(.1, .13, .6, 10), W.mat('#c9b4ae', i), h, -.55, 2.02, -.2); smoke.push({ g: h, x: -.55, y: 2.4, z: -.2 });
    [[0, 1.2, .24], [.1, 1.6, .28]].forEach(function (p) { W.mesh(W.blob(p[2], .1, .22, 12), W.mat('#d8cbd6', i), h, p[0], .06, p[1]); }); return h;
  }
  var smoke = [], wisps = [], rainbow = null, baby = null, kid = null;

  /* ---------- 島 ---------- */
  function scenery() {
    var g = out.isles[N].g, i = N, k, at = W.at, kit = function (n, L, c, grey) { W.kit(g, i, n, L, c, grey); }, wall = function (x, z, r) { var w = { x: IS.x + x, z: IS.z + z, r: r }; out.obstacles.push(w); return w; };
    var LANE = [[-1.6, 11], [-.6, 7], [-.6, 4], [-.2, 1], [1.9, -1.4]], near = function (x, z, a, b, r) { return (x - a) * (x - a) + (z - b) * (z - b) < r * r; };
    var lx = function (z) { return z > 7 ? -.6 - (z - 7) * .25 : z > 1 ? -.55 + (4 - z) * .1 * (z < 4) : -.2 + (1 - z) * .85; }, lane = function (x, z, w) { return z > -2.6 && Math.abs(x - lx(z)) < (w || 1); };
    W.ground(i, g, function (c, S, u) {
      c.fillStyle = '#a9cf9c'; c.fillRect(0, 0, S, S); W.strokes(c, S, ['#8dbd8c', '#c6e2ab', '#9ac99f', '#7fb18a'], 8500);
      for (var k = 0; k < 46; k++) { var x = rnd(0, S), y = rnd(0, S), r = rnd(40, 110), q = c.createRadialGradient(x, y, 1, x, y, r); q.addColorStop(0, 'rgba(255,190,214,.5)'); q.addColorStop(1, 'rgba(255,190,214,0)'); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); }
      W.strokes(c, S, ['#ffd3e0', '#d5ebba'], 1400, 16); W.path(c, LANE.map(function (p) { return [u(p[0]), u(p[1])]; }), 78); W.path(c, [[u(-.2), u(1)], [u(-.5), u(-3)], [u(-.8), u(-7)], [u(-1.1), u(-11)]], 60); W.strokes(c, S, ['#c3dfa8'], 500, 14);
      for (k = 0; k < 190; k++) { c.fillStyle = ['#ff9fb8', '#fff', '#ffd98a', '#c7b0f0'][k % 4]; c.globalAlpha = .6; c.beginPath(); c.arc(rnd(0, S), rnd(0, S), rnd(2, 5), 0, 7); c.fill(); } c.globalAlpha = 1;
    });
    /* 雲朵邊：托著島的一圈雲，底下看得到岩石 */
    var rim = []; for (k = 0; k < 40; k++) { var a = k / 40 * 6.2832, e = W.edge(i, a), gap = Math.abs(Math.atan2(Math.sin(a - 1.7), Math.cos(a - 1.7))) < .24 || Math.abs(a - 4.58) < .2; if (!gap) rim.push({ x: Math.cos(a) * (e + .25), y: -.75 - (k % 3) * .2, z: Math.sin(a) * (e + .25), s: rnd(.75, 1.15), ry: k }); if (k % 2) rim.push({ x: Math.cos(a) * (e + .1), y: -1.75 - (k % 4) * .2, z: Math.sin(a) * (e + .1), s: rnd(.8, 1.25), ry: k * 2 }); }
    cloud(g, rim, '#fff3ec', '#a894d6', 9);
    /* 後面的大雲丘：一球一球堆起來 */
    var hill = []; [[-1.2, .7, -8.1, 1.7], [.6, 1.1, -8.5, 1.7], [-.4, 2.5, -8.5, 1.45], [1, 3.2, -8.8, 1], [-1.7, 2.1, -8.4, 1.1], [2.3, .7, -8.3, 1.35], [1.9, 2.1, -8.6, 1.05], [-3.1, .5, -7.7, 1.25], [-3, 1.6, -8, .85], [3.7, .4, -7.5, 1], [-4.5, .2, -6.9, .85], [-.3, .3, -6.9, .95], [1.3, .2, -7, .8], [-1.8, .2, -6.8, .75], [-8.5, .2, -1.3, .95], [-8.2, .1, -2.4, .7], [-8.8, .8, -1.9, .65], [8.6, .2, -1.8, .95], [8.3, .1, -.7, .65], [8.9, .8, -1.5, .6], [7.7, .1, 5.4, .8], [8.2, .1, 4.5, .6], [-7.7, .1, 5.7, .8], [-8.3, .1, 4.8, .6]].forEach(function (p, k) { if (Math.abs(p[0]) < 5) p[0] += p[0] > 0 ? 1.7 : -2.5;   /* 中間讓出一條路，通到第 5 島 */
       hill.push({ x: p[0], y: p[1], z: p[2], s: p[3], ry: k * 1.7 }); if (p[1] < 1) wall(p[0], p[2], p[3] * .85); });
    cloud(g, hill, '#fff1ea', '#b39adf', 16);
    /* 樹：和前三島同一套模型，換成棉花糖的顏色 */
    [['CommonTree_1', -6.2, 1.5, .62, '#ffb1cf'], ['CommonTree_2', -5.6, -4.1, .7, '#cdb6ff'], ['CommonTree_1', 6.6, .9, .62, '#d3bcff'], ['CommonTree_5', 5.9, -4.6, .62, '#ffc2b4'], ['CommonTree_5', 6.4, 6.9, .46, '#ffb1cf'], ['CommonTree_2', -4.9, 7.3, .46, '#bfe8d2']].forEach(function (t) { kit(t[0], [at(t[1], t[2], t[3], undefined, -.12)], t[4], true); wall(t[1], t[2], .5); });
    house(g, -6.5, 4, .98, .95, '#e2798f', '#a84f6e'); house(g, 6.4, 3.8, 1.02, -.95, '#6f9ddb', '#48689f'); kid = house(g, -5.5, -1.4, .86, .75, '#a486da', '#6d549f');
    /* 燈桿和一串小燈 */
    game.hiders.push.apply(game.hiders, [[-4.5, 6.1], [3.5, 5.3]].map(function (p) { var o = new T.Group(); o.position.set(p[0], 0, p[1]); g.add(o); W.trunk(o, i, 3.5, .09, .07); wall(p[0], p[1], .14); return { o: o, r: .55 }; }));
    W.lanterns(g, i, [[-6.4, 2.75, 4], [-4.4, 3.35, 6.1]], .4, 6); W.lanterns(g, i, [[3.6, 3.35, 5.3], [6.3, 2.85, 3.8]], .4, 6);
    W.shafts(g, [[-3.8, 4, -3.6, 1.6, .16], [3.4, 4.5, -4.8, 1.9, .16], [6.6, 4.4, -5.6, 1.6, .12]]);
    /* 草、花、石頭 */
    var pen = function (x, z) { return z < -.4 && z > -3.6 && x > -3.6 && x < 4.2; }, home = function (x, z) { return near(x, z, -6.5, 4, 1.35) || near(x, z, 6.4, 3.8, 1.4) || near(x, z, -5.5, -1.4, 1.2); }, base = function (x, z) { return lane(x, z, .95) || home(x, z) || near(x, z, IS.star[0], IS.star[1], 1.05) || z < -3.4 && Math.abs(x + .8) < .85; }, busy = function (x, z) { return base(x, z) || pen(x, z) || lane(x, z, 1.3) || near(x, z, -4.3, 3.7, 1) || near(x, z, 1.9, 1.5, 1); };
    W.turf(g, i, 5200, base, ['#5fae78', '#cdea94']); W.turf(g, i, 1100, busy, ['#f08fb4', '#ffd0df']);
    kit('Grass_Common_Short', W.scatter(i, 190, busy).map(function (p) { return at(p.x, p.z, rnd(.28, .42)); }), '#b9e0bf'); kit('Grass_Wispy_Tall', W.scatter(i, 26, function (x, z) { return busy(x, z) || Math.hypot(x, z) < 5.5; }).map(function (p) { return at(p.x, p.z, rnd(.32, .46)); }), '#d5c8f2');
    var F = W.scatter(i, 63, busy); [['Flower_3_Group', '#ffffff', .4], ['Flower_4_Group', '#d9c4ff', .38], ['Clover_1', '#ffffff', .5]].forEach(function (n, q) { kit(n[0], F.filter(function (_, k) { return k % 3 === q; }).map(function (p) { return at(p.x, p.z, n[2] * rnd(.85, 1.15)); }), n[1]); });
    kit('Bush_Common_Flowers', [at(-7.9, .2, .75), at(7.6, -3.6, .8), at(5.7, 5.9, .6)], '#cfe8c4'); kit('Bush_Common', [at(-3.6, -5.7, .62), at(3.7, -5.7, .6), at(8, 1.9, .7), at(-5.6, 5.9, .5)], '#ffb8d4', true); kit('Mushroom_Common', [at(-7.3, 2.1, 1), at(4.7, 1.9, 1), at(-6.9, -2.9, 1.1), at(3.1, 6.6, .9)], '#ffe0ea');
    kit('Rock_Medium_1', [at(-3.4, 1.4, .2, 1, -.05), at(7.4, -5, .32, 2, -.06), at(4.2, 3.9, .17, 0, -.04)]); kit('Rock_Medium_3', [at(-7.3, -3.9, .3, 1, -.06), at(2.6, 7.9, .2, 2, -.04), at(-2.6, 8.2, .22, 0, -.05)]); kit('Pebble_Round_1', W.scatter(i, 16, function (x, z) { return !lane(x, z, .8); }).map(function (p) { return at(p.x, p.z, rnd(.3, .55)); }));
    /* 雲絮花：散在草地上的小棵（照圖鑑） */
    SPECIES.plant(g, function (o) { SPECIES.cottonFlower(o, i, 1, true); }, W.scatter(i, 34, busy).map(function (p) { return at(p.x, p.z, rnd(.42, .68)); }));
    /* 可以觀察的一大叢雲絮花 */
    tufts = new T.Group(); tufts.position.set(-4.3, W.bump(-4.3, 3.7), 3.7); g.add(tufts); [[0, 0, 1.25], [.62, .3, .9], [-.58, .28, .95], [.12, .66, .72], [-.28, -.45, .8]].forEach(function (p) { var h = SPECIES.cottonFlower(tufts, i, p[2]); h.position.set(p[0], 0, p[1]); h.rotation.y = p[0] * 3; }); SPECIES.bake(tufts); wall(-4.3, 3.8, .7); out.labels.push({ i: i, x: -4.3, z: 3.7, h: 1.7, r: 2.2, n: '雲絮花', f: 7, id: 'cotton' });
    /* 飄過的小雲 */
    for (k = 0; k < 5; k++) { var o = new T.Group(); cloud(o, [[0, 0, 0, .5], [.5, -.06, 0, .36], [-.5, -.05, .05, .38], [.18, .2, 0, .34]].map(function (p) { return { x: p[0], y: p[1], z: p[2], s: p[3] }; }), '#fff4f0', '#bda8e4', 8); o.position.set(rnd(-10, 10), rnd(3.6, 5.8), rnd(-9, 2)); o.scale.setScalar(rnd(.7, 1.3)); g.add(o); puffs.push({ o: o, v: rnd(.12, .3), y: o.position.y }); }
    /* 煙囪的小煙圈 */
    smoke.forEach(function (s) { for (var j = 0; j < 3; j++) { var m = W.glow('#ffffff', .5, .4); m.material.blending = T.NormalBlending; s.g.add(m); wisps.push({ m: m, s: s, t: j / 3 }); } });
    /* 五隻睡著的羊，和一隻醒著的羊（咬著一朵小花，會跟孩子玩、也會帶路） */
    for (k = 0; k < 5; k++) { var s = lamb(g, 1), p = ROW(k); s.g.position.set(p.x, W.bump(p.x, p.z), p.z); s.g.rotation.y = .12 * (2 - k); s.k = k; s.x = p.x; s.z = p.z; s.y0 = W.bump(p.x, p.z); s.up = done ? 1 : 0; s.fat = done ? 1 : 0; s.shake = 0; s.pulse = 0; s.tag = tagSprite(); s.tag.position.y = 1.62; s.g.add(s.tag); s.w = { x: IS.x + p.x, z: IS.z + p.z, r: done ? -9 : .6 }; out.obstacles.push(s.w); sheep.push(s); }
    var pet = lamb(g, .92), fl = new T.Group(); fl.position.set(.12, -.13, .2); fl.rotation.set(1.1, 0, -.5); pet.head.add(fl); for (k = 0; k < 6; k++) { var pt = W.mesh(SPECIES.petal(.12, .085, .02, .2, .9), W.mat('#ff9fbe', i, { side: T.DoubleSide, emissive: '#4a1c30' }), fl); pt.rotation.y = k * 1.047; } W.mesh(new T.SphereGeometry(.03, 9, 7), W.mat('#ffd86a', i), fl, 0, .015, 0); W.mesh(new T.CylinderGeometry(.008, .008, .2, 5), W.mat('#6fa05c', i), fl, 0, -.09, 0); SPECIES.bake(fl); pet.g.position.set(1.9, 0, 1.5); pet.nap.visible = false; out.isles[N].pet = pet.g;
    var lab = { i: i, x: 1.9, z: 1.5, h: 1.7, r: 2.6, n: '小雲羊', f: 8, pet: pet.g, id: 'sheep', act: '叫醒雲羊', spot: { run: open } }; out.labels.push(lab);
    baby = lamb(g, .42); baby.nap.visible = false; baby.g.position.set(-3.35, -.8, 4.75); baby.g.visible = false; baby.t = 0;   /* 藏在雲絮花後面的小小羊 */
    rainbow = new T.Group(); rainbow.position.set(6.3, .1, -2.3); rainbow.rotation.y = -.7; g.add(rainbow); ['#f07a76', '#f8a95c', '#fbdc6c', '#8fd08a', '#77b9ec', '#b492e2'].forEach(function (c, k) { var m = new T.Mesh(new T.TorusGeometry(1.5 - k * .1, .05, 8, 40, Math.PI), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false })); rainbow.add(m); }); rainbow.visible = false; rainbow.t = 0;
    ISLE3D.pal.add({ i: i, label: lab, g: pet.g, size: .92, home: [1.9, 1.5], wall: wall(1.9, 1.5, .5), mid: .5, pose: function (a) { var z = a === 'doze'; pet.nap.visible = z; pet.open.visible = !z; },
      treats: [{ at: [-2.9, 3.4], see: [-3.4, 4.6, .25], say: '還有一隻小小羊', run: function () { baby.t = 6.5; [5, 6, 8].forEach(function (n, k) { game.bell(n, .5 + k * .14, .1); }); } },
        { at: [4.6, .3], see: [6.1, -2.2, -.75], say: '雲下了一道小彩虹', run: function () { rainbow.t = 6.5; [1, 2, 3, 5, 6, 8].forEach(function (n, k) { game.bell(n, k * .12, .1); }); game.burst(new T.Vector3(IS.x + 6.3, 1.5, IS.z - 2.3), 50); } },
        { at: [-4.9, 1.1], see: [-4.75, -.7, .75], say: '有人在家，敲敲門', run: function () { kid.t = 6.5; [5, 5, 3].forEach(function (n, k) { game.tone(n, k * .22, .12, .14); }); } }] });
    /* 找星星：五朵會唱歌的雲，星星躲在其中一朵。線索：會唱歌的雲 → 旁邊有紫花（兩朵）→ 音比較高的那朵 */
    var more = [[-2.3, 3.1], [-3.7, .3]].map(function (p) { var o = lamb(g, .78); o.nap.visible = false; o.g.position.set(p[0], 0, p[1]); var l = { i: i, x: p[0], z: p[1], h: 1.5, r: 2.4, n: '小雲羊', f: 8, pet: o.g, id: 'sheep' }; out.labels.push(l); return ISLE3D.pal.add({ i: i, label: l, g: o.g, size: .78, home: p, wall: wall(p[0], p[1], .42), mid: .45, pose: function (a) { var z = a === 'doze'; o.nap.visible = z; o.open.visible = !z; } }); });
    var pur = []; var nests = [[2.9, -3, 8, 1], [4.6, -.6, 3, 1], [-3.9, -3.3, 6], [5.2, 1.9, 5], [3.9, 7.4, 1]].map(function (p, k) { var o = new T.Group(); o.position.set(p[0], W.bump(p[0], p[1]) + .28, p[1]); g.add(o); cloud(o, [[0, .35, 0, .62], [.55, .22, .1, .42], [-.55, .24, .05, .44], [.1, .72, -.05, .44], [.1, .18, .42, .36]].map(function (b) { return { x: b[0], y: b[1], z: b[2], s: b[3], ry: k }; }), '#ffdf7e', '#f2a05e', 11); if (p[3]) for (var j = 0; j < 9; j++) { var a = Math.PI * (.9 + j * .15); pur.push(at(p[0] + Math.cos(a) * 1.45, p[1] + Math.sin(a) * 1.1 + .25, rnd(.5, .62))); } return { x: p[0], z: p[1], r: .95, size: 1.25, v: p[2], o: o }; }); kit('Flower_3_Group', pur, '#6f4dff');
    ISLE3D.seek.add({ i: i, spots: nests, pets: [more[0], ISLE3D.pal.list.find(function (p) { return p.label === lab; }), more[1]], say: ['星星躲在會唱歌的雲裡', '那朵雲旁邊，開著紫花', '紫花雲裡，唱得高的那朵'], pair: [1, 0], name: '會唱歌的雲', act: '看看雲裡', miss: '這朵沒有，再問問雲羊' });
    kid.t = 0; [0, 1, 2].forEach(function (k) { var q = new T.Group(); q.position.set((k - 1) * .5, .3, 1.35); q.scale.setScalar(.001); W.mesh(W.blob(.2, .06, .95, 14), W.mat(['#fff4ea', '#ffe3ee', '#e6f0ff'][k], N), q, 0, .2, 0); W.fur(new T.SphereGeometry(.19, 18, 12), ['#fff4ea', '#ffe3ee', '#e6f0ff'][k], N, q, .07, 4, 0, .2, 0); W.eyes(q, .07, .24, .225, .028); kid.add(q); (kid.kids = kid.kids || []).push(q); });   /* 住在屋裡的雲朵孩子 */
    ISLE3D.pal.targets.push.apply(ISLE3D.pal.targets, sheep.map(function (s) { return { g: s.g, mid: .5, tap: function () { game.wake(); s.pulse = 1; if (s.up) s.shake = .6; game.tone(s.k + 1 + HIGH, 0, .6, .16); } }; }));   /* 點睡著的羊：聽到牠自己的音 */
  }
  var tagT = {};
  function tagSprite() { var s = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false, fog: false })); s.scale.setScalar(.85); s.visible = false; return s; }
  function tagTex(n) {
    if (!tagT[n]) tagT[n] = W.tex(W.canvas(128, 128, function (g) { g.fillStyle = '#F4ECD8'; g.strokeStyle = '#B8925A'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#3B2F24'; if (n) ISLE3D.paint(g, n, 64, 64, 64); else { g.font = '600 78px Huninn,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 64, 68); } }));
    return tagT[n];
  }
  var build = W.build; W.build = function () { out = build.apply(this, arguments); ISLE3D.stages[N] = { make: function () { if (!built) { built = true; scenery(); } }, n: 4, z: IS.z, get done() { return done; }, title: '吹飽雲羊', P: { open: open }, pic: 'spot-sheep.jpg', spot: SPOT, candy: 'isle4-sheep', lane: [[-.3, 1], [-.5, -3], [-.8, -7]] }; return out; };

  /* ---------- 面板 ---------- */
  var css = document.createElement('style');
  css.textContent = '#shp{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);width:min(440px,calc(100% - 24px));padding:10px 14px 14px;text-align:center;z-index:2}#shp .top{display:flex;align-items:center;justify-content:space-between}#shpS{margin-right:auto}#shp .top>button{width:44px;height:44px;margin:-4px -6px -4px 0;padding:10px;border:0;background:none;color:var(--ink)}#shp .top svg{width:24px;height:24px}#shpS{display:flex;gap:4px}#shpS svg{width:24px;height:24px;stroke:var(--soft)}#shpS svg.on{fill:var(--gold);stroke:var(--ink)}'
    + '#shpQ{font-size:20px;line-height:1.5;margin:2px 0 8px}#shpB{display:flex;gap:6px;height:20px;margin-bottom:10px}#shpB i{flex:1;border:1.5px solid var(--ink);border-radius:3px;overflow:hidden}#shpB b{display:block;height:100%;width:0;background:var(--gold)}'
    + '#shpK{display:flex;gap:6px}#shpK .btn{flex:1;min-width:0;padding:0;height:64px;flex-direction:column;gap:3px;line-height:1.1;letter-spacing:0;font-size:23px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}#shpK .hint{border-color:var(--gold);border-width:4px}#shpK .down{background:var(--gold)}#shpP{flex:1.25!important}#shpP svg{width:26px;height:26px}'
    + '.guiding #shp{visibility:hidden}@media(max-height:480px){#shp{left:auto;right:12px;bottom:12px;transform:none;width:min(400px,46%)}#shpK .btn{height:50px}#shpQ{font-size:17px;margin:0 0 4px}}';
  document.head.appendChild(css);
  var box = document.createElement('section'); box.id = 'shp'; box.className = 'plate'; box.hidden = true; box.setAttribute('aria-label', '吹飽雲羊');
  box.innerHTML = '<div class="top"><span id="shpS" role="img"></span><button type="button" id="shpH" aria-label="怎麼玩"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 113.700 2.200c-.8.4-1.200.9-1.200 1.800M12 16.800v.1"/></svg></button><button type="button" id="shpX" aria-label="關閉"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div><div id="shpQ" aria-live="polite"></div><div id="shpB" aria-hidden="true"></div><div id="shpK"></div>';
  document.body.appendChild(box);
  var how = document.createElement('div'); how.id = 'help6'; how.className = 'cover'; how.hidden = true; how.setAttribute('role', 'dialog'); how.setAttribute('aria-label', '怎麼吹飽雲羊');
  how.innerHTML = '<div class="plate"><div class="pic"><img src="g-sheep.webp" alt="" width="780" height="450"></div><p>聽牠打呼，吹一樣的長音</p><p>音越高，雲羊飄得越高</p><button type="button" id="ok6" class="btn main">知道了</button></div>'; document.body.appendChild(how);
  function guide() { P.letGo(true); game.hush(); how.hidden = false; $('ok6').focus({ preventScroll: true }); }
  $('shpK').innerHTML = '<button type="button" id="shpP" class="btn" aria-label="再聽一次"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11"/></svg></button>' + '';
  function setKeys() { P.fit = [1, 2, 3, 4, 5].map(function (n) { return n + HIGH; }); P.max = 5 + HIGH; box.querySelectorAll('[data-v]').forEach(function (b) { b.remove(); }); $('shpK').insertAdjacentHTML('beforeend', P.fit.map(function (n) { return '<button type="button" class="btn" data-v="' + n + '">' + ISLE3D.key(n) + '</button>'; }).join('')); }

  /* ---------- 玩法 ---------- */
  var HIGH = 0;   /* 這一局往上移幾個音（1～5、3～7、5～高2、7～高4） */
  var P = ISLE3D.sheep = { on: false, hold: false, note: 0, t: 0, panel: box }, left = [], stop = null, wait = 0, scene = '', st = 0, said = 0, BEAT = .62, first = true;
  /* 音是哪個要用聽的：只有第一次的第一隻、錯兩次、或簡單用吹的（照譜吹）才寫出來 */
  var miss = 0, lag = 0; P.lv = 0; function shown() { return miss > 1 || P.lv === 0 && (ISLE3D.mic() || first && left.length === 4); }
  function beats() { return [2, 3, 3][P.lv]; }
  function need() { return beats() * BEAT; }
  function say(t) { $('shpQ').textContent = t; }
  function ui() {
    var n = 5 - left.length; $('shpS').innerHTML = [0, 1, 2, 3, 4].map(function (k) { return '<svg viewBox="0 0 24 24"' + (k < n ? ' class="on"' : '') + '><path d="M7 18a4 4 0 01-.6-7.95A5.500 5.500 0 0117 8.500 4.800 4.800 0 0117 18z"/></svg>'; }).join(''); $('shpS').setAttribute('aria-label', '吹飽 ' + n + ' 隻，共 5 隻');
    $('shpB').innerHTML = Array(beats() + 1).join('<i><b></b></i>'); bar();
    box.querySelectorAll('[data-v]').forEach(function (b) { b.classList.toggle('hint', shown() && +b.dataset.v === P.note && scene === 'play'); });
    sheep.forEach(function (s) { var now = scene === 'play' && s.k === P.note - 1 - HIGH; s.tag.visible = now && s.fat < 1; if (now) { s.tag.material.map = tagTex(shown() ? P.note : 0); s.tag.material.needsUpdate = true; } });
  }
  function bar() { [].forEach.call($('shpB').children, function (e, k) { e.firstChild.style.width = Math.max(0, Math.min(1, P.t / BEAT - k)) * 100 + '%'; }); }
  function cue() {   /* 打呼：輕輕的兩聲 */
    if (!P.on || P.hold || !how.hidden || scene !== 'play') return; game.hush(); var s = sheep[P.note - 1 - HIGH]; s.pulse = 1; game.tone(P.note, .05, .7, .17); game.tone(P.note, .95, .7, .17); setTimeout(function () { if (P.on && !P.hold) s.pulse = 1; }, 900);
  }
  var M = null;   /* 限時：聽完開始倒數，時間到牠又睡著，換別隻先來；按住時不倒數 */
  function late() { var s = sheep[P.note - 1 - HIGH]; s.shake = 1; s.fat = 0; left.unshift(P.note); say('牠又睡著了，換一隻'); scene = 'late'; st = 0; ui(); }
  P.replay = cue; P.max = 5; P.busy = function () { return scene === 'climb' || !how.hidden; };
  function next() {
    if (!left.length) return finale(); P.note = left.pop(); miss = 0; lag = 0; M = M || ISLE3D.timer(box, $('shpK')); M.stop(); P.t = 0; wait = 0; scene = 'play'; var blow = ISLE3D.mic();
    say(!shown() ? '聽呼嚕聲，是哪個音？' : blow ? '吹長音，把牠吹飽' : '按住同一個音，把牠吹飽'); ui(); cue();
  }
  function open() {
    if (P.on) return; if (!built) { built = true; scenery(); } var S = game.S; ISLE3D.now = P; game.wake(); game.hush(); P.on = true; P.hold = false; scene = 'play'; first = !done; st = 0;
    P.lv = ISLE3D.level(4); HIGH = ISLE3D.span(4); setKeys(); left = P.fit.map(function (n) { return [Math.random(), n]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (a) { return a[1]; });
    sheep.forEach(function (s) { s.up = s.fat = 0; s.w.r = .6; }); S.talk = { story: 1, l: {}, at: new T.Vector3(IS.x, 1.2, IS.z - 2.4) }; S.spot = null; game.quietUi(true); game.pos.set(IS.x + SPOT[0], 0, IS.z + SPOT[1]); box.hidden = false; next(); if (ISLE3D.store.getItem('ocarina3d-sheep') != 1) guide();
  }
  function close() {
    if (!P.on) return; P.letGo(true); P.on = false; scene = ''; box.hidden = how.hidden = true; game.hush(); game.caption('');
    sheep.forEach(function (s) { s.tag.visible = false; if (done) { s.up = s.fat = 1; s.w.r = -9; } }); game.S.talk = null; game.quietUi(false);
  }
  P.press = function (v) {   /* 按住或吹著音 v */
    if (!P.on || P.hold || wait > 0 || !how.hidden || scene !== 'play') return; game.wake(); var s = sheep[P.note - 1 - HIGH], b = box.querySelector('[data-v="' + v + '"]');
    if (v !== P.note) { if (!ISLE3D.mic()) game.tone(v, 0, .35, .2); s.shake = 1; miss++; say(miss > 1 ? '看牠頭上的音' : v > P.note ? '太高了，再聽一次' : '太低了，再聽一次'); ui(); wait = 1.3; return; }
    P.hold = true; if (b) b.classList.add('down'); stop = ISLE3D.mic() ? null : game.voice(v); say('穩住，牠越來越飽了');
  };
  P.letGo = function (quiet) {
    if (stop) { stop(); stop = null; } box.querySelectorAll('.down').forEach(function (b) { b.classList.remove('down'); }); if (!P.hold) return; P.hold = false; if (!quiet && scene === 'play') say('差一點，再接著吹');
  };
  function full() {
    var s = sheep[P.note - 1 - HIGH]; P.letGo(true); M.stop(); s.fat = 1; s.w.r = -9; scene = 'rise'; st = 0; ui(); say(['飄起來了', '好飽的一朵雲', '牠醒了，謝謝你'][P.note % 3]); [P.note, 8].forEach(function (n, j) { game.bell(n, .1 + j * .14, .1); }); game.burst(new T.Vector3(IS.x + s.x, 1.2, IS.z + s.z), 26);
  }
  /* 五隻都飽了：踩著雲羊往上，一階一個音，最後點亮星星 */
  function finale() { scene = 'climb'; st = -.7; said = -1; box.hidden = true; game.caption('雲羊排成階梯了'); }
  function lightUp() {
    var was = done; done = true; ISLE3D.spanUp(4); ISLE3D.levelUp(4); ISLE3D.store.setItem(KEY, 1); game.burst(starAt(), 70); [1, 3, 5, 8].forEach(function (n, k) { game.tone(n, k * .15, .5, .16); game.bell(n, k * .15, .08); }); game.caption(was ? '星星又唱了一次' : '棉花雲島亮了'); ISLE3D.candy('isle4-sheep'); game.jump(); if (!was) setTimeout(function () { game.tip('星星橋亮了', 4000); }, 3200);
  }
  function starAt() { return new T.Vector3(IS.x + IS.star[0], 2.5, IS.z + IS.star[1]); }

  $('ok6').onclick = function () { game.wake(); how.hidden = true; ISLE3D.store.setItem('ocarina3d-sheep', 1); wait = .4; }; $('shpH').onclick = guide;
  $('shpX').onclick = close; $('shpP').onclick = function () { game.wake(); if (wait <= 0) cue(); };
  $('shpK').addEventListener('pointerdown', function (e) { var b = e.target.closest('[data-v]'); if (!b) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { } P.press(+b.dataset.v); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) { $('shpK').addEventListener(k, function () { if (P.hold && !ISLE3D.mic()) P.letGo(); }); }); $('shpK').addEventListener('contextmenu', function (e) { e.preventDefault(); });
  $('shpK').addEventListener('keydown', function (e) { var b = e.target.closest('[data-v]'); if (b && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) P.press(+b.dataset.v); } }); $('shpK').addEventListener('keyup', function () { if (P.hold && !ISLE3D.mic()) P.letGo(); });
  addEventListener('blur', function () { P.letGo(); });
  addEventListener('keydown', function (e) { if (!P.on) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); if (how.hidden) close(); else $('ok6').click(); } else if (P.fit.indexOf(ISLE3D.typed(e)) >= 0 && !e.repeat) P.press(ISLE3D.typed(e)); }, true);
  addEventListener('keyup', function (e) { if (P.on && ISLE3D.typed(e) && !ISLE3D.mic()) P.letGo(); });
  $('again').addEventListener('click', function () { done = false; ISLE3D.store.setItem(KEY, 0); sheep.forEach(function (s) { s.up = s.fat = 0; s.w.r = .6; }); });

  /* ---------- 每格 ---------- */
  function step(dt) {
    if (!how.hidden) return;
    if (wait > 0 && (wait -= dt) <= 0 && scene === 'play') cue(); if (scene === 'play' && !P.hold && wait <= 0) { lag += dt; if (lag > 1.7) { if (!M.f) M.start([7, 5.5, 4.2][P.lv], late); M.tick(dt); } } else if (scene === 'late' && (st += dt) > 1.3) next();
    if (scene === 'play') { if (P.hold) { P.t += dt; if (P.t >= need()) { P.t = need(); full(); } } else P.t = Math.max(0, P.t - dt * .25); bar(); sheep[P.note - 1 - HIGH].fat = Math.max(scene === 'play' ? P.t / need() * .95 : 1, 0); }
    else if (scene === 'rise') { st += dt; sheep[P.note - 1 - HIGH].up = Math.min(1, st / 1.1); if (st > 1.7) { sheep[P.note - 1 - HIGH].up = 1; next(); } }
    else if (scene === 'climb') {
      st += dt; var H = .52, k = Math.floor(st / H), u = st / H - k, b = game.boy, p; if (st < 0) return; if (st > 7 * H + 2.6) { close(); return; }
      var at = function (j) { if (j < 0) return [SPOT[0], W.bump(SPOT[0], SPOT[1]), SPOT[1]]; if (j < 5) { var s = sheep[j]; return [s.x, s.y0 + UP(j) + 1, s.z]; } return j === 5 ? [IS.star[0] - .95, 3.1, IS.star[1] + .75] : [IS.star[0] - 1.1, 0, IS.star[1] + 2.1]; };
      if (k !== said && k < 7) { said = k; if (k < 5) { game.bell(k + 1 + HIGH, H * .8, .12); game.tone(k + 1 + HIGH, H * .8, .3, .12); } if (k === 6) lightUp(); if (k > 0 && k < 6) sheep[k - 1].pulse = 1; }
      var A = at(Math.min(k, 7) - 1), B = at(Math.min(k, 6)); if (k > 6) { A = B; u = 1; } var e = ease(u); p = [A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e + Math.sin(u * Math.PI) * (k > 6 ? 0 : .55), A[2] + (B[2] - A[2]) * e];
      b.position.set(IS.x + p[0], p[1], IS.z + p[2]); b.rotation.y = k > 6 ? .3 : Math.atan2(B[0] - A[0] || .01, B[2] - A[2]); game.pos.x = b.position.x; game.pos.z = b.position.z; P.cam = p;
    }
  }
  var lit0 = ISLE3D.lit, tick0 = ISLE3D.growTick, more = 0;
  ISLE3D.lit = function (i, v) { return i === N ? done ? 1 : .86 : lit0(i, v); };
  ISLE3D.growTick = function (dt, cam, look) {
    tick0(dt, cam, look); clock += dt; var S = game.S, I = out.isles[N];
    var br = out.bridges[N - 1]; if (S.done > 2 && !br.open) br.open = true; if (S.done < 3 && br.open) { br.open = false; br.t = 0; }
    if (!I.g.visible) return; if (!built) { ISLE3D.stages[N].make(); I = out.isles[N]; } if (P.on) step(dt);   /* 走近才蓋 */
    if (done) { I.starMat.color.set('#ffd566'); I.starMat.emissive.set('#a86a14'); I.starGlow.material.opacity = .62; I.beam.material.opacity = 0; } else ISLE3D.dim(I);
    sheep.forEach(function (s) {
      s.shake = Math.max(0, s.shake - dt * 1.4); s.pulse = Math.max(0, s.pulse - dt * 1.1); var br_ = Math.sin(clock * 1.7 + s.k * 1.3) * (s.up ? .02 : .045), f = 1 + s.fat * .32 + br_ + Math.sin(s.pulse * Math.PI) * .14, e = ease(s.up);
      s.body.scale.set(f, f * (1 - .05 * br_), f); s.g.position.set(s.x + Math.sin(s.shake * 26) * .07 * s.shake, s.y0 + e * UP(s.k) + (calm ? 0 : Math.sin(clock * 1.2 + s.k * .8) * .05 * e), s.z); s.body.position.y = .5 * f - (s.up ? 0 : .1); s.nap.visible = !s.up; s.open.visible = !!s.up; s.head.rotation.x = s.up ? 0 : .22;
      s.wool.emissiveIntensity = 1 + s.fat * .5; if (s.tag.visible) s.tag.position.y = 1.55 + s.fat * .3;
    });
    if (baby.t > 0 || baby.g.visible) { baby.t -= dt; var bu = Math.max(0, Math.min(1, baby.t, (6.5 - baby.t) * 1.6)); baby.g.visible = baby.t > -.2; baby.g.position.y = -.75 + .8 * ease(bu) + Math.abs(Math.sin(clock * 6)) * .16 * bu; baby.g.rotation.y = .6 + Math.sin(clock * 2) * .4; }
    if (rainbow.t > 0 || rainbow.visible) { rainbow.t -= dt; rainbow.visible = rainbow.t > 0; rainbow.children.forEach(function (m) { m.material.opacity = .85 * Math.max(0, Math.min(1, rainbow.t, (6.5 - rainbow.t) * .8)); }); }
    if (kid.t > -1) { kid.t -= dt; kid.kids.forEach(function (q, k) { var u = ease(Math.max(0, Math.min(1, kid.t, (6.5 - kid.t - k * .35) * 2))); q.visible = u > .01; q.scale.setScalar(Math.max(.001, u)); q.position.z = .8 + .7 * u; q.position.y = Math.abs(Math.sin(clock * 5 + k)) * .22 * u; }); }
    if (!calm) wisps.forEach(function (w) { w.t = (w.t + dt * .22) % 1; w.m.position.set(w.s.x + Math.sin(w.t * 5) * .12, w.s.y + w.t * 1.5, w.s.z); w.m.scale.setScalar(.25 + w.t * .6); w.m.material.opacity = .5 * Math.sin(w.t * Math.PI); });
    if (!calm) puffs.forEach(function (q, k) { q.o.position.x += q.v * dt; if (q.o.position.x > 11) q.o.position.x = -11; q.o.position.y = q.y + Math.sin(clock * .6 + k) * .15; }); if (tufts) tufts.rotation.z = calm ? 0 : Math.sin(clock * 1.3) * .03;
    if (P.on) {   /* 鏡頭：看得到五隻羊和星星，下方留給面板 */
      var tall = innerHeight > innerWidth, c = scene === 'climb', k = Math.min(1, dt * 3.4); P.v = P.v || new T.Vector3(); P.c = P.c || cam.position.clone(); P.l = P.l || look.clone();
      P.c.lerp(P.v.set(IS.x + (tall ? c ? .5 : -.4 : .1), (tall ? 5.4 : 3.6) + (c ? .3 : 0), IS.z + (tall ? c ? 11.2 : 10.6 : 7.4)), k); P.l.lerp(P.v.set(IS.x + (tall ? c ? .4 : -.4 : 1), tall ? (c ? 1.7 : -.5) : (c ? 1.7 : 1.2), IS.z - 2), k); cam.position.copy(P.c); look.copy(P.l);
    } else P.c = P.l = null;
  };
  ISLE3D.isle4 = { at: SPOT, open: open, close: close, sheep: sheep, get done() { return done; }, get scene() { return scene; } };
})();
