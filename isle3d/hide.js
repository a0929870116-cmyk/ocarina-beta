/* isle3d/hide.js：精靈捉迷藏（手寫檔，不會被同步蓋掉）。
   從「關卡」面板開始：精靈躲起來唱歌，越近越大聲、唱得越快，左右耳也分得出方向；走到旁邊就找到，一共三次。
   不存檔、不給獎勵。躲的位置在 NOOK（都在第 1 島，要走得到）。 */
(function () {
  'use strict';
  var T = window.THREE, W = window.World; if (!T || !W) return;
  var NOOK = [[8.7, -.6], [11.2, 5.6], [-11.2, 5.8], [-10.2, 8.2], [10.2, 10.4], [7.4, -10], [-5.4, -10], [4.2, 10.9], [8.6, -6.4], [-3.4, -4.4]];
  var TUNE = [[5, 3, 1], [1, 3, 5], [6, 5, 3]], ROUNDS = 3, FIND = 1.9, HELP = 20;   /* HELP：找超過幾秒，頭上冒音符提示 */
  var on = false, n = 0, spot = null, used = [], t = 0, next = 0, wait = 0, notes = [], tex = null;

  var css = document.createElement('style');
  css.textContent = '#hs{z-index:6;align-content:center}#hs .plate{width:min(340px,100%);padding:20px 20px 22px}#hs img{display:block;width:100%;border-radius:8px}#hs p{margin:14px 0 16px;font-size:19px;line-height:1.6}#hs .row{display:flex;gap:10px}#hs .btn{flex:1;min-width:0;padding:0 8px}'
    + '#shut{position:fixed;inset:0;z-index:5;background:#2b306a;opacity:0;pointer-events:none;transition:opacity .25s}#shut.on{opacity:1}'
    + '.hiding #compass{visibility:hidden}'
    + '@media(max-height:480px){#hs .plate{width:min(560px,100%);display:grid;grid-template-columns:200px 1fr;column-gap:18px;align-items:center}#hs img{grid-row:1/3}#hs p{margin:0 0 12px}}';
  document.head.appendChild(css);
  var shut = document.createElement('div'); shut.id = 'shut'; document.body.appendChild(shut);
  var card = document.createElement('div'); card.id = 'hs'; card.className = 'cover'; card.hidden = true; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', '精靈捉迷藏');
  card.innerHTML = '<div class="plate"><img src="spot-hide.jpg" alt="精靈躲在樹旁邊唱歌"><p>精靈躲起來唱歌。<br>聲音越大，就越靠近了。</p><div class="row"><button type="button" class="btn">先不玩</button><button type="button" class="btn main">開始找</button></div></div>';
  document.body.appendChild(card);
  var B = card.querySelectorAll('button'); B[0].onclick = function () { card.hidden = true; }; B[1].onclick = function () { card.hidden = true; start(); };
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !card.hidden) { e.stopImmediatePropagation(); card.hidden = true; } }, true);

  function dist() { return Math.hypot(spot[0] - game.pos.x, spot[1] - game.pos.z); }
  function start() { on = true; n = 0; used = []; document.body.classList.add('hiding'); round(); }
  function stop() { on = false; spot = null; wait = 0; game.elf.visible = true; document.body.classList.remove('hiding'); notes.forEach(function (q) { q.s.visible = false; q.a = 9; }); }
  function round() {
    var p = game.pos, far = function (q) { return Math.hypot(q[0] - p.x, q[1] - p.z); };
    var L = NOOK.filter(function (q) { return used.indexOf(q) < 0 && far(q) > 6; }).sort(function (a, b) { return far(a) - far(b); });
    L = n ? L : L.slice(0, 4);   /* 第一次躲近一點 */
    spot = L[Math.floor(Math.random() * L.length)]; used.push(spot); t = 0; next = 1.4; wait = 0;
    shut.classList.add('on'); setTimeout(function () { shut.classList.remove('on'); }, 1000);
    game.tip(n ? '又躲起來了，再聽一次' : '聽一聽，精靈在哪裡？', 3600);
  }
  function rise(x, y, z) {   /* 頭上冒出一個音符 */
    if (!tex) tex = W.tex(W.canvas(64, 64, function (g) { g.fillStyle = '#ffc23d'; g.strokeStyle = '#ffc23d'; g.lineWidth = 6; g.beginPath(); g.ellipse(24, 48, 12, 9, -.4, 0, 7); g.fill(); g.beginPath(); g.moveTo(34, 46); g.lineTo(34, 10); g.quadraticCurveTo(40, 22, 52, 26); g.stroke(); }));
    var q = notes.find(function (o) { return o.a >= 1; });
    if (!q) { q = { s: new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthTest: false, fog: false })) }; q.s.scale.setScalar(.8); game.world.isles[0].g.parent.add(q.s); notes.push(q); }
    q.a = 0; q.y = y; q.s.position.set(x, y, z); q.s.visible = true;
  }
  function sing(d) {
    var a = game.audio(), k = Math.max(0, Math.min(1, 1 - (d - FIND) / 14)), vol = .012 + .2 * k * k, out;
    if (a.ac) {
      out = a.bus; if (a.ac.createStereoPanner) { var pan = a.ac.createStereoPanner(); pan.pan.value = Math.max(-.9, Math.min(.9, (spot[0] - game.pos.x) / 6)); pan.connect(a.bus); out = pan; setTimeout(function () { pan.disconnect(); }, 4000); }
      TUNE[n % TUNE.length].forEach(function (f, j) { game.tone(f, j * .2, .2, vol, out); });
    }
    if (d < 5 || t > HELP) [0, 1, 2].forEach(function (j) { setTimeout(function () { if (on && spot) rise(spot[0] + (j - 1) * .35, 1.5 + j * .2, spot[1]); }, j * 200); });
    next = t + 1 + 1.5 * (1 - k);
  }
  ISLE3D.hiding = function () { return on; };
  ISLE3D.hideStop = function () { if (on) stop(); };
  ISLE3D.hideAsk = function () { card.hidden = false; };
  /* 每格由 spots.js 的 lead 呼叫，回傳精靈該站的位置 */
  ISLE3D.hideTick = function (dt) {
    notes.forEach(function (q) { if (q.a >= 1) return; q.a += dt / 1.3; q.s.position.y = q.y + q.a * .9; q.s.material.opacity = 1 - q.a * q.a; if (q.a >= 1) q.s.visible = false; });
    if (!on) return null; if (game.S.quiz || game.S.talk && game.S.talk.ring) { stop(); return null; }
    t += dt;
    if (wait) {   /* 找到了，精靈跳出來，過一下再躲 */
      if ((wait -= dt) > 0) return { x: spot[0], z: spot[1] };
      if (n < ROUNDS) round(); else { stop(); return null; }
    }
    game.elf.visible = false; if (game.S.talk) return { x: spot[0], z: spot[1] };
    if (t > 1.2 && dist() < FIND) {
      n++; wait = 2.2; game.elf.visible = true; game.jump(); game.burst(new T.Vector3(spot[0], 1.2, spot[1]), 26); [1, 3, 5, 8].forEach(function (f, j) { game.bell(f, j * .1, .1); });
      game.tip(n < ROUNDS ? '找到了！第 ' + n + ' 次' : '三次都找到，耳朵真厲害', n < ROUNDS ? 2000 : 4000);
    } else if (t > next) sing(dist());
    return { x: spot[0], z: spot[1] };
  };
  ISLE3D.hideTest = { NOOK: NOOK, at: function () { return spot; }, n: function () { return n; } };
})();
