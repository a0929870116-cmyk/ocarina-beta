/* isle3d/hides.js：第 5～9 島「找星星」藏在哪裡（手寫檔，1/1 使用者看過第 4 島說可以，套到後面的島）。規則、鏡頭、箭頭都在 seek.js。
   每座島藏的東西不同，三個線索也用不同的聽法：第 5 島回音、第 6 島連唱兩聲、第 7 島往上滑、第 8 島拉長音、第 9 島爬三個音。
   spots：[x, z, 唱的音, 唱法]，第一個是星星、第二個長得一樣但唱法不同（第三個線索才分得出來），後兩個長相就不一樣。
   東西的顏色都要和背景差很多，才認得出來（第 4 島的白雲就是這樣找不到的）。 */
(function () {
  'use strict';
  var T = window.THREE, W = window.World; if (!T || !W || !ISLE3D.seek) return; var SP = window.SPECIES, PI = Math.PI;
  function part(geo, m, p, x, y, z, s) { var o = W.mesh(geo, m, p, x || 0, y || 0, z || 0); if (s) o.scale.set(s[0], s[1], s[2]); return o; }
  function halo(o, c, s, y, a) { var q = W.glow(c, s, a || .35); q.position.y = y; o.add(q); return q; }
  function petals(o, m, n, l, w, y, tilt, cup, r0) { for (var k = 0; k < n; k++) { var b = part(SP.petal(l, w, cup, .55, .9), m, o, Math.sin(k / n * 2 * PI) * (r0 || 0), y, Math.cos(k / n * 2 * PI) * (r0 || 0)); b.rotation.order = 'YXZ'; b.rotation.set(tilt, k / n * 2 * PI, 0); } }
  function star(o, x, y, z, s, c, i, lie) { var m = part(W.starGeo(s, s * .3), W.mat(c, i, { map: null, emissive: c, emissiveIntensity: .25 }), o, x, y, z); if (lie) m.rotation.set(-PI / 2, 0, x); return m; }

  var D = {
    /* 山谷河流：發光的大新芽，像一顆捲起來的蛋 */
    5: { name: '發光的大新芽', act: '看看芽裡', miss: '這棵沒有，再問問螢火蟲', say: ['星星躲在發光的新芽裡', '是黃綠色的那種新芽', '唱完會有回音的那棵'], y: .14,
      spots: [[-3.6, -.9, 5, 'echo'], [-6, 1.5, 5], [2.4, 4.4, 3], [-3.1, 5.3, 1]], help: [[-1.9, 3.3], [2.2, 7]],
      make: function (o, i, k) {
        var two = k < 2, body = W.mat(two ? '#d4ff7a' : '#8ff0c0', i, { map: null, emissive: two ? '#8fd42a' : '#2fc48a', emissiveIntensity: .55, roughness: .5 }), leaf = W.mat('#4d9a5c', i, { side: T.DoubleSide }), egg = part(new T.SphereGeometry(.62, 26, 20), body, o, 0, .78, 0, [1, 1.22, 1]); petals(o, leaf, 6, 1.1, .6, .08, -1, .5, .44);
        var P = []; for (var n = 0; n <= 26; n++) { var a = n / 26 * (two ? 11 : 4.5), r = .3 * (1 - n / 34); P.push(new T.Vector3(.3 - Math.cos(a) * r, 1.62 + Math.sin(a) * r, 0)); } P.unshift(new T.Vector3(0, 1.45, 0)); part(new T.TubeGeometry(new T.CatmullRomCurve3(P), 50, .055, 8), leaf, o); halo(o, two ? '#d8ff8a' : '#9dffd6', 3, .9, .4); return egg;
      } },
    /* 燈籠森林：放在地上的大燈籠 */
    6: { name: '大燈籠', act: '看看燈籠裡', miss: '這盞沒有，再問小蘑菇怪', say: ['星星躲在地上的大燈籠裡', '是紅白條紋的燈籠', '連唱兩聲的那一盞'], y: .04,
      spots: [[5.6, -2.6, 3, 'two'], [6.1, 2.5, 3], [-3.6, -.2, 5], [-3.2, 6.2, 1]], help: [[1.5, 5.8], [-6, 1.5]],
      make: function (o, i, k) {
        var st = k < 2, t = W.tex(W.canvas(256, 128, function (c) { for (var n = 0; n < 12; n++) { c.fillStyle = st ? n % 2 ? '#fff6e6' : '#ee4b4b' : n % 2 ? '#5fa8f2' : '#4a90e2'; c.fillRect(n * 256 / 12, 0, 22, 128); } c.fillStyle = 'rgba(60,20,20,.16)'; for (n = 0; n < 9; n++) c.fillRect(0, n * 15, 256, 2); })), gold = W.mat('#e8b64a', i, { map: null, emissive: '#6a4408' }), q;
        part(new T.SphereGeometry(.8, 28, 20), W.mat('#ffffff', i, { map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: .42, roughness: .6 }), o, 0, .92, 0, [1, .88, 1]); [.25, 1.6].forEach(function (y) { part(new T.CylinderGeometry(.36, .36, .14, 20), gold, o, 0, y, 0); }); part(new T.TorusGeometry(.2, .035, 8, 20), gold, o, 0, 1.84, 0); part(new T.CylinderGeometry(.5, .58, .16, 20), W.mat('#8a5a3c', i), o, 0, .1, 0); q = halo(o, st ? '#ffb27a' : '#9cc8ff', 3.4, .95, .42); return q;
      } },
    /* 星系燈塔：大水晶，有的繞著小星星 */
    7: { name: '大水晶', act: '看看水晶裡', miss: '這顆沒有，再問小貓頭鷹', say: ['星星躲在粉紅大水晶裡', '小星星會繞著它轉', '聲音往上滑的那一顆'], y: .02,
      spots: [[4.2, -2.6, 5, 'up'], [5.3, .3, 5, 'down'], [-5, .1, 3], [4.2, 6.1, 1]], help: [[-2, 3.3], [1.9, 5.6]],
      make: function (o, i, k, s) {
        var m = W.mat('#ff9fd4', i, { map: null, emissive: '#e0409a', emissiveIntensity: .42, roughness: .18, flatShading: true }), m2 = W.mat('#ffc6ea', i, { map: null, emissive: '#d860b0', emissiveIntensity: .4, roughness: .18, flatShading: true });
        [[0, 0, .42, 1.5, 0, 0], [.5, .08, .27, .95, -.32, .1], [-.48, .12, .29, 1.05, .3, .1], [.1, .46, .24, .75, .05, .36], [-.1, -.4, .26, 1, 0, -.3]].forEach(function (c, n) { var g = new T.Group(); g.position.set(c[0], 0, c[1]); g.rotation.set(c[5], n, c[4]); o.add(g); part(new T.CylinderGeometry(c[2], c[2] * .8, c[3], 6), n % 2 ? m2 : m, g, 0, c[3] / 2, 0); part(new T.ConeGeometry(c[2], c[2] * 1.5, 6), n % 2 ? m2 : m, g, 0, c[3] + c[2] * .75, 0); }); halo(o, '#ffb0e0', 3.2, 1, .42);
        if (k < 2) { var r = new T.Group(); r.position.y = 1.15; o.add(r); for (var n = 0; n < 5; n++) { var a = n / 5 * 2 * PI; star(r, Math.cos(a) * 1.15, Math.sin(n * 2.4) * .22, Math.sin(a) * 1.15, .2, '#ffd75e', i); } s.live = function (t) { r.rotation.y = t * 1.1; r.children.forEach(function (c) { c.rotation.y = -t * 1.1; }); }; s.keep = [r]; }
      } },
    /* 海灘：半開的大扇貝 */
    8: { name: '大貝殼', act: '看看貝殼裡', miss: '這個沒有，再問寄居蟹', say: ['星星躲在紫色大貝殼裡', '旁邊趴著三隻海星', '唱得最久的那一個'], y: .02,
      spots: [[-4, -1.2, 5, 'long'], [-1.7, -3.5, 5, 'short'], [-3.7, 7, 3], [-2.3, 4.3, 1]], help: [[1.1, 2.9], [1, -3.5]],
      make: function (o, i, k) {
        var G = new T.SphereGeometry(1, 72, 14, 0, 2 * PI, 0, PI / 2), p = G.attributes.position; for (var n = 0; n < p.count; n++) { var x = p.getX(n), y = p.getY(n), z = p.getZ(n), r = Math.hypot(x, z), a = Math.atan2(x, z), f = .55 + .45 * Math.cos(a * .5), e = 1 + .07 * Math.cos(a * 15) * r; p.setXYZ(n, x * f * e * .95, y * .36 * (1 + .12 * Math.cos(a * 15) * r), (z * f * e + .35) * .9); } G.computeVertexNormals();
        var m = W.mat('#7a3ff0', i, { map: null, emissive: '#3a10a0', emissiveIntensity: .3, roughness: .35, side: T.DoubleSide }), m2 = W.mat('#c98aff', i, { map: null, emissive: '#6a30b0', emissiveIntensity: .25, side: T.DoubleSide }), g = new T.Group(); g.position.set(0, .36, -.1); g.rotation.x = .12; g.scale.setScalar(1.25); o.add(g); part(G, m, g, 0, 0, -.3).rotation.x = -.62 ; var b = part(G, m2, g, 0, .02, -.3); b.scale.y = -.8; part(new T.SphereGeometry(.24, 18, 14), W.mat('#fffbe8', i, { map: null, emissive: '#ffe0a0', emissiveIntensity: .5, roughness: .2 }), g, 0, .16, .55); halo(o, '#d0b0ff', 3, .6, .36);
        if (k < 2) [[-1.15, .55], [1.2, .5], [.35, 1.25]].forEach(function (q, n) { star(o, q[0], .1, q[1], .34, ['#ff8a4c', '#ff6f7d', '#ffb347'][n], i, true); });
      } },
    /* 音符花園：還沒開的大花苞 */
    9: { name: '大花苞', act: '看看花苞裡', miss: '這朵沒有，再問問蜜蜂', say: ['星星躲在沒開的大花苞裡', '是藍色的花苞', '唱三個音、往上爬的那朵'], y: .22,
      spots: [[3.9, -1.9, 1, 'three'], [4.7, 2.2, 1], [-5, .8, 5], [-.1, 6.5, 3]], help: [[1.9, 4.3], [-5.3, 2.9]],
      make: function (o, i, k) {
        var c = k < 2 ? ['#4f9dff', '#8cc4ff', '#1d5fd0'] : ['#ffb03a', '#ffd27a', '#c86a10'], m = W.mat(c[0], i, { map: null, side: T.DoubleSide, emissive: c[2], emissiveIntensity: .3 }), m2 = W.mat(c[1], i, { map: null, side: T.DoubleSide, emissive: c[2], emissiveIntensity: .25 }), leaf = W.mat('#5c9c50', i, { side: T.DoubleSide });
        part(new T.CylinderGeometry(.09, .13, .5, 9), leaf, o, 0, .25, 0); part(new T.SphereGeometry(.56, 24, 18), m, o, 0, 1.05, 0, [1, 1.25, 1]); part(new T.ConeGeometry(.3, .55, 18), m, o, 0, 1.85, 0); petals(o, m2, 5, 1.35, .95, .5, -1.08, .62, .42); petals(o, leaf, 5, .7, .36, .36, -.85, .1, .34); petals(o, leaf, 4, 1.05, .42, .06, -.35, -.2, .1); halo(o, c[1], 3, 1.1, .36);
      } }
  };
  Object.keys(D).forEach(function (n) {
    var q = D[n], i = n - 1, d = ISLE3D.stages[i]; if (!d) return; ISLE3D.seek.on(i); var b0 = d.build;
    d.build = function (k) {
      b0(k); var main = ISLE3D.pal.list.filter(function (p) { return p.i === i; })[0];
      var spots = q.spots.map(function (p, j) { var o = new T.Group(), s = { x: p[0], z: p[1], r: .85, v: p[2], how: p[3], o: o, top: 2.3 }; o.position.set(p[0], W.bump(p[0], p[1]), p[1]); k.g.add(o); q.make(o, i, j, s); SP.bake(o, s.keep || []); return s; });
      /* 藏東西的地方，正前方的花草收掉，不要擋住 */
      var M = new T.Matrix4(), O = new T.Matrix4().makeScale(0, 0, 0); k.g.traverse(function (m) { if (!m.isInstancedMesh || !/^(plant|Flower|Clover|Mushroom|Grass_Wispy)/.test(m.name)) return; var hit = false; for (var n = 0; n < m.count; n++) { m.getMatrixAt(n, M); var e = M.elements; if (e[13] < .8 && spots.some(function (s) { var x = e[12] - s.x, z = e[14] - s.z; return Math.hypot(x, z) < 1.5 || Math.abs(x) < 1.1 && z > 0 && z < 2.4; })) { m.setMatrixAt(n, O); hit = true; } } if (hit) m.instanceMatrix.needsUpdate = true; });
      var more = q.help.map(function (p) { var g = main.g.clone(true); g.position.set(p[0], q.y, p[1]); k.g.add(g); var l = d.label({ x: p[0], z: p[1], h: 1.5, r: 2.4, n: main.label.n, f: main.label.f, pet: g, id: main.label.id }); return ISLE3D.pal.add({ i: i, label: l, g: g, size: (main.size || 1) * .82, home: p, wall: k.wall(p[0], p[1], .42), mid: (main.mid || .55) * .85, y: q.y }); });
      ISLE3D.seek.add({ i: i, spots: spots, pair: [1, 0], pets: [more[0], main, more[1]], say: q.say, name: q.name, act: q.act, miss: q.miss });
    };
  });
})();
