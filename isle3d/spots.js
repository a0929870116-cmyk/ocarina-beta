/* isle3d/spots.js：島上的小關卡入口（手寫檔，不會被同步蓋掉）。
   小關卡本體只有一份，放在各自的資料夾；這裡只在島上擺入口，走近按按鈕就在上面開一層，關掉回到原地。
   要加新的小關卡：在 SPOTS 加一筆，model 畫它的樣子，at 是「關卡」傳送時站的位置，pic 是圖卡。每座島最多 2～3 個，第 1 島（石陣、小火車、五線譜）已滿。 */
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
  var SPOTS = [{ isle: 1, x: 3, z: 5.3, turn: -.35, r: 2.2, h: 1.9, wall: 1.15, name: '音符小火車', sub: '坐幾格，唱幾拍', pic: 'spot-train.jpg', at: [1.5, 6.4], act: '上車', url: '../train/index.html', hide: '#back', model: train },
    { isle: 1, x: -2.45, z: 6.1, turn: .45, r: 2.1, h: 1.9, wall: .9, name: '走進五線譜', sub: '越往上走，聲音越高', pic: 'spot-staff.jpg', at: [-1.1, 7.2], act: '走進去', url: '../staff/index.html', hide: '#back', model: staff }];

  var build = W.build;
  W.build = function (scene) {
    var out = build.apply(this, arguments);
    SPOTS.forEach(function (s, k) {
      var i = s.isle - 1, I = W.ISLES[i], g = new T.Group(); if (s.isle > ISLE3D.max) return;
      g.position.set(I.x + s.x, W.bump(s.x, s.z), I.z + s.z); g.rotation.y = s.turn; s.model(g, i); scene.add(g);
      out.obstacles.push({ x: I.x + s.x, z: I.z + s.z, r: s.wall });
      out.labels.push({ i: i, x: s.x, z: s.z, h: s.h, r: s.r, n: s.name, f: 8 + k, id: 'spot' + k, act: s.act, spot: s });
    });
    return out;
  };

  var css = document.createElement('style');
  css.textContent = '#spot{position:fixed;inset:0;z-index:20;display:flex;flex-direction:column;background:#8d86cb}#spot iframe{flex:1;min-height:0;width:100%;border:0;display:block}'
    + '#spot .bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:6px 14px;background:var(--paper);border-bottom:1px solid var(--gold);font-size:17px}#spot .btn{height:44px;min-width:0;padding:0 14px;font-size:16px}';
  document.head.appendChild(css);
  ISLE3D.isBusy = function () { return busy; };   /* 開著小關卡時，3D 島停止計算和繪圖，手機才不會同時跑兩個 3D */
  ISLE3D.open = function (s) {
    if (busy) return; busy = true;
    var d = document.createElement('div'); d.id = 'spot'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', s.name);
    d.innerHTML = '<div class="bar"><span></span><button type="button" class="btn">回島上</button></div><iframe allow="autoplay"></iframe>';
    d.querySelector('span').textContent = s.name; d.querySelector('iframe').title = s.name; d.querySelector('iframe').src = s.url;
    /* 小關卡自己的「‹ 遊樂場」收起來，免得在島上按了跑去別的地方 */
    d.querySelector('iframe').onload = function () { try { var e = s.hide && this.contentDocument.querySelector(s.hide); if (e) e.style.display = 'none'; } catch (x) { } };
    d.querySelector('button').onclick = function () { d.remove(); busy = false; };
    document.body.appendChild(d);
  };

  /* ----- 「關卡」：平常收成一顆按鈕，點開選圖卡，直接站到那個關卡旁邊 ----- */
  var css2 = document.createElement('style');
  css2.textContent = '#gob{position:fixed;right:16px;top:74px;height:44px;padding:0 13px;font-size:16px;z-index:1}.guiding #gob{visibility:hidden}'
    + '#gom{z-index:6}#gom .plate{width:min(400px,100%);padding:20px 20px 22px}#gom h2{margin:0;font-size:22px;font-weight:500;line-height:1.4}#gom .how{margin:2px 0 14px;font-size:16px;color:var(--soft)}'
    + '#gol{display:grid;gap:10px;margin-bottom:12px}#gol button{display:flex;align-items:center;gap:14px;width:100%;padding:7px;text-align:left;background:var(--paper);border:1.5px solid var(--ink);border-radius:3px}#gol button:active{transform:translateY(2px)}'
    + '#gol img{flex:none;width:112px;height:72px;object-fit:cover;border-radius:2px;display:block}#gol b{display:block;font-weight:500;font-size:19px;line-height:1.5}#gol small{display:block;white-space:normal;font-size:15px;line-height:1.5;color:var(--soft)}#gom .btn{width:100%}'
    + '#veil{position:fixed;inset:0;z-index:3;background:#2b306a;pointer-events:none;opacity:0;transition:opacity .22s}#veil.on{opacity:1}'
    + '@media(max-width:360px){#gol button{gap:10px}#gol img{width:84px;height:60px}#gol small{font-size:14px;letter-spacing:0}}'
    + '@media(max-height:480px){#gom .plate{width:min(640px,100%);padding:12px 16px}#gom .how{margin-bottom:8px}#gol{grid-template-columns:repeat(3,1fr)}#gol button{flex-direction:column;gap:4px;text-align:center}#gol img{width:100%;height:84px}#gol b{font-size:17px}#gol small{font-size:13px}#gom .btn{height:44px}}';
  document.head.appendChild(css2);
  var el = function (tag, id, cls, html) { var e = document.createElement(tag); e.id = id; e.className = cls; e.innerHTML = html; e.hidden = true; document.body.appendChild(e); return e; };
  var gob = el('button', 'gob', 'plate', '關卡'), veil = el('div', 'veil', '', ''),
    gom = el('div', 'gom', 'cover', '<div class="plate"><h2>想去哪裡？</h2><p class="how">點圖片，直接到關卡旁邊</p><div id="gol"></div><button type="button" class="btn">關閉</button></div>');
  gob.type = 'button'; veil.hidden = false; gom.setAttribute('role', 'dialog'); gom.setAttribute('aria-label', '選關卡');

  function places() {   /* 主線一張（星星→石陣→再玩一次，看進度帶到對的地方），再加這座島的小關卡 */
    var S = game.S, p = game.pos, n = 0; W.ISLES.forEach(function (I, i) { if (i < ISLE3D.max && Math.hypot(p.x - I.x, p.z - I.z) < Math.hypot(p.x - W.ISLES[n].x, p.z - W.ISLES[n].z)) n = i; });
    var I = W.ISLES[n], done = S.done > n, ring = !n && !done && S.heard, star = [I.star[0], I.star[1] + 2.3];
    return [{ name: n ? '點亮星星' : '點亮石陣', sub: done ? '再玩一次' : ring ? '換你吹給石頭聽' : '先聽星星唱歌', pic: 'spot-star' + (n + 1) + '.jpg', at: ring ? [2.1, -5] : star, star: 1 }]
      .concat(SPOTS.filter(function (s) { return s.isle === n + 1; })).map(function (s) { return { s: s, x: I.x + s.at[0], z: I.z + s.at[1] }; });
  }
  function close() { gom.hidden = true; gob.focus({ preventScroll: true }); gob.blur(); }
  function goTo(q) {
    close(); veil.classList.add('on');
    setTimeout(function () { game.pos.set(q.x, 0, q.z); if (q.s.star) game.S.armed = true; document.getElementById('tip').hidden = true; }, 230);
    setTimeout(function () { veil.classList.remove('on'); }, 620);   /* 等鏡頭跟上再亮回來 */
  }
  gob.onclick = function () {
    var L = document.getElementById('gol'); L.textContent = '';
    places().forEach(function (q) {
      var b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<img alt=""><span><b></b><small></small></span>';
      b.querySelector('img').src = q.s.pic; b.querySelector('b').textContent = q.s.name; b.querySelector('small').textContent = q.s.sub; b.onclick = function () { goTo(q); }; L.appendChild(b);
    });
    gom.hidden = false;
  };
  gom.onclick = function (e) { if (e.target === gom) close(); }; gom.querySelector('.btn').onclick = close;
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && !gom.hidden) { e.stopImmediatePropagation(); close(); } }, true);
  /* 能走動時才出現：跟左上角「？」同進退 */
  var guide = document.getElementById('guide'), pre = 0, sync = function () { gob.hidden = guide.hidden; if (!guide.hidden && !pre) pre = places().map(function (q) { var i = new Image(); i.src = q.s.pic; return i; });   /* 圖卡先載好，點開就看得到 */
    if (guide.hidden) gom.hidden = true; };
  new MutationObserver(sync).observe(guide, { attributes: true, attributeFilter: ['hidden'] }); sync();
})();
