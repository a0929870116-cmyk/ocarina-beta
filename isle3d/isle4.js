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
  var $ = function (s) { return document.getElementById(s); }, out = null, clock = 0, sheep = [], puffs = [], tufts = null;
  var ease = function (u) { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }, rnd = function (a, b) { return a + Math.random() * (b - a); };
  var SPOT = [-.45, 3.6], ROW = function (k) { return { x: -2.7 + k * 1.12, z: -1.5 - k * .22 }; }, UP = function (k) { return .55 + k * .52; };   /* 第 k 隻羊睡的位置、飄起來的高度 */

  /* ---------- 小雲羊：身體是一朵雲，灰藍色圓臉、小蹄子 ---------- */
  var gBody, gFace, gLeg, gEar, gEye, gNap;
  function lamb(parent, s) {
    if (!gBody) {
      gBody = [[0, 0, 0, .42], [.3, .05, .1, .3], [-.3, .05, .1, .3], [.2, .26, -.05, .28], [-.18, .27, -.02, .3], [0, .08, -.34, .33], [.26, -.08, -.22, .27], [-.26, -.08, -.22, .27], [0, .33, .16, .23]];
      gBody = gBody.map(function (p) { return { x: p[0], y: p[1], z: p[2], s: p[3] }; }); gFace = W.blob(.2, .02, .95, 16); gLeg = new T.CapsuleGeometry(.05, .12, 4, 8); gEar = W.blob(.09, .02, .5, 10); gEye = new T.SphereGeometry(.03, 10, 8); gNap = new T.TorusGeometry(.036, .011, 5, 10, Math.PI);
    }
    var g = new T.Group(), body = new T.Group(), wool = W.mat('#fff6f2', N, { emissive: '#4a3a52' }), skin = W.mat('#a9bdd6', N), dark = new T.MeshBasicMaterial({ color: '#33405c' }); g.scale.setScalar(s); parent.add(g); g.add(body); body.position.y = .5;
    W.inst(W.blob(1, .05, .92, 12), wool, gBody, body, null);
    var head = new T.Group(); head.position.set(0, .1, .43); body.add(head); W.mesh(gFace, skin, head); W.inst(W.blob(.1, .05, .8, 8), wool, [{ x: 0, y: .19, z: .02, s: 1 }, { x: .1, y: .16, z: 0, s: .8 }, { x: -.1, y: .16, z: 0, s: .8 }], head, null);
    [-1, 1].forEach(function (q) { var e = W.mesh(gEar, skin, head, q * .22, .03, -.02); e.rotation.z = q * -.4; });
    var open = new T.Group(), nap = new T.Group(); head.add(open, nap);
    [-1, 1].forEach(function (q) { W.mesh(gEye, dark, open, q * .078, .03, .18).castShadow = false; var n = W.mesh(gNap, dark, nap, q * .078, .02, .185); n.rotation.z = Math.PI; n.castShadow = false; });
    [[.15, .16], [-.15, .16], [.15, -.18], [-.15, -.18]].forEach(function (p) { W.mesh(gLeg, skin, body, p[0], -.4, p[1]); });
    return { g: g, body: body, head: head, open: open, nap: nap, wool: wool };
  }

  /* ---------- 島 ---------- */
  function scenery() {
    var g = out.isles[N].g, i = N, wall = function (x, z, r) { out.obstacles.push({ x: IS.x + x, z: IS.z + z, r: r }); };
    W.ground(i, g, function (c, S, u) {
      c.fillStyle = '#f3cfc6'; c.fillRect(0, 0, S, S);
      for (var k = 0; k < 900; k++) { var x = Math.random() * S, y = Math.random() * S, r = rnd(14, 52), q = c.createRadialGradient(x - r * .2, y - r * .3, 1, x, y, r), a = ['255,238,226', '247,196,200', '236,190,214', '255,226,190'][k % 4]; q.addColorStop(0, 'rgba(' + a + ',.5)'); q.addColorStop(1, 'rgba(' + a + ',0)'); c.fillStyle = q; c.fillRect(x - r, y - r, r * 2, r * 2); }
      W.path(c, [[u(-1.6), u(11)], [u(-.6), u(7)], [u(-.6), u(4)], [u(-.2), u(1)], [u(1.6), u(-1.6)]], 66);
    });
    /* 雲朵邊：圍著島的一圈雲，底下露出岩石 */
    var rim = []; for (var k = 0; k < 46; k++) { var a = k / 46 * 6.2832, e = W.edge(i, a), gap = Math.abs(Math.atan2(Math.sin(a - 1.7), Math.cos(a - 1.7))) < .2; rim.push({ x: Math.cos(a) * (e - (gap ? -.1 : .1)), y: gap ? -1.05 : -.5 - (k % 3) * .22, z: Math.sin(a) * (e - (gap ? -.1 : .1)), s: rnd(.85, 1.25), ry: k }); if (k % 2) rim.push({ x: Math.cos(a) * (e - .5), y: -1.75 - (k % 4) * .16, z: Math.sin(a) * (e - .5), s: rnd(.8, 1.2), ry: k * 2 }); }
    W.inst(W.blob(1, .06, .82, 14), W.mat('#ffe3dc', i, { emissive: '#4a2c44' }), rim, g, null);
    /* 後面的大雲丘和兩旁的小雲丘 */
    var hill = [[-1, 1.2, -7.6, 2.7], [1.5, .8, -8.2, 2.2], [-3.4, .5, -7.2, 1.9], [3.9, .4, -7.2, 1.6], [-5.4, .1, -5.9, 1.3], [-7.6, .1, -1.8, 1.2], [-8, 0, -.4, .9], [7.8, .1, -2.6, 1.3], [8.4, 0, -1.1, .9], [7.2, 0, 4.9, 1], [-7.2, 0, 5.1, 1.05]];
    W.inst(W.blob(1, .045, .86, 22), W.mat('#ffd2cc', i, { emissive: '#4a2a40' }), hill.map(function (p, k) { return { x: p[0], y: p[1], z: p[2], s: p[3], ry: k * 1.7 }; }), g, null);
    hill.forEach(function (p) { wall(p[0], p[2], p[3] * .88); });
    /* 棉花糖樹 */
    var puff = W.blob(1, .06, .9, 14), bark = W.mat('#b98d74', i), trunk = new T.CylinderGeometry(.09, .15, 1.7, 8);
    [[-5.9, 1.9, 1, '#ffb9cd'], [-4.9, -3.3, 1.15, '#d9c6ff'], [5.9, 1.7, 1.05, '#bfe0ff'], [5.6, -4.4, .95, '#ffc9b0'], [4.4, 6.6, .85, '#ffb9cd'], [-4.6, 7.2, .85, '#c9efd9']].forEach(function (t, k) {
      var h = new T.Group(); h.position.set(t[0], W.bump(t[0], t[1]) - .05, t[1]); h.scale.setScalar(t[2]); g.add(h); W.mesh(trunk, bark, h, 0, .8, 0).rotation.z = .05 * (k % 2 ? 1 : -1);
      W.inst(puff, W.mat(t[3], i, { emissive: new T.Color(t[3]).multiplyScalar(.2) }), [[0, 2.15, 0, .82], [.58, 1.9, .1, .55], [-.6, 1.95, .05, .56], [.1, 1.85, .52, .52], [-.05, 2.75, -.05, .54]].map(function (p, j) { return { x: p[0], y: p[1], z: p[2], s: p[3], ry: j }; }), h, null); wall(t[0], t[1], .4);
    });
    /* 小小國：三間雲朵孩子的小屋 */
    var wallM = W.mat('#fff1dd', i), glass = W.mat('#ffe08f', i, { emissive: '#ff9f36', emissiveIntensity: 1.5, map: null }), cyl = new T.CylinderGeometry(.42, .47, .7, 16), cone = new T.ConeGeometry(.62, .62, 18), door = new T.CapsuleGeometry(.11, .16, 4, 10), pane = new T.CircleGeometry(.085, 14);
    [[-6.6, 3.6, .7, '#e98f9c', 1.1], [6.7, 3.4, .85, '#8fb4e6', -1.1], [-5.8, -1.1, .95, '#b79be0', .9]].forEach(function (p) {
      var h = new T.Group(); h.position.set(p[0], W.bump(p[0], p[1]), p[1]); h.rotation.y = p[4]; h.scale.setScalar(p[2] * 1.35); g.add(h); W.mesh(cyl, wallM, h, 0, .33, 0); W.mesh(cone, W.mat(p[3], i), h, 0, .96, 0); W.mesh(door, W.mat('#8a5a44', i), h, 0, .2, .42).scale.z = .5;
      [-.24, .24].forEach(function (x) { var w = W.mesh(pane, glass, h, x, .46, .385); w.rotation.y = x * 2; w.castShadow = false; }); var q = W.glow('#ffc979', 1.3, .35); q.position.set(0, .45, .6); h.add(q); wall(p[0], p[1], .62 * p[2]);
    });
    /* 燈籠 */
    var pole = new T.CylinderGeometry(.045, .07, 1.9, 8), lampB = new T.CylinderGeometry(.19, .13, .36, 6), cap = new T.ConeGeometry(.27, .24, 6), iron = W.mat('#a5713f', i, { roughness: .5 });
    [[-2.6, 5.6], [3.3, 5.2], [4.9, -.9]].forEach(function (p) { var h = new T.Group(); h.position.set(p[0], W.bump(p[0], p[1]), p[1]); g.add(h); W.mesh(pole, iron, h, 0, .9, 0); W.mesh(lampB, glass, h, 0, 2, 0).castShadow = false; W.mesh(cap, iron, h, 0, 2.3, 0).castShadow = false; var q = W.glow('#ffbe6a', 2.1, .45); q.position.y = 2; h.add(q); wall(p[0], p[1], .16); });
    /* 毛球花和雲絮花 */
    var clear = function (x, z) { return Math.abs(x + .4) < 1.5 && z > -.5 || z < 2.4 && z > -4.4 && Math.abs(x) < 4.3 || Math.hypot(x + 4.3, z - 3.7) < 1.1; };
    var F = W.scatter(i, 84, clear), stems = F.map(function (p) { p.h = rnd(.24, .46); return { x: p.x, y: W.bump(p.x, p.z) + p.h / 2, z: p.z, s: 1, sy: p.h / .4 }; });
    W.inst(new T.CylinderGeometry(.014, .02, .4, 5), W.mat('#7fae74', i), stems, g, null);
    ['#ff9fb6', '#ffd56e', '#8fc6f2', '#c3a2ee'].forEach(function (c, k) { W.inst(W.blob(.13, .16, .92, 12), W.mat(c, i, { emissive: new T.Color(c).multiplyScalar(.12) }), F.filter(function (_, j) { return j % 4 === k; }).map(function (p) { return { x: p.x, y: W.bump(p.x, p.z) + p.h + .06, z: p.z, s: rnd(.8, 1.25), ry: p.x }; }), g, null); });
    W.kit(g, i, 'Clover_1', W.scatter(i, 34, clear).map(function (p) { return W.at(p.x, p.z, rnd(.4, .56)); }), '#ffffff');
    tufts = new T.Group(); tufts.position.set(-4.3, W.bump(-4.3, 3.7), 3.7); g.add(tufts);   /* 可以觀察的一大叢雲絮花 */
    [[0, 0, 1.05], [.55, .3, .75], [-.5, .25, .8], [.1, .65, .6]].forEach(function (p) {
      var h = new T.Group(); h.position.set(p[0], 0, p[1]); tufts.add(h); W.mesh(new T.CylinderGeometry(.025, .04, p[2], 6), W.mat('#7fae74', i), h, 0, p[2] / 2, 0); var L = []; for (var j = 0; j < 6; j++) L.push({ x: Math.cos(j * 1.047) * .17, y: p[2] + .02, z: Math.sin(j * 1.047) * .17, s: .15 }); W.inst(W.blob(1, .08, .85, 10), W.mat('#fffaf8', i, { emissive: '#4c4058' }), L, h, null); W.mesh(W.blob(.12, .05, .9, 10), W.mat('#ffb3c6', i, { emissive: '#4a1c2c' }), h, 0, p[2] + .1, 0);
    }); wall(-4.3, 3.9, .7); out.labels.push({ i: i, x: -4.3, z: 3.7, h: 1.7, r: 2.2, n: '雲絮花', f: 7, id: 'cotton' });
    /* 飄過的小雲 */
    for (k = 0; k < 7; k++) { var o = new T.Group(); W.inst(puff, W.mat('#fff0ee', i, { emissive: '#5a4660', transparent: true, opacity: .92 }), [[0, 0, 0, .5], [.5, -.06, 0, .36], [-.5, -.05, .05, .38], [.18, .2, 0, .34]].map(function (p) { return { x: p[0], y: p[1], z: p[2], s: p[3] }; }), o, null); o.position.set(rnd(-10, 10), rnd(3.4, 5.6), rnd(-9, 4)); o.scale.setScalar(rnd(.6, 1.2)); g.add(o); puffs.push({ o: o, v: rnd(.12, .3), y: o.position.y }); }
    /* 五隻睡著的羊，和一隻醒著的羊（帶頭的，走近可以開始玩） */
    for (k = 0; k < 5; k++) { var s = lamb(g, 1), p = ROW(k); s.g.position.set(p.x, W.bump(p.x, p.z), p.z); s.g.rotation.y = .12 * (2 - k); s.k = k; s.x = p.x; s.z = p.z; s.y0 = W.bump(p.x, p.z); s.up = done ? 1 : 0; s.fat = done ? 1 : 0; s.shake = 0; s.pulse = 0; s.tag = tagSprite(); s.tag.position.y = 1.62; s.g.add(s.tag); s.w = { x: IS.x + p.x, z: IS.z + p.z, r: done ? -9 : .6 }; out.obstacles.push(s.w); sheep.push(s); }
    var pet = lamb(g, .92); pet.g.position.set(1.7, 0, 1.5); pet.g.rotation.y = -.4; pet.nap.visible = false; out.isles[N].pet = pet.g; wall(1.7, 1.5, .5);
    out.labels.push({ i: i, x: 1.7, z: 1.5, h: 1.7, r: 2.5, n: '小雲羊', f: 8, pet: pet.g, id: 'sheep', act: '叫醒雲羊', spot: { run: open } });
  }
  var tagT = {};
  function tagSprite() { var s = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false, fog: false })); s.scale.setScalar(.85); s.visible = false; return s; }
  function tagTex(n) {
    if (!tagT[n]) tagT[n] = W.tex(W.canvas(128, 128, function (g) { g.fillStyle = '#F4ECD8'; g.strokeStyle = '#B8925A'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 56, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#3B2F24'; if (n) ISLE3D.paint(g, n, 64, 64, 64); else { g.font = '600 78px "Noto Serif TC",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 64, 68); } }));
    return tagT[n];
  }
  var build = W.build; W.build = function () { out = build.apply(this, arguments); scenery(); return out; };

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
  $('shpK').innerHTML = '<button type="button" id="shpP" class="btn" aria-label="再聽一次"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11"/></svg></button>' + [1, 2, 3, 4, 5].map(function (n) { return '<button type="button" class="btn" data-v="' + n + '">' + ISLE3D.key(n) + '</button>'; }).join('');

  /* ---------- 玩法 ---------- */
  var P = ISLE3D.sheep = { on: false, hold: false, note: 0, t: 0, panel: box }, left = [], stop = null, wait = 0, scene = '', st = 0, said = 0, BEAT = .62, first = true;
  function beats() { return [2, 3, 3][game.S.lv]; }
  function need() { return beats() * BEAT; }
  function say(t) { $('shpQ').textContent = t; }
  function ui() {
    var n = 5 - left.length; $('shpS').innerHTML = [0, 1, 2, 3, 4].map(function (k) { return '<svg viewBox="0 0 24 24"' + (k < n ? ' class="on"' : '') + '><path d="M7 18a4 4 0 01-.6-7.95A5.500 5.500 0 0117 8.500 4.800 4.800 0 0117 18z"/></svg>'; }).join(''); $('shpS').setAttribute('aria-label', '吹飽 ' + n + ' 隻，共 5 隻');
    $('shpB').innerHTML = Array(beats() + 1).join('<i><b></b></i>'); bar();
    box.querySelectorAll('[data-v]').forEach(function (b) { b.classList.toggle('hint', !game.S.lv && +b.dataset.v === P.note && scene === 'play'); });
    sheep.forEach(function (s) { var now = scene === 'play' && s.k === P.note - 1; s.tag.visible = now && s.fat < 1; if (now) { s.tag.material.map = tagTex(game.S.lv > 1 ? 0 : P.note); s.tag.material.needsUpdate = true; } });
  }
  function bar() { [].forEach.call($('shpB').children, function (e, k) { e.firstChild.style.width = Math.max(0, Math.min(1, P.t / BEAT - k)) * 100 + '%'; }); }
  function cue() {   /* 打呼：輕輕的兩聲 */
    if (!P.on || P.hold || !how.hidden || scene !== 'play') return; game.hush(); var s = sheep[P.note - 1]; s.pulse = 1; game.tone(P.note, .05, .7, .17); game.tone(P.note, .95, .7, .17); setTimeout(function () { if (P.on && !P.hold) s.pulse = 1; }, 900);
  }
  P.replay = cue;
  function next() {
    if (!left.length) return finale(); P.note = left.pop(); P.t = 0; wait = 0; scene = 'play'; var blow = ISLE3D.mic();
    say(game.S.lv > 1 ? '聽呼嚕聲，是哪個音？' : blow ? '吹長音，把牠吹飽' : '按住同一個音，把牠吹飽'); ui(); cue();
  }
  function open() {
    if (P.on) return; var S = game.S; game.wake(); game.hush(); P.on = true; P.hold = false; scene = 'play'; first = !done; st = 0;
    left = [1, 2, 3, 4, 5].map(function (n) { return [Math.random(), n]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (a) { return a[1]; }); if (S.lv === 0 && first) left = [5, 4, 3, 2, 1];   /* 第一次由低到高，看懂「越高飄越高」 */
    sheep.forEach(function (s) { s.up = s.fat = 0; s.w.r = .6; }); S.talk = { story: 1, l: {}, at: new T.Vector3(IS.x, 1.2, IS.z - 2.4) }; S.spot = null; game.quietUi(true); game.pos.set(IS.x + SPOT[0], 0, IS.z + SPOT[1]); box.hidden = false; next(); if (ISLE3D.store.getItem('ocarina3d-sheep') != 1) guide();
  }
  function close() {
    if (!P.on) return; P.letGo(true); P.on = false; scene = ''; box.hidden = how.hidden = true; game.hush(); game.caption('');
    sheep.forEach(function (s) { s.tag.visible = false; if (done) { s.up = s.fat = 1; s.w.r = -9; } }); game.S.talk = null; game.quietUi(false);
  }
  P.press = function (v) {   /* 按住或吹著音 v */
    if (!P.on || P.hold || wait > 0 || !how.hidden || scene !== 'play') return; game.wake(); var s = sheep[P.note - 1], b = box.querySelector('[data-v="' + v + '"]');
    if (v !== P.note) { if (!ISLE3D.mic()) game.tone(v, 0, .35, .2); s.shake = 1; say('不是這個音，再聽一次'); wait = 1.3; return; }
    P.hold = true; if (b) b.classList.add('down'); stop = ISLE3D.mic() ? null : game.voice(v); say('穩住，牠越來越飽了');
  };
  P.letGo = function (quiet) {
    if (stop) { stop(); stop = null; } box.querySelectorAll('.down').forEach(function (b) { b.classList.remove('down'); }); if (!P.hold) return; P.hold = false; if (!quiet && scene === 'play') say('差一點，再接著吹');
  };
  function full() {
    var s = sheep[P.note - 1]; P.letGo(true); s.fat = 1; s.w.r = -9; scene = 'rise'; st = 0; ui(); say(['飄起來了', '好飽的一朵雲', '牠醒了，謝謝你'][P.note % 3]); [P.note, 8].forEach(function (n, j) { game.bell(n, .1 + j * .14, .1); }); game.burst(new T.Vector3(IS.x + s.x, 1.2, IS.z + s.z), 26);
  }
  /* 五隻都飽了：踩著雲羊往上，一階一個音，最後點亮星星 */
  function finale() { scene = 'climb'; st = -.7; said = -1; box.hidden = true; game.caption('雲羊排成階梯了'); }
  function lightUp() {
    var was = done; done = true; ISLE3D.store.setItem(KEY, 1); game.burst(starAt(), 70); [1, 3, 5, 8].forEach(function (n, k) { game.tone(n, k * .15, .5, .16); game.bell(n, k * .15, .08); }); game.caption(was ? '星星又唱了一次' : '棉花雲島亮了'); ISLE3D.candy('isle4-sheep'); game.jump();
  }
  function starAt() { return new T.Vector3(IS.x + IS.star[0], 2.5, IS.z + IS.star[1]); }

  $('ok6').onclick = function () { game.wake(); how.hidden = true; ISLE3D.store.setItem('ocarina3d-sheep', 1); wait = .4; }; $('shpH').onclick = guide;
  $('shpX').onclick = close; $('shpP').onclick = function () { game.wake(); if (wait <= 0) cue(); };
  $('shpK').addEventListener('pointerdown', function (e) { var b = e.target.closest('[data-v]'); if (!b) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (x) { } P.press(+b.dataset.v); });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (k) { $('shpK').addEventListener(k, function () { if (P.hold && !ISLE3D.mic()) P.letGo(); }); }); $('shpK').addEventListener('contextmenu', function (e) { e.preventDefault(); });
  $('shpK').addEventListener('keydown', function (e) { var b = e.target.closest('[data-v]'); if (b && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); if (!e.repeat) P.press(+b.dataset.v); } }); $('shpK').addEventListener('keyup', function () { if (P.hold && !ISLE3D.mic()) P.letGo(); });
  addEventListener('blur', function () { P.letGo(); });
  addEventListener('keydown', function (e) { if (!P.on) return; if (e.key === 'Escape') { e.stopImmediatePropagation(); if (how.hidden) close(); else $('ok6').click(); } else if (+e.key >= 1 && +e.key <= 5 && !e.repeat) P.press(+e.key); }, true);
  addEventListener('keyup', function (e) { if (P.on && +e.key && !ISLE3D.mic()) P.letGo(); });
  $('again').addEventListener('click', function () { done = false; ISLE3D.store.setItem(KEY, 0); sheep.forEach(function (s) { s.up = s.fat = 0; s.w.r = .6; }); });

  /* ---------- 每格 ---------- */
  function step(dt) {
    if (!how.hidden) return;
    if (wait > 0 && (wait -= dt) <= 0 && scene === 'play') cue();
    if (scene === 'play') { if (P.hold) { P.t += dt; if (P.t >= need()) { P.t = need(); full(); } } else P.t = Math.max(0, P.t - dt * .25); bar(); sheep[P.note - 1].fat = Math.max(scene === 'play' ? P.t / need() * .95 : 1, 0); }
    else if (scene === 'rise') { st += dt; sheep[P.note - 1].up = Math.min(1, st / 1.1); if (st > 1.7) { sheep[P.note - 1].up = 1; next(); } }
    else if (scene === 'climb') {
      st += dt; var H = .52, k = Math.floor(st / H), u = st / H - k, b = game.boy, p; if (st < 0) return; if (st > 7 * H + 2.6) { close(); return; }
      var at = function (j) { if (j < 0) return [SPOT[0], W.bump(SPOT[0], SPOT[1]), SPOT[1]]; if (j < 5) { var s = sheep[j]; return [s.x, s.y0 + UP(j) + 1, s.z]; } return j === 5 ? [IS.star[0] - .95, 3.1, IS.star[1] + .75] : [IS.star[0] - 1.1, 0, IS.star[1] + 2.1]; };
      if (k !== said && k < 7) { said = k; if (k < 5) { game.bell(k + 1, H * .8, .12); game.tone(k + 1, H * .8, .3, .12); } if (k === 6) lightUp(); if (k > 0 && k < 6) sheep[k - 1].pulse = 1; }
      var A = at(Math.min(k, 7) - 1), B = at(Math.min(k, 6)); if (k > 6) { A = B; u = 1; } var e = ease(u); p = [A[0] + (B[0] - A[0]) * e, A[1] + (B[1] - A[1]) * e + Math.sin(u * Math.PI) * (k > 6 ? 0 : .55), A[2] + (B[2] - A[2]) * e];
      b.position.set(IS.x + p[0], p[1], IS.z + p[2]); b.rotation.y = k > 6 ? .3 : Math.atan2(B[0] - A[0] || .01, B[2] - A[2]); game.pos.x = b.position.x; game.pos.z = b.position.z; P.cam = p;
    }
  }
  var lit0 = ISLE3D.lit, tick0 = ISLE3D.growTick, more = 0;
  ISLE3D.lit = function (i, v) { return i === N ? done ? 1 : .62 : lit0(i, v); };
  ISLE3D.more = function (d) { return d < N || !done; };   /* 羅盤要不要再指下一顆星星 */
  ISLE3D.growTick = function (dt, cam, look) {
    tick0(dt, cam, look); clock += dt; var S = game.S, I = out.isles[N];
    var br = out.bridges[N - 1]; if (S.done > 2 && !br.open) br.open = true; if (S.done < 3 && br.open) { br.open = false; br.t = 0; }
    if (!game.ride.on && out.far) out.far.forEach(function (m) { if (Math.abs(m.position.z - IS.z) < 18 && Math.abs(m.position.x - IS.x) < 23) m.visible = S.done < 3; });   /* 真的島出現後，同一個位置的遠景圖收起來 */
    if (P.on) step(dt); if (!I.g.visible) return;
    if (done) { I.starMat.color.set('#ffd566'); I.starMat.emissive.set('#a86a14'); I.starGlow.material.opacity = .62; I.beam.material.opacity = 0; } else I.beam.material.opacity = .06;
    sheep.forEach(function (s) {
      s.shake = Math.max(0, s.shake - dt * 1.4); s.pulse = Math.max(0, s.pulse - dt * 1.1); var br_ = Math.sin(clock * 1.7 + s.k * 1.3) * (s.up ? .02 : .045), f = 1 + s.fat * .32 + br_ + Math.sin(s.pulse * Math.PI) * .14, e = ease(s.up);
      s.body.scale.set(f, f * (1 - .05 * br_), f); s.g.position.set(s.x + Math.sin(s.shake * 26) * .07 * s.shake, s.y0 + e * UP(s.k) + (calm ? 0 : Math.sin(clock * 1.2 + s.k * .8) * .05 * e), s.z); s.body.position.y = .5 * f - (s.up ? 0 : .1); s.nap.visible = !s.up; s.open.visible = !!s.up; s.head.rotation.x = s.up ? 0 : .22;
      s.wool.emissiveIntensity = 1 + s.fat * .5; if (s.tag.visible) s.tag.position.y = 1.55 + s.fat * .3;
    });
    if (!calm) puffs.forEach(function (q, k) { q.o.position.x += q.v * dt; if (q.o.position.x > 11) q.o.position.x = -11; q.o.position.y = q.y + Math.sin(clock * .6 + k) * .15; }); if (tufts) tufts.rotation.z = calm ? 0 : Math.sin(clock * 1.3) * .03;
    if (P.on) {   /* 鏡頭：看得到五隻羊和星星，下方留給面板 */
      var tall = innerHeight > innerWidth, c = scene === 'climb', k = Math.min(1, dt * 3.4); P.v = P.v || new T.Vector3(); P.c = P.c || cam.position.clone(); P.l = P.l || look.clone();
      P.c.lerp(P.v.set(IS.x + (tall ? c ? .5 : -.4 : .1), (tall ? 5.4 : 3.6) + (c ? .3 : 0), IS.z + (tall ? c ? 11.2 : 10.6 : 7.4)), k); P.l.lerp(P.v.set(IS.x + (tall ? c ? .4 : -.4 : 1), tall ? (c ? 1.7 : -.5) : (c ? 1.7 : 1.2), IS.z - 2), k); cam.position.copy(P.c); look.copy(P.l);
    } else P.c = P.l = null;
  };
  ISLE3D.isle4 = { at: SPOT, open: open, close: close, sheep: sheep, get done() { return done; }, get scene() { return scene; } };
})();
