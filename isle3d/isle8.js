/* isle3d/isle8.js：第 8 島「海灘」（手寫檔）。玩法「寄居蟹小隊」：打鼓下口令，小隊照著拍子動（概念參考「用拍子指揮隊伍」這一類遊戲，口令、角色、音樂都是自己做的）。
   一小節換你打，下一小節換小隊動。每個口令是一種節奏：前進、躲進殼、跳。先看前面有什麼，再想該打哪一個；口令學會後畫面就不再提示，只顯示你剛剛打在哪裡。
   整局不停拍子，時間用 performance.now 算、聲音排在音訊時鐘上，畫面掉格也不會走拍。只有一顆鼓，點畫面、按空白鍵都算，不收音，全班可以一起打。 */
(function () {
  'use strict';
  if (!window.THREE || !window.World || !ISLE3D.addIsle) return;
  var T = window.THREE, W = window.World, K = ISLE3D.craft, rnd = K.rnd, ease = K.ease, near = K.near, i = 7, out = function () { return game.world; };
  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- 口令：一小節 8 格（每格半拍），寫哪幾格要打 ---------- */
  var NAME = { go: '前進', hide: '躲進殼', jump: '跳' };
  var BEAT = [{ go: [0, 2, 4], hide: [0, 1, 2, 3, 4], jump: [0, 4, 5, 6] }, { go: [0, 2, 4], hide: [0, 1, 2, 3, 4], jump: [0, 4, 5, 6] }, { go: [0, 3, 4], hide: [0, 1, 2, 3, 4], jump: [0, 4, 5, 6] }], BPM = [80, 90, 100], TOL = [.85, .75, .68];
  var shoreX = function (z) { return 2.1 + .4 * Math.sin(z * .55 + .6) - (z < -5 ? (z + 5) * .35 : 0); };
  var PZ = function (n) { return 1.1 - n * .84; }, PX = function (z) { return .62 + .22 * Math.sin(z * .6); };
  var crabs = [], pet = null, drum = null, sea = null, wave = null, log = null, grassG = null, salt = null, reeds = null, star5 = [], lampsT = [], swarm = null;

  function build(k) {
    var g = k.g, at = W.at, wall = k.wall, kit = function (n, L, c) { W.kit(g, i, n, L, c); }, j;
    var LANE = [[-1, 11], [-.6, 7], [.2, 3], [.7, -1], [.9, -5], [1, -11]], lx = function (z) { for (var q = 0; q < LANE.length - 1; q++) if (z <= LANE[q][1] && z >= LANE[q + 1][1]) { var u = (LANE[q][1] - z) / (LANE[q][1] - LANE[q + 1][1]); return LANE[q][0] + (LANE[q + 1][0] - LANE[q][0]) * u; } return 1; };
    var green = function (z) { return -3.1 + .5 * Math.sin(z * .7 + 1) + (z > 5 ? (z - 5) * .2 : 0); }, sandy = function (x, z) { return x > green(z); };
    W.ground(i, g, function (c, S, u) {
      c.fillStyle = '#e9c98f'; c.fillRect(0, 0, S, S); for (var n = 0; n < 15000; n++) { c.fillStyle = ['rgba(255,240,205,.5)', 'rgba(176,128,78,.28)', 'rgba(214,170,112,.5)'][n % 3]; c.fillRect(rnd(0, S), rnd(0, S), rnd(1, 3), rnd(1, 2.4)); }
      c.lineCap = 'round'; for (n = 0; n < 130; n++) { var x = rnd(-3, 2.5), z = rnd(-9, 9); c.strokeStyle = n % 2 ? 'rgba(255,244,214,.5)' : 'rgba(178,130,82,.3)'; c.lineWidth = rnd(2, 4); c.beginPath(); c.moveTo(u(x), u(z)); c.quadraticCurveTo(u(x + .45), u(z - .12), u(x + .9), u(z + .05)); c.stroke(); }
      c.strokeStyle = 'rgba(176,126,84,.5)'; c.lineWidth = 52; c.beginPath(); for (var z2 = -11; z2 <= 11; z2 += .5) c.lineTo(u(shoreX(z2) + .25), u(z2)); c.stroke(); c.fillStyle = '#4a8f92'; c.beginPath(); c.moveTo(S, 0); for (z2 = -12; z2 <= 12; z2 += .5) c.lineTo(u(shoreX(z2) + .7), u(z2)); c.lineTo(S, S); c.fill();
      c.fillStyle = '#7fae5c'; c.beginPath(); c.moveTo(0, 0); for (z2 = -12; z2 <= 12; z2 += .25) c.lineTo(u(green(z2) - .25 + rnd(-.16, .16)), u(z2)); c.lineTo(0, S); c.fill(); c.save(); c.clip(); W.strokes(c, S, ['#64974b', '#9cc874', '#719f52'], 5200); c.restore();
    });
    /* 海：從沙灘邊一路到島的邊緣，再往下落 */
    var P = [], U = [], I = [], a, r; for (var q = 0; q <= 60; q++) { var z = -10.6 + q / 60 * 21.2; for (j = 0; j <= 10; j++) { var x0 = shoreX(z), x1 = Math.max(x0 + .02, Math.sqrt(Math.max(0, 110 - z * z)) * .985), x = x0 + (x1 - x0) * j / 10; a = Math.atan2(z, x); r = W.edge(i, a) * .995; var d0 = Math.hypot(x, z); if (d0 > r) { x *= r / d0; } P.push(x, .15, d0 > r ? z * r / d0 : z); U.push(x - x0, z); if (q < 60 && j < 10) { var b = q * 11 + j; I.push(b, b + 11, b + 1, b + 1, b + 11, b + 12); } } }
    var sg = new T.BufferGeometry(); sg.setAttribute('position', new T.Float32BufferAttribute(P, 3)); sg.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); sg.setIndex(I);
    sea = new T.Mesh(sg, new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: { wt: out().wind, pull: { value: 0 }, L: { value: 1 } }, vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
      fragmentShader: 'uniform float wt,pull,L;varying vec2 u;varying vec3 w;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float s=.05+.22*sin(wt*.9)+pull+.22*n(vec2(u.y*1.3,wt*.35)),d=u.x-s;if(d<-.02)discard;float r=n(w.xz*1.7+vec2(wt*.35,-wt*.2))*.6+n(w.xz*4.3-vec2(wt*.3,wt*.4))*.4;vec3 v=normalize(cameraPosition-w);float f=pow(1.-max(v.y,0.),2.);vec3 c=mix(vec3(.16,.62,.62),vec3(.03,.24,.40),smoothstep(.2,4.5,d));c=mix(c,vec3(.95,.66,.55),f*.5*r+f*.14);float ln=abs(fract(d*.42-wt*.07+r*.16)-.5);float foam=smoothstep(.34,.0,d-r*.3)+smoothstep(.045,.0,ln-.01)*smoothstep(4.6,.6,d)*smoothstep(.34,.62,n(w.xz*2.1+9.));c=mix(c,vec3(1.,.97,.92),clamp(foam,0.,1.)*.85);c+=vec3(1.,.85,.6)*smoothstep(.8,.87,n(w.xz*vec2(7.,9.)+wt*.5))*.5;gl_FragColor=vec4(c*L,smoothstep(-.02,.1,d)*mix(.72,.95,smoothstep(0.,1.6,d)));\n#include <encodings_fragment>\n}' })); g.add(sea); [.35, -.25, .9].forEach(function (n) { W.falls(g, i, n, 2.6); });
    for (z = -8.5; z <= 9; z += 1.15) { wall(shoreX(z) + 1.6, z, 1.05); wall(shoreX(z) + 3.6, z, 1.5); }
    /* 椰子樹、燈、花叢 */
    [[-5.6, -3.9, .92, 1.3, .5], [-6.7, -1, 1.02, 1.5, -.35], [-5.3, 4.4, .86, 1.2, .7], [-4.4, -6.8, .8, 1.1, .2]].forEach(function (t) { SPECIES.palm(g, i, t[0], t[1], t[2], t[3], t[4]); wall(t[0], t[1], .42); });
    lampsT = [K.post(g, i, -2.7, 5.6, .95, 1), K.post(g, i, -3.1, -2.5, .95, 1), K.post(g, i, -.9, -8.2, .9, 1)];
    var base = function (x, z) { return sandy(x, z) || near(x, z, -3.1, -2.5, .4); }, busy = function (x, z) { return sandy(x, z + 0) || x > green(z) - .35 || near(x, z, -5.6, -3.9, .6) || near(x, z, -6.7, -1, .6) || near(x, z, -5.3, 4.4, .6); };
    W.turf(g, i, 3000, base, ['#4f8f4a', '#a6d27a']); kit('Grass_Common_Short', W.scatter(i, 90, busy).map(function (p) { return at(p.x, p.z, rnd(.3, .46)); }), '#b6e08a'); kit('Plant_1_Big', W.scatter(i, 9, function (x, z) { return busy(x, z) || Math.hypot(x, z) < 6; }).map(function (p) { return at(p.x, p.z, rnd(.3, .5)); }), '#8fd07a'); var F = W.scatter(i, 84, busy); [['Flower_4_Group', '#ff6a5a', .5], ['Flower_3_Group', '#ffffff', .5], ['Flower_3_Group', '#c98af0', .48], ['Flower_4_Group', '#ffd166', .46]].forEach(function (n, q) { kit(n[0], F.filter(function (_, m) { return m % 4 === q; }).map(function (p) { return at(p.x, p.z, n[2] * rnd(.85, 1.25)); }), n[1]); });
    kit('Bush_Common_Flowers', [at(-7.9, 1.8, .7), at(-6.6, 6.2, .6), at(-7.4, -4.9, .7), at(-3.6, 7.9, .5)], '#a9d987'); W.ferns(g, i, [[-4.4, 2.9, 1], [-7.6, 3.9, 1.1], [-5.2, -5.4, 1], [-8.4, -2.4, 1]]); W.rocks(g, i, [[2.1, 7.9, 1], [3.2, 7.2, 1.3], [-8.5, .4, 1.2], [5.6, 1.9, 1.5], [6.6, 2.6, 1.1], [4.5, -6.2, 1.5], [5.6, -5.4, 1.2], [-2.3, -9, .9]]); [[2.1, 7.9, .45], [3.2, 7.2, .5], [-8.5, .4, .5]].forEach(function (p) { wall(p[0], p[1], p[2]); });
    /* 沙灘上的貝殼、海星 */
    var fan = new T.CircleGeometry(.2, 18, .35, 2.45), fp = fan.attributes.position; for (j = 1; j < fp.count; j++) { var rr = .2 * (1 + .07 * Math.cos(j * 2)), an = Math.atan2(fp.getY(j), fp.getX(j)); fp.setXYZ(j, Math.cos(an) * rr, Math.sin(an) * rr - .05, .02 + .03 * (j % 2)); } fp.setZ(0, .1); fan.computeVertexNormals();
    var SS = W.scatter(i, 40, function (x, z) { return !sandy(x, z) || x > shoreX(z) - .1 || x < green(z) + .3 || Math.abs(x - PX(z)) < 1 && z < 2 && z > -7; }); W.inst(fan, W.mat('#ffe3d2', i, { side: T.DoubleSide, map: null, roughness: .4 }), SS.slice(0, 22).map(function (p) { return { x: p.x, y: W.bump(p.x, p.z) + .05, z: p.z, rx: -1.35, rz: 0, ry: rnd(0, 6.3), s: rnd(.7, 1.25) }; }), g, null); kit('Pebble_Round_1', SS.slice(22).map(function (p) { return at(p.x, p.z, rnd(.3, .55)); }));
    var sf = new T.ExtrudeGeometry((function () { var s = new T.Shape(); for (var n = 0; n <= 50; n++) { var a = n / 50 * 6.283, r = .17 + .17 * Math.pow(.5 + .5 * Math.cos(a * 5), 1.5); s[n ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return s; })(), { depth: .02, bevelEnabled: true, bevelSize: .05, bevelThickness: .05, bevelSegments: 3 }); star5 = [[-1.9, .3, '#f4785c'], [-2.3, 3.7, '#f2a45a'], [-1.6, -4.4, '#f4785c'], [1.5, 5.2, '#e9688a']].map(function (p) { var m = W.mesh(sf, W.mat(p[2], i), g, p[0], W.bump(p[0], p[1]) + .05, p[1]); m.rotation.set(-Math.PI / 2, 0, rnd(0, 6)); m.y0 = m.position.y; return m; });
    /* 海玻璃草：終點那一大叢結著鹽糖，旁邊長幾叢小的 */
    grassG = new T.Group(); grassG.position.set(-.55, W.bump(-.55, -6.5), -6.5); g.add(grassG); W.mesh(W.blob(.95, .1, .28, 20), W.mat('#e2bd80', i), grassG, 0, .02, 0); reeds = [[0, 0, 1.45], [-.62, .18, .95], [.6, .2, 1], [.1, .55, .7]].map(function (p) { var h = SPECIES.seaglass(grassG, i, p[2]); h.position.set(p[0], .12, p[1]); return h; }); var gl = W.glow('#8ff0e4', 3.6, .38); gl.position.set(0, 1, .1); grassG.add(gl); grassG.gl = gl; wall(-.55, -6.5, .9);
    var tp = []; reeds.forEach(function (h) { h.tips.forEach(function (p) { tp.push({ x: h.position.x + p.x * h.scale.x, y: h.position.y + p.y * h.scale.x + .03, z: h.position.z + p.z * h.scale.x, s: rnd(.8, 1.3), ry: rnd(0, 3), rx: rnd(0, 1) }); }); }); salt = W.inst(new T.BoxGeometry(.055, .055, .055), W.mat('#ffffff', i, { map: null, roughness: .1, emissive: '#bfe9ff', emissiveIntensity: .7 }), tp, grassG, null);
    SPECIES.plant(g, function (o) { SPECIES.seaglass(o, i, 1, true); }, [[-2.3, -5.4, .6], [1.9, -7.9, .55], [-2, -7.3, .7], [1.7, 4, .5], [-2.5, 2.9, .6], [2.2, .9, .5], [-2.2, -1.2, .5], [1.3, 7.2, .55]].map(function (p) { return { x: p[0], y: W.bump(p[0], p[1]), z: p[1], s: p[2], ry: rnd(0, 6) }; }));
    d.label({ x: -.55, z: -6.5, h: 2, r: 2.2, n: '海玻璃草', f: 15, id: 'seaglass' });
    /* 鼓：漂流木做的桶子、繃著皮，綁一圈繩子 */
    drum = new T.Group(); g.add(drum); var wd = W.mat('#a8703f', i, { map: W.bark }), sk = W.mat('#fbecd0', i, { roughness: .6 }); var br = new T.LatheGeometry([[.24, 0], [.33, .16], [.34, .34], [.3, .5]].map(function (p) { return new T.Vector2(p[0], p[1]); }), 26); W.mesh(br, wd, drum); W.mesh(new T.CylinderGeometry(.305, .305, .05, 26), sk, drum, 0, .51, 0); [[.34, .44], [.35, .1]].forEach(function (p) { W.mesh(new T.TorusGeometry(p[0] - .02, .025, 6, 28), W.mat('#e6c27c', i), drum, 0, p[1], 0).rotation.x = Math.PI / 2; }); for (j = 0; j < 12; j++) { a = j / 12 * 6.283; W.mesh(new T.CylinderGeometry(.01, .01, .35, 4), W.mat('#e6c27c', i), drum, Math.cos(a) * .345, .27, Math.sin(a) * .345).rotation.x = j % 2 ? .3 : -.3; } SPECIES.bake(drum); drum.hit = 0; drum.home = [-3, 2.7]; var dg = W.glow('#ffd27a', 1.6, 0); dg.position.y = .55; drum.add(dg); drum.gl = dg;
    /* 小隊四隻 */
    crabs = [[-.05, .25], [.85, .42], [.25, -.62], [1.12, -.5]].map(function (o, n) { var c = SPECIES.crab(g, .58 + .05 * (n % 2), i); c.o = o; c.n = n; c.x = o[0] + PX(1.1); c.z = o[1] + 1.1; c.y = 0; c.ry = 0; c.h = 0; c.f = 0; c.v = [0, 0, 0]; return c; });
    ISLE3D.pal.targets.push.apply(ISLE3D.pal.targets, crabs.map(function (c, n) { return { g: c.g, mid: .35, tap: function () { game.wake(); c.peek = 1.6; clack(0, .25, 1 + n * .12); } }; }));
    makeWave(g); makeLog(g, wd);
    var pts = []; for (j = 0; j < 46; j++) { a = rnd(0, 6.283); rr = Math.sqrt(Math.random()) * 9; pts.push([Math.cos(a) * rr, rnd(.4, 4), Math.sin(a) * rr]); } swarm = K.flies(g, pts, '#ffe2a0', 130);
    /* 會跟孩子玩的寄居蟹 */
    pet = SPECIES.crab(g, 1, i); pet.g.position.set(-2.2, 0, 1.5); out().isles[i].pet = pet.g; var lab = d.label({ x: -2.2, z: 1.5, h: 1.6, r: 2.5, n: '寄居蟹', f: 16, pet: pet.g, id: 'crab', act: '寄居蟹小隊', spot: { run: function () { d.P.open(); } } }), fm = null;
    ISLE3D.pal.add({ i: i, label: lab, g: pet.g, size: 1, home: [-2.2, 1.5], wall: wall(-2.2, 1.5, .5), mid: .5, y: .02, treats: [
      { at: [-.1, -4], see: [-.55, -6.5, .7], say: '海玻璃草叮叮咚咚響', run: function () { K.tune([8, 10, 9, 6, 8, 5, 6, 3, 8], .22, 1); reeds.t = 5; game.burst(new T.Vector3(d.x - .55, 1.8, d.z - 6.5), 40); } },
      { at: [-1, 3.3], see: [-1.9, 3.6, .2], say: '海星也會跳舞', run: function () { K.tune([1, 3, 5, 3, 1, 3, 5, 8], .24, 1); K.anim(5, function (u) { star5.forEach(function (m, n) { m.position.y = m.y0 + (u < 1 ? Math.abs(Math.sin(u * 13 + n)) * .55 : 0); m.rotation.x = -Math.PI / 2 + (u < 1 ? 1.1 * Math.sin(Math.PI * Math.min(1, u * 1.05)) : 0); m.rotation.z += u < 1 ? .09 : 0; }); }); } },
      { at: [-.9, .6], see: [-.1, -.4, .25], say: '小寶寶排隊散步', run: function () { fm = fm || [0, 1, 2, 3, 4].map(function (n) { var c = SPECIES.crab(g, .3, i); c.g.visible = false; return c; }); K.tune([5, 5, 6, 5, 8], .2); K.anim(6.5, function (u) { fm.forEach(function (c, n) { var v = u * 4.6 - n * .42; c.g.visible = u < 1 && v > 0 && v < 2.8; c.g.position.set(-1.9 + v * 1.1, W.bump(-1, 0) + Math.abs(Math.sin(u * 46 + n)) * .1, -.3 + Math.sin(v * 2) * .3); c.g.rotation.y = 1.2 + Math.sin(u * 46 + n) * .15; }); }); } }] });
  }
  /* 大浪：一整片捲起來的水，邊緣是白沫 */
  var DIR = [.34, -.94];   /* 浪從右前方來 */
  function makeWave(g) {
    var pf = [[-2.1, 0], [-1.3, .32], [-.65, .85], [-.12, 1.35], [.3, 1.56], [.62, 1.5], [.72, 1.3], [.55, 1.12], [.32, .85], [.24, .5], [.38, .18], [.75, 0]], N = 46, P = [], C = [], I = [], c = new T.Color(), LO = new T.Color('#1d7f92'), MI = new T.Color('#5ecfc6'), WH = new T.Color('#ffffff'); for (var a = 0; a <= N; a++) { var u = a / N * 2 - 1, e = Math.pow(Math.cos(u * 1.5), .55); pf.forEach(function (p, k) { var w = .12 * Math.sin(a * 1.1 + k); P.push(u * 4.3, p[1] * e * (1 + .05 * Math.sin(a * .9)), p[0] * (.55 + .45 * e) + .5 * u * u * -1 + w * (k > 4 && k < 9 ? .9 : .3)); var t = p[1] / 1.56; c.copy(LO).lerp(MI, t); if (k > 4 && k < 8 || k === 11) c.lerp(WH, .85); else if (k === 4 || k === 8) c.lerp(WH, .35); C.push(c.r, c.g, c.b); if (a < N && k < pf.length - 1) { var b = a * pf.length + k; I.push(b, b + 1, b + pf.length, b + pf.length, b + 1, b + pf.length + 1); } }); }
    var ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(P, 3)); ge.setAttribute('color', new T.Float32BufferAttribute(C, 3)); ge.setIndex(I); ge.computeVertexNormals(); wave = new T.Group(); g.add(wave); var m = new T.Mesh(ge, new T.MeshStandardMaterial({ vertexColors: true, roughness: .18, side: T.DoubleSide, transparent: true, opacity: .93, emissive: '#0c3b44', envMapIntensity: .8 })); m.castShadow = true; wave.add(m); wave.m = m.material; wave.rotation.y = Math.atan2(-DIR[0], -DIR[1]);
    wave.f = []; for (var n = 0; n < 26; n++) { var s = W.glow('#ffffff', rnd(.4, .8), .8); s.b = [rnd(-3.4, 3.4), n % 3 ? 1.5 : .1, n % 3 ? .55 : .9]; wave.add(s); wave.f.push(s); } wave.visible = false;
  }
  function makeLog(g, wd) { log = new T.Group(); var r = new T.Group(); log.add(r); log.r = r; g.add(log); var b = W.mesh(new T.CylinderGeometry(.3, .34, 3, 18), W.mat('#9a6b45', i, { map: W.bark }), r); b.rotation.z = Math.PI / 2; [-1, 1].forEach(function (s) { var e = W.mesh(new T.CircleGeometry(.32, 20), W.mat('#e2bd8a', i), r, s * 1.505, 0, 0); e.rotation.y = s * Math.PI / 2; [.1, .2].forEach(function (q) { var t = W.mesh(new T.TorusGeometry(q, .012, 5, 20), W.mat('#a9774a', i), r, s * 1.51, 0, 0); t.rotation.y = Math.PI / 2; }); }); var st = W.mesh(new T.CylinderGeometry(.06, .1, .42, 8), wd, r, .6, .36, 0); st.rotation.z = -.5; W.mesh(W.blob(.16, .1, .5, 10), W.mat('#7fb06a', i), r, -.5, .3, .05); SPECIES.bake(r); log.visible = false; }

  /* ---------- 聲音：鼓、木塊、沙鈴、浪 ---------- */
  function synth(f) { var A = game.audio(), ac = A && A.ac; if (ac && A.bus) f(ac, A.bus); }
  var NB = null; function noise(ac) { if (!NB) { NB = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); var d_ = NB.getChannelData(0); for (var n = 0; n < d_.length; n++) d_[n] = Math.random() * 2 - 1; } var s = ac.createBufferSource(); s.buffer = NB; s.loop = true; return s; }
  function puff(at, len, vol, type, f0, f1) { synth(function (ac, bus) { var t = ac.currentTime + Math.max(0, at), s = noise(ac), b = ac.createBiquadFilter(), g = ac.createGain(); b.type = type; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(.4 * len, .9)); g.gain.exponentialRampToValueAtTime(.0001, t + len); s.connect(b).connect(g).connect(bus); s.start(t); s.stop(t + len); own(g); }); }
  function osc(at, f0, f1, len, vol, type) { synth(function (ac, bus) { var t = ac.currentTime + Math.max(0, at), o = ac.createOscillator(), g = ac.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len * .6); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(bus); o.start(t); o.stop(t + len); own(g); }); }
  var mine = []; function own(g) { mine.push(g); if (mine.length > 90) mine.shift(); } function mute() { mine.forEach(function (g) { try { g.disconnect(); } catch (e) { } }); mine = []; }
  function boom(at, vol) { osc(at, 190, 74, .3, vol || .6); osc(at, 420, 160, .07, (vol || .6) * .5, 'triangle'); }
  function clack(at, vol, k) { osc(at, 980 * (k || 1), 820 * (k || 1), .07, vol || .16, 'triangle'); }
  function shake(at, vol) { puff(at, .07, vol || .08, 'highpass', 5200, 6500); }

  /* ---------- 一局：一小節接一小節 ---------- */
  var q = [], bar = null, T0 = 0, B = .75, taps = [], known = [], sit = '', need = null, missed = 0, combo = 0, from = 0, goal = 0, lag = .03, lastT = 0, last2 = [], strip = null, cellNow = -1, sitAt = 0, hzV = 0, bars = 0;
  var CH = [[131, 196, 262], [175, 220, 262], [196, 247, 294], [131, 196, 330]], TUNE = [[5, 0, 3, 5, 6, 0, 5, 0], [6, 0, 8, 6, 5, 0, 3, 0], [5, 0, 2, 3, 5, 0, 6, 5], [3, 0, 2, 0, 1, 0, 5, 8]];
  var css = document.createElement('style'); css.textContent = '.stg .bt{display:flex;gap:10px;justify-content:center;width:100%}.stg .bt>span{display:flex;gap:5px;flex:0 1 92px;padding:5px;border:2px solid transparent;border-radius:5px}.stg .bt>span.on{border-color:var(--gold)}.stg .bt em{flex:1;height:30px;border-radius:15px;border:1.5px dashed var(--soft)}.stg .bt em:first-child{border-style:solid}.stg .bt em.hit{background:var(--gold);border:1.5px solid var(--ink)}.stg .bt.off{opacity:.45}.stg .ky .one.drum{height:96px;font-size:30px;flex-direction:row;gap:12px;flex:4.2}.stg .ky:has(.drum) .re{height:auto}.stg .ky .one.drum svg{width:44px;height:44px}.stg .ky .one.drum.hint{background:#f6dc9c}.stg .ky .one.drum.down{background:var(--gold);transform:translateY(2px)}@media(orientation:landscape){.stg:has(.bt){width:min(1020px,calc(100% - 24px))}.stg:has(.bt) .q{white-space:nowrap}.stg .sl:has(.bt){min-width:340px}}@media(orientation:landscape) and (min-height:600px){.stg .ky .one.drum{height:120px;font-size:40px}.stg .bt em{height:34px}}@media(max-height:480px){.stg .ky .one.drum{height:62px;font-size:24px}.stg .bt em{height:20px}.stg .bt>span{padding:3px}.stg .sl:has(.bt){min-width:270px}}'; document.head.appendChild(css);

  function pat(c) { return BEAT[d.P.lv][c]; }
  function now() { return d.P.now ? d.P.now() : performance.now() / 1000; }
  function cells(L, off) { var h = '<div class="bt' + (off ? ' off' : '') + '" aria-hidden="true">'; for (var k = 0; k < 4; k++) h += '<span><em></em><em></em></span>'; d.P.slots(h + '</div>'); strip = d.P.panel.querySelectorAll('.bt em'); (L || []).forEach(function (n) { if (strip[n]) strip[n].className = 'hit'; }); cellNow = -1; }
  function beatOn(n) { if (!strip || n === cellNow) return; cellNow = n; d.P.panel.querySelectorAll('.bt>span').forEach(function (s, k) { s.className = k === n ? 'on' : ''; }); }
  function show(s) { sit = s; sitAt = now(); if (s === 'hide') { puff(0, 2.6, .3, 'lowpass', 180, 900); } if (s === 'jump') [0, .22, .44, .66].forEach(function (a) { osc(a, 120, 70, .16, .3, 'triangle'); }); }
  function draw() {   /* 下一個狀況：不連續三次一樣，危險多一點 */
    var L = known.indexOf('jump') < 0 ? ['go', 'hide', 'hide'] : ['go', 'hide', 'hide', 'jump', 'jump'], s; do s = L[Math.random() * L.length | 0]; while (last2[0] === s && last2[1] === s || !last2.length && s !== 'go'); last2 = [s].concat(last2).slice(0, 2); return s;
  }
  function plan() {   /* 排下一段要做什麼 */
    var want = ['go', 'hide', 'jump'].find(function (c) { return known.indexOf(c) < 0 && (c !== 'jump' || d.P.n >= 3); });
    if (want && !sit) return [{ k: 'demo', c: want }, { k: 'try', c: want }];
    if (!sit) return [{ k: 'look' }, { k: 'you' }]; return [{ k: 'you' }];
  }
  function begin(b) {   /* 一小節開始前一點點先排好聲音 */
    var P = d.P, t0 = T0 - now(), n, c = CH[bars % 4]; bar = b; b.t = T0; b.judged = false; bars++;
    for (n = 0; n < 4; n++) { shake(t0 + n * B, n ? .07 : .12); shake(t0 + (n + .5) * B, .035); } if (b.k !== 'you' && b.k !== 'try') { osc(t0, c[0], c[0], .5, .2, 'triangle'); osc(t0 + 2 * B, c[1], c[1], .4, .15, 'triangle'); } else osc(t0, c[0], c[0], .5, .12, 'triangle');
    P.hint(b.k === 'you' || b.k === 'try' ? d.one : 0);
    if (b.k === 'demo') { cells(); P.say(NAME[b.c] + '的鼓聲，聽好了'); pat(b.c).forEach(function (m) { boom(t0 + m * B / 2, .5); }); b.show = pat(b.c).slice(); }
    if (b.k === 'try') { cells(); P.say('換你打「' + NAME[b.c] + '」'); }
    if (b.k === 'look') { cells(null, true); if (!sit) show(draw()); P.say(sit === 'hide' ? '大浪來了' : sit === 'jump' ? '漂流木滾過來了' : '前面很安全'); [0, 1, 2, 3].forEach(function (m) { clack(t0 + m * B, .1, m === 3 ? 1.5 : 1); }); }
    if (b.k === 'you') { cells(); P.say('換你下口令'); }
    if (b.k === 'act') { b.L.forEach(function (m, n) { clack(t0 + m * B / 2, .15, [1, 1.12, 1.25, 1.5, 1][n]); }); act(b, t0); }
    if (b.k === 'nice') { cells(pat(b.c), true); P.say('對，就是這樣'); b.L = pat(b.c); b.L.forEach(function (m) { clack(t0 + m * B / 2, .16, 1.2); }); game.bell(5, t0, .08); game.bell(8, t0 + B / 2, .08); }
  }
  function act(b, t0) {   /* 小隊動起來：打對了照做，打錯了會怎麼樣也演出來 */
    var P = d.P; from = P.n; goal = b.ok ? P.n + 1 : P.n; cells(b.hits, true);
    if (b.ok) { combo++; P.say((combo > 2 ? '合拍！' : '') + (b.c === 'go' ? '前進' : b.c === 'hide' ? '躲好了，浪過去了' : '跳過去了')); var tn = TUNE[(bars >> 1) % 4]; if (combo > 1) tn.forEach(function (n, k) { if (n) game.tone(n, t0 + k * B / 2, B * .46, .09); }); if (combo > 2) CH[bars % 4].forEach(function (f) { game.tone(f * 2, t0 + B * .5, B * 2.8, .03); }); if (b.c === 'hide') { puff(t0 + B * .3, B * 2.6, .5, 'lowpass', 500, 2400); } if (b.c === 'jump') { osc(t0 + B, 300, 620, .3, .16); osc(t0 + B * 2, 130, 70, .2, .35); } }
    else { combo = 0; if (sit === 'hide') { puff(t0 + B * .3, B * 2.6, .6, 'lowpass', 500, 2400); osc(t0 + B * 1.4, 520, 120, .7, .16); } else if (sit === 'jump') { [1.25, 1.4, 1.6, 1.8].forEach(function (a, n) { clack(t0 + a * B, .3, .5 + n * .1); }); } else if (!b.c) osc(t0, 260, 170, .4, .12, 'triangle');
      P.say(sit === 'hide' ? '哎呀，被浪捲走了' : sit === 'jump' ? '哎呀，被木頭撞翻了' : b.c ? '沒有' + (b.c === 'hide' ? '浪' : '木頭') + '，可以往前走' : '拍子散了，再打一次'); }
  }
  function read(b) {   /* 看剛才打的是哪個口令：先算在第幾格，再和三種節奏比 */
    var L = taps.filter(function (t) { return t > b.t - .45 * B && t < b.t + 3.7 * B; }).map(function (t) { return (t - lag - b.t) / (B / 2); }); b.hits = L.map(function (v) { return clamp(Math.round(v), 0, 7); }); b.L = b.hits; var best = null, e0 = 9, tol = TOL[d.P.lv];
    known.concat(b.k === 'try' ? [b.c] : []).forEach(function (c) { var p = pat(c); if (p.length !== L.length) return; var m = L.reduce(function (s, v, n) { return s + v - p[n]; }, 0) / L.length, sh = clamp(m, -.35, .35), e = Math.max.apply(null, L.map(function (v, n) { return Math.abs(v - p[n] - sh); })); if (e < tol && e < e0) { best = c; e0 = e; b.m = m; } });
    if (best) lag = clamp(lag + b.m * B / 2 * .5, -.03, .22); taps = []; return best;   /* 有些手機聲音慢一點，跟著孩子的拍子慢慢調 */
  }
  function judge(b) {
    var P = d.P; b.judged = true;
    if (b.k === 'try') { var g = read(b); if (g === b.c) { if (known.indexOf(b.c) < 0) known.push(b.c); q = [{ k: 'nice', c: b.c }]; } else { P.say('差一點，再聽一次'); q = [{ k: 'demo', c: b.c }, { k: 'try', c: b.c }]; } return; }
    if (b.k === 'you') { var c = read(b); q = [{ k: 'act', c: c, ok: c === sit, hits: b.hits, L: b.L }]; if (c === sit) missed = 0; else missed++; return; }
    if (b.k === 'act') {
      if (b.ok) { sit = ''; if (!P.step()) { q = []; bar = null; return; } if (P.n === 5) { B *= .92; } } else { if (sit !== 'go' && P.back()) from = P.n; if (missed > 1) { q = [{ k: 'demo', c: sit }, { k: 'look' }]; missed = 0; return; } if (sit !== 'go') { sitAt = now(); q = [{ k: 'look' }]; return; } }
      if (b.ok && P.lv && !(known.indexOf('jump') < 0 && P.n >= 3)) { show(draw()); q = [{ k: 'you' }]; }   /* 中間以上沒有看一看的時間，馬上接下一個 */
    }
  }
  function cue(P) { q = known.filter(function () { return sit || P.n; }).map(function (c) { return { k: 'demo', c: c }; }); mute(); if (q.length || sit) q.push({ k: 'look' }); bar = null; taps = []; T0 = now() + .5; lastT = now(); missed = 0; }

  var d = {
    n: 8, name: '海灘', x: 1, z: -207, R: 10.5, star: [-4, -1.2], spot: [-.95, 3], lane: [[-.6, 7], [.2, 3], [.9, -2], [1.6, -6]], view: { look: [.3, -1], tall: [.15, 3.5, 7.6, .45], wide: [.3, 2.9, 6.3, .7] }, mood: { sky: '#ffe0cc', fog: '#c993a6', sun: 1.75, tint: '#ffc78c', hemi: .4 },
    title: '寄居蟹小隊', pic: 'spot-isle8.jpg', help: ['看前面，打出對的鼓聲。', '大浪要躲，漂流木要跳。'], icon: 'M5 14a7 7 0 0114 0zM8 14l-3 5M16 14l3 5M9 6V3M15 6V3', keys: [], one: 1, tap: true, total: 8,
    oneText: '<svg viewBox="0 0 24 24" aria-hidden="true"><ellipse cx="12" cy="8" rx="8" ry="3.500"/><path d="M4 8v8c0 2 3.600 3.500 8 3.500s8-1.500 8-3.500V8M4.500 10l4 9M19.500 10l-4 9M12 11.500v8"/></svg><span>打鼓</span>',
    build: build,
    start: function (P) { P.panel.querySelector('.one').classList.add('drum'); B = 60 / BPM[P.lv]; q = []; bar = null; known = []; sit = ''; last2 = []; taps = []; missed = combo = bars = 0; from = goal = 0; hzV = 0; cells(null, true); P.say('小隊準備出發'); crabs.forEach(function (c) { c.out = 0; }); },
    cue: cue,
    press: function (P) { var t = now(); boom(0, .75); drum.hit = 1; taps.push(t); if (taps.length > 24) taps.shift(); if (bar && (bar.k === 'you' || bar.k === 'try') || q[0] && /you|try/.test(q[0].k)) { var b = bar && /you|try/.test(bar.k) ? bar.t : T0, n = Math.round((t - lag - b) / (B / 2)); if (strip && n >= 0 && n < 8 && bar && bar.t === b) strip[n].className = 'hit'; else if (n === -1 || n === 0) d.early = true; } crabs.forEach(function (c, n) { c.peek = Math.max(c.peek || 0, .12); }); },
    want: function () { if (!bar || bar.judged || !/you|try/.test(bar.k)) return null; return { c: bar.k === 'try' ? bar.c : sit, k: bar.k, L: pat(bar.k === 'try' ? bar.c : sit).map(function (n) { return bar.t + lag + n * B / 2; }) }; },   /* 給自動測試看：現在該打哪幾下 */
    tick: function (P, dt) {
      if (P.scene !== 'play') return; var t = now(); if (!T0) return; if (t - lastT > .9) { lastT = t; if (bar || q.length) cue(P); } lastT = t;
      if (bar && !bar.judged && t >= bar.t + 3.72 * B) judge(bar); if (P.scene !== 'play') return;
      if (t >= T0 - .09) { if (!q.length) q = plan(); begin(q.shift()); T0 += 4 * B; if (d.early) { d.early = false; if (strip) strip[0].className = 'hit'; } }
      if (bar && bar.t <= t) { var n = Math.floor((t - bar.t) / B); beatOn(bar.k === 'act' || bar.k === 'nice' ? -2 : clamp(n, 0, 3)); if (bar.show) while (bar.show.length && t >= bar.t + bar.show[0] * B / 2) strip[bar.show.shift()].className = 'hit'; }
    },
    endText: '小隊吃到鹽糖了', endTime: 4, end: function (P, u) { var n = Math.floor(u * 4 / .4), t = [5, 5, 6, 5, 8, 0, 6, 8, 10]; sit = ''; if (P.sung !== n) { P.sung = n; if (t[n]) game.tone(t[n], 0, .5, .16); clack(0, .14, 1 + n % 2 * .3); if (n % 2 === 0) game.burst(P.at(-.55 + rnd(-.8, .8), 1.7, -6.3), 20); } },
    stop: function () { mute(); T0 = 0; bar = null; q = []; sit = ''; wave.visible = log.visible = false; game.elf.visible = true; },
    live: function (k, dt, t) {
      var P = d.P, e = Math.min(1, dt * 5), tn = now(), u = bar && bar.k === 'act' ? (tn - bar.t) / B : -1, a = u >= 0 ? bar : null, prog = P.on ? P.scene === 'end' ? 8 : from : d.done ? 8 : 0; sea.material.uniforms.L.value = .55 + .45 * ((d.done ? 1 : .88));
      if (a) { var w = clamp(u / 3.4, 0, 1); if (a.ok) prog = a.c === 'go' ? from + Math.min(1, (Math.floor(w * 3.01) + ease(Math.min(1, (w * 3.01 % 1) * 2.2))) / 3) : from + ease((u - 2.5) / 1); } else if (P.on && P.scene === 'play') prog = P.n;
      P.pr = P.pr === undefined || !P.on ? prog : P.pr + (prog - P.pr) * Math.min(1, dt * 9); var z0 = PZ(P.pr), beat = P.on && bar ? (tn - bar.t) / B : t * 1.2, pulse = Math.abs(Math.sin(Math.PI * beat));
      /* 鏡頭、男孩、鼓跟著小隊往前 */
      if (P.on) { game.elf.visible = false; d.view.look = [.3, z0 - 1.6]; d.view.tall = [.3, 4.5, z0 + 7.9, -.75]; d.view.wide = [.1, 3.7, z0 + 6.3, -.95]; if (game.S.talk) game.S.talk.at = P.at(.9, 1, z0 - 1.2); game.pos.x = d.x - 1.02; game.pos.z = d.z + z0 + 1.75; }
      drum.hit = Math.max(0, drum.hit - dt * 6); var dx = P.on ? -.62 : drum.home[0], dz = P.on ? z0 + 1.2 : drum.home[1]; drum.position.set(dx, W.bump(dx, dz) - .02, dz); drum.scale.set(1 + .1 * drum.hit, 1 - .16 * drum.hit, 1 + .1 * drum.hit); drum.gl.material.opacity = drum.hit * .8; if (P.on) { var ar = game.boy.userData.arms; ar[0].rotation.x = -1.05 + .75 * drum.hit; ar[1].rotation.x = -1.3 + .55 * drum.hit; }
      /* 大浪、漂流木 */
      var hz = P.on && (sit === 'hide' || sit === 'jump' || a && !sit && (a.c === 'hide' || a.c === 'jump')) ? sit || a.c : '', dist = 9; if (hz) { var s = Math.max(0, tn - sitAt); dist = a ? 4.3 - u * 3.1 : 4.3 + 4.2 * Math.exp(-s / (B * 1.3)); if (a && sit === '' && hz !== a.c) hz = ''; }
      var isW = hz === 'hide' && dist > -3.6, isL = hz === 'jump' && dist > -4.6; wave.visible = isW; log.visible = isL; sea.material.uniforms.pull.value += ((isW && dist > 3 ? .55 : 0) - sea.material.uniforms.pull.value) * dt * 2;
      if (isW) { var h = clamp(a ? 1 - Math.max(0, -dist) / 3.2 : 1 - (dist - 4.3) / 5, .05, 1); wave.position.set(.75 + DIR[0] * dist, .02, z0 + DIR[1] * dist); wave.scale.set(1, h * (1.06 + .05 * Math.sin(t * 5)), 1); wave.m.opacity = .93 * clamp(h * 2.5, 0, 1); wave.f.forEach(function (m, n) { m.position.set(m.b[0], m.b[1] + .1 * Math.sin(t * 6 + n), m.b[2] + .1 * Math.cos(t * 5 + n)); m.material.opacity = .75 * clamp(h * 1.6, 0, 1); }); }
      if (isL) { log.position.set(.72, W.bump(.7, z0 - dist) + .33 + Math.abs(Math.sin(dist * 2.2)) * .1, z0 - dist * .95); log.r.rotation.x = -dist * 2.9; log.scale.setScalar(dist < -3.6 ? Math.max(.01, 1 - (-3.6 - dist)) : 1); }
      /* 小隊：換你打的時候轉過來看你，行動時轉過去 */
      var face = a && a.ok && a.c === 'go' || a && u > 2.4 && a.ok ? Math.PI : P.on && P.scene === 'play' ? 0 : P.scene === 'end' ? Math.PI : .3, hid = a && a.c === 'hide' && u > .3 && u < 2.7 ? 1 : 0;
      crabs.forEach(function (c, n) {
        var tx = PX(z0) + c.o[0], tz = z0 + c.o[1], ty = 0, rz = 0, rx = 0; if (!P.on && !d.done) { tx = [1.1, 1.75, .9, 1.6][n]; tz = [1.3, .5, -.3, -1][n]; } if (P.scene === 'end' || !P.on && d.done) { var an = -.5 + n * .95; tx = -.55 + Math.sin(an + 1 - 1.1) * 1.55; tz = -6.5 + Math.cos(an - .9) * 1.5 + .1; }
        c.x += (tx - c.x) * Math.min(1, dt * 8); c.z += (tz - c.z) * Math.min(1, dt * 8); c.h += ((c.peek > .3 ? 1 : hid) - c.h) * Math.min(1, dt * 14); c.peek = Math.max(0, (c.peek || 0) - dt);
        if (a && a.c === 'jump' && u > .85 - n * .06 && u < 2.15) ty = Math.sin(Math.PI * clamp((u - .85 + n * .06) / 1.15, 0, 1)) * 1.05; else if (!hid) ty = pulse * (a ? .13 : .07) * (combo > 2 ? 1.7 : 1);
        var bad = a && !a.ok ? sit || 'go' : ''; if (bad === 'hide' && u > 1.1) { var v = clamp((u - 1.1 - n * .08) / 1.9, 0, 1); ty = Math.sin(Math.PI * v) * 1.3; rx = v * 12.566; tz = Math.sin(Math.PI * v) * 1.5; c.g.position.z = c.z + tz; } else tz = 0; if (bad === 'jump' && u > 1.2) { v = clamp((u - 1.2 - n * .07) / .5, 0, 1) * (1 - clamp((u - 3.2) / .5, 0, 1)); rz = v * Math.PI; ty = Math.sin(Math.PI * clamp((u - 1.2) / .5, 0, 1)) * .6 + v * .62; } if (bad === 'go') { rz = Math.sin(u * 9 + n) * .2 * clamp(3 - u, 0, 1); }
        var fc = face + (n % 2 ? -.18 : .18); if (!P.on && d.done) fc = Math.atan2(-.55 - c.x, -6.5 - c.z); if (bad === 'go' && !a.c) fc = n * 1.9 + u * 2.5; c.ry += Math.atan2(Math.sin(fc - c.ry), Math.cos(fc - c.ry)) * Math.min(1, dt * 9);
        c.g.position.set(c.x, W.bump(c.x, c.z) + ty - .02, c.z + tz); c.g.rotation.set(rx, c.ry, rz); pose(c, t, a && a.c === 'go' || P.scene === 'end' ? 1 : .25);
      });
      pose(pet, t, .2); pet.h = Math.max(0, Math.sin(t * .45) * 6 - 5.2); reeds.t = Math.max(0, (reeds.t || 0) - dt); reeds.forEach(function (h, n) { var v = reeds.t > 0 || P.scene === 'end' ? 1 : 0; h.rotation.z = Math.sin(t * (1.1 + v * 5) + n) * (.035 + v * .09); h.rotation.x = Math.cos(t * .9 + n) * .03; }); grassG.gl.material.opacity = .3 + .08 * Math.sin(t * 2) + (reeds.t > 0 ? .35 : 0); salt.visible = !(P.scene === 'end' && P.t > 2.6);
      lampsT.forEach(function (l, n) { l.rotation.z = Math.sin(t * 1.3 + n) * .07; }); swarm.material.uniforms.k.value += ((d.done ? 1 : .4) - swarm.material.uniforms.k.value) * dt;
    }
  };
  function pose(c, t, v) { var h = clamp(c.h || 0, 0, 1); c.b.scale.setScalar(1 - .72 * h); c.b.position.set(0, .13 * h, -.16 * h); c.sh.position.y = -.2 * h; c.legs.forEach(function (L, k) { L.visible = h < .6; L.rotation.y = Math.sin(t * 15 + k * 3.1) * .32 * v; L.position.y = Math.max(0, Math.sin(t * 15 + k * 3.1)) * .05 * v; }); c.b.rotation.z = Math.sin(t * 2 + (c.n || 0)) * .04; }
  ISLE3D.addIsle(d);
})();
