/* isle3d/spots.js：島上的小關卡入口（手寫檔，不會被同步蓋掉）。
   小關卡本體只有一份，放在各自的資料夾；這裡只在島上擺入口，走近按按鈕就在上面開一層，關掉回到原地。
   要加新的小關卡：在 SPOTS 加一筆，model 畫它的樣子，at 是選關卡後帶路的終點（站的位置），pic 是圖卡。每座島最多 2～3 個，第 1 島（石陣、小火車、五線譜）已滿。 */
(function () {
  'use strict';
  var T = window.THREE, W = window.World, busy = false; if (!W || !T) return;

  function train(g, i) {
    var m = function (geo, c, x, y, z) { return W.mesh(geo, W.mat(c, i), g, x, y, z); }, box = function (a, b, c) { return new T.BoxGeometry(a, b, c); };
    [-.28, .28].forEach(function (z) { m(box(2.5, .05, .06), '#8c7a6a', 0, .1, z); });
    for (var k = -4; k < 5; k++) m(box(.12, .05, .86), '#7a5638', k * .28, .06, 0);
    m(box(1.1, .12, .56), '#5a4a6e', .5, .34, 0);                                   /* 車頭 */
    var b = m(new T.CylinderGeometry(.24, .24, .7, 18), '#d9604c', .66, .62, 0); b.rotation.z = Math.PI / 2;
    m(box(.44, .74, .54), '#d9604c', .16, .76, 0); m(box(.56, .08, .66), '#f2c463', .16, 1.16, 0); m(box(.24, .24, .56), '#fff0c8', .16, .9, 0);
    m(new T.CylinderGeometry(.11, .07, .32, 12), '#5a4a6e', .82, .98, 0);
    m(box(.86, .4, .54), '#7fb2d8', -.68, .56, 0); m(box(.94, .07, .62), '#f2c463', -.68, .78, 0);   /* 車廂 */
    [[-.92, .13], [-.44, .13], [.18, .16], [.76, .13]].forEach(function (w) { [-.3, .3].forEach(function (z) { var o = m(new T.CylinderGeometry(w[1], w[1], .07, 16), '#f2c463', w[0], w[1] + .12, z); o.rotation.x = Math.PI / 2; }); });
  }
  function staff(g, i) {   /* 兩根木樁拉五條線，上面三顆音符越走越高 */
    [-1, 1].forEach(function (x) { var p = W.mesh(new T.CylinderGeometry(.06, .08, 1.5, 10), W.mat('#7a5638', i), g, x, .75, 0); p.castShadow = true; });
    for (var k = 0; k < 5; k++) { var l = W.mesh(new T.CylinderGeometry(.022, .022, 2, 8), W.mat('#fff4dc', i), g, 0, .5 + k * .2, 0); l.rotation.z = Math.PI / 2; }
    [[-.55, .5, '#7fb2d8'], [0, .9, '#f2c463'], [.55, 1.3, '#f08a7c']].forEach(function (n) {
      var o = W.mesh(new T.SphereGeometry(.13, 18, 14), W.mat(n[2], i), g, n[0], n[1], .05); o.scale.set(1.2, 1, .7);
      W.mesh(new T.CylinderGeometry(.022, .022, .5, 8), W.mat(n[2], i), g, n[0] + .13, n[1] + .27, .05);
    });
  }
  var SPOTS = [{ isle: 1, x: 8.6, z: 5.2, turn: -.35, r: 2.2, h: 1.9, wall: 1.15, name: '音符小火車', pic: 'spot-train.jpg', at: [7.2, 6.5], act: '上車', url: '../train/index.html', hide: '#back', model: train },
    { isle: 1, x: -7.6, z: 7.9, turn: .45, r: 2.1, h: 1.9, wall: .9, name: '走進五線譜', pic: 'spot-staff.jpg', at: [-6.3, 9], act: '走進去', url: '../staff/index.html', hide: '#back', model: staff }];

  var build = W.build;
  W.build = function (scene) {
    var out = build.apply(this, arguments);
    out.isles[2].g.visible = false;   /* 第 3 島走近了才畫（見 edgeTip），省手機效能 */
    /* 第 1 島放大後，外圈補上樹和花叢 */
    var g0 = out.isles[0].g, put = function (n, L, tint) { W.kit(g0, 0, n, L.map(function (p) { return W.at(p[0], p[1], p[2], p[0], -.1); }), tint); };
    var TR = [[-11.4, -5.6, .95], [11.2, -5.2, 1], [-11.8, 1, .8], [12, 2, .85], [-6.6, -11, .95], [6.4, -11.2, 1], [11.6, 7, .62], [-11.6, 7, .62]];
    put('CommonTree_1', TR.filter(function (_, k) { return k % 2; }), '#cfe0a8'); put('CommonTree_5', TR.filter(function (_, k) { return !(k % 2); }), '#bfe0b0');
    TR.forEach(function (p) { out.obstacles.push({ x: p[0], z: p[1], r: .7 * p[2] }); });
    put('Pine_1', [[-9.6, -8.4, .7], [9.4, -8.6, .66], [-4.5, -12.4, .6], [4.7, -12.2, .66]]); put('Bush_Common_Flowers', [[-10.4, 9.2, .8], [10.6, 9, .8], [4.4, 12, .7], [-12.4, -1.6, .9]]); put('Bush_Common', [[-4.6, 12.2, .7], [12.6, -1.4, .9], [9, 10.6, .6], [-9.6, 10.6, .6]]);
    SPOTS.forEach(function (s, k) {
      var i = s.isle - 1, I = W.ISLES[i], g = new T.Group(); if (s.isle > ISLE3D.max) return;
      g.position.set(I.x + s.x, W.bump(s.x, s.z), I.z + s.z); g.rotation.y = s.turn; s.model(g, i); scene.add(g);
      out.obstacles.push({ x: I.x + s.x, z: I.z + s.z, r: s.wall });
      out.labels.push({ i: i, x: s.x, z: s.z, h: s.h, r: s.r, n: s.name, f: 8 + k, id: 'spot' + k, act: s.act, spot: s });
    });
    return out;
  };

  var css = document.createElement('style');
  css.textContent = '#note{background:none;border:0;outline:0;box-shadow:none;padding:0 8px;font-size:19px;font-weight:700;color:#fffaf0;text-shadow:0 0 3px #2b2350,0 1px 4px #2b2350,0 0 12px #2b2350cc}#note small{display:none}#note.tap{pointer-events:auto;cursor:pointer;min-height:44px;display:flex;align-items:center}#note.tap[hidden]{display:none}#spot{position:fixed;inset:0;z-index:20;display:flex;flex-direction:column;background:#8d86cb}#spot iframe{flex:1;min-height:0;width:100%;border:0;display:block}'
    + '#spot .bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:6px 14px;background:var(--paper);border-bottom:1px solid var(--gold);font-size:17px}#spot .btn{height:44px;min-width:0;padding:0 14px;font-size:16px}';
  document.head.appendChild(css);
  ISLE3D.isBusy = function () { return busy; };   /* 開著小關卡時，3D 島停止計算和繪圖，手機才不會同時跑兩個 3D */
  ISLE3D.open = function (s) {
    if (s.run) return s.run();   /* 不開小關卡、直接在島上演的（grow.js 的水晶夜燈） */
    if (busy) return; busy = true;
    var d = document.createElement('div'); d.id = 'spot'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', s.name);
    d.innerHTML = '<div class="bar"><span></span><button type="button" class="btn">回島上</button></div><iframe allow="autoplay"></iframe>';
    d.querySelector('span').textContent = s.name; d.querySelector('iframe').title = s.name; d.querySelector('iframe').src = s.url;
    /* 小關卡自己的「‹ 遊樂場」收起來，免得在島上按了跑去別的地方 */
    d.querySelector('iframe').onload = function () { try { var e = s.hide && this.contentDocument.querySelector(s.hide); if (e) e.style.display = 'none'; } catch (x) { } };
    d.querySelector('button').onclick = function () { d.remove(); busy = false; };
    document.body.appendChild(d);
  };

  /* ----- 「關卡」：平常收成一顆按鈕，點開從下面滑出一排圖；選了以後精靈帶路，路上浮著一排星星，自己走過去，碰到就唱一個音 ----- */
  var css2 = document.createElement('style');
  css2.textContent = '#gob{pointer-events:auto;height:44px;min-width:0;padding:0 14px;font-size:16px;margin-left:auto}.guiding #gob{visibility:hidden}'
    /* 上方只留「回地圖」「關卡」，羅盤排在中間；音樂和「？」收進關卡面板 */
    + '#place{display:none}#compass{top:15px;transform:scale(.74);transform-origin:50% 0}#tip{top:88px}'
    + '#gom{z-index:6;display:block;padding:0;background:#2b306a33;overflow:hidden}#gom .plate{position:absolute;left:50%;bottom:0;transform:translateX(-50%);width:min(560px,100%);padding:14px 18px calc(18px + env(safe-area-inset-bottom,0px));border-radius:14px 14px 0 0;border-width:1px 0 0;outline:0;text-align:left;animation:gomup .22s ease-out}'
    + '@keyframes gomup{from{transform:translate(-50%,40px);opacity:0}}@media(prefers-reduced-motion:reduce){#gom .plate{animation:none}}'
    + '#gom .gtop{display:flex;align-items:center;gap:2px;margin-bottom:10px}#gom h2{margin:0 auto 0 0;font-size:20px;font-weight:500;line-height:44px}'
    + '#gom .gtop button{position:static;width:44px;height:44px;margin:0;padding:10px;border:0;outline-width:0;background:none;box-shadow:none}#gom .gtop button:focus-visible{outline:2px solid var(--gold);outline-offset:-4px}#gom .gtop svg{width:24px;height:24px;display:block}'
    + '#gol{display:grid;grid-template-columns:1fr 1fr;gap:12px}#gol button{padding:0;border:0;background:none;text-align:center;font-size:17px;line-height:1.4;letter-spacing:.02em}#gol button:active{transform:translateY(2px)}'
    + '#gol img{display:block;width:100%;aspect-ratio:14/9;object-fit:cover;border-radius:10px;margin-bottom:5px}'
    + '#gol .gonext{grid-column:1/-1;height:48px;padding:0 14px;border:1px solid var(--gold);background:var(--gold);color:#3A2A1A}'
    + '@media(max-width:360px){#compass{transform:scale(.56)}#gol{gap:8px}#gol button{font-size:15px;letter-spacing:0}}'
    + '@media(max-height:480px),(min-width:560px){#gol{grid-template-columns:repeat(4,minmax(0,1fr))}}@media(max-height:480px){#gol img{aspect-ratio:auto;height:110px}}';
  document.head.appendChild(css2);
  var el = function (tag, id, cls, html) { var e = document.createElement(tag); e.id = id; e.className = cls; e.innerHTML = html; e.hidden = true; document.body.appendChild(e); return e; };
  var gob = el('button', 'gob', 'btn', '關卡'),
    gom = el('div', 'gom', 'cover', '<div class="plate"><div class="gtop"><h2>想去哪裡？</h2><button type="button" class="gx" aria-label="關閉"><svg viewBox="0 0 24 24"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div><div id="gol"></div></div>');
  var gx = gom.querySelector('.gx'); gx.before(document.getElementById('mute'), document.getElementById('guide')); document.getElementById('hud').append(gob);
  gob.type = 'button'; gom.setAttribute('role', 'dialog'); gom.setAttribute('aria-label', '選關卡');

  function at(z) { return z > -16 ? 0 : z > -44 ? 1 : Math.min(W.ISLES.length - 1, Math.max(2, Math.round((-57 - z) / 30) + 2)); }   /* 這個 z 在哪座島：島和島大約隔 30 */
  function places() {   /* 主線一張（星星→石陣→再玩一次，看進度帶到對的地方），再加這座島的小關卡 */
    var S = game.S, p = game.pos, n = 0; W.ISLES.forEach(function (I, i) { if (i < ISLE3D.max && Math.hypot(p.x - I.x, p.z - I.z) < Math.hypot(p.x - W.ISLES[n].x, p.z - W.ISLES[n].z)) n = i; });
    var I = W.ISLES[n], done = S.done > n, ring = !n && !done && S.heard, star = n === 1 ? [3.4, -1.9] : [I.star[0], I.star[1] + 2.3];   /* 第 2 島星星前面是湖，站右邊 */
    var G = ISLE3D.stages[n]; if (G && ISLE3D.seek.hid(n)) return [ISLE3D.seek.card(n)]; if (G) return [{ s: { name: '點亮星星', pic: G.pic, star: 1 }, x: I.x + I.star[0] + (I.star[0] > 0 ? -.9 : .9), z: I.z + I.star[1] + 1.9 }];
    var bank = n === 1 && !S.crossed;   /* 第 2 島要先踩音石過河，才到得了星星 */
    return [{ name: bank ? '踩音石過河' : n ? '點亮星星' : '點亮石陣', pic: bank ? 'spot-river.jpg' : 'spot-star' + (n + 1) + '.jpg', at: ring ? [2.1, -5] : bank ? [3.9, 5.5] : star, star: 1 }]
      .concat(SPOTS.filter(function (s) { return s.isle === n + 1; }), friends(n), ISLE3D.extra ? ISLE3D.extra(n) : []).map(function (s) { return { s: s, x: I.x + s.at[0], z: I.z + s.at[1] }; });
  }
  /* 月亮魚、彩色小鳥的小關卡：走近只互動，從「關卡」選了才玩；走到旁邊就自動開始 */
  function friends(n) {
    var id = [0, 'fish', 'bird'][n], l = id && game.world.labels.find(function (l) { return l.id === id; }); if (!l || n === 1 && !game.S.crossed) return [];
    return [{ isle: n + 1, name: n === 1 ? '月亮魚跳高低' : '小鳥唱回家', pic: 'spot-' + id + '.jpg', x: l.x, z: l.z, r: 2.6, at: n === 1 ? [l.x + 2.6, l.z + .1] : [l.x + 1.35, l.z + .9], go: function () { if (!game.S.quiz && !game.S.talk) game.talk(l); } }];
  }
  function close() { gom.hidden = true; }
  /* 帶路：goal 是終點，trail 是路上的星星（繞開樹和石頭），碰到依序唱〈小星星〉 */
  var goal = null, trail = [], pool = [], SONG = [1, 1, 5, 5, 6, 6, 5, 4, 4, 3, 3, 2, 2, 1], STEP = 1.35, clock = 0;
  function star(k) {
    if (!pool[k]) {
      var g = new T.Group(), m = new T.Mesh(W.starGeo(.3, .08), new T.MeshBasicMaterial({ color: '#ffb327', fog: false })), h = W.glow('#ffc861', 1.5, .5);
      g.add(m, h); game.world.isles[0].g.parent.add(g); pool[k] = g;
    }
    return pool[k];
  }
  function clear() { goal = null; trail = []; pool.forEach(function (g) { g.visible = false; }); }
  function goTo(q) {
    ISLE3D.hideStop();
    close(); clear(); goal = new T.Vector3(q.x, 0, q.z); goal.spot = q.s.star ? null : { x: q.x - q.s.at[0] + q.s.x, z: q.z - q.s.at[1] + q.s.z, r: q.s.r, go: q.s.go }; if (q.s.star) game.S.armed = true;
    var p = game.pos, L = [{ x: p.x, z: p.z }], G = ISLE3D.stages[at(p.z)], O = W.ISLES[at(p.z)], dn = q.z < p.z;   /* 有小路的島（lane）順著路走，才過得了橋 */
    if (G && G.lane) G.lane.map(function (v) { return { x: O.x + v[0], z: O.z + v[1] }; }).filter(function (v) { return dn ? v.z < p.z - .7 && v.z > q.z + .7 : v.z > p.z + .7 && v.z < q.z - .7; }).sort(function (a, b) { return dn ? b.z - a.z : a.z - b.z; }).forEach(function (v) { L.push(v); }); L.push(q);
    var d = 0; L.forEach(function (v, k) { if (k) d += Math.hypot(v.x - L[k - 1].x, v.z - L[k - 1].z); }); var n = Math.floor(d / STEP); if (n < 1) return;
    var along = function (w) { for (var k = 1; k < L.length; k++) { var a = L[k - 1], b = L[k], e = Math.hypot(b.x - a.x, b.z - a.z); if (w <= e || k === L.length - 1) { var u = Math.min(1, w / (e || 1)); return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u }; } w -= e; } };
    for (var k = 1; k <= n; k++) {
      var c = along(d * k / n);
      game.world.obstacles.forEach(function (o) { var a = c.x - o.x, b = c.z - o.z, e = Math.hypot(a, b) || .01, r = o.r + .6; if (o.r > 0 && e < r) { c.x = o.x + a / e * r; c.z = o.z + b / e * r; } });
      c.g = star(k - 1); c.g.visible = true; var I = W.ISLES[at(c.z)]; c.y = W.bump(c.x - I.x, c.z - I.z) + .72; c.g.position.set(c.x, c.y, c.z); c.n = SONG[(k - 1) % SONG.length]; trail.push(c);
    }
    game.tip('跟著星星走，碰碰看', 3200);
  }
  ISLE3D.goTo = goTo; ISLE3D.goal = function () { return goal; };
  ISLE3D.next = function () { return trail[0] || goal; };
  var told = false;
  function edgeTip() {   /* 走到星星橋的位置，橋卻還沒通：說清楚為什麼 */
    var p = game.pos, S = game.S, i = ISLE3D.aim(S.done), I = i < ISLE3D.max - 1 && W.ISLES[i], end = I && Math.hypot(p.x - I.x, p.z - I.z) > I.R - 3 && p.z < I.z - I.R * .7;
    if (end && !told && game.S.playing) game.tip(!i && S.heard ? '先去石陣吹完歌，橋就會出現' : '點亮這座島，橋就會出現', 3600); told = end;
    var all = game.ride.on || game.ride.wind || game.fin.on, v = game.world.isles;   /* 騎龍和結尾會看到三座島；平常只畫附近的 */
    v[0].g.visible = all || p.z > -23; v[1].g.visible = all || p.z > -62; v[2].g.visible = all || p.z < -20 && p.z > -82; var r = ISLE3D.reach(S.done); for (var k = 3; k < v.length; k++) v[k].g.visible = !all && k <= r && p.z - W.ISLES[k].z < 41 && W.ISLES[k].z - p.z < 27;   /* 鏡頭一直朝前，走過的島早點收起來 */   /* 第 4 島以後：只畫腳下和隔壁 */
  }
  ISLE3D.lead = function (dt) { edgeTip(); var h = ISLE3D.hideTick(dt); if (h) return h;   /* 每格呼叫一次：收星星、判斷到了沒，回傳精靈該站的位置 */
    if (!goal) return null; clock += dt; var p = game.pos, S = game.S;
    if (S.quiz || S.talk || Math.hypot(goal.x - p.x, goal.z - p.z) < .5 || goal.spot && Math.hypot(goal.spot.x - p.x, goal.spot.z - p.z) < goal.spot.r) { var go = goal.spot && goal.spot.go; clear(); if (go) go(); return null; }
    for (var k = trail.length - 1; k >= 0; k--) if (Math.hypot(trail[k].x - p.x, trail[k].z - p.z) < .95) {   /* 抄近路時，前面跳過的一起收掉 */
      var c = trail[k]; game.bell(c.n, 0, .12); game.burst(new T.Vector3(c.x, .5, c.z), 7); trail.splice(0, k + 1).forEach(function (q) { q.g.visible = false; }); break;
    }
    trail.forEach(function (q, j) { q.g.scale.setScalar(1 + .16 * Math.sin(clock * 4 - j * .7)); q.g.rotation.y = Math.sin(clock * 1.5 - j) * .5; q.g.position.y = q.y + .08 * Math.sin(clock * 3 - j * .7); });
    var t = trail[1] || goal, a = t.x - p.x, b = t.z - p.z, d = Math.hypot(a, b); if (d < .3) return null;
    var s = a < 0 ? -1 : 1;   /* 精靈走在靠裡面那一側，不擋住主角和星星 */
    return { x: p.x + a / d * 1.2 + b / d * s, z: p.z + b / d * 1.2 - a / d * s };
  };
  gob.onclick = function () {
    var L = document.getElementById('gol'); L.textContent = '';
    places().forEach(function (q) {
      var b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<img alt=""><span></span>';
      b.querySelector('img').src = q.s.pic; b.querySelector('span').textContent = q.s.name; b.onclick = function () { goTo(q); }; L.appendChild(b);
    });
    var S = game.S, p = game.pos, n = at(p.z), big = function (t, f) { var g = document.createElement('button'); g.type = 'button'; g.className = 'btn main gonext'; g.textContent = t; g.onclick = f; L.prepend(g); };
    if (ISLE3D.reach(S.done) > n && n + 1 < ISLE3D.max) big('過星星橋，去第 ' + (n + 2) + ' 島', function () {   /* 過關後，帶到星星橋頭 */
      var B = game.world.bridges[n], x = B.b.x - B.a.x, z = B.b.z - B.a.z, d = Math.hypot(x, z); goTo({ x: B.a.x - x / d * .6, z: B.a.z - z / d * .6, s: { star: 1 } });
    });
    if (n === 2 && S.done > 2) big('再騎一次龍', function () { close(); clear(); game.wake(); game.openRide(); });
    if (places()[1] && places()[1].s.isle === 1) {   /* 捉迷藏只在第 1 島 */
      var h = document.createElement('button'), playing = ISLE3D.hiding(); h.type = 'button'; h.innerHTML = '<img src="spot-hide.jpg" alt=""><span></span>'; h.querySelector('span').textContent = playing ? '不找了' : '精靈捉迷藏';
      h.onclick = function () { close(); clear(); if (playing) ISLE3D.hideStop(); else ISLE3D.hideAsk(); }; L.appendChild(h);
    }
    gom.hidden = false;
  };
  gom.onclick = function (e) { if (e.target === gom) close(); }; gx.onclick = close; document.getElementById('guide').addEventListener('click', close);
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !gom.hidden) { e.stopImmediatePropagation(); close(); } }, true);
  /* 能走動時才出現：跟左上角「？」同進退 */
  var guide = document.getElementById('guide'), pre = 0, sync = function () { gob.hidden = guide.hidden; if (!guide.hidden && !pre) pre = places().map(function (q) { var i = new Image(); i.src = q.s.pic; return i; });   /* 圖卡先載好，點開就看得到 */
    if (guide.hidden) gom.hidden = true; };
  new MutationObserver(sync).observe(guide, { attributes: true, attributeFilter: ['hidden'] }); sync();
})();
