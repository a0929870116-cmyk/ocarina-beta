/* isle3d/isles.js：第 5 島以後共用的底（手寫檔，不會被同步蓋掉）。每座島一個檔（isle5.js…），呼叫 ISLE3D.addIsle({...})。
   這裡管：島要不要打開、走近才蓋（手機不用一次載入全部）、每座島的天色、關卡面板、說明卡、鏡頭、過關給星星糖。
   關卡都要不收音也能完整玩：面板有大音鍵；用吹的走 song.js，兩邊呼叫同一個 press／letGo。
   addIsle 的欄位：n 島號、name、x、z、R、star、mood 天色、spot 玩的時候男孩站的位置、view 鏡頭、title、pic、help、icon 進度圖、keys 音鍵、
     build(k) 蓋島、start(P) 開始一局、press(P,v)、release(P,v,秒)、tick(P,dt)、live(k,dt) 平常每格、end(P,u) 收尾演出（u 0～1） */
(function () {
  'use strict';
  var T = window.THREE, W = window.World; if (!T || !W) return;
  var $ = function (s) { return document.getElementById(s); }, calm = matchMedia('(prefers-reduced-motion:reduce)').matches, out = null, clock = 0, D = [], MAX = ISLE3D.max;
  var ease = function (u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }, rnd = function (a, b) { return a + Math.random() * (b - a); };
  ISLE3D.stages = D;

  /* ---------- 共用材料 ---------- */
  var K = ISLE3D.craft = { ease: ease, rnd: rnd, calm: calm };
  K.flat = function (m) { return W.hook(m, 'flat', function (x) { x.fragmentShader = x.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.;vec3 normal = normalize( vNormal );vec3 geometryNormal = normal;'); }); };
  K.shade = function (m, low) { var c = new T.Color(low), s = 'vec3(' + [c.r, c.g, c.b].map(function (v) { return v.toFixed(3); }).join() + ')'; return W.hook(m, 'shade' + low, function (x) { x.fragmentShader = x.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ndiffuseColor.rgb*=mix(' + s + ',vec3(1.),smoothstep(-.55,.65,dot(normal,normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz))));'); }); };
  K.near = function (x, z, a, b, r) { return (x - a) * (x - a) + (z - b) * (z - b) < r * r; };
  /* 燈柱：木頭柱子、橫桿吊一盞燈 */
  K.post = function (g, i, x, z, s, side, glowC) {
    var h = new T.Group(), wood = W.mat('#8a5f3e', i, { map: W.bark }), iron = W.mat('#4a3c38', i, { roughness: .5 }), gl = W.mat('#ffdf9a', i, { emissive: glowC || '#ffa63d', emissiveIntensity: 1.9, map: null }); h.position.set(x, W.bump(x, z), z); h.scale.setScalar(s); g.add(h);
    W.mesh(new T.CylinderGeometry(.07, .11, 2.7, 9), wood, h, 0, 1.3, 0); var b = W.mesh(new T.CylinderGeometry(.045, .055, 1, 8), wood, h, side * .36, 2.45, 0); b.rotation.z = Math.PI / 2; var c = W.mesh(new T.CylinderGeometry(.03, .03, .62, 6), wood, h, side * .24, 2.2, 0); c.rotation.z = side * -.8;
    var l = new T.Group(); l.position.set(side * .72, 2.4, 0); h.add(l); W.mesh(new T.CylinderGeometry(.012, .012, .22, 5), iron, l, 0, -.1, 0); W.mesh(new T.ConeGeometry(.24, .18, 6), iron, l, 0, -.28, 0); W.mesh(new T.CylinderGeometry(.16, .12, .36, 6), gl, l, 0, -.54, 0).castShadow = false; for (var k = 0; k < 6; k++) { var a = k * 1.047 + .52; W.mesh(new T.CylinderGeometry(.013, .013, .38, 4), iron, l, Math.cos(a) * .15, -.54, Math.sin(a) * .15).castShadow = false; } W.mesh(new T.CylinderGeometry(.14, .16, .05, 6), iron, l, 0, -.74, 0);
    var q = W.glow(glowC || '#ffb75e', 2, .5); q.position.y = -.54; l.add(q); SPECIES.bake(l); SPECIES.bake(h, [l]); out.obstacles.push({ x: W.ISLES[i].x + x, z: W.ISLES[i].z + z, r: .16 * s }); if (window.game) game.hiders.push({ o: h, r: .55 }); return l;
  };
  K.wall = function (i, x, z, r) { var w = { x: W.ISLES[i].x + x, z: W.ISLES[i].z + z, r: r }; out.obstacles.push(w); return w; };
  /* 冒出來的小驚喜：從地上升起來，過幾秒再收回去 */
  var pops = [];
  K.pop = function (o, y0, y1) { var p = { o: o, a: y0, b: y1, t: 0, d: 6.5 }; o.visible = false; o.position.y = y0; pops.push(p); return function (d) { p.t = p.d = d || 6.5; }; };

  var anims = []; K.anim = function (d, f) { anims.push({ t: 0, d: d, f: f }); };   /* 播 d 秒，每格呼叫 f(0～1) */
  K.tune = function (L, gap, ring) { L.forEach(function (n, k) { if (ring) game.bell(n, k * gap, .1); else game.tone(n, k * gap, gap * 1.3, .14); }); };
  K.flies = function (g, pts, col, size) {   /* 一群慢慢飄、一閃一閃的小光點 */
    var n = pts.length, P = new Float32Array(n * 3), F = new Float32Array(n), b = new T.BufferGeometry(); pts.forEach(function (p, k) { P.set(p, k * 3); F[k] = rnd(0, 6.283); }); b.setAttribute('position', new T.BufferAttribute(P, 3)); b.setAttribute('ph', new T.BufferAttribute(F, 1));
    var m = new T.Points(b, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { wt: out.wind, c: { value: new T.Color(col) }, k: { value: 1 } }, vertexShader: 'attribute float ph;uniform float wt;varying float a;void main(){vec3 p=position+vec3(sin(wt*.5+ph)*.7,sin(wt*.8+ph*2.)*.35,cos(wt*.4+ph)*.7);a=.25+.75*pow(.5+.5*sin(wt*1.8+ph*3.),2.);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(40.,' + (size || 150).toFixed(1) + '/-v.z);}', fragmentShader: 'varying float a;uniform vec3 c;uniform float k;void main(){float d=length(gl_PointCoord-.5);float g=smoothstep(.5,0.,d);gl_FragColor=vec4(c*(g*g*1.5+smoothstep(.15,.04,d)*1.6),a*g*k);}' })); m.frustumCulled = false; g.add(m); return m;
  };
  K.mountain = function (g, i, x, z, r, h, seed, snow) {   /* 山：山脊往下分岔，頂上有雪，山腳帶草色 */
    var geo = new T.CylinderGeometry(.02, 1, 1, 72, 34, true), p = geo.attributes.position, C = new Float32Array(p.count * 3), c = new T.Color(), q = [['#5d6f52', 0], ['#776a7c', .2], ['#93839a', .55], ['#b3a2b4', .8], [snow || '#f4f0fa', .9]].map(function (v) { return [new T.Color(v[0]), v[1]]; });
    for (var k = 0; k < p.count; k++) { var y = p.getY(k) + .5, a = Math.atan2(p.getZ(k), p.getX(k)), w = Math.pow(Math.max(0, 1 - y), 1.08), rg = 1 - Math.abs(Math.sin(a * 2.5 + seed + Math.sin(y * 5 + seed) * .35)), r2 = 1 - Math.abs(Math.sin(a * 6 + seed * 2.3 + y * 4)), n = .72 + .34 * rg + .13 * r2 + .05 * Math.sin(a * 17 + y * 31), R = r * w * n + .03, Y = h * (y * .9 + .1 * y * rg) * (1 + .04 * Math.sin(a * 9 + y * 20));
      p.setXYZ(k, Math.cos(a) * R, Y, Math.sin(a) * R); var t = y + (rg - .5) * .16 + (r2 - .5) * .07, j = 0; while (j < 3 && t > q[j + 1][1]) j++; c.copy(q[j][0]).lerp(q[j + 1][0], ease((t - q[j][1]) / (q[j + 1][1] - q[j][1]))).multiplyScalar(.66 + .4 * rg + .12 * r2); C.set([c.r, c.g, c.b], k * 3); }
    geo.setAttribute('color', new T.BufferAttribute(C, 3)); geo.computeVertexNormals(); K.rockT = K.rockT || W.tex(W.canvas(512, 512, function (c) { c.fillStyle = '#e9e4ea'; c.fillRect(0, 0, 512, 512); W.strokes(c, 512, ['#b9aebd', '#ffffff', '#cbbfcb', '#9f94a8'], 2600, 60); }), 3); return W.mesh(geo, W.mat('#ffffff', i, { map: K.rockT, vertexColors: true, side: T.DoubleSide }), g, x, -.15, z);
  };
  /* 前三島原本的三位角色也能互動：毛球精靈、月亮魚、彩色小鳥（說話、題目照舊） */
  function trio() {
    var lab = function (id) { return out.labels.find(function (l) { return l.id === id; }); }, add = function (i, id, o) { var g = out.isles[i].pet; o.i = i; o.label = lab(id); o.g = g; o.size = 1; if (o.at) { g.position.x = o.at[0]; g.position.z = o.at[1]; } o.home = [g.position.x, g.position.z]; o.soft = true; o.wall = out.obstacles.find(function (w) { return Math.abs(w.x - W.ISLES[i].x - o.home[0]) + Math.abs(w.z - W.ISLES[i].z - o.home[1]) < .01; }); return ISLE3D.pal.add(o); }, made = {}, once = function (k, f) { return made[k] || (made[k] = f()); };
    var V = function (i, x, y, z) { return new T.Vector3(W.ISLES[i].x + x, y, W.ISLES[i].z + z); };
    lab('fur').act = '毛球打節奏'; add(0, 'fur', { mid: .66, treats: [
      { at: [-2.1, 2.3], see: [-3.2, 1.6, .5], say: '星光草一起唱歌了', run: function () { K.tune([1, 3, 5, 3, 5, 8], .2, 1); K.anim(4, function (u) { out.glowgrass.forEach(function (h, k) { var v = Math.sin(Math.PI * u) * Math.abs(Math.sin(u * 14 + k)); h.scale.setScalar(1 + .45 * v); h.rotation.z = .25 * v * (k % 2 ? 1 : -1); if (u >= 1) { h.scale.setScalar(1); h.rotation.z = 0; } }); }); game.burst(V(0, -3.2, 1.3, 1.6), 40); } },
      { at: [3.5, -.6], see: [4.3, -1.1, .35], say: '毛球寶寶躲在這裡', run: function () { once('fz', function () { return [[3.8, -1.3], [4.4, -.95], [4.95, -.75]].map(function (p, k) { var f = W.furball(0); f.scale.setScalar(.36); f.position.set(p[0], 0, p[1]); f.rotation.y = -.2; out.isles[0].g.add(f); return K.pop(f, -.75, .05); }); }).forEach(function (f, k) { f(6.5 - k * .3); }); K.tune([5, 6, 8], .16, 1); } },
      { at: [-2.4, 4.6], see: [-3.2, 5.7, .2], say: '毛球們蓬成兩倍大', run: function () { var L = once('pf', function () { return [[-3.9, 5.5], [-3.15, 6], [-2.4, 5.7]].map(function (p, k) { var f = W.furball(0); f.position.set(p[0], 0, p[1]); f.rotation.y = .3 - k * .2; out.isles[0].g.add(f); f.pop = K.pop(f, -.9, .04); return f; }); }); L.forEach(function (f, k) { f.pop(6.6 - k * .2); }); K.tune([1, 1, 2, 2, 3, 3, 5, 8], .4, 1); K.anim(6.6, function (u) { L.forEach(function (f, k) { var v = Math.max(0, Math.min(1, (u * 6.6 - 1 - k * .7) * 2.2, (1 - u) * 6)); f.scale.setScalar(.42 * (1 + 1 * v + .1 * Math.sin(v * 9) * (1 - v))); }); }); } }] });
    add(1, 'fish', { at: [.35, -.35], mid: .55, y: .1, idle: true, near: 3, treats: [
      { at: [-.6, .5], see: [-1.6, 1.4, .6], say: '睡蓮都打開了', run: function () { K.tune([1, 3, 5, 8], .3, 1); K.anim(5, function (u) { out.lilies.forEach(function (h, k) { h.userData.s = h.userData.s || h.scale.x; h.scale.setScalar(h.userData.s * (1 + .5 * Math.sin(Math.PI * Math.min(1, u)))); h.rotation.y = u >= 1 ? 0 : u * 2; }); }); game.burst(V(1, -1.3, 1, 1.7), 40); } },
      { at: [-.7, .1], see: [-1.7, -.4, .8], say: '月亮魚的家人來了', run: function () { var L = once('ff', function () { return [0, 1, 2, 3].map(function (k) { var f = W.moonfish(1); f.scale.setScalar(.42 + k * .05); f.visible = false; out.isles[1].g.add(f); return f; }); }); K.tune([1, 2, 3, 5], .3); K.anim(6, function (u) { L.forEach(function (f, k) { var v = (u * 4 - k * .16) % 1; f.visible = u < 1 && v > 0 && v < .6; v /= .6; f.position.set(-3.1 + k * .75 + v * .5, Math.sin(Math.PI * v) * 1.7 - .5, -.9 - k * .1); f.rotation.z = (v - .5) * -2; }); }); } },
      { at: [-.7, -.5], see: [-2.3, -1, .7], say: '湖面盪出一圈一圈的光', run: function () { var L = once('rp', function () { return [0, 1, 2, 3].map(function () { var m = new T.Mesh(new T.RingGeometry(.94, 1, 48), new T.MeshBasicMaterial({ color: '#fff0b8', transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.position.set(-2.4, .24, -1); out.isles[1].g.add(m); return m; }); }); K.tune([5, 3, 1, 3, 5], .5, 1); K.anim(6, function (u) { L.forEach(function (m, k) { var v = (u * 3 + k / 4) % 1; m.scale.setScalar(.2 + v * 2.9); m.material.opacity = (1 - v) * Math.sin(Math.PI * u) * .95; }); }); } }] });
    var bd = add(2, 'bird', { mid: .55, treats: [
      { at: [2, 2.3], see: [3.3, 1.4, -.4], say: '彩虹苔會彈琴', run: function () { K.tune([1, 2, 3, 4, 5, 6, 5, 3, 1], .3, 1); K.anim(3.4, function (u) { out.moss.forEach(function (m, k) { var v = u * 3.4 / .3 - k; m.position.y = .16 + (v > 0 && v < 2 ? Math.sin(v * Math.PI / 2) * .5 : 0); }); }); } },
      { at: [-4.9, 2.4], see: [-5.6, 1.7, .55], say: '鳥寶寶出來散步', run: function () { once('ck', function () { return [[-6, 1.9], [-5.45, 1.6], [-4.95, 1.4]].map(function (p) { var f = W.bird(2); f.scale.setScalar(.42); f.position.set(p[0], 0, p[1]); f.rotation.y = .5; out.isles[2].g.add(f); return K.pop(f, -.7, .06); }); }).forEach(function (f, k) { f(6.4 - k * .35); }); K.tune([8, 6, 8, 6, 5], .16); } },
      { at: [-1.9, .5], see: [-1.6, -.2, .3], say: '花瓣從彩虹上飄下來', run: function () { K.tune([8, 6, 5, 3, 2, 1], .24, 1); [0, 1, 2, 3, 4].forEach(function (k) { setTimeout(function () { game.burst(V(2, (k - 2) * 1.1, 3.4 - Math.abs(k - 2) * .4, -2.6), 34); }, k * 350); }); } }] });
    bd.pose = function () { bd.g.userData.wings.forEach(function (w) { w[0].rotation.z = w[1] * (.15 + Math.max(0, bd.g.position.y) * .5 + Math.sin(clock * 16) * .28 * (bd.g.position.y > .12 ? 1 : .2)); }); };
  }

  /* ---------- 每座島的天色 ---------- */
  var DAY = { sky: '#ffffff', fog: '#a99bd2', sun: 1.75, tint: '#ffcf90', hemi: .3 }, cur = null, tc = new T.Color();
  function mood(dt) {
    var s = game.scene, p = game.pos, m = DAY, k = cur ? Math.min(1, dt * 1.6) : 1; if (!cur) cur = { hemi: s.children.find(function (o) { return o.isHemisphereLight; }), sky: out.sky.children[0].material };
    D.forEach(function (d) { if (d && d.mood && Math.abs(p.z - d.z) < 15) m = d.mood; });
    cur.sky.color.lerp(tc.set(m.sky), k); s.fog.color.lerp(tc.set(m.fog), k); game.sun.color.lerp(tc.set(m.tint), k); game.sun.intensity += (m.sun - game.sun.intensity) * k; cur.hemi.intensity += (m.hemi - cur.hemi.intensity) * k;
  }

  /* ---------- 島和橋的開關：第 4 島以後，亮了前一座才通到下一座 ---------- */
  function flag(k) { return D[k] ? D[k].done : false; }
  ISLE3D.reach = function (d) { if (d < 3) return d; var k = 3; while (k < W.ISLES.length - 1 && (flag(k) || k < ISLE3D.isle - 1)) k++; return k; };
  ISLE3D.aim = function (d) { if (d < 3) return d; var r = ISLE3D.reach(d); for (var k = 3; k <= r; k++) if (!flag(k) && !(k < ISLE3D.isle - 1)) return k; return r; };
  ISLE3D.more = function (d) { return d < 3 || !flag(ISLE3D.aim(d)); };

  var build0 = W.build; W.build = function () {
    out = build0.apply(this, arguments); W.ISLES.forEach(function (I, i) { if (!out.isles[i].pet) { var g = new T.Group(); g.visible = false; out.isles[i].pet = g; } }); trio();
    /* 第 4 島以後：遊戲從星星進去，走到暗著的星星旁邊才出現按鈕（1/1 使用者要的）。動物只互動、給提示 */
    W.ISLES.forEach(function (I, i) { var g = ISLE3D.stages[i]; if (i > 2 && g) out.labels.push({ i: i, x: I.star[0], z: I.star[1], h: .75, r: 2.9, n: '星星', id: 'star' + (i + 1), act: g.title, spot: { run: function () { g.P.open(); } } }); });
    return out;
  };
  /* 離遠的島：草花、絨毛不畫，也不算影子（隔著一座橋看不出來，手機輕很多） */
  var far = [];
  function thin(k, on) { far[k] = on; out.isles[k].g.traverse(function (m) { if (!m.isMesh) return; var u = m.userData, fluff = m.name === 'plant' || m.isInstancedMesh && /fur/.test(m.material.userData.k || ''); if (on) { if (m.castShadow) { u.cs = 1; m.castShadow = false; } if (fluff) m.layers.disableAll(); } else { if (u.cs) { m.castShadow = true; u.cs = 0; } if (fluff) m.layers.enable(0); } }); }
  function detail() { var p = game.pos; if (!game.S.playing || game.ride.on) return; W.ISLES.forEach(function (I, k) { var d = Math.hypot(p.x - I.x, p.z - I.z), on = d > (far[k] ? 18.5 : 20); if (on !== !!far[k]) thin(k, on); }); }
  /* 先把下一座島蓋好、送進顯示卡，過橋時才不會頓一下 */
  var ready = {};
  function warm(k) {
    if (ready[k] || !out.isles[k] || k >= MAX) return; ready[k] = 1; if (k > 2) raise(k); if (far[k]) thin(k, true); var g = out.isles[k].g, v = g.visible, L = []; g.visible = true;
    g.traverse(function (o) { if (o.frustumCulled) { o.frustumCulled = false; L.push(o); } }); game.draw(); L.forEach(function (o) { o.frustumCulled = true; }); g.visible = v;
  }
  function ahead() { var p = game.pos, k = 0; W.ISLES.forEach(function (I, n) { if (Math.abs(p.z - I.z) < Math.abs(p.z - W.ISLES[k].z)) k = n; }); if (!ready.on) { ready.on = 1; warm(k); warm(k + 1); } else if ((game.S.talk || game.S.quiz) && !ready[k + 1]) warm(k + 1); }
  function raise(i) { var d = D[i]; if (!d || d.built) return; d.built = true; d.make(out.isles[i].g); }

  /* ---------- 面板（音鍵、進度、說明） ---------- */
  var css = document.createElement('style');
  css.textContent = '.stg{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);width:min(440px,calc(100% - 24px));padding:10px 14px 14px;text-align:center;z-index:2}.stg .top{display:flex;align-items:center}.stg .top>button{width:44px;height:44px;margin:-4px -6px -4px 0;padding:10px;border:0;background:none;color:var(--ink)}.stg .top svg{width:24px;height:24px}.stg .pr{display:flex;gap:4px;margin-right:auto}.stg .pr svg{width:24px;height:24px;stroke:var(--soft)}.stg .pr svg.on{fill:var(--gold);stroke:var(--ink)}'
    + '.stg .q{font-size:20px;line-height:1.5;margin:2px 0 8px}.stg .sl{display:flex;gap:6px;justify-content:center;align-items:center;min-height:46px;margin-bottom:10px}.stg .sl:empty{display:none}.stg .sl b{display:inline-flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;width:44px;height:46px;border:1.5px solid var(--soft);border-radius:3px;font-size:21px;line-height:1;font-weight:500}.stg .sl b small{font-size:.58em;opacity:.75}.stg .sl b.now{border:3px solid var(--gold)}.stg .sl b.ok{background:var(--gold);border-color:var(--ink)}.stg .sl i{display:block;height:22px;border-radius:11px;border:1.5px solid var(--ink)}.stg .sl i.s{width:22px}.stg .sl i.l{width:74px}.stg .sl i.e{border-style:dashed;border-color:var(--soft);width:34px}.stg .sl i.ok{background:var(--gold)}'
    + '.stg .ky{display:flex;gap:6px}.stg .ky .btn{flex:1;min-width:0;padding:0;height:64px;flex-direction:column;gap:3px;line-height:1.1;letter-spacing:0;font-size:23px;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none}.stg .ky .btn.hint{border-color:var(--gold);border-width:4px}.stg .ky .btn.down{background:var(--gold)}.stg .ky .re{flex:1.1}.stg .ky .re svg{width:26px;height:26px}.stg .ky .one{flex:5}'
    + '.guiding .stg{visibility:hidden}@media(orientation:landscape){.stg{width:min(820px,calc(100% - 24px));bottom:12px;display:grid;grid-template-columns:auto 1fr auto 44px 44px;gap:0 10px;align-items:center;padding:8px 14px 12px}.stg[hidden]{display:none}.stg .top{display:contents}.stg .top>button{margin:0}.stg .pr{order:1;margin:0}.stg .q{order:2;margin:0;text-align:left}.stg .sl{order:3;margin:0;min-height:48px}.stg .hp{order:4}.stg .cl{order:5}.stg .ky{order:6;grid-column:1/-1;margin-top:8px}}@media(orientation:landscape) and (min-height:600px){.stg .ky .btn{height:92px;font-size:36px}.stg .q{font-size:26px}.stg .sl b{width:54px;height:56px;font-size:27px}}@media(max-height:480px){.stg .ky .btn{height:46px;font-size:20px}.stg .q{font-size:17px}.stg .sl{min-height:40px}.stg .sl b{height:38px;width:36px;font-size:18px}.stg .pr svg{width:18px;height:18px}.stg .ky{margin-top:4px}.stg{padding:4px 12px 8px;bottom:8px}}';
  document.head.appendChild(css);

  function keysHtml(L) { return L.map(function (n) { return '<button type="button" class="btn" data-v="' + n + '">' + ISLE3D.key(n) + '</button>'; }).join(''); }
  /* ---------- 限時回答（1/1 使用者要的）：聽完才開始倒數；按住、說明卡、選怎麼玩的時候都先停 ---------- */
  ISLE3D.timer = function (host, before) {
    var e = document.createElement('div'); e.className = 'lim'; e.innerHTML = '<b></b>'; e.setAttribute('aria-hidden', 'true'); host.insertBefore(e, before || null); var M = { t: 0, all: 0, f: null };
    M.start = function (s, f) { M.t = M.all = s * (ISLE3D.mic() ? 1.5 : 1); M.f = f; draw(); }; M.stop = function () { M.f = null; M.t = 0; draw(); };
    function draw() { e.classList.toggle('on', !!M.f); var u = M.f ? Math.max(0, M.t / M.all) : 0; e.firstChild.style.width = u * 100 + '%'; e.classList.toggle('low', u < .3); }
    M.tick = function (dt) { if (!M.f || ['mc', 'mn'].some(function (k) { return !$(k).hidden; })) return; M.t -= dt; if (M.t > 0) return draw(); var f = M.f; M.stop(); game.tone(2, 0, .16, .12); game.tone(1, .18, .3, .12); f(); };
    return M;
  };
  css.textContent += '.lim{height:10px;border-radius:5px;border:1.5px solid var(--ink);overflow:hidden;margin:0 0 10px;visibility:hidden}.lim.on{visibility:inherit}.lim b{display:block;height:100%;background:var(--gold)}.lim.low b{background:var(--red)}@media(orientation:landscape){.stg .lim{order:5;grid-column:1/-1;margin:6px 0 0}}@media(max-height:480px){#shp .lim{margin-bottom:6px}#quiz .lim{margin-bottom:8px}}';
  /* 第 1～3 島的星星題、月亮魚、彩色小鳥：時間到就當這題沒答對，亮出答案、換下一題（合奏和打節奏本來就有拍子，不另外限時） */
  var qz = null, qq = null;
  function quizClock(dt) {
    var z = game.S.quiz, q = z && z.q; qz = qz || ISLE3D.timer($('quiz'), $('opts')); if (!q || z.lock || q.song || q.rhythm) { if (qq) { qq = null; qz.stop(); } return; } if (!$('help').hidden || !(z.busy > 0) || performance.now() < z.busy) return;
    if (qq !== q) { qq = q; qz.start([8, 6, 4.5][game.S.lv] + (q.multi || q.move && ISLE3D.mic() ? q.seq.length * .8 : 0), function () { game.wrong(); $('q').textContent = '時間到，聽聽看答案'; }); } qz.tick(dt);
  }
  ISLE3D.addIsle = function (d) {
    var N = d.n - 1; if (d.n > MAX || W.ISLES.length !== N) return; var KEY = 'ocarina3d-i' + d.n, I = { name: d.name, x: d.x, z: d.z, R: d.R, star: d.star }; W.ISLES.push(I); D[N] = d; d.i = N; d.done = ISLE3D.store.getItem(KEY) == 1; d.glow = d.done ? 1 : 0; d.candy = d.candy || 'isle' + d.n;
    var box = document.createElement('section'); box.className = 'stg plate'; box.hidden = true; box.setAttribute('aria-label', d.title);
    box.innerHTML = '<div class="top"><span class="pr" role="img"></span><button type="button" class="hp" aria-label="怎麼玩"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 113.700 2.200c-.8.4-1.200.9-1.200 1.800M12 16.800v.1"/></svg></button><button type="button" class="cl" aria-label="關閉"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div><div class="q" aria-live="polite"></div><div class="sl"></div><div class="ky"><button type="button" class="btn re" aria-label="再聽一次"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11"/></svg></button>'
      + (d.one ? '<button type="button" class="btn one" data-v="' + d.one + '">' + d.oneText + '</button>' : keysHtml(d.keys)) + '</div>'; document.body.appendChild(box); var q = function (s) { return box.querySelector(s); };
    var how = document.createElement('div'); how.id = 'help' + (d.n + 2); how.className = 'cover ihelp'; how.hidden = true; how.setAttribute('role', 'dialog'); how.setAttribute('aria-label', d.title + '怎麼玩'); how.innerHTML = '<div class="plate"><div class="pic"><img src="g-isle' + d.n + '.webp" alt="" width="780" height="450"></div><p>' + d.help[0] + '</p><p>' + d.help[1] + '</p><button type="button" class="btn main">知道了</button></div>'; document.body.appendChild(how); (ISLE3D.helps = ISLE3D.helps || []).push(how.id);

    var P = d.P = { on: false, hold: false, note: 0, max: d.one ? 9 : Math.max.apply(null, d.keys), any: !!d.one, panel: box, lv: 0, n: 0, total: d.total || 4, scene: '', t: 0 }, stop = null, t0 = 0, timers = [];
    var M = ISLE3D.timer(box, q('.ky')); P.limit = M.start; P.unlimit = M.stop; P.clock = M;
    P.busy = function () { return P.scene === 'end' || !how.hidden; };
    if (!d.one) P.fit = d.keys;
    P.keys = function (L) { d.keys = P.fit = L; P.max = Math.max.apply(null, L); var k = q('.ky'); k.querySelectorAll('[data-v]').forEach(function (b) { b.remove(); }); k.insertAdjacentHTML('beforeend', keysHtml(L)); };   /* 換成另外幾個音 */
    P.say = function (t) { q('.q').textContent = t; };
    P.slots = function (h) { q('.sl').innerHTML = h; };
    P.later = function (f, s) { timers.push({ f: f, t: s }); };
    P.quiet = function () { M.stop(); timers = []; game.hush(); };
    P.hint = function (v) { box.querySelectorAll('[data-v]').forEach(function (b) { b.classList.toggle('hint', +b.dataset.v === v); }); };
    P.star = function () { return new T.Vector3(I.x + I.star[0], 2.5, I.z + I.star[1]); };
    P.at = function (x, y, z) { return new T.Vector3(I.x + x, y, I.z + z); };
    P.back = function () { if (P.lv && P.n) { P.n--; prog(); return true; } return false; };   /* 中間以上，時間到退一格 */
    P.step = function () {   /* 過了一題：進度加一，滿了就收尾 */
      P.n++; prog(); if (P.n < P.total) return true; P.scene = 'end'; P.t = 0; box.hidden = true; P.lit = P.show = false; if (d.endText) game.caption(d.endText); return false;
    };
    function prog() { q('.pr').innerHTML = Array(P.total + 1).join('.').split('').map(function (_, k) { return '<svg viewBox="0 0 24 24"' + (k < P.n ? ' class="on"' : '') + '><path d="' + d.icon + '"/></svg>'; }).join(''); q('.pr').setAttribute('aria-label', '完成 ' + P.n + ' 個，共 ' + P.total + ' 個'); }
    function guide() { P.letGo(); P.quiet(); how.hidden = false; how.querySelector('button').focus({ preventScroll: true }); }
    P.replay = function () { if (P.on && !P.busy()) { P.quiet(); d.cue(P); } };
    P.press = function (v) { if (!P.on || P.hold || P.busy() || P.scene !== 'play') return; game.wake(); if (d.tap || d.raw) { var o = b0(v); if (o) { o.classList.add('down'); setTimeout(function () { o.classList.remove('down'); }, 90); } return d.press(P, v); } P.note = d.one ? v : P.note; var b = d.one ? q('.one') : q('[data-v="' + v + '"]'); if (b) b.classList.add('down'); P.hold = !!d.one; t0 = clock; if (d.one) stop = ISLE3D.mic() ? null : game.voice(d.one); else if (!ISLE3D.mic()) game.tone(v, 0, .4, .2); if (!d.one) setTimeout(function () { if (b) b.classList.remove('down'); }, 180); if (d.press) d.press(P, v); };
    function b0(v) { return d.one ? q('.one') : q('[data-v="' + v + '"]'); }
    P.tap = !!(d.tap || d.raw);   /* 只用按的關卡：不出現「用吹的」 */
    P.letGo = function () { if (stop) { stop(); stop = null; } if (d.one) q('.one').classList.remove('down'); if (!P.hold) return; P.hold = false; if (d.release && P.scene === 'play' && !P.busy()) d.release(P, clock - t0 - (ISLE3D.mic() ? .3 : 0)); };
    P.open = function () {
      if (P.on) return; raise(N); var S = game.S; game.wake(); game.hush(); ISLE3D.now = P; P.on = true; P.hold = P.show = false; P.scene = 'play'; P.n = 0; P.lv = ISLE3D.level(d.n); P.t = 0; P.first = !d.done; timers = []; prog(); P.slots(''); P.hint(0);
      S.talk = { story: 1, l: {}, at: P.at(d.view.look[0], 1.2, d.view.look[1]) }; S.spot = null; game.quietUi(true); game.pos.set(I.x + d.spot[0], 0, I.z + d.spot[1]); box.hidden = false; d.start(P); if (ISLE3D.store.getItem(KEY + 'h') != 1) guide(); else P.later(function () { d.cue(P); }, .7);
    };
    P.close = function () { if (!P.on) return; P.letGo(); P.quiet(); P.on = P.show = false; P.scene = ''; box.hidden = how.hidden = true; game.caption(''); if (d.stop) d.stop(P); game.S.talk = null; game.quietUi(false); };
    function lightUp() { d.done = true; ISLE3D.levelUp(d.n); ISLE3D.store.setItem(KEY, 1); game.burst(P.star(), 70); [1, 3, 5, 8].forEach(function (n, k) { game.tone(n, k * .15, .5, .16); game.bell(n, k * .15, .08); }); game.caption(P.first ? d.name + '亮了' : '星星又唱了一次'); ISLE3D.candy(d.candy); game.jump(); }

    how.querySelector('button').onclick = function () { game.wake(); how.hidden = true; ISLE3D.store.setItem(KEY + 'h', 1); P.later(function () { d.cue(P); }, .4); };
    q('.hp').onclick = guide; q('.cl').onclick = P.close; q('.re').onclick = function () { game.wake(); P.replay(); };
    var ky = q('.ky'); ky.addEventListener('pointerdown', function (e) { var b = e.target.closest('[data-v]'); if (!b) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { } P.press(+b.dataset.v); });
    ['pointerup', 'pointercancel', 'lostpointercapture', 'keyup'].forEach(function (k) { ky.addEventListener(k, function () { if (!ISLE3D.mic()) P.letGo(); }); }); ky.addEventListener('contextmenu', function (e) { e.preventDefault(); }); addEventListener('blur', function () { P.letGo(); });
    ky.addEventListener('keydown', function (e) { var b = e.target.closest('[data-v]'); if (b && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) P.press(+b.dataset.v); } });
    addEventListener('keydown', function (e) { if (!P.on) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); if (how.hidden) P.close(); else how.querySelector('button').click(); } else if (!d.one && d.keys.indexOf(ISLE3D.typed(e)) >= 0 && !e.repeat) P.press(ISLE3D.typed(e)); }, true);
    if (d.tap) { $('c').addEventListener('pointerdown', function () { P.press(d.one); }); addEventListener('keydown', function (e) { if (P.on && e.key === ' ' && !e.repeat && !ky.contains(e.target)) { e.preventDefault(); P.press(d.one); } }); }   /* 打拍子的關卡：點畫面、按空白鍵都算打鼓，投影時全班好打 */
    $('again').addEventListener('click', function () { d.done = false; ISLE3D.store.setItem(KEY, 0); });
    d.make = function (g) { out.isles[N].pet = new T.Group(); d.k = { g: g, i: N, out: out, wall: function (x, z, r) { return K.wall(N, x, z, r); } }; d.build(d.k); };
    d.label = function (o) { o.i = N; if (!o.pet) o.act = ''; out.labels.push(o); return o; };

    d.frame = function (dt, cam, look) {
      var A = out.isles[N]; if (!A.g.visible) return; if (!d.built) raise(N);
      d.glow += ((d.done ? 1 : 0) - d.glow) * Math.min(1, dt * 1.5); if (d.done) { A.starMat.color.set('#ffd566'); A.starMat.emissive.set('#a86a14'); A.starGlow.material.opacity = .62; A.beam.material.opacity = 0; } else dim(A);
      if (P.on) {
        if (how.hidden) { P.t += dt; timers = timers.filter(function (x) { return (x.t -= dt) > 0 || (x.go = true); }); var go = timers.filter(function (x) { return x.go; }); timers = timers.filter(function (x) { return !x.go; }); go.forEach(function (x) { x.f(); }); }
        if (P.on && how.hidden && P.scene === 'play' && !P.hold) M.tick(dt); if (P.on && how.hidden && d.tick) d.tick(P, dt);
        if (P.on && P.scene === 'end') { var L = d.endTime || 3.4, u = P.t / L; if (d.end) d.end(P, Math.min(1, u)); if (u >= 1) P.show = true; if (P.t > L + 1.1 && !P.lit) { P.lit = true; lightUp(); } if (P.t > L + 4.2) { var first = P.first; P.close(); game.pos.set(I.x + I.star[0] + (I.star[0] > 0 ? -1.5 : 1.5), 0, I.z + I.star[1] + 1.5); if (first) game.tip(d.n < ISLE3D.max ? '星星橋亮了' : ISLE3D.bridgeTip(), 4000); } }
      }
      d.live(d.k, dt, clock);
      if (P.on) { var tall = innerHeight > innerWidth, v = d.view, c = tall ? v.tall : v.wide, k = Math.min(1, dt * 3.4); P.v = P.v || new T.Vector3(); P.c = P.c || cam.position.clone(); P.l = P.l || look.clone(); var s = I.star; P.c.lerp(P.show ? P.v.set(I.x + s[0] * .8, 3.2, I.z + s[1] + (tall ? 7 : 5.6)) : P.v.set(I.x + c[0], c[1], I.z + c[2]), k); P.l.lerp(P.show ? P.v.set(I.x + s[0], tall ? 2 : 2.2, I.z + s[1]) : P.v.set(I.x + v.look[0], c[3], I.z + v.look[1]), k);   /* 過關：鏡頭帶去看星星亮起來 */ cam.position.copy(P.c); look.copy(P.l); } else P.c = P.l = null;
    };
  };

  var lit0 = ISLE3D.lit; ISLE3D.lit = function (i, v) { return D[i] && D[i].frame ? D[i].done ? 1 : .88 : lit0(i, v); };
  /* 還沒亮的星星：光柱慢慢一明一暗，遠遠就看得到要去哪裡 */
  function dim(A) { var v = calm ? .5 : .5 + .5 * Math.sin(clock * 2); A.beam.material.opacity = .13 + .1 * v; A.starGlow.material.opacity = .16 + .2 * v; }
  ISLE3D.dim = dim; var greet = -1;
  function goal() { var S = game.S, p = game.pos; if (!S.playing || S.talk || S.quiz) return; for (var k = 3; k < W.ISLES.length; k++) if (Math.hypot(p.x - W.ISLES[k].x, p.z - W.ISLES[k].z) < W.ISLES[k].R - 1.5) { if (greet !== k) { greet = k; if (!flag(k)) game.tip(ISLE3D.seek.hid(k) ? '星星躲起來了，問問動物' : '走到星星旁，把它點亮', 3600); } return; } }
  var tick0 = ISLE3D.growTick;
  ISLE3D.growTick = function (dt, cam, look) {
    tick0(dt, cam, look); clock += dt; quizClock(dt); if (ISLE3D.solo && game.S.playing && !game.S.talk) { var so = ISLE3D.stages[ISLE3D.isle - 1]; if (!so.went) { so.went = true; greet = ISLE3D.isle - 1; $('tip').hidden = true; if (so.make && !so.built && !so.frame) so.make(); so.P.open(); } } goal(); ahead(); out.labels.forEach(function (l) { if (!l.pet && !l.spot && l.act === undefined && l.id !== 'egg') l.act = ''; });   /* 植物：點它看說明，按鈕只留給遊戲 */
    detail(); var r = ISLE3D.reach(game.S.done), k;
    for (k = 3; k < out.bridges.length; k++) { var b = out.bridges[k], o = r > k; if (b.open !== o) { b.open = o; b.t = 0; } }
    if (!game.ride.on && out.far) out.far.forEach(function (m) { var hid = false; for (var k = 3; k <= r; k++) if (Math.abs(m.position.z - W.ISLES[k].z) < 18 && Math.abs(m.position.x - W.ISLES[k].x) < 23) hid = true; m.visible = !hid; });   /* 真的島出現後，同一個位置的遠景圖收起來 */
    mood(dt); D.forEach(function (d) { if (d && d.frame) d.frame(dt, cam, look); });
    anims = anims.filter(function (a) { a.t += dt; a.f(Math.min(1, a.t / a.d)); return a.t < a.d; });
    pops.forEach(function (p) { if (p.t <= 0 && !p.o.visible) return; p.t -= dt; var u = ease(Math.max(0, Math.min(1, p.t, (p.d - p.t) * 1.6))); p.o.visible = p.t > 0; p.o.position.y = p.a + (p.b - p.a) * u + (calm ? 0 : Math.abs(Math.sin(clock * 6)) * .12 * u); });
  };
})();
