/* isle3d/hide.js：精靈捉迷藏（手寫檔，不會被同步蓋掉）。
   從「關卡」面板開始：精靈躲起來唱歌，越近越大聲、唱得越快，上方的音符也亮越多；找一會兒還有箭頭指方向；走到旁邊就找到，一共三次。
   不存檔、不給獎勵。躲的位置在 NOOK（都在第 1 島，要走得到）。 */
(function () {
  'use strict';
  var T = window.THREE, W = window.World; if (!T || !W) return;
  var NOOK = [[8.7, -.6], [11.2, 5.6], [-11.2, 5.8], [-10.2, 8.2], [10.2, 10.4], [7.4, -10], [-5.4, -10], [4.2, 10.9], [8.6, -6.4], [-3.4, -4.4]];
  var TUNE = [[5, 3, 1], [1, 3, 5], [6, 5, 3]], ROUNDS = 3, FIND = 1.9, HELP = 6;   /* HELP：找超過幾秒，腳邊出現指方向的箭頭 */
  var on = false, n = 0, spot = null, used = [], t = 0, next = 0, wait = 0, notes = [], tex = null;

  var css = document.createElement('style');
  css.textContent = '#hs{z-index:6;align-content:center}#hs .plate{width:min(340px,100%);padding:20px 20px 22px}#hs img{display:block;width:100%;border-radius:8px}#hs p{margin:14px 0 16px;font-size:19px;line-height:1.6}#hs .row{display:flex;gap:10px}#hs .btn{flex:1;min-width:0;padding:0 8px}'
    + '#shut{position:fixed;inset:0;z-index:5;background:#2b306a;opacity:0;pointer-events:none;transition:opacity .25s}#shut.on{opacity:1}'
    + '.hiding #compass{visibility:hidden}'
    + '#hm{position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2;pointer-events:none;text-align:center;color:#fff;font-size:15px;line-height:1.3;text-shadow:0 1px 4px #1b1f4a}#hm div{display:flex;gap:2px}#hm svg{width:22px;height:24px;fill:#ffffff59;transition:fill .2s,transform .2s;filter:drop-shadow(0 1px 2px #1b1f4a99)}#hm .on{fill:#ffc23d}#hm.beat .on{transform:translateY(-3px) scale(1.12)}'
    + '#ha{position:fixed;left:0;top:0;z-index:1;width:44px;height:44px;margin:-22px;pointer-events:none}#ha svg{width:100%;height:100%;fill:#ffc23d;stroke:#4a3026;stroke-width:1.4;stroke-linejoin:round}#hm[hidden],#ha[hidden]{display:none}'
    + '@media(max-width:360px){#hm svg{width:17px;height:20px}#hm{font-size:13px;margin-left:12px}}'
    + '@media(max-height:480px){#hs .plate{width:min(560px,100%);display:grid;grid-template-columns:200px 1fr;column-gap:18px;align-items:center}#hs img{grid-row:1/3}#hs p{margin:0 0 12px}}';
  document.head.appendChild(css);
  var shut = document.createElement('div'); shut.id = 'shut'; document.body.appendChild(shut);
  var hm = document.createElement('div'), ha = document.createElement('div'); hm.id = 'hm'; ha.id = 'ha'; hm.hidden = ha.hidden = true;
  hm.innerHTML = '<div>' + Array(6).join('<svg viewBox="0 0 20 24"><path d="M12 2v13.2a5 4 0 1 0 2 3.2V8c2 .4 3 1.8 3.3 3.8C18.5 7.5 14.5 6 14 2z"/></svg>') + '</div><span></span>';
  ha.innerHTML = '<svg viewBox="0 0 24 24"><path d="M12 2l9 11h-5.5v9h-7v-9H3z"/></svg>'; document.body.append(hm, ha);
  var WORD = ['', '很遠', '有點遠', '近一點了', '很近了', '就在旁邊'], level = 0, v = new T.Vector3();
  function meter(show) {   /* 上方五個音符＝遠近；箭頭＝方向 */
    hm.hidden = !show; if (!show) { ha.hidden = true; level = 0; return; }
    var d = dist(), k = d < 3.5 ? 5 : d < 6 ? 4 : d < 9.5 ? 3 : d < 14 ? 2 : 1;
    if (k !== level) { level = k; hm.querySelectorAll('svg').forEach(function (e, j) { e.classList.toggle('on', j < k); }); hm.lastChild.textContent = WORD[k]; }
    ha.hidden = t < HELP || d < 2.5; if (ha.hidden) return;
    v.set(game.pos.x, .9, game.pos.z).project(game.cam); var a = Math.atan2(spot[0] - game.pos.x, game.pos.z - spot[1]), r = Math.min(120, innerHeight * .24) + 5 * Math.sin(t * 5);
    ha.style.transform = 'translate(' + ((v.x + 1) / 2 * innerWidth + Math.sin(a) * r) + 'px,' + ((1 - v.y) / 2 * innerHeight - Math.cos(a) * r) + 'px) rotate(' + a + 'rad)';
  }
  var card = document.createElement('div'); card.id = 'hs'; card.className = 'cover'; card.hidden = true; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', '精靈捉迷藏');
  card.innerHTML = '<div class="plate"><img src="spot-hide.jpg" alt="精靈躲在樹旁邊唱歌"><p>聽聲音，找精靈。<br>音符亮越多，就越靠近。</p><div class="row"><button type="button" class="btn">先不玩</button><button type="button" class="btn main">開始找</button></div></div>';
  document.body.appendChild(card);
  var B = card.querySelectorAll('button'); B[0].onclick = function () { card.hidden = true; }; B[1].onclick = function () { card.hidden = true; start(); };
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !card.hidden) { e.stopImmediatePropagation(); card.hidden = true; } }, true);

  function dist() { return Math.hypot(spot[0] - game.pos.x, spot[1] - game.pos.z); }
  function start() { on = true; n = 0; used = []; document.body.classList.add('hiding'); round(); }
  function stop() { on = false; meter(false); spot = null; wait = 0; game.elf.visible = true; document.body.classList.remove('hiding'); notes.forEach(function (q) { q.s.visible = false; q.a = 9; }); }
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
    var a = game.audio(), k = Math.max(0, Math.min(1, 1 - (d - FIND) / 20)), vol = .06 + .22 * k * k, out;
    if (a.ac) {
      out = a.bus; if (a.ac.createStereoPanner) { var pan = a.ac.createStereoPanner(); pan.pan.value = Math.max(-.9, Math.min(.9, (spot[0] - game.pos.x) / 6)); pan.connect(a.bus); out = pan; setTimeout(function () { pan.disconnect(); }, 4000); }
      TUNE[n % TUNE.length].forEach(function (f, j) { game.tone(f, j * .2, .2, vol, out); });
    }
    hm.classList.add('beat'); setTimeout(function () { hm.classList.remove('beat'); }, 260);
    if (d < 9) [0, 1, 2].forEach(function (j) { setTimeout(function () { if (on && spot) rise(spot[0] + (j - 1) * .35, 1.5 + j * .2, spot[1]); }, j * 200); });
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
    if (game.pos.z < -15) { stop(); return null; }   /* 走去第 2 島就不找了 */
    meter(!wait && !game.S.talk); if (wait) return { x: spot[0], z: spot[1] };
    game.elf.visible = false; if (game.S.talk) return { x: spot[0], z: spot[1] };
    if (t > 1.2 && dist() < FIND) {
      n++; wait = 2.2; meter(false); game.elf.visible = true; game.jump(); game.burst(new T.Vector3(spot[0], 1.2, spot[1]), 26); [1, 3, 5, 8].forEach(function (f, j) { game.bell(f, j * .1, .1); });
      if (n === ROUNDS) ISLE3D.candy('isle1-hide');
      game.tip(n < ROUNDS ? '找到了！第 ' + n + ' 次' : '三次都找到，耳朵真厲害', n < ROUNDS ? 2000 : 4000);
    } else if (t > next) sing(dist());
    return { x: spot[0], z: spot[1] };
  };
  ISLE3D.hideTest = { NOOK: NOOK, at: function () { return spot; }, n: function () { return n; } };
})();
