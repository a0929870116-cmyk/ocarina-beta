/* isle3d/hatch.js：第 2 島「龍蛋窩」（手寫檔，不會被同步蓋掉，1/1）。大龍長成飛天龍後，在窩裡留下一顆蛋：隔天回來就孵出來；
   當天吹完一次回家練習（wk-core.js 的 played 有增加）也會提早孵。蛋不會壞、不扣東西、沒有新貨幣，一共五隻。
   五隻小龍各唱一個音（1 2 3 5 6），按「合唱」一起唱一段；還沒孵出來的音會空著，讓人想把牠們湊齊。
   和生物研究室分開：研究室用水晶碎片養圖鑑的動植物，這裡只有龍，只靠日子和練習。
   存檔：store 的 ocarina3d-hatch {e:窩裡是第幾種（-1 沒有）, d:哪天下的蛋, p:下蛋時吹過幾次, got:[已孵出], h:看過說明}。
   試玩：網址 egg=1 直接看「隔天回來」；預覽時多一顆「快轉到明天」。 */
(function () {
  'use strict';
  var T = window.THREE, W = window.World; if (!T || !W || !window.SPECIES) return;
  var Q = new URLSearchParams(location.search), PV = Q.get('pv') === '1', DEMO = PV && Q.get('egg') === '1' && ISLE3D.isle === 2, KEY = 'ocarina3d-hatch', I = W.ISLES[1], NX = 5.3, NZ = -1.15, FULL = 60;
  var KIND = [{ n: '青草龍', c: '#8ccf7d', v: 1, top: 'leaf' }, { n: '蜜桃龍', c: '#f7a8b4', v: 2, top: 'petal' }, { n: '星光龍', c: '#f5cc5c', v: 3, top: 'star' }, { n: '湖水龍', c: '#6cc3e0', v: 5, top: 'drop' }, { n: '暮色龍', c: '#a98fe0', v: 6, top: 'moon' }];
  var HOME = [[-1.1, .3], [-1, -.75], [0, -1.15], [1, -.75], [1.1, .3]], SONG = [[1, 1], [2, 1], [3, 1], [5, 1], [6, 1.5], [5, .5], [3, 1], [5, 1], [6, 1], [5, 1], [3, 1], [2, 1], [1, 2]];
  var A = { e: -1, d: '', p: 0, got: [], h: 0 }, skip = 0, root, egg, shell, cap, bot, eggM, spotM, glow, kids = [], sing = null, show = null, pin = null, clock = 0, label, pet = 0, ready = false, cp = null, lp = null, laid = 0;
  try { if (!DEMO) Object.assign(A, JSON.parse(ISLE3D.store.getItem(KEY) || '{}')); } catch (e) { }
  if (!Array.isArray(A.got)) A.got = [];
  function save() { ISLE3D.store.setItem(KEY, JSON.stringify(A)); }
  function day(n) { return new Date(Date.now() + 288e5 + (n || 0) * 864e5).toISOString().slice(0, 10); }   /* 台灣時間，和每週任務同一種算法 */
  function plays() { if (PV) return 0; try { return OLMSave.read(OLMSave.K.WK).played | 0; } catch (e) { return 0; } }
  function due() { if (A.e < 0) return false; var n = plays(); if (n < A.p) { A.p = 0; } return day(skip) > A.d || n > A.p; }
  if (DEMO) { ISLE3D.store.setItem('ocarina3d-dragon2', JSON.stringify({ sec: FULL + 1, candy: 2, got: {}, col: 0, seen: 3 })); A = { e: 2, d: day(-1), p: 0, got: [], h: 1 }; }

  /* ---------- 造型：和大龍同一家，頭上的小東西和顏色不同 ---------- */
  function baby(k, par) {
    var K = KIND[k], g = new T.Group(), b = new T.Group(), hd = new T.Group(), m = W.mesh, sk = W.mat(K.c, 1, { roughness: .55 }), be = W.mat('#fff0cd', 1), wg = W.mat('#fff0cd', 1, { side: T.DoubleSide }), tp, wings = []; par.add(g); g.add(b);
    m(W.blob(.5, .02, 1, 20), sk, b, 0, .56, 0); m(W.blob(.4, .01, 1, 18), be, b, 0, .52, .17).scale.z = .85; hd.position.set(0, 1.06, .1); b.add(hd); m(W.blob(.6, .012, .9, 24), sk, hd, 0, .2, 0); m(W.blob(.3, .01, .7, 18), sk, hd, 0, .05, .46).scale.x = 1.2; m(W.blob(.23, .01, .4, 14), be, hd, 0, -.06, .5).scale.x = 1.15;
    [-1, 1].forEach(function (s) { m(new T.SphereGeometry(.026, 8, 6), new T.MeshBasicMaterial({ color: '#5a3a30' }), hd, .09 * s, .14, .74); m(new T.SphereGeometry(.1, 10, 8), W.mat('#ff9fa6', 1), hd, .4 * s, .06, .36).scale.z = .45; m(W.blob(.17, .01, .9, 12), sk, b, .25 * s, .14, .08); m(W.blob(.11, .01, 1.2, 10), sk, b, .43 * s, .6, .24).rotation.set(-.8, 0, .4 * s); var a = new T.Group(); a.position.set(.26 * s, .8, -.3); b.add(a); var o = m(SPECIES.petal(.62, .5, .05, .25, .6), wg, a); o.rotation.set(-.2, 0, -s * 1.05); wings.push([a, s]); });
    W.eyes(hd, .22, .31, .49, .115); var p = b; for (var j = 0; j < 3; j++) m(W.blob(.22 - j * .05, .01, .9, 12), sk, b, 0, .34 + j * .05, -.48 - j * .2);
    if (K.top === 'leaf') { tp = W.mat('#5fa04e', 1, { side: T.DoubleSide }); [-1, 1].forEach(function (s) { var o = m(SPECIES.petal(.42, .24, .08, .3, .7), tp, hd, 0, .7, 0); o.rotation.order = 'YXZ'; o.rotation.set(-.7, s * 1.45, 0); }); }
    else if (K.top === 'petal') { tp = W.mat('#ff7f9b', 1, { side: T.DoubleSide }); for (j = 0; j < 5; j++) { var o = m(SPECIES.petal(.28, .24, .05, .3, .8), tp, hd, .3, .66, .12); o.rotation.order = 'YXZ'; o.rotation.set(-.4, j * 1.257, 0); } m(new T.SphereGeometry(.07, 10, 8), W.mat('#ffe08a', 1), hd, .3, .72, .12); }
    else if (K.top === 'star') m(W.starGeo(.24, .06), W.mat('#ffb327', 1, { emissive: '#a86a00' }), hd, 0, .92, .08);
    else if (K.top === 'drop') { tp = W.mat('#3f9ccc', 1, { roughness: .3 }); for (j = 0; j < 3; j++) m(new T.ConeGeometry(.12 - j * .02, .36 - j * .07, 9), tp, hd, 0, .78 - j * .1, .06 - j * .24).rotation.x = -.35 - j * .4; }
    else { o = m(new T.TorusGeometry(.17, .055, 8, 20, 4.1), W.mat('#ffe9a8', 1, { emissive: '#8a6420' }), hd, 0, .9, .06); o.rotation.z = 1.1; }
    SPECIES.bake(b, [hd, wings[0][0], wings[1][0]]); SPECIES.bake(hd); g.scale.setScalar(.48); return { k: k, g: g, b: b, hd: hd, wings: wings, hop: 0, t: k * 1.7, yaw: 0 };
  }
  function place(b) { var h = HOME[b.k]; b.x = NX + h[0]; b.z = NZ + h[1]; b.y = W.bump(b.x, b.z); b.g.position.set(b.x, b.y, b.z); }
  function addKid(k) { var b = baby(k, root); place(b); kids.push(b); ISLE3D.pal.targets.push({ g: b.g, mid: .4, tap: function () { game.wake(); note(b, 1); } }); return b; }
  function note(b, v) { b.hop = .7; game.voice && game.tone(KIND[b.k].v, 0, .45 * v, .2); if (b.k === 2) game.burst(at(b.x, b.y + .9, b.z), 8); }
  function at(x, y, z) { return new T.Vector3(I.x + x, y, I.z + z); }
  function paint() { var K = KIND[Math.max(0, A.e)]; eggM.color.set('#f6e7bd').lerp(new T.Color(K.c), .28); spotM.color.set(K.c); egg.visible = A.e >= 0 && !(show && show.open); cap.visible = bot.visible = true; cap.position.set(0, 0, 0); cap.rotation.set(0, 0, 0); egg.rotation.set(0, 0, 0); }

  var build = W.build; W.build = function (scene) {
    var w = build.apply(this, arguments); root = new T.Group(); w.isles[1].g.add(root); egg = new T.Group(); egg.position.set(NX, W.bump(NX, NZ) + .2, NZ); root.add(egg);
    eggM = new T.MeshStandardMaterial({ color: '#f6e7bd', roughness: .45, side: T.DoubleSide }); spotM = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .45 });   /* 不用 W.mat：它每格會把顏色蓋回原本的 */ cap = new T.Group(); bot = new T.Group(); egg.add(cap, bot);
    var half = function (a, l, p) { var g = new T.SphereGeometry(.42, 28, 14, 0, 6.2832, a, l), q = g.attributes.position; for (var k = 0; k < q.count; k++) { var y = q.getY(k), z = Math.abs(y) < .04 ? Math.sin(Math.atan2(q.getZ(k), q.getX(k)) * 9) * .05 : 0; q.setXYZ(k, q.getX(k) * (1 - y * .35), y * 1.28 + z, q.getZ(k) * (1 - y * .35)); } g.computeVertexNormals(); W.mesh(g, eggM, p, 0, .45, 0); }; half(0, 1.5708, cap); half(1.5708, 1.5708, bot);
    [[.17, .78, .25, .09, cap], [-.2, .6, .33, .1, cap], [.16, .26, .36, .09, bot], [-.14, .2, .34, .07, bot], [.3, .56, .25, .07, cap]].forEach(function (s) { var o = W.mesh(new T.SphereGeometry(s[3], 12, 8), spotM, s[4], s[0], s[1], s[2]); o.scale.z = .3; o.lookAt(o.position.clone().add(new T.Vector3(s[0], (s[1] - .45) * .6, s[2]))); });
    glow = W.glow('#ffb85a', 2.4, .2); glow.position.y = .5; egg.add(glow); A.got.forEach(addKid); paint();
    label = { i: 1, x: NX, z: NZ, h: 1.9, r: 3, n: '龍蛋窩', f: 7, id: 'hatch', act: '看看蛋', hide: true, spot: { run: touch } }; w.labels.push(label); return w;
  };

  /* ---------- 說明卡、快轉鈕 ---------- */
  var css = document.createElement('style'); css.textContent = '.hatching #act,.hatching #note,.hatching #jump,.hatching #drake,.hatching #compass,.hatching #stick{visibility:hidden}#eggNext{position:fixed;left:14px;top:140px;z-index:4;height:44px;min-width:0;padding:0 14px;font-size:16px;pointer-events:auto}@media(max-height:480px){#eggNext{top:120px}}'; document.head.appendChild(css);
  var how = document.createElement('div'); how.id = 'helpEgg'; how.className = 'cover ihelp'; how.hidden = true; how.setAttribute('role', 'dialog'); how.setAttribute('aria-label', '龍蛋怎麼孵'); how.innerHTML = '<div class="plate"><div class="pic"><img src="g-hatch.webp" alt="" width="780" height="450"></div><p>明天回來，小龍就出來了。</p><p>回家練習一次，今天就能孵。</p><button type="button" class="btn main">知道了</button></div>'; document.body.appendChild(how);
  how.querySelector('button').onclick = function () { game.wake(); how.hidden = true; A.h = 1; save(); };
  var nx = document.createElement('button'); nx.type = 'button'; nx.id = 'eggNext'; nx.className = 'btn'; nx.textContent = '快轉到明天'; nx.hidden = true; document.body.appendChild(nx); nx.onclick = function () { game.wake(); skip++; nx.hidden = true; };

  function start() { sing = { n: 0, w: .9 }; pin = game.pos.clone(); document.getElementById('tip').hidden = true; }
  function touch() {   /* 走到窩邊按一下：有小龍就合唱；只有蛋就搖一搖、唱出裡面那隻的音 */
    if (show) return; if (kids.length) { if (sing) return; start(); if (kids.length < 5) setTimeout(function () { if (!show) game.tip('還缺 ' + (5 - kids.length) + ' 個音，等牠們孵出來', 3600); }, 8200); return; }
    if (A.e >= 0) { pet = 1.2; game.tone(KIND[A.e].v, .1, .4, .12); game.tone(KIND[A.e].v, .6, .4, .12); game.tip(A.h ? '裡面有聲音，明天再來看' : '裡面有聲音', 3000); if (!A.h) setTimeout(function () { how.hidden = false; }, 1100); }
  }
  function lay() {
    var left = [0, 1, 2, 3, 4].filter(function (k) { return A.got.indexOf(k) < 0; }); if (!left.length) return; A.e = left[Math.random() * left.length | 0]; A.d = day(skip); A.p = plays(); save(); paint(); laid = 1;
    [5, 3, 5].forEach(function (n, q) { game.bell(n, q * .14, .1); }); game.burst(at(NX, 1, NZ), 30); game.tip('大龍在窩裡留下一顆蛋', 3600);
  }
  function hatch() { show = { t: 0, k: A.e, step: 0 }; pin = game.pos.clone(); nx.hidden = true; game.hush(); document.getElementById('tip').hidden = true; }

  function free() { var S = game.S; return S.playing && !S.quiz && !S.talk && !game.cross && !game.sweep && !game.care.on && document.getElementById('end').hidden && !game.ride.on && !game.fin.on && !game.story.on && !ISLE3D.hiding() && !ISLE3D.isBusy() && how.hidden; }
  function hold() { game.pos.copy(pin); game.S.armed = false; game.dPos.set(I.x + NX + 1.6, 0, I.z + NZ - 3); document.body.classList.add('hatching'); }   /* 演出時主角不動，大龍站到後面看 */
  function film(dt, cam, look, q) { var tall = innerHeight > innerWidth, c = at(NX - .5, 2.2, NZ + q), l = at(NX - .1, tall ? .45 : .75, NZ), k = 1 - Math.exp(-dt * 3); if (!cp) { cp = cam.position.clone(); lp = look.clone(); } cp.lerp(c, k); lp.lerp(l, k); cam.position.copy(cp); look.copy(lp); game.boy.visible = game.elf.visible = false; }
  function release() { document.body.classList.remove('hatching'); game.boy.visible = game.elf.visible = true; cp = lp = null; }
  function stage(dt, cam, look) {   /* 孵出來那一刻：敲三下、裂開、跳出來、唱牠的音 */
    var s = show, K = KIND[s.k], t = s.t += dt, tall = innerHeight > innerWidth; hold(); ['w', 'a', 's', 'd'].forEach(function (k) { game.keys[k] = 0; });
    [.9, 1.7, 2.4].forEach(function (w, n) { if (s.step === n && t > w) { s.step++; s.kick = .45; game.bell(K.v, 0, .1 + n * .03); } }); s.kick = Math.max(0, (s.kick || 0) - dt); egg.rotation.z = Math.sin(t * 38) * s.kick * .5; glow.material.opacity = .25 + Math.min(1, t / 3) * .6;
    if (s.step === 3 && t > 3.2) { s.step = 4; s.b = addKid(s.k); game.burst(at(NX, 1, NZ), 70); [1, 3, 5, 8].forEach(function (n, q) { game.bell(n, q * .09, .1); }); A.got.push(s.k); A.e = -1; save(); }
    if (s.step >= 4) { var u = Math.min(1, (t - 3.2) / .9), b = s.b, j = Math.max(0, Math.min(1, (t - 5.2) / .9)); cap.position.set(u * .7, Math.sin(u * 2.6) * 1.1 - u * .5, -.3 * u); cap.rotation.z = -u * 2.4; if (t > 4.6) { cap.visible = false; bot.visible = t < 5.9; } glow.material.opacity *= 1 - u * .8; var e = j * j * (3 - 2 * j); b.held = true; b.g.position.set(NX + (b.x - NX) * e, W.bump(NX, NZ) + .28 + Math.sin(Math.min(1, u * 1.2) * 3.14) * .35 * (1 - j) + Math.sin(j * 3.14) * .7 + (b.y - W.bump(NX, NZ) - .28) * e, NZ + (b.z - NZ) * e); b.g.scale.setScalar(.48 * Math.min(1, .3 + u * .7)); }
    if (s.step === 4 && t > 4.2) { s.step = 5; s.b.hop = .7; game.tone(K.v, 0, .5, .2); game.caption(K.n + '，你好'); } if (s.step === 5 && t > 6.4) { s.step = 6; s.b.hop = .7; game.tone(K.v, 0, .5, .2); }
    film(dt, cam, look, tall ? 4.6 : 3.8);
    if (t > 8.2) { game.caption(''); s.b.held = false; release(); show = null; laid = -1.5; paint(); if (A.got.length === 5) { game.tip('五隻到齊了，按「合唱」聽聽看', 4200); setTimeout(function () { if (!sing && free()) start(); }, 2600); } }
  }

  var tick0 = ISLE3D.growTick;
  ISLE3D.growTick = function (dt, cam, look) {
    tick0(dt, cam, look); if (!root || !game.world.isles[1].g.visible) return; clock += dt; var S = game.S;
    if (DEMO && !ready && S.playing) { ready = true; S.crossed = true; S.armed = false; game.pos.set(I.x + NX - 1.9, 0, I.z + NZ - .1); game.dPos.copy(game.pos); document.querySelectorAll('#tour,[id^=help]').forEach(function (e) { e.hidden = true; }); }
    var ok = free(), d = Math.hypot(game.pos.x - I.x - NX, game.pos.z - I.z - NZ); label.hide = A.e < 0 && !kids.length || !!show; label.act = kids.length ? '合唱' : '看看蛋';
    if (show) stage(dt, cam, look); else if (sing) { hold(); ['w', 'a', 's', 'd'].forEach(function (k) { game.keys[k] = 0; }); film(dt, cam, look, innerHeight > innerWidth ? 6 : 4.4); }
    else {
      if (ok && !sing && A.e >= 0 && d < 5.2 && due()) hatch();
      if (laid < 0) laid = Math.min(0, laid + dt); else if (ok && A.e < 0 && A.got.length < 5 && game.D.sec >= FULL && d < 9) lay();
      if (A.e >= 0) { pet = Math.max(0, pet - dt); laid = Math.max(0, laid - dt); egg.rotation.z = Math.sin(clock * (pet ? 30 : 2)) * (pet ? .1 : .02); egg.position.y = W.bump(NX, NZ) + .2 + laid * laid * 1.6; glow.material.opacity = .2 + Math.sin(clock * 2) * .06; }
    }
    if (PV) nx.hidden = !(ok && !show && !sing && A.e >= 0 && !due() && d < 9);
    if (sing) { sing.w -= dt; if (sing.w <= 0) { var n = SONG[sing.n++]; if (!n) { sing = null; release(); } else { sing.w += n[1] * .42; kids.forEach(function (b) { if (KIND[b.k].v === n[0]) note(b, n[1]); }); if (sing.n === SONG.length) sing.w += .5; } } }
    kids.forEach(function (b) {
      b.hop = Math.max(0, b.hop - dt); var h = b.hop > 0 ? Math.sin((.7 - b.hop) / .7 * 3.1416) : 0, f = b.k; b.t += dt; var near = d < 5, yaw = sing ? -b.x * .25 + NX * .25 : near ? Math.atan2(game.pos.x - I.x - b.x, game.pos.z - I.z - b.z) : Math.sin(b.t * .3) * 1.2; b.yaw += Math.atan2(Math.sin(yaw - b.yaw), Math.cos(yaw - b.yaw)) * Math.min(1, dt * 3); if (show && show.b === b) b.yaw = 0;
      if (!b.held) { b.g.position.set(b.x, b.y + h * (f === 3 ? .2 : f === 4 ? .8 : .42), b.z); b.g.scale.setScalar(.48); }
      b.g.rotation.set(0, b.yaw + (f === 1 && b.hop ? (1 - b.hop / .7) * 6.2832 : 0), 0); b.b.rotation.set(0, 0, f === 3 ? h * .4 * Math.sin(b.t * 20) : 0); b.hd.rotation.set(-h * .25, 0, Math.sin(b.t * 1.4) * .07); b.b.scale.set(1 + h * .05, 1 - h * .04 + Math.sin(b.t * 2.2) * .012, 1); b.wings.forEach(function (w) { w[0].rotation.y = w[1] * (.2 + Math.sin(b.t * (b.hop ? 26 : 3)) * (b.hop ? .5 : .12)); });
    });
  };
  ISLE3D.extra = function (n) { return n === 1 && game.S.crossed && (A.e >= 0 || kids.length) ? [{ isle: 2, name: '龍蛋窩', pic: 'spot-hatch.jpg', x: NX, z: NZ, r: 2.2, at: [NX - 1.9, NZ - .1] }] : []; };
  ISLE3D.hatch = { get a() { return A; }, get show() { return show; }, kids: kids, due: due, touch: touch, place: [NX, NZ] };   /* 給自動測試用 */
})();
