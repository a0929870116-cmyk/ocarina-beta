/* try/kit.js：試作小頁共用的聲音、音符圖、凱爾特編織圈、3D 小工具 */
(function () {
  'use strict';
  var T = window.THREE, PI = Math.PI, K = window.Kit = {}, ac = null, out = null, mute = false;
  K.audio = function () { if (!ac) { var A = window.AudioContext || window.webkitAudioContext; if (!A) return; ac = new A(); out = ac.createGain(); out.gain.value = mute ? 0 : 1; out.connect(ac.destination); } if (ac.state !== 'running') ac.resume(); };
  K.mute = function () { mute = !mute; if (out) out.gain.value = mute ? 0 : 1; return mute; };
  K.hit = function (type, f0, f1, at, len, vol) { if (!ac) return; var t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(vol, t + .012); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len + .03); };
  /* 像陶笛的長音；回傳 stop()。給 len 就自己停 */
  K.sing = function (f, at, len, vol) { if (!ac) return function () { }; var t = ac.currentTime + (at || 0) + .01, g = ac.createGain(), L = [], v = vol || .18; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .035); g.connect(out); [[1, 1], [2, .1], [3, .05]].forEach(function (k) { var o = ac.createOscillator(), a = ac.createGain(); o.frequency.value = f * k[0]; a.gain.value = k[1]; o.connect(a).connect(g); o.start(t); L.push(o); }); function stop(x) { g.gain.cancelScheduledValues(x); g.gain.setValueAtTime(v, x); g.gain.linearRampToValueAtTime(0, x + .05); L.forEach(function (o) { o.stop(x + .07); }); } if (len) { stop(t + len - .05); return function () { try { g.disconnect(); } catch (e) { } }; } return function () { stop(ac.currentTime + .005); }; };
  K.drum = function (at, hi, vol) { K.hit('triangle', hi ? 420 : 210, hi ? 260 : 95, at || 0, .13, vol || .2); };
  function canvas(w, h, f) { var c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); return c; }
  function glyph(c, v, x, y, s, col) {   /* 音符自己畫，每支手機都一樣 */
    c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = c.strokeStyle = col; c.lineCap = 'round'; var dot = v === 1.5 || v === 3, b = dot ? v / 1.5 : v, open = b >= 2, ox = dot ? -7 : 0, hx = ox - (b === 4 ? 0 : 5), hy = b === 4 ? 0 : 22;
    c.save(); c.translate(hx, hy); c.rotate(-.35); c.beginPath(); c.ellipse(0, 0, b === 4 ? 21 : 16, b === 4 ? 13.5 : 11.5, 0, 0, 7); if (open) { c.lineWidth = 6.5; c.stroke(); } else c.fill(); c.restore();
    if (b < 4) { c.lineWidth = 5; c.beginPath(); c.moveTo(hx + 15.5, hy - 5); c.lineTo(hx + 15.5, -36); c.stroke(); }
    if (b < 1) { c.beginPath(); c.moveTo(hx + 14, -38); c.bezierCurveTo(hx + 18, -20, hx + 40, -18, hx + 29, 7); c.bezierCurveTo(hx + 33, -10, hx + 22, -14, hx + 14, -16); c.fill(); }
    if (dot) { c.beginPath(); c.arc(hx + 31, hy - 2, 5.5, 0, 7); c.fill(); } c.restore();
  }
  function knot(c, x, y, r, amp, n, w, dark, light) {   /* 兩股繩一上一下編成的圈 */
    var seg = n * 24, k, i; function P(s, u) { var a = u * 2 * PI, R = r + amp * Math.sin(a * n + s * PI); return [x + Math.cos(a) * R, y + Math.sin(a) * R]; }
    function run(s, a, b) { [[w + 4, dark], [w, light]].forEach(function (p) { c.lineWidth = p[0]; c.strokeStyle = p[1]; c.lineCap = 'butt'; c.beginPath(); for (i = a; i <= b; i++) { var o = P(s, i / seg); i === a ? c.moveTo(o[0], o[1]) : c.lineTo(o[0], o[1]); } c.stroke(); }); }
    run(0, 0, seg); run(1, 0, seg); for (k = 0; k < n * 2; k += 2) run(0, k * 12 - 5, k * 12 + 5);
  }
  K.canvas = canvas; K.glyph = glyph; K.knot = knot;
  K.face = function (c, v, S, col) { var h = S / 2; c.clearRect(0, 0, S, S); c.fillStyle = col; c.beginPath(); c.arc(h, h, h, 0, 7); c.fill(); c.save(); c.scale(S / 256, S / 256); knot(c, 128, 128, 114, 6, 10, 4.5, 'rgba(40,40,80,.35)', '#fff6df'); c.fillStyle = '#FBF5E6'; c.beginPath(); c.arc(128, 128, 101, 0, 7); c.fill(); glyph(c, v, 128, 128, 2.15, '#33291f'); c.restore(); };
  K.seed = function (n) { return function () { n = (n * 16807) % 2147483647; return n / 2147483647; }; };
  K.tex = function (c) { var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; };
  K.mat = function (c, o) { return new T.MeshStandardMaterial(Object.assign({ color: c, roughness: .8 }, o || {})); };
  K.mesh = function (g, m, p, x, y, z) { var o = new T.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); o.castShadow = o.receiveShadow = true; p.add(o); return o; };
  K.render = function (cv) { var R = new T.WebGLRenderer({ canvas: cv, antialias: true }); R.outputEncoding = T.sRGBEncoding; R.toneMapping = T.ACESFilmicToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap; return R; };
  K.size = function (R, cam) { var w = innerWidth, h = innerHeight; R.setPixelRatio(Math.min(devicePixelRatio || 1, Math.sqrt(1.9e6 / (w * h)), 2)); R.setSize(w, h, false); cam.aspect = w / h; };
  /* 半透明的漸層不用 canvas：iPhone 會在 canvas 加雜點，淡的地方會變成彩色點點。f(u,v) 回傳 [r,g,b,a]，0～1 */
  K.soft = function (w, h, f) { var d = new Uint8Array(w * h * 4), k = 0; for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) f((x + .5) / w, (y + .5) / h).forEach(function (v) { d[k++] = Math.max(0, Math.min(255, v * 255)); }); var t = new T.DataTexture(d, w, h, T.RGBAFormat); t.encoding = T.sRGBEncoding; t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; };
  K.glow = function (a) { return K.soft(64, 64, function (u, v) { var r = Math.min(1, Math.hypot(u - .5, v - .5) * 2), e = Math.pow(1 - r, 2.4) * a; return [1, .84 - .12 * r, .56 - .2 * r, e]; }); };
  K.say = function (t) { var e = document.getElementById('say'); e.textContent = t; e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); };
  K.sound = function (b) { b.onclick = function () { b.blur(); K.audio(); b.querySelector('#wave').setAttribute('d', K.mute() ? 'M17 9.5l5 5M22 9.5l-5 5' : 'M16.5 9a4 4 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11'); }; };
})();
