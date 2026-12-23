/* isle3d/grow.js：第二冊「修好的那一刻」和「長草→開花→亮燈」（手寫檔，不會被同步蓋掉）。目前只有第 1 島。
   進度不另外算：2D 的 isle3d-link.js 用網址 lv 帶過來，0＝夜燈還壞著、1＝剛修好、2＝長草、3＝開花、4＝亮燈；第一冊沒有 lv，島維持原樣。
   看過哪一階記在 store 的 ocarina3d-g1（只管要不要播動畫）。 */
(function () {
  'use strict';
  var T = window.THREE, W = window.World, q = new URLSearchParams(location.search).get('lv'), pass = function (i, v) { return v; };
  ISLE3D.lit = pass; ISLE3D.growTick = function () { };
  if (!T || !W || ISLE3D.isle !== 1 || !/^[0-4]$/.test(q || '')) return;
  var KEY = 'ocarina3d-g1', LV = +q, seen = Math.max(0, Math.min(4, ISLE3D.store.getItem(KEY) | 0)), from = Math.min(seen, LV);
  var calm = matchMedia('(prefers-reduced-motion:reduce)').matches, LX = .1, LZ = -10, out = null, clock = 0;
  var clamp = function (u) { return Math.max(0, Math.min(1, u)); }, ease = function (u) { u = clamp(u); return u * u * (3 - 2 * u); };

  /* ----- 植物：從夜燈往外一圈一圈長。a＝原本多高、b＝要長到多高、r＝長到離夜燈多遠 ----- */
  var KIND = { blade: [.55, .55, 1.15, 1.15, 1.15], tall: [0, 0, 1.25, 1.25, 1.25], white: [0, 0, 1, 1, 1], bloom: [0, 0, 0, 1.15, 1.15] }, U = {}, plants = [];
  Object.keys(KIND).forEach(function (k) { U[k] = { a: { value: 0 }, b: { value: 0 }, r: { value: 99 } }; });
  function grows(m, k, tint) {   /* tint：花瓣換色（貼圖本身是粉紅的，用乘的染不出藍和白） */
    if (k === 'white' || k === 'bloom') m.castShadow = false;   /* 小花不投影，把多種的花省回來 */
    var mt = m.material, old = mt.onBeforeCompile, key = mt.customProgramCacheKey(), u = U[k];
    mt.onBeforeCompile = function (s, r) {
      old.call(mt, s, r); s.uniforms.ga = u.a; s.uniforms.gb = u.b; s.uniforms.gr = u.r;
      s.vertexShader = 'uniform float ga,gb,gr;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING\ntransformed*=mix(ga,gb,smoothstep(0.,2.6,gr-distance(instanceMatrix[3].xz,vec2(' + LX.toFixed(2) + ',' + LZ.toFixed(2) + '))));\n#endif');
      if (tint) { s.uniforms.gt = { value: new T.Color(tint) }; s.fragmentShader = 'uniform vec3 gt;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\ndiffuseColor.rgb=gt*max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b));'); }
    };
    mt.customProgramCacheKey = function () { return key + 'grow' + (tint ? 'T' : ''); }; plants.push({ m: m, k: k });
  }

  /* ----- 水晶夜燈（照 2D 的設備圖）：石柱、金冠、十二塊水晶碎塊 ----- */
  var RING = [[0, .3], [.52, .56], [1.02, .47], [1.62, .02]], shards = [], lamp = {}, posts = [], NOTE = [5, 3, 5, 6, 5, 3, 2, 1];
  function wedge(k, up) {   /* 水晶直切六瓣、橫切兩段 */
    var a = k / 6 * 6.2832, b = (k + 1) / 6 * 6.2832, P = [], t = function () { for (var i = 0; i < arguments.length; i++) P.push.apply(P, arguments[i]); };
    var v = function (j, g) { return [Math.cos(g) * RING[j][1], RING[j][0], Math.sin(g) * RING[j][1]]; }, lo = up ? 1 : 0, hi = up ? 3 : 1, c0 = [0, RING[lo][0], 0], c1 = [0, RING[hi][0], 0];
    for (var j = lo; j < hi; j++) t(v(j, a), v(j + 1, a), v(j, b), v(j, b), v(j + 1, a), v(j + 1, b));
    for (j = lo; j < hi; j++) [[a, 1], [b, 0]].forEach(function (s) { var x = [0, RING[j][0], 0], y = [0, RING[j + 1][0], 0], p = v(j, s[0]), r = v(j + 1, s[0]); if (s[1]) t(x, y, p, p, y, r); else t(x, p, y, p, r, y); });
    t(c0, v(lo, a), v(lo, b), c1, v(hi, b), v(hi, a));
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeBoundingBox(); var c = g.boundingBox.getCenter(new T.Vector3()); g.translate(-c.x, -c.y, -c.z); g.computeVertexNormals(); return { g: g, c: c };
  }
  function buildLamp(scene) {
    var g = new T.Group(), body = new T.Group(), m = function (geo, mt, y, p) { return W.mesh(geo, mt, p || body, 0, y, 0); }, cyl = function (a, b, h, n) { return new T.CylinderGeometry(a, b, h, n || 8); };
    var rock = W.mat('#b9b3b6', 0), gold = W.mat('#d99a3e', 0, { roughness: .45, map: null, emissive: '#5a3208' }); if (gold.flatShading !== undefined) rock.flatShading = true;
    g.position.set(LX, W.bump(LX, LZ) - .05, LZ); scene.add(g); g.add(body);
    m(cyl(1.08, 1.2, .3), rock, .15, g); m(cyl(.8, .98, .42), rock, .46); m(cyl(.86, .9, .12), gold, .7); m(cyl(.44, .58, 1.75), rock, 1.6); m(cyl(.56, .56, .1), gold, 1.55); m(cyl(.62, .46, .26), rock, 2.55); m(cyl(.72, .72, .14), gold, 2.75);
    for (var k = 0; k < 6; k++) {   /* 金冠：六支往外彎的爪子，中間一圈金邊 */
      var a = (k + .5) / 6 * 6.2832, c = new T.CatmullRomCurve3([[.5, 2.78], [.7, 3.1], [.68, 3.5], [.8, 3.72]].map(function (p) { return new T.Vector3(Math.cos(a) * p[0], p[1], Math.sin(a) * p[0]); }));
      m(new T.TubeGeometry(c, 10, .055, 6), gold, 0);
    }
    var hoop = m(new T.TorusGeometry(.7, .045, 6, 30), gold, 3.2); hoop.rotation.x = Math.PI / 2;
    var gem = new T.Group(); gem.position.y = 2.86; body.add(gem);
    lamp = { g: g, body: body, gem: gem, mat: new T.MeshStandardMaterial({ color: '#8b8d98', roughness: .35, flatShading: true, emissive: '#000' }) };
    var GO = [[-1.7, 1.2], [1.6, 1.5], [-.9, 2], [2.1, .3], [.6, 2.3], [-2.2, -.2], [1.3, -1.5], [-1.2, -1.6]], n = 0;
    for (k = 0; k < 12; k++) {
      var up = k > 5, w = wedge(k % 6, up), o = new T.Mesh(w.g, lamp.mat), loose = up || k === 1 || k === 4; o.castShadow = true; gem.add(o);
      var s = { o: o, home: w.c.clone(), n: -1 };
      if (loose) { var d = GO[n]; s.n = n++; s.at = new T.Vector3(d[0], W.bump(LX + d[0], LZ + d[1]) - g.position.y - 2.86 + .2, d[1]); s.rot = new T.Vector3(1.2 + k, k * 2.1, .8 + k * .7); }
      else { s.at = w.c.clone().multiply(new T.Vector3(1.12, 1, 1.12)); s.at.y -= .05; s.rot = new T.Vector3(.09 * Math.sin(k * 3), 0, .1 * Math.cos(k * 2)); }
      shards.push(s);
    }
    lamp.glow = W.glow('#ffc65c', 5.6, 0); lamp.glow.position.set(0, 3.7, 0); body.add(lamp.glow);
    lamp.pool = new T.Mesh(new T.PlaneGeometry(11, 11), new T.MeshBasicMaterial({ map: lamp.glow.material.map, color: '#ffb84d', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); lamp.pool.rotation.x = -Math.PI / 2; lamp.pool.position.y = .32; g.add(lamp.pool);
    lamp.wave = new T.Mesh(new T.RingGeometry(.82, 1, 64), new T.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide })); lamp.wave.rotation.x = -Math.PI / 2; lamp.wave.position.y = .4; g.add(lamp.wave);
    out.obstacles.push({ x: LX, z: LZ, r: 1.1 }); out.poles.push(g);
    /* 四周的小立石：壞掉時東倒西歪，修好時站起來 */
    lamp.stones = [[-3.1, .6, 1.1], [-2.8, -1.7, .9], [2.9, -1.5, 1], [3.3, .8, 1.2]].map(function (p, k) {
      var piv = new T.Group(), x = LX + p[0], z = LZ + p[1]; piv.position.set(x, W.bump(x, z) - .1, z); piv.rotation.y = k * 1.3; scene.add(piv);
      var geo = W.blob(.42, .1, 1, 12); geo.scale(1, p[2] * 1.5, .62); W.mesh(geo, W.mat('#a7a4ac', 0), piv, 0, p[2] * .55, 0); out.obstacles.push({ x: x, z: z, r: .45 }); return { g: piv, tilt: [1.15, -.9, 1.05, -1.2][k] };
    });
  }
  /* 亮燈：路邊的燈柱，和原本小屋旁的燈串一起亮 */
  function buildPosts(scene) {
    var wood = W.mat('#7a5638', 0), cage = W.mat('#ffd98a', 0, { emissive: '#ff9a2e', emissiveIntensity: 1.9, map: null }), cap = W.mat('#6a4326', 0), A = new T.CylinderGeometry(.07, .1, 2.3, 8), B = new T.CylinderGeometry(.24, .17, .46, 6), C = new T.ConeGeometry(.34, .3, 6);
    [[-2.1, 7.4], [2.1, 5.2], [-2.2, 3.6], [2.2, 11], [-2.7, -8.1], [2.9, -8.2]].forEach(function (p) {
      var g = new T.Group(); g.position.set(p[0], W.bump(p[0], p[1]), p[1]); scene.add(g);
      W.mesh(A, wood, g, 0, 1.1, 0); W.mesh(B, cage, g, 0, 2.45, 0).castShadow = false; W.mesh(C, cap, g, 0, 2.82, 0).castShadow = false;
      var h = W.glow('#ffb75e', 2.4, .5); h.position.y = 2.45; g.add(h); var w = { x: p[0], z: p[1], r: -9 }; out.obstacles.push(w);
      posts.push({ g: g, h: h, w: w, d: Math.hypot(p[0] - LX, p[1] - LZ) });
    });
  }

  var build = W.build;
  W.build = function (scene) {
    out = build.apply(this, arguments); var g = out.isles[0].g, base = g.userData.turf.slice();
    base.forEach(function (m) {
      if (!m.name) grows(m, 'blade'); else if (/^Grass_Wispy/.test(m.name)) grows(m, 'tall'); else if (/^Flower_3/.test(m.name)) grows(m, 'white', m.isFlower && '#fffaf0'); else if (/^(Flower|Clover)/.test(m.name)) grows(m, 'bloom');
    });
    buildLamp(scene); buildPosts(scene);
    /* 開花：路邊和夜燈旁多開四種顏色，避開路中間、小屋和溪流 */
    var F = [[-2.3, 9.9], [2.5, 10.2], [-2.6, 6.6], [2.7, 6.2], [-2.2, 4.8], [2.4, 3.4], [-2.3, 1.7], [1.8, -.6], [-2, -1.4], [2.3, -2.6], [-2.8, -4.4], [-3.6, -8.8], [3.9, -9], [-1.9, -11.8], [1.9, -11.9], [-4.4, -11.2], [4.3, -11], [-1.8, 12.2], [1.7, 12.4], [5.6, 10.4], [-4.4, 10.8], [6.2, 5], [5.2, 2.6], [8.8, 2.2]];
    ['#ff9fc0', '#ffd34d', '#8fc4ff', '#c79bf2'].forEach(function (c, k) {
      var L = []; F.forEach(function (p, j) { if (j % 4 === k) [[0, 0, .5], [.62, .3, .42], [-.3, .6, .44]].forEach(function (d) { L.push(W.at(p[0] + d[0], p[1] + d[1], d[2])); }); });
      W.kit(g, 0, 'Flower_3_Group', L).forEach(function (m) { grows(m, 'bloom', m.isFlower && c); });
    });
    out.labels.push({ i: 0, x: LX, z: LZ, h: 3.1, r: 3, n: '水晶夜燈', f: 10, id: 'lamp', act: LV ? '再看一次' : '看看', spot: { run: look } });
    out.strings = out.fest.filter(function (o) { return out.poles.indexOf(o) < 0; });
    set(from); return out;
  };

  /* ----- 目前的樣子：st.fix 0 壞 → 1 好；st.lamp 0 → 1 燈亮 ----- */
  var st = { lv: 0, fix: 0, lamp: 0, post: 99 };
  function set(lv) {   /* 直接換成第 lv 階，不播動畫 */
    st.lv = lv; st.fix = lv ? 1 : 0; st.lamp = lv > 3 ? 1 : 0; st.post = 99;
    Object.keys(KIND).forEach(function (k) { U[k].a.value = U[k].b.value = KIND[k][lv]; U[k].r.value = 99; }); shards.forEach(function (s) { s.u = st.fix; });
  }
  function step(lv) {   /* 往上長一階，從夜燈往外擴散 */
    st.lv = lv; wave = 0; Object.keys(KIND).forEach(function (k) { var u = U[k], to = KIND[k][lv]; u.a.value = u.b.value; u.b.value = to; u.r.value = to === u.a.value ? 99 : 0; }); if (lv > 3) { st.lamp = 1; st.post = 0; }
  }
  var wave = 9, col = new T.Color(), GREY = new T.Color('#8b8d98'), WARM = new T.Color('#ffe2a0'), EM = new T.Color('#ff9d2a');
  function paint(dt) {
    clock += dt; wave += dt; var on = st.fix, f = calm ? 1 : 1 + .05 * Math.sin(clock * 2.1);
    Object.keys(U).forEach(function (k) { if (U[k].r.value < 90) { U[k].r.value += dt * 9; if (U[k].r.value > 32) { U[k].a.value = U[k].b.value; U[k].r.value = 99; } } });
    plants.forEach(function (p) { if (!U[p.k].a.value && !U[p.k].b.value) p.m.visible = false; });
    lamp.mat.color.copy(GREY).lerp(WARM, on); lamp.mat.emissive.copy(EM).multiplyScalar(on * .62 * f); lamp.glow.material.opacity = on * .42 * f; lamp.pool.material.opacity = on * .26 * f;
    var tl = st.right === undefined ? (st.fix ? 1 : 0) : st.right; lamp.body.rotation.set(.05 * (1 - tl), 0, -.11 * (1 - tl)); lamp.stones.forEach(function (s) { s.g.rotation.x = s.tilt * (1 - tl); });
    shards.forEach(function (s) { var u = ease(s.u), arc = s.n < 0 ? 0 : Math.sin(u * Math.PI); s.o.position.lerpVectors(s.at, s.home, u); s.o.position.y += arc * .9; s.o.rotation.set(s.rot.x * (1 - u) + arc * 2, s.rot.y * (1 - u) + arc * 5, s.rot.z * (1 - u)); });
    var w = clamp(wave / 2.4); lamp.wave.scale.setScalar(.6 + w * 24); lamp.wave.material.opacity = w < 1 ? .5 * (1 - w) : 0; lamp.wave.visible = w < 1;
    if (st.post < 40) st.post += dt * 9;
    posts.forEach(function (p) { var u = st.lamp ? ease((st.post - p.d) / 3) : 0; p.g.visible = u > .01; p.g.scale.set(.6 + .4 * u, Math.max(.01, u), .6 + .4 * u); p.h.material.opacity = .5 * u * f; p.w.r = u > .5 ? .16 : -9; });
    if (!st.lamp || st.dark) { out.strings.forEach(function (o) { o.visible = !!st.lamp; }); st.dark = !st.lamp; }
  }
  ISLE3D.lit = function (i, v) { return i ? v : st.fix ? 1 : .34; };

  /* ----- 修好的那一刻 ----- */
  var sc = { on: false }, css = document.createElement('style');
  css.textContent = '.mending #cap{top:calc(28px + env(safe-area-inset-top,0px));bottom:auto}#mend{position:fixed;left:50%;bottom:calc(92px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:4;min-width:190px;height:64px;font-size:21px}#mend:active{transform:translate(-50%,2px)}';
  css.textContent += '@media(max-height:480px){.mending #cap{top:auto;left:16px;bottom:20px;transform:none}#mend{bottom:20px;height:56px}}';
  document.head.appendChild(css);
  var mend = document.createElement('button'); mend.type = 'button'; mend.id = 'mend'; mend.className = 'btn main'; mend.textContent = '修好它'; mend.hidden = true; document.body.appendChild(mend);
  var $ = function (s) { return document.getElementById(s); }, SAY = { 1: '石圈教室亮了！', 2: '長草了', 3: '開花了', 4: '亮燈了' };
  function cut(f) { var s = $('shut'); s.classList.add('on'); setTimeout(function () { f(); s.classList.remove('on'); }, 280); }
  function open(a, b, after) {
    if (sc.on) return; ISLE3D.hideStop(); var S = game.S, p = game.pos; document.body.classList.add('mending');
    sc = { on: true, back: [p.x, p.z], to: b, lv: a, t: 0, wait: !a, first: !!a, wide: !!a, go: false, after: after, cam: 0 }; S.talk = { story: 1, l: {}, at: new T.Vector3(LX, 2, LZ) }; S.spot = null; game.quietUi(true);
    cut(function () { set(a); p.x = -1.9; p.z = -8.3; if (a) { st.right = undefined; } else st.right = 0; sc.live = true; $('capX').hidden = false; game.caption(a ? '島又長大了' : '水晶夜燈壞掉了'); if (!a) { mend.hidden = false; mend.focus({ preventScroll: true }); } });
  }
  function close() {
    if (!sc.on || sc.end) return; sc.end = true; mend.hidden = true; $('capX').hidden = true; game.caption('');
    cut(function () { var p = game.pos, f = sc.after; set(sc.to); st.right = undefined; p.x = sc.back[0]; p.z = sc.back[1]; sc = { on: false }; document.body.classList.remove('mending'); game.S.talk = null; game.quietUi(false); ISLE3D.store.setItem(KEY, LV); if (f) f(); });
  }
  mend.onclick = function () { mend.hidden = true; game.caption(''); sc.go = true; sc.t = 0; };
  $('capX').addEventListener('click', function () { if (sc.on && sc.live) close(); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && sc.on) { e.stopImmediatePropagation(); if (sc.live) close(); } }, true);
  function grow(lv) {
    sc.lv = lv; sc.t = 0; sc.first = false; if (lv > 1) step(lv); else { st.lv = 1; wave = 0; }
    game.caption(SAY[lv]); game.jump(); game.burst(new T.Vector3(LX, 3.8, LZ), lv === 1 ? 50 : 24); (lv === 1 ? [1, 3, 5, 8] : [[3, 5], [4, 6], [5, 8]][lv - 2]).forEach(function (n, j) { game.bell(n, j * .09, .11); game.tone(n, j * .09, 1, .07); });
  }
  function tick(dt) {
    var t = sc.t += dt, t0 = t - dt;
    if (sc.wait) {
      if (!sc.go) return; st.right = ease(t / .9);
      shards.forEach(function (s) { if (s.n < 0) { s.u = clamp(t / .9); return; } var at = .8 + s.n * .3, end = at + .9; s.u = clamp((t - at) / .9); if (t0 < end && t >= end) { game.bell(NOTE[s.n], 0, .13); game.tone(NOTE[s.n], 0, .3, .08); } });
      if (t > 4.1) { sc.wait = false; grow(1); }
      return;
    }
    if (sc.lv && st.fix < 1) st.fix = Math.min(1, st.fix + dt * 2);
    if (t > (sc.lv === sc.to ? 3.6 : sc.first ? 1.6 : 3)) { 
      if (sc.lv >= sc.to) return close();
      if (sc.wide) return grow(sc.lv + 1);
      if (!sc.turn) { sc.turn = true; cut(function () { if (sc.end || !sc.on) return; sc.wide = true; sc.t = 0; sc.cam = 0; grow(sc.lv + 1); }); } }
  }
  ISLE3D.growTick = function (dt, cam, lk) {
    if (sc.live && !sc.end) tick(dt); paint(dt); if (!sc.live) return;
    /* 鏡頭：修夜燈時從北邊近看，背後就是石陣；長草開花亮燈換到南邊高處，看整座島從夜燈那頭一路變過來 */
    var tall = innerHeight > innerWidth; sc.cam += dt; var u = calm ? 0 : ease(sc.cam / 9), v = calm ? 0 : ease(sc.lv ? st.fix * (sc.up = Math.min(1, (sc.up || 0) + dt / 2.6)) : 0);
    if (sc.wide) { cam.position.set(.8, (tall ? 9.4 : 7) - u, (tall ? 20 : 16.5) - u * 2.4); lk.set(0, tall ? -.4 : .2, tall ? .5 : -.5); }
    else { cam.position.set(1.6 - v * .8, (tall ? 3.1 : 2.9) + v * .9, LZ - (tall ? 7 : 6.4) - v * .9); lk.set(LX, (tall ? 1.7 : 2.3) + v * .3, LZ + v); }
  };
  var lead = ISLE3D.lead; ISLE3D.lead = function (dt) { return sc.on ? { x: 1.9, z: -8.4 } : lead(dt); };

  /* 走到夜燈旁按按鈕：壞的時候說明，修好以後可以重看 */
  function look() { if (LV) open(0, LV); else game.tip('夜燈壞了，等你幫忙修好', 3600); }

  /* 有新變化時：封面先說，按「出發」就播；沒看過導覽的，看完再接導覽 */
  if (LV > from) {
    document.querySelector('#start .how').innerHTML = from ? '這座島又長大了。<br>去看看哪裡不一樣！' : '水晶夜燈的零件齊了。<br>去把它修好吧！';
    $('go').addEventListener('click', function () {
      setTimeout(function () { var tour = !$('tour').hidden; if (tour) $('tour').hidden = true; open(from, LV, function () { if (tour) $('guide').click(); else if (!from && LV < 4) game.tip('再修好別的島，這裡會長大', 4200); }); }, 0);
    });
  }
  ISLE3D.growTest = { st: st, sc: function () { return sc; }, open: open, set: set, close: close };
})();
