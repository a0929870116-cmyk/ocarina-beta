/* isle3d/seek.js：星星一開始藏起來，問島上的動物、用聽和看把它找出來（手寫檔，1/1 使用者提議；先做第 4 島，喜歡再套到第 5～9 島）。
   每座島有幾個會唱歌的地方，各唱一個音；只有離主角最近的那個會唱，所以不會好幾個音一起響。
   每隻動物只講一個線索，合起來才知道是哪一個。和第 1 島的捉迷藏不同：那裡比遠近，這裡比線索和音的高低。
   不會卡住：45 秒還沒找到，精靈帶路；「關卡」也可以直接到。找到過就記住，下次星星直接看得到。
   用法：ON 加島的編號，蓋島時呼叫 ISLE3D.seek.add({ i, spots: [{ x, z, r, v 唱的音, o 模型 }]（第一個就是星星的位置）, pets: [PAL 的角色], say: [每隻的線索], act, name, miss, tip }) */
(function () {
  'use strict';
  var T = window.THREE, W = window.World; if (!T || !W || !ISLE3D.pal) return;
  var ON = [3], Q = {}, clock = 0, hum = 0, hush = 0, wait = 0, mark = {};
  function key(i) { return 'ocarina3d-f' + (i + 1); }
  function found(i) { if (mark[i] === undefined) mark[i] = ISLE3D.store.getItem(key(i)) == 1; var g = ISLE3D.stages[i]; return mark[i] || !!(g && g.done); }
  function hid(i) { return ON.indexOf(i) >= 0 && !found(i); }
  function at(i, x, y, z) { return new T.Vector3(W.ISLES[i].x + x, y, W.ISLES[i].z + z); }
  function sing(q, s) { s.b = .6; game.tone(s.v, 0, .55, .17); }
  function peek(q, k) {   /* 看看裡面：不是這個就晃一晃，再聽聽看 */
    var s = q.spots[k]; if (!hid(q.i)) return; game.wake(); if (!k) return reveal(q.i); s.b = 1.2; hush = 2.6; game.tone(s.v, 0, .25, .14); game.burst(at(q.i, s.x, 1, s.z), 16); game.tip(q.miss, 2600);
  }
  function reveal(i, quiet) {
    if (!hid(i)) return; mark[i] = true; ISLE3D.store.setItem(key(i), 1); var q = Q[i], A = game.world.isles[i]; show(i); if (q) { q.t = 0; q.labels.forEach(function (l) { l.hide = true; }); } if (quiet) { if (q) q.t = 9; return; }
    var I = W.ISLES[i]; game.burst(at(i, I.star[0], 1.4, I.star[1]), 80); [1, 3, 5, 8].forEach(function (n, k) { game.bell(n, k * .13, .11); }); game.tip('找到星星了，把它點亮', 3600); game.jump(); A.star.parent.scale.setScalar(.01);
  }
  function show(i) { var A = game.world.isles[i], v = !hid(i); A.star.parent.visible = v; game.world.labels.forEach(function (l) { if (l.id === 'star' + (i + 1)) l.hide = !v; }); }
  function here() { var p = game.pos; for (var k = 0; k < ON.length; k++) { var I = W.ISLES[ON[k]]; if (I && Math.hypot(p.x - I.x, p.z - I.z) < I.R) return ON[k]; } return -1; }
  function card(i) { var I = W.ISLES[i]; return { s: { name: '找星星', pic: 'spot-seek' + (i + 1) + '.jpg', x: I.star[0], z: I.star[1], r: 2.7, at: [I.star[0] + (I.star[0] > 0 ? -.9 : .9), I.star[1] + 1.9], go: function () { reveal(i); } }, x: I.x + I.star[0] + (I.star[0] > 0 ? -.9 : .9), z: I.z + I.star[1] + 1.9 }; }

  ISLE3D.seek = {
    hid: hid, reveal: reveal, card: card,
    /* 羅盤：星星藏著時，指向還沒問過的動物 */
    ask: function (i) { var q = Q[i]; if (!q || !hid(i)) return null; var p = q.pets.find(function (p) { return !p.asked; }) || q.pets[0]; return p.label; },
    add: function (q) {
      Q[q.i] = q; q.t = 9; q.labels = q.spots.map(function (s, k) { s.b = 0; s.w = { x: W.ISLES[q.i].x + s.x, z: W.ISLES[q.i].z + s.z, r: k || hid(q.i) ? s.r : -9 }; game.world.obstacles.push(s.w); ISLE3D.pal.targets.push({ g: s.o, mid: .5, tap: function () { game.wake(); if (hid(q.i) && Math.hypot(game.pos.x - s.w.x, game.pos.z - s.w.z) < s.r + 2) peek(q, k); else if (s.o.visible) sing(q, s); } });
        var l = { i: q.i, x: s.x, z: s.z, h: 1.7, r: s.r + 1.6, n: q.name, id: 'seek' + k, act: q.act, hide: !hid(q.i), spot: { run: function () { peek(q, k); } } }; game.world.labels.push(l); return l; });
      if (!hid(q.i)) q.spots[0].o.visible = false;
      q.pets.forEach(function (p, k) { p.ask = function () { if (!hid(q.i)) return null; p.asked = true; hush = 2.4; return q.say[k]; }; });
    }
  };

  var tick0 = ISLE3D.growTick;
  ISLE3D.growTick = function (dt, cam, look) {
    tick0(dt, cam, look); clock += dt; var S = game.S; ON.forEach(function (i) { if (game.world.isles[i]) { var g = ISLE3D.stages[i]; if (hid(i) && g && (g.P && g.P.on || ISLE3D.sheep && i === 3 && ISLE3D.sheep.on)) reveal(i, true); show(i); } });
    Object.keys(Q).forEach(function (i) {   /* 找到那一刻：蓋住的東西散開，星星彈出來 */
      var q = Q[i], s0 = q.spots[0], A = game.world.isles[i]; if (q.t < 2) { q.t += dt; var u = Math.min(1, q.t / 1.1), e = 1 - Math.pow(1 - u, 3) * Math.cos(u * 9); A.star.parent.scale.setScalar(q.t >= 2 ? 1 : Math.max(.01, e)); s0.o.scale.setScalar(Math.max(.001, 1 + Math.sin(u * 3.14) * .25 - u)); if (u >= 1) s0.o.visible = false; } s0.w.r = hid(+i) ? s0.r : -9;
      q.spots.forEach(function (s, k) { s.b = Math.max(0, s.b - dt); if (!k && q.t < 2) return; var v = s.b > 0 ? Math.sin(Math.min(1, s.b / .6) * 3.1416) : 0; s.o.scale.set(1 + v * .07, 1 + v * .13, 1 + v * .07); s.o.rotation.z = s.b > .6 ? Math.sin(clock * 34) * .07 : 0; });
    });
    hush = Math.max(0, hush - dt); var i = here(), q = Q[i]; if (i < 0 || !q || !hid(i) || !S.playing || S.talk || S.quiz) { if (i < 0) wait = 0; return; }
    wait += dt; if (wait > 45 && !ISLE3D.goal()) { wait = 0; ISLE3D.goTo(card(i)); game.tip('精靈聽到了，跟著牠走', 4000); }
    var best = null, bd = 4.6; q.spots.forEach(function (s) { var d = Math.hypot(game.pos.x - s.w.x, game.pos.z - s.w.z); if (d < bd) { bd = d; best = s; } });
    if (best && !hush && (hum -= dt) <= 0) { hum = 1.7; sing(q, best); }
  };
})();
