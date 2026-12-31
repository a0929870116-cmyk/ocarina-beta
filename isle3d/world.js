// 精緻版場景：柔光材質、葉片樹冠、絨毛、小屋、溪流。所有模型都由程式產生。
window.World = (() => {
  if (!window.THREE) return null;
  const T = THREE;
  T.ColorManagement.legacyMode = false;
  let seed = 7;
  const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const INK = '#4a3026';

  // 三座島的位置（沿著 -z 往前走）
  const ISLES = [
    { name: '星光草原', x: 0, z: 0, R: 14, star: [0, -3.2] },
    { name: '月光湖', x: 3, z: -29, R: 10, star: [1.6, -2.6] },
    { name: '彩虹雲島', x: -2, z: -58, R: 9.5, star: [0, -2.4] }
  ];
  const edge = (i, a) => ISLES[i].R * (1 + .05 * Math.sin(3 * a + i * 2) + .03 * Math.sin(5 * a + i));
  const bump = (x, z) => .14 * Math.sin(x * .7) * Math.cos(z * .6);

  /* ---------- 材質：蠟筆顆粒＋墨線 ---------- */
  const canvas = (w, h, fn) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; };
  const tex = (c, rep) => { const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); } return t; };
  const grain = tex(canvas(256, 256, (g, w) => {
    g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, w);
    for (let i = 0; i < 1500; i++) {
      const x = rnd(w), y = rnd(w), l = rnd(6, 20);
      g.strokeStyle = rnd() > .5 ? 'rgba(255,255,255,.4)' : 'rgba(150,130,140,.13)';
      g.lineWidth = rnd(.6, 1.8); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l * .7, y - l); g.stroke();
    }
  }), 2);
  const steps = new T.DataTexture(new Uint8Array([150, 205, 255, 255]), 4, 1, T.RedFormat);
  steps.minFilter = steps.magFilter = T.NearestFilter; steps.needsUpdate = true;

  const tracked = Array.from({ length: 12 }, () => []);              // 每座島的材質，用來由暗轉亮
  const DIM = new T.Color('#6f73a6');
  // 柔光材質：邊緣有一圈天光，像逆光的絨布
  const hook = (m, key, f) => { const old = m.onBeforeCompile, k0 = m.userData.k || ''; m.userData.k = k0 + key; m.onBeforeCompile = (s, r) => { old.call(m, s, r); f(s); }; m.customProgramCacheKey = () => m.userData.k; return m; };
  const RIM = `#include <emissivemap_fragment>
{ float rim = pow(1. - clamp(dot(normalize(normal), normalize(vViewPosition)), 0., 1.), 3.2); totalEmissiveRadiance += diffuseColor.rgb * vec3(.75, .78, 1.) * rim * .55; }`;
  function mat(color, isle, o = {}) {
    const m = new T.MeshStandardMaterial({ color, map: grain, roughness: .92, metalness: 0, envMapIntensity: .42, ...o });
    hook(m, 'rim', s => s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', RIM));
    if (isle !== undefined) tracked[isle].push({ m, full: m.color.clone(), e: m.emissive.clone() });
    return m;
  }
  const wind = { value: 0 };                 // 花草隨風擺動
  const sway = (m, k, tip) => hook(m, 'sway' + k + tip, s => { s.uniforms.wt = wind; s.vertexShader = 'uniform float wt;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
float gust=sin(wt*1.5+instanceMatrix[3].x*.55+instanceMatrix[3].z*.35)+.4*sin(wt*3.7+instanceMatrix[3].x);transformed.x+=gust*${k}*${tip ? 'max(transformed.y,0.)' : '1.'};
#endif`); });
  const outlineMat = w => new T.ShaderMaterial({
    side: T.BackSide, uniforms: { w: { value: w }, c: { value: new T.Color(INK) } },
    vertexShader: 'uniform float w;void main(){vec4 p=vec4(position+normalize(normal)*w,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p;}',
    fragmentShader: 'uniform vec3 c;void main(){gl_FragColor=vec4(c,1.);\n#include <encodings_fragment>\n}'
  });
  const OL = null, OLbig = null; // 精緻版不描黑邊
  function mesh(geo, m, parent, x = 0, y = 0, z = 0, line = OL) {
    const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true;
    if (line) o.add(new T.Mesh(geo, line));
    parent.add(o); return o;
  }
  function inst(geo, m, list, parent, line = OL) {
    const d = new T.Object3D(), make = mt => { const im = new T.InstancedMesh(geo, mt, list.length); list.forEach((p, i) => { d.position.set(p.x, p.y, p.z); d.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0); d.scale.set(p.s * (p.sx || 1), p.s * (p.sy || 1), p.s); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }); im.frustumCulled = false; parent.add(im); return im; };
    const im = make(m); im.castShadow = true; im.receiveShadow = true; if (line) make(line); return im;
  }
  // 手感圓球：表面有起伏
  function blob(r, amp = .1, sy = 1, sg = 18) {
    const g = new T.SphereGeometry(r, sg, sg * .7 | 0), p = g.attributes.position, k = rnd(9);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / r, y = p.getY(i) / r, z = p.getZ(i) / r, f = 1 + amp * (Math.sin(x * 5 + k) * Math.sin(y * 5 + k * 2) + Math.sin(z * 6 + k)); p.setXYZ(i, x * r * f, y * r * f * sy, z * r * f); }
    g.computeVertexNormals(); return g;
  }
  const glowTex = tex(canvas(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }));
  function glow(color, size, op = .8) { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: T.AdditiveBlending, depthWrite: false, fog: false })); s.scale.setScalar(size); return s; }
  function starShape(R, r, n = 5) { const s = new T.Shape(); for (let i = 0; i < n * 2; i++) { const a = Math.PI / 2 + i * Math.PI / n, q = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } s.closePath(); return s; }
  const starGeo = (R, d) => { const g = new T.ExtrudeGeometry(starShape(R, R * .5), { depth: d, bevelEnabled: true, bevelSize: R * .1, bevelThickness: R * .1, bevelSegments: 3 }); g.center(); return g; };

  /* ---------- 天空 ---------- */
  function sky(scene) {
    const c = canvas(2048, 1024, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      [[0, '#3b4796'], [.36, '#5561b4'], [.5, '#8480cd'], [.62, '#c09bd6'], [.75, '#e6b3d2'], [1, '#d8a8d0']].forEach(s => gr.addColorStop(...s));
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 9000; i++) { const x = rnd(w), y = rnd(h), l = rnd(8, 30); g.strokeStyle = ['rgba(255,255,255,.03)', 'rgba(40,45,120,.04)', 'rgba(240,180,230,.04)'][i % 3]; g.lineWidth = rnd(1, 2.6); g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * .8); g.stroke(); }
      // 繪本雲
      const puff = (x, y, r, a) => { const q = g.createRadialGradient(x - r * .2, y - r * .35, r * .1, x, y, r); q.addColorStop(0, `rgba(255,236,226,${a})`); q.addColorStop(.7, `rgba(246,196,222,${a})`); q.addColorStop(1, `rgba(214,160,212,${a * .85})`); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
      for (let k = 0; k < 17; k++) { const cx = k * 124 + rnd(-20, 20), cy = 610 + rnd(-30, 34); for (let i = 0; i < 20; i++) { const t = i / 19 - .5; { const q = [0, 1, 2, 3, 4, 5].map(j => j % 2 ? rnd(24, 50) : rnd(40)); for (const o of [0, w, -w]) puff(cx + t * 210 + o, cy + Math.abs(t) * 80 - q[0] + 30, q[1], .97); } } }
      const f = g.createLinearGradient(0, 640, 0, 780); f.addColorStop(0, 'rgba(238,190,216,0)'); f.addColorStop(1, 'rgba(238,190,216,1)'); g.fillStyle = f; g.fillRect(0, 640, w, 400);
      for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(255,244,205,${rnd(.4, 1)})`; const x = rnd(w), y = rnd(500), r = rnd(.5, 1.4); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (i % 14 === 0) { g.strokeStyle = 'rgba(255,240,190,.9)'; g.lineWidth = 1.6; g.beginPath(); g.lineWidth = .8; g.moveTo(x - 4, y); g.lineTo(x + 4, y); g.moveTo(x, y - 5); g.lineTo(x, y + 5); g.stroke(); } }
    });
    const m = new T.Mesh(new T.SphereGeometry(240, 40, 24), new T.MeshBasicMaterial({ map: tex(c), side: T.BackSide, fog: false, depthWrite: false }));
    m.rotation.y = 1.2; m.renderOrder = -2; scene.add(m);
    const moon = new T.Mesh(new T.CircleGeometry(11, 40), new T.MeshBasicMaterial({ fog: false, map: tex(canvas(256, 256, g => { g.fillStyle = '#fdf0cd'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(232,206,160,.4)'; g.beginPath(); g.arc(rnd(256), rnd(256), rnd(6, 28), 0, 7); g.fill(); } })) }));
    moon.position.set(26, 62, -190); const mg = glow('#ffe9b8', 60, .55); mg.material.fog = false; mg.position.set(26, 62, -191);
    const g = new T.Group(); g.add(m, moon, mg); scene.add(g); return g;
  }

  /* ---------- 島的地面與懸崖 ---------- */
  function ground(i, parent, paint) {
    const S = 1024, isl = ISLES[i], span = isl.R * 2.3;
    const top = canvas(S, S, g => paint(g, S, v => (v / span + .5) * S));
    const N = 96, rings = 12, pos = [], uv = [], idx = [];
    for (let r = 0; r <= rings; r++) for (let k = 0; k <= N; k++) {
      const a = k / N * Math.PI * 2, d = edge(i, a) * r / rings, x = Math.cos(a) * d, z = Math.sin(a) * d;
      pos.push(x, bump(x, z) * (1 - Math.pow(r / rings, 6)), z); uv.push(x / span + .5, .5 - z / span);
    }
    for (let r = 0; r < rings; r++) for (let k = 0; k < N; k++) { const a = r * (N + 1) + k, b = a + N + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    const m = new T.Mesh(g, mat('#ffffff', i, { map: tex(top) })); m.receiveShadow = true; parent.add(m);
    // 懸崖
    const cl = canvas(1024, 256, (g, w, h) => {
      const q = g.createLinearGradient(0, 0, 0, h); [[0, '#7d9a4c'], [.07, '#6d8a45'], [.1, '#a06a45'], [.45, '#c28757'], [1, '#8d5f52']].forEach(s => q.addColorStop(...s)); g.fillStyle = q; g.fillRect(0, 0, w, h);
      for (let k = 0; k < 520; k++) { const x = rnd(w), y = rnd(20, h); g.strokeStyle = rnd() > .45 ? 'rgba(74,44,36,.4)' : 'rgba(255,214,160,.35)'; g.lineWidth = rnd(1, 3.4); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-5, 5), y + rnd(14, 70)); g.stroke(); }
      for (let k = 0; k < 170; k++) { const x = k * 6.1; g.fillStyle = ['#6f9148', '#83a552', '#5c7d41'][k % 3]; g.beginPath(); g.moveTo(x - 7, 0); g.quadraticCurveTo(x - 4, rnd(24, 54), x, rnd(26, 60)); g.quadraticCurveTo(x + 5, 20, x + 8, 0); g.fill(); }
    });
    const cp = [], cu = [], ci = [], L = 9;
    for (let r = 0; r <= L; r++) for (let k = 0; k <= N; k++) {
      const a = k / N * Math.PI * 2, t = r / L, kk = k % N, rough = .5 * Math.sin(kk * 1.7 + r) + .5 * Math.sin(kk * .9 + r * 2.1);
      const d = edge(i, a) * (r === 0 ? 1 : 1.012 - .15 * t - .8 * Math.pow(t, 2.1)) * (1 + (r ? .035 * rough : 0));
      cp.push(Math.cos(a) * d, -t * 8.5 + (r > 1 ? .5 * rough : 0), Math.sin(a) * d); cu.push(k / N * 2, 1 - t);
    }
    for (let r = 0; r < L; r++) for (let k = 0; k < N; k++) { const a = r * (N + 1) + k, b = a + N + 1; ci.push(a, a + 1, b, b, a + 1, b + 1); }
    const cg = new T.BufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute(cp, 3)); cg.setAttribute('uv', new T.Float32BufferAttribute(cu, 2)); cg.setIndex(ci); cg.computeVertexNormals();
    const ct = tex(cl); ct.wrapS = T.RepeatWrapping;
    const cm = new T.Mesh(cg, mat('#ffffff', i, { map: ct, side: T.DoubleSide })); parent.add(cm); cm.receiveShadow = true;
  }
  const strokes = (g, S, cols, n, len = 26) => { for (let i = 0; i < n; i++) { const x = rnd(S), y = rnd(S); g.strokeStyle = cols[i % cols.length]; g.lineWidth = rnd(1.5, 4); g.globalAlpha = rnd(.25, .7); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-6, 8), y - rnd(len * .4, len)); g.stroke(); } g.globalAlpha = 1; };
  function path(g, pts, w) { g.lineCap = g.lineJoin = 'round'; for (const [c, k] of [['rgba(120,90,50,.35)', 1.18], ['#a98d5e', 1], ['#bca274', .7]]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i < pts.length - 1; i++) g.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); g.lineTo(...pts[pts.length - 1]); g.stroke(); } }

  /* ---------- 植物 ---------- */
  const bark = tex(canvas(256, 256, (g, w) => { g.fillStyle = '#d8c4b0'; g.fillRect(0, 0, w, w); for (let k = 0; k < 420; k++) { const x = rnd(w), y = rnd(w), l = rnd(30, 120); g.strokeStyle = ['rgba(60,36,26,.4)', 'rgba(255,236,210,.35)', 'rgba(96,120,70,.22)'][k % 3]; g.lineWidth = rnd(1, 5); g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + rnd(-9, 9), y + l * .3, x + rnd(-9, 9), y + l * .6, x + rnd(-5, 5), y + l); g.stroke(); } }), 1);
  // 一張貼圖是一小簇葉子；一棵樹冠由上百張朝外的葉簇組成
  const leafTex = (n, len, wd) => tex(canvas(256, 256, g => { g.translate(128, 128); for (let k = 0; k < n; k++) { g.save(); g.rotate(rnd(6.283)); g.translate(rnd(12, 74), 0); g.rotate(rnd(-.7, .7)); const v = 150 + rnd(105) | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.moveTo(-len, 0); g.quadraticCurveTo(0, -wd, len, 0); g.quadraticCurveTo(0, wd, -len, 0); g.fill(); g.strokeStyle = 'rgba(70,80,60,.5)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-len, 0); g.lineTo(len * .8, 0); g.stroke(); g.restore(); } }));
  const LEAF = leafTex(26, 32, 19), FERN = tex(canvas(128, 256, g => { g.strokeStyle = '#dfe8d0'; g.lineWidth = 4; g.beginPath(); g.moveTo(64, 256); g.lineTo(64, 14); g.stroke(); for (let k = 0; k < 19; k++) { const y = 240 - k * 12, l = 58 * Math.sin((k + 3) / 22 * Math.PI) + 5; [-1, 1].forEach(s => { const v = 185 + k * 3; g.fillStyle = `rgb(${v},${v},${v - 20})`; g.beginPath(); g.moveTo(64, y); g.quadraticCurveTo(64 + s * l * .5, y - 19, 64 + s * l, y - 15); g.quadraticCurveTo(64 + s * l * .5, y + 1, 64, y + 5); g.fill(); }); } }));
  const card = new T.PlaneGeometry(1, 1), up = V(0, 0, 1);
  function leaves(parent, i, balls, col, per, size, k = '.05') {
    const L = [], C = [];
    balls.forEach(b => { for (let q = 0; q < per * b[3] * b[3]; q++) { const y = 1 - 2 * rnd(), rr = Math.sqrt(1 - y * y), a = rnd(6.283), n = V(Math.cos(a) * rr, y, Math.sin(a) * rr); if (y < -.75) continue; const d = b[3] * rnd(.84, 1.07), t = n.clone().add(V(rnd(-.45, .45), rnd(-.1, .6), rnd(-.45, .45))).normalize(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(up, t).multiply(new T.Quaternion().setFromAxisAngle(up, rnd(6.283)))); L.push({ x: b[0] + n.x * d, y: b[1] + n.y * d * .9, z: b[2] + n.z * d, rx: e.x, ry: e.y, rz: e.z, s: size * rnd(.75, 1.25) }); C.push(.62 + .38 * (y * .5 + .5) + rnd(-.09, .09)); } });
    const im = inst(card, sway(mat(col, i, { map: LEAF, alphaTest: .5, side: T.DoubleSide }), k), L, parent, null), c = new T.Color(); C.forEach((v, q) => im.setColorAt(q, c.setRGB(v * (1 + rnd(-.05, .12)), v, v * .86))); return im;
  }
  function trunk(parent, i, h, r, bend = .3) {
    const g = new T.CylinderGeometry(r * .5, r, h, 12, 9), p = g.attributes.position;
    for (let k = 0; k < p.count; k++) { const y = p.getY(k) / h + .5, a = Math.atan2(p.getZ(k), p.getX(k)), f = 1 + .14 * Math.sin(a * 5 + y * 3) + Math.pow(1 - y, 5) * (1 + .7 * Math.sin(a * 4)); p.setXYZ(k, p.getX(k) * f + Math.sin(y * 2.6) * bend, p.getY(k), p.getZ(k) * f); }
    g.computeVertexNormals(); return mesh(g, mat('#8a644a', i, { map: bark }), parent, 0, h / 2 - .1, 0);
  }
  function tree(parent, i, x, z, s, cols) {
    const g = new T.Group(); g.position.set(x, bump(x, z), z); g.scale.setScalar(s); g.rotation.y = rnd(-.5, .5); parent.add(g); trunk(g, i, 2.7, .36);
    [[-.6, 2.0, .7], [.9, 2.1, -.6]].forEach(q => { const b = mesh(new T.CylinderGeometry(.06, .13, 1.3, 7), mat('#8a644a', i, { map: bark }), g, q[0] * .6 + .25, q[1], 0); b.rotation.z = q[2]; });
    const B = [[.2, 3.2, 0, 1.3], [-1, 2.65, .25, .95], [1.15, 2.75, .1, 1], [.3, 2.55, .9, .85], [-.2, 4.05, -.1, .85]];
    B.forEach((b, k) => mesh(blob(b[3] * .7, .08), mat(new T.Color(cols[k % cols.length]).multiplyScalar(.3), i), g, b[0], b[1], b[2]));
    leaves(g, i, B.filter((b, k) => k % 2 === 0), cols[0], 96, .76); leaves(g, i, B.filter((b, k) => k % 2), cols[1], 96, .76); return g;
  }
  const needle = tex(canvas(128, 128, g => { for (let k = 0; k < 90; k++) { const x = rnd(8, 120), y = rnd(0, 44), v = 150 + rnd(100) | 0; g.strokeStyle = `rgb(${v},${v},${v})`; g.lineWidth = rnd(2, 5); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-14, 14), y + rnd(34, 80)); g.stroke(); } g.fillStyle = '#ccc'; g.fillRect(0, 0, 128, 34); }));
  function pine(parent, i, x, z, s) {
    const g = new T.Group(); g.position.set(x, bump(x, z), z); g.scale.setScalar(s); parent.add(g); mesh(new T.CylinderGeometry(.1, .22, 3.4, 8), mat('#7a563f', i, { map: bark }), g, 0, 1.6, 0);
    const L = []; for (let r = 0; r < 9; r++) { const n = 13 - r, R = 1.3 - r * .135; for (let k = 0; k < n; k++) { const a = k / n * 6.283 + r * .5; L.push({ x: Math.sin(a) * R * .52, y: 1.05 + r * .34, z: Math.cos(a) * R * .52, ry: a, rx: -.95, s: R * 1.05, o: 1 }); } }
    const geo = new T.PlaneGeometry(1, 1.15), d = new T.Object3D(), im = new T.InstancedMesh(geo, sway(mat('#4c8a78', i, { map: needle, alphaTest: .4, side: T.DoubleSide }), '.02'), L.length), c = new T.Color(); d.rotation.order = 'YXZ';
    L.forEach((p, k) => { d.position.set(p.x, p.y, p.z); d.rotation.set(p.rx, p.ry, 0); d.scale.setScalar(p.s); d.updateMatrix(); im.setMatrixAt(k, d.matrix); const v = .6 + p.y * .13; im.setColorAt(k, c.setRGB(v * .95, v, v)); }); im.castShadow = im.receiveShadow = true; im.frustumCulled = false; g.add(im); mesh(new T.ConeGeometry(.3, .9, 9), mat('#3f7768', i), g, 0, 3.95, 0);
  }
  // 草地：一片一片的草，根部深、葉尖亮
  const blade = (() => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-.035, 0, 0, .035, 0, 0, -.026, .22, .03, .026, .22, .03, 0, .46, .11], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, .2, 0, 1, .2, 0, 1, .2, 0, 1, .2, 0, 1, .2], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 0, .5, 1, .5, .5, 1], 2)); g.setAttribute('color', new T.Float32BufferAttribute([.42, .5, .42, .42, .5, .42, .8, .85, .7, .8, .85, .7, 1.08, 1.05, .8], 3)); g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); return g; })();
  function turf(parent, i, n, avoid, cols) {
    const L = [], C = []; let guard = 0; while (L.length < n && guard++ < n * 4) { const a = rnd(6.283), d = Math.sqrt(rnd()) * (edge(i, a) - .12), x = Math.cos(a) * d, z = Math.sin(a) * d; if (avoid(x, z)) continue; const cl = .5 + .5 * Math.sin(x * 1.3 + 1) * Math.cos(z * 1.1); L.push({ x, z, y: bump(x, z) - .02, ry: rnd(6.283), rx: rnd(-.25, .25), rz: rnd(-.25, .25), s: rnd(.38, .66) + cl * .34 }); C.push(cl); }
    const im = inst(blade, sway(mat('#ffffff', i, { map: null, vertexColors: true, side: T.DoubleSide, envMapIntensity: .3 }), '.2', true), L, parent, null), a = new T.Color(cols[0]), b = new T.Color(cols[1]), c = new T.Color(); C.forEach((v, k) => im.setColorAt(k, c.copy(a).lerp(b, Math.min(1, Math.max(0, v + rnd(-.3, .3)))))); im.castShadow = false; (parent.userData.turf = parent.userData.turf || []).push(im); return im;
  }
  function shrooms(parent, i, pts) { inst(new T.CylinderGeometry(.04, .06, .26, 8), mat('#f3e6d0', i), pts.map(p => ({ x: p[0], y: bump(p[0], p[1]) + .1 * p[2], z: p[1], s: p[2] })), parent, null); const cp = new T.SphereGeometry(.16, 14, 8, 0, 6.3, 0, 1.75); cp.scale(1, .75, 1); inst(cp, mat('#d9694e', i, { roughness: .45, emissive: '#5a1c08' }), pts.map(p => ({ x: p[0], y: bump(p[0], p[1]) + .2 * p[2], z: p[1], s: p[2], rz: rnd(-.15, .15) })), parent, null); }
  // 絨毛：同一個形狀疊 16 層，越外層毛越少
  const furN = tex(canvas(128, 128, g => { const d = g.createImageData(128, 128); for (let k = 0; k < 16384; k++) { const v = Math.pow(rnd(), .8) * 255; d.data.set([v, v, v, 255], k * 4); } g.putImageData(d, 0, 0); }), 1); furN.encoding = T.LinearEncoding; furN.magFilter = T.LinearFilter;
  function fur(geo, color, i, parent, len, rep, x = 0, y = 0, z = 0) {
    const N = 16, g = geo.clone(); g.setAttribute('aL', new T.InstancedBufferAttribute(new Float32Array(N).map((_, k) => k / N), 1));
    const m = hook(mat(color, i, { map: null, roughness: 1 }), 'fur' + len + '_' + rep, s => { s.uniforms.fn = { value: furN }; s.uniforms.wt = wind; s.vertexShader = 'attribute float aL;varying float vL;varying vec2 vF;uniform float wt;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vL=aL;vF=uv*vec2(${rep.toFixed(1)},${(rep / 2).toFixed(1)});transformed+=normalize(normal)*aL*${len.toFixed(3)}+vec3(sin(wt*2.+position.y*4.)*.25,-.55,0.)*aL*aL*${len.toFixed(3)};`); s.fragmentShader = 'varying float vL;varying vec2 vF;uniform sampler2D fn;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\nif(vL>.01&&texture2D(fn,vF).r<vL*.93+.05)discard;diffuseColor.rgb*=.5+.72*vL;'); });
    const im = new T.InstancedMesh(g, m, N), I = new T.Matrix4(); for (let k = 0; k < N; k++) im.setMatrixAt(k, I); im.position.set(x, y, z); im.receiveShadow = true; im.frustumCulled = false; parent.add(im); return im;
  }
  function scatter(i, n, avoid, rmin = 1) { const out = []; let guard = 0; while (out.length < n && guard++ < 4000) { const a = rnd(Math.PI * 2), d = Math.sqrt(rnd()) * (ISLES[i].R - .9); if (d < rmin) continue; const x = Math.cos(a) * d, z = Math.sin(a) * d; if (avoid(x, z)) continue; out.push({ x, z, y: bump(x, z) }); } return out; }
  function flowers(parent, i, list, petal, core) {
    const pg = new T.SphereGeometry(.1, 7, 5); pg.scale(1, .35, .62); const petals = [];
    list.forEach(p => { p.h = rnd(.16, .34); for (let k = 0; k < 5; k++) { const a = k / 5 * 6.283; petals.push({ x: p.x + Math.cos(a) * .13, y: p.y + p.h, z: p.z + Math.sin(a) * .13, ry: -a, s: 1.15 }); } });
    inst(pg, sway(mat(petal, i), '.035'), petals, parent, null);
    inst(new T.SphereGeometry(.075, 8, 6), sway(mat(core, i), '.035'), list.map(p => ({ x: p.x, y: p.y + p.h + .03, z: p.z, s: 1 })), parent, null);
    inst(new T.CylinderGeometry(.018, .022, .34, 4), mat('#5c8a48', i), list.map(p => ({ x: p.x, y: p.y + p.h - .17, z: p.z, s: 1 })), parent, null);
  }
  function grass(parent, i, list, c) {
    const bl = new T.ConeGeometry(.05, .5, 4); bl.translate(0, .22, 0); const all = [];
    list.forEach(p => { for (let k = 0; k < 4; k++) all.push({ x: p.x + rnd(-.16, .16), y: p.y, z: p.z + rnd(-.16, .16), rx: rnd(-.35, .35), rz: rnd(-.45, .45), s: rnd(.6, 1.15) }); });
    inst(bl, sway(mat(c, i), '.16', true), all, parent, null);
  }
  const waters = [];
  function falls(parent, i, a, w) {
    const c = canvas(64, 256, g => { for (let k = 0; k < 70; k++) { g.strokeStyle = ['rgba(200,235,255,.8)', 'rgba(255,255,255,.9)', 'rgba(150,205,245,.7)'][k % 3]; g.lineWidth = rnd(1, 4); const x = rnd(64), y = rnd(256), l = rnd(30, 120); for (const o of [0, -256]) { g.beginPath(); g.moveTo(x, y + o); g.lineTo(x, y + l + o); g.stroke(); } } });
    const t = tex(c); t.wrapT = T.RepeatWrapping; const al = tex(canvas(8, 128, g => { const q = g.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#fff'); q.addColorStop(.35, '#bbb'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, 8, 128); }));
    const geo = new T.PlaneGeometry(w, 7, 1, 6), p = geo.attributes.position; for (let k = 0; k < p.count; k++) { const y = (3.5 - p.getY(k)) / 7; p.setZ(k, .5 * Math.sqrt(y)); } geo.translate(0, -3.4, 0);
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: t, alphaMap: al, transparent: true, side: T.DoubleSide, depthWrite: false })); const R = edge(i, a) * 1.0; m.position.set(Math.cos(a) * R, .03, Math.sin(a) * R); m.rotation.y = Math.PI / 2 - a; parent.add(m); waters.push(t);
  }

  /* ---------- 專業模型（Quaternius Stylized Nature MegaKit，CC0） ---------- */
  const b64 = (s, A) => { const q = atob(s), u = new Uint8Array(q.length); for (let k = 0; k < q.length; k++) u[k] = q.charCodeAt(k); return new A(u.buffer); };
  const KTEX = {}, kitTex = n => KTEX[n] || (KTEX[n] = (() => { const t = new T.TextureLoader().load(`img/kit/${n}.webp`); t.encoding = T.sRGBEncoding; t.flipY = false; t.anisotropy = 4; t.wrapS = t.wrapT = T.RepeatWrapping; return t; })());
  // 材質：貼圖、要不要鏤空、顏色微調、風吹幅度
  const KMAT = { Bark_NormalTree: ['Bark_NormalTree', 0, '#e6c8b0', 0], Leaves_NormalTree: ['Leaves_NormalTree_C', 1, '#d2dcb4', '.05'], PathRocks: ['Rocks_Diffuse', 0, '#d8cfd6', 0], Leaves_TwistedTree: ['Leaves_NormalTree_C', 1, '#c3dcc0', '.03'], Leaves_Pine: ['Leaf_Pine_C', 1, '#d8f0dc', '.04'], Leaves: ['Leaves', 1, '#ffffff', '.03'], Flowers: ['Flowers', 1, '#ffffff', '.03'], Grass: ['Grass', 1, '#dfe6b0', '.12'], Mushrooms: ['Mushrooms', 0, '#ffffff', 0], Rocks: ['Rocks_Diffuse', 0, '#d8cfd6', 0] };
  const KGEO = {}, kitGeo = n => KGEO[n] || (KGEO[n] = window.KIT[n].map(q => {
    const g = new T.BufferGeometry(), p = Float32Array.from(b64(q.p, Int16Array), v => v / 32767 * q.s), c = new Float32Array(p.length), leaf = KMAT[q.m][1]; let lo = 1e9, hi = -1e9; for (let k = 1; k < p.length; k += 3) { lo = Math.min(lo, p[k]); hi = Math.max(hi, p[k]); }
    for (let k = 0; k < p.length; k += 3) { const v = leaf ? .55 + .6 * (p[k + 1] - lo) / (hi - lo) : 1; c[k] = v * (leaf ? 1.06 : 1); c[k + 1] = v; c[k + 2] = v; } // 葉子下深上亮
    g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('normal', new T.BufferAttribute(b64(q.n, Int8Array), 3, true)); g.setAttribute('uv', new T.BufferAttribute(Float32Array.from(b64(q.u, Int16Array), v => v / 32767 * q.t), 2)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setIndex(new T.BufferAttribute(b64(q.i, Uint16Array), 1)); return { g, m: q.m };
  }));
  function kit(parent, i, name, list, tint, grey) {
    if (!list.length) return [];
    return kitGeo(name).map(({ g, m }) => { const [map, cut, col, w] = KMAT[m], o = { map: kitTex(grey && map === 'Leaves_NormalTree_C' ? 'Leaves_NormalTree' : map), vertexColors: true, side: cut ? T.DoubleSide : T.FrontSide }; if (cut) o.alphaTest = .45; let q = mat(tint && cut ? tint : col, i, o);
      if (cut) hook(q, 'flat', x => x.fragmentShader = x.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.;vec3 normal = normalize( vNormal );vec3 geometryNormal = normal;')); if (w) sway(q, w, name.startsWith('Grass') || name.startsWith('Flower') || name.startsWith('Plant') || name.startsWith('Clover')); const im = inst(g, q, list, parent, null); if (/^(Grass|Flower|Clover|Pebble|Mushroom)/.test(name)) { im.name = name; im.isFlower = m === 'Flowers'; im.castShadow = !name.startsWith('Grass'); (parent.userData.turf = parent.userData.turf || []).push(im); } return im; }); // 小花草離遠了就不畫
  }
  const at = (x, z, s, ry = rnd(6.283), dy = 0) => ({ x, z, y: bump(x, z) + dy, s, ry });

  // 石頭、蕨類統一改用模型
  function rocks(parent, i, pts) { [1, 2, 3].forEach((n, k) => kit(parent, i, 'Rock_Medium_' + n, pts.filter((_, q) => q % 3 === k).map(p => at(p[0], p[1], p[2] * .33, undefined, -.06)))); }
  function ferns(parent, i, pts) { kit(parent, i, 'Fern_1', pts.map(p => at(p[0], p[1], p[2] * .2))); }

  /* ---------- 水面、小屋、立石、燈串 ---------- */
  const waterMat = (a, b, wide = 1) => new T.ShaderMaterial({ transparent: true, uniforms: { wt: wind, a: { value: new T.Color(a) }, b: { value: new T.Color(b) }, dim: { value: 1 } },
    vertexShader: 'varying vec2 u;varying vec3 w;void main(){u=uv;vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `uniform float wt;uniform vec3 a,b;varying vec2 u;varying vec3 w;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 p=vec2(u.x*3.*${wide.toFixed(1)},u.y-wt*.9);float r=n(p*vec2(1.6,1.1))*.6+n(p*vec2(4.,2.4)+3.)*.4,e=min(u.x,1.-u.x);vec3 v=normalize(cameraPosition-w);float f=pow(1.-max(v.y,0.),2.);vec3 c=mix(a,b,clamp(f*.8+r*.35,0.,1.));float foam=smoothstep(.16,.0,e*${wide.toFixed(1)}-r*.13)+smoothstep(.71,.78,r)*${wide > 1 ? '.35' : '1.'};c+=vec3(.75,.85,.9)*foam*.42+vec3(1.,.85,.55)*smoothstep(.8,.86,n(p*vec2(7.,5.)));gl_FragColor=vec4(c,smoothstep(0.,.07,e)*.93);
#include <encodings_fragment>
}` });
  function stream(parent, pts, w, flat) { const c = new T.CatmullRomCurve3(pts.map(p => V(p[0], 0, p[1]))), N = 60, P = [], U = [], I = [], L = c.getLength(); for (let k = 0; k <= N; k++) { const p = c.getPoint(k / N), t = c.getTangent(k / N); [-1, 1].forEach(s => { const x = p.x - t.z * s * w / 2, z = p.z + t.x * s * w / 2; P.push(x, flat || bump(p.x, p.z) + .045, z); U.push((s + 1) / 2, k / N * L); }); if (k < N) { const a = k * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); const m = new T.Mesh(g, flat ? waterMat('#174f74', '#5f8fc4', 3.5) : waterMat('#1d5a78', '#9db9e8')); m.material.side = T.DoubleSide; parent.add(m); return c; }
  const triskele = (g, x, y, r, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; for (let q = 0; q < 3; q++) { const a0 = q * 2.094 - 1.57, cx = x + Math.cos(a0) * r * .52, cy = y + Math.sin(a0) * r * .52; g.beginPath(); for (let k = 0; k <= 60; k++) { const t = k / 60, a = a0 + Math.PI + t * 11, R = r * .47 * (1 - t * .9); g[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * R, cy + Math.sin(a) * R); } g.stroke(); } };
  function stone(parent, i, x, z, h, ry) {
    const c = canvas(256, 512, g => triskele(g, 128, 190, 92, '#fff', 9)), geo = new T.BoxGeometry(.95, h, .5, 6, 10, 3), p = geo.attributes.position;
    for (let k = 0; k < p.count; k++) { const y = p.getY(k) / h + .5, q = 1 - .3 * y * y, r = 1 + .06 * Math.sin(p.getX(k) * 9 + y * 13 + x); p.setXYZ(k, p.getX(k) * q * r, p.getY(k) - (y > .9 ? Math.abs(p.getX(k)) * .35 : 0), p.getZ(k) * q * r); } geo.computeVertexNormals();
    const o = mesh(geo, mat('#a7a4ac', i, { map: null, emissive: '#ffb648', emissiveMap: tex(c), emissiveIntensity: 1.5 }), parent, x, bump(x, z) + h / 2 - .1, z); o.rotation.set(rnd(-.05, .05), ry, rnd(-.07, .07)); return o;
  }
  function cottage(parent, i, x, z, ry) {
    const g = new T.Group(); g.position.set(x, bump(x, z) - .1, z); g.rotation.y = ry; parent.add(g); const wood = () => mat('#8a5c3c', i, { map: bark });
    const md = new T.SphereGeometry(2.15, 30, 16, 0, 6.2832, 0, 1.62), p = md.attributes.position; for (let k = 0; k < p.count; k++) p.setZ(k, Math.min(p.getZ(k), 1.5)); md.scale(1.08, 1.12, 1); md.computeVertexNormals(); mesh(md, mat('#6d9548', i), g);
    const L = []; for (let k = 0; k < 1500; k++) { const y = rnd(.05, 1), a = rnd(6.283), q = Math.sqrt(1 - y * y), n = V(Math.cos(a) * q, y, Math.sin(a) * q); if (n.z * 2.15 > 1.42) continue; const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), n.clone().add(V(rnd(-.4, .4), .5, rnd(-.4, .4))).normalize())); L.push({ x: n.x * 2.3, y: n.y * 2.38, z: n.z * 2.13, rx: e.x, ry: e.y, rz: e.z, s: rnd(.35, .62) }); } inst(blade, sway(mat('#8fbb58', i, { map: null, vertexColors: true, side: T.DoubleSide }), '.12', true), L, g, null).castShadow = false;
    const face = new T.CylinderGeometry(1.56, 1.56, .14, 40); face.rotateX(Math.PI / 2); mesh(face, mat('#d9c3a0', i, { map: grain }), g, 0, .72, 1.47);
    const S = []; for (let k = 0; k < 15; k++) { const a = -.35 + k / 14 * (Math.PI + .7); S.push({ x: Math.cos(a) * 1.6, y: .72 + Math.sin(a) * 1.6, z: 1.52, rz: a, s: rnd(.9, 1.1) }); } inst(blob(.24, .14, .8, 10), mat('#b5a699', i, { map: grain }), S, g, null);
    const dc = tex(canvas(256, 256, c => { c.fillStyle = '#5c8a7c'; c.fillRect(0, 0, 256, 256); for (let k = 0; k < 7; k++) { c.fillStyle = 'rgba(20,40,40,.5)'; c.fillRect(k * 38, 0, 4, 256); } for (let k = 0; k < 160; k++) { c.strokeStyle = 'rgba(255,255,255,.09)'; const q = rnd(256), y = rnd(256); c.beginPath(); c.moveTo(q, y); c.lineTo(q, y + rnd(20, 70)); c.stroke(); } triskele(c, 128, 128, 74, '#e9c46f', 8); }));
    const dr = new T.CircleGeometry(.68, 36), d = mesh(dr, mat('#ffffff', i, { map: dc, roughness: .6 }), g, 0, .74, 1.57); d.castShadow = false; mesh(new T.TorusGeometry(.72, .085, 10, 36), wood(), g, 0, .74, 1.57); mesh(new T.SphereGeometry(.05, 10, 8), mat('#e9c46f', i, { roughness: .3 }), g, .42, .72, 1.62);
    [-1, 1].forEach(s => { const wn = mesh(new T.CircleGeometry(.3, 24), mat('#ffdf9a', i, { emissive: '#ffa63d', emissiveIntensity: 1.7 }), g, 1.1 * s, .98, 1.56, null); wn.castShadow = false; mesh(new T.TorusGeometry(.31, .05, 8, 24), wood(), g, 1.1 * s, .98, 1.57); [0, 1.571].forEach(a => { mesh(new T.BoxGeometry(.6, .035, .03), wood(), g, 1.1 * s, .98, 1.58).rotation.z = a; }); const q = glow('#ffb45a', 1.7, .42); q.position.set(1.1 * s, .98, 1.8); g.add(q); });
    mesh(new T.CylinderGeometry(.2, .26, 1.1, 10), mat('#b5a699', i, { map: grain }), g, -.9, 2.5, -.3); mesh(new T.CylinderGeometry(.28, .28, .12, 10), mat('#8d7f78', i), g, -.9, 3.05, -.3);
    [[-.5, 1.95], [.05, 2.25], [.6, 2.6]].forEach((q, k) => mesh(blob(.3, .12, .3, 10), mat('#bdb0a4', i), g, q[0] * .5, .1, q[1] + k * .12)); mesh(new T.CylinderGeometry(.28, .24, .6, 14), wood(), g, 1.75, .38, 1.75); [.18, .42].forEach(y => { mesh(new T.TorusGeometry(.28, .022, 6, 20), mat('#5a5358', i, { roughness: .4 }), g, 1.75, y + .06, 1.75).rotation.x = Math.PI / 2; });
    const pl = new T.PointLight('#ffb25a', 1.6, 7, 1.8); pl.position.set(0, 1.4, 2.7); g.add(pl); return { g, pl };
  }
  function lanterns(parent, i, pts, sag, n) { const P = [], M = mat('#ffd98a', i, { emissive: '#ff9a2e', emissiveIntensity: 1.9 }), bulbs = []; for (let s = 0; s + 1 < pts.length; s++) { const a = V(...pts[s]), b = V(...pts[s + 1]); for (let k = 0; k <= 14; k++) { const t = k / 14, q = a.clone().lerp(b, t); q.y -= sag * 4 * t * (1 - t); P.push(q); } for (let k = 1; k < n; k++) { const t = k / n, q = a.clone().lerp(b, t); q.y -= sag * 4 * t * (1 - t) + .17; bulbs.push({ x: q.x, y: q.y, z: q.z, s: 1 }); const h = glow('#ffb75e', 1.05, .4); h.position.copy(q); parent.add(h); } } mesh(new T.TubeGeometry(new T.CatmullRomCurve3(P), 80, .014, 5), mat('#4a372b', i), parent, 0, 0, 0, null); const bg = new T.SphereGeometry(.09, 12, 10); bg.scale(1, 1.3, 1); inst(bg, M, bulbs, parent, null).castShadow = false; }
  function shafts(parent, list) { const t = tex(canvas(64, 256, g => { const a = g.createLinearGradient(0, 0, 64, 0); a.addColorStop(0, 'rgba(255,255,255,0)'); a.addColorStop(.5, 'rgba(255,255,255,1)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 64, 256); g.globalCompositeOperation = 'destination-in'; const b = g.createLinearGradient(0, 0, 0, 256); b.addColorStop(0, 'rgba(0,0,0,0)'); b.addColorStop(.3, 'rgba(0,0,0,1)'); b.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = b; g.fillRect(0, 0, 64, 256); })); list.forEach(p => { const m = new T.Mesh(new T.PlaneGeometry(p[3], 10), new T.MeshBasicMaterial({ map: t, color: '#ffe2ae', transparent: true, opacity: p[4], blending: T.AdditiveBlending, depthWrite: false, fog: false })); m.position.set(p[0], p[1], p[2]); m.rotation.z = -.5; parent.add(m); }); }

  /* ---------- 島嶼生物 ---------- */
  const eyes = (g, x, y, z, r) => [-1, 1].forEach(s => { const e = mesh(new T.SphereGeometry(r, 10, 8), new T.MeshBasicMaterial({ color: '#2a1a14' }), g, x * s, y, z, null); const h = new T.Mesh(new T.SphereGeometry(r * .33, 6, 5), new T.MeshBasicMaterial({ color: '#fff' })); h.position.set(r * .3, r * .4, r * .8); e.add(h); });
  function furball(i) {
    const g = new T.Group(), c = mat('#f8e3a0', i);
    fur(new T.SphereGeometry(.56, 40, 26), '#ffedb8', i, g, .2, 9, 0, .66, 0); mesh(new T.SphereGeometry(.55, 20, 14), c, g, 0, .66, 0);
    [-1, 1].forEach(s => { const e = fur(new T.ConeGeometry(.17, .42, 14, 5), '#ffedb8', i, g, .09, 5, .36 * s, 1.27, 0); e.rotation.z = -.35 * s; mesh(new T.ConeGeometry(.16, .4, 12), c, g, .36 * s, 1.27, 0).rotation.z = -.35 * s; mesh(new T.SphereGeometry(.13, 8, 6), mat('#eec063', i), g, .2 * s, .06, .18); mesh(new T.SphereGeometry(.085, 8, 6), mat('#f3a3ab', i), g, .38 * s, .6, .58, null).scale.z = .5; });
    eyes(g, .2, .78, .69, .08); const st = mesh(starGeo(.12, .03), mat('#ffcf4a', i, { emissive: '#a86a00' }), g, 0, 1.08, .64); st.rotation.x = -.5; return g;
  }
  function moonfish(i) {
    const g = new T.Group(), s = new T.Shape(); s.absarc(0, 0, .8, Math.PI * 1.02, Math.PI * 1.98, false); s.quadraticCurveTo(0, -.32, -.8, -.05);
    const geo = new T.ExtrudeGeometry(s, { depth: .2, bevelEnabled: true, bevelSize: .08, bevelThickness: .1, bevelSegments: 4, curveSegments: 20 }); geo.translate(0, .7, -.1);
    mesh(geo, mat('#cfe3ff', i, { emissive: '#23407a' }), g); const tl = new T.Shape(); tl.moveTo(0, 0); tl.lineTo(.42, .4); tl.lineTo(.3, 0); tl.lineTo(.42, -.4); tl.closePath(); const tg = new T.ExtrudeGeometry(tl, { depth: .08, bevelSize: .03, bevelThickness: .03 }); mesh(tg, mat('#9fc2f4', i), g, .72, .68, -.04);
    [-1, 1].forEach(k => mesh(new T.SphereGeometry(.07, 8, 6), new T.MeshBasicMaterial({ color: '#2a1a14' }), g, -.5, .3, .19 * k, null)); return g;
  }
  function bird(i) {
    const g = new T.Group(); mesh(blob(.46, .02, 1.05), mat('#ff9fc4', i), g, 0, .55, 0); mesh(blob(.33, .02), mat('#ffe9c9', i), g, 0, .45, .2, null);
    mesh(new T.ConeGeometry(.1, .24, 8), mat('#f5a03c', i), g, 0, .68, .54).rotation.x = Math.PI / 2; eyes(g, .19, .78, .38, .06);
    const w = []; [-1, 1].forEach(s => { const a = new T.Group(); a.position.set(.4 * s, .62, 0); g.add(a); const ge = blob(.3, .02, .4); ge.scale(.45, 1.9, 1); mesh(ge, mat('#7cc6f2', i), a, .07 * s, -.05, -.04); w.push([a, s]); });
    ['#ff7d7d', '#ffd05a', '#7ddb9b'].forEach((c, k) => { const ge = new T.SphereGeometry(.12, 8, 6); ge.scale(.6, .4, 2.6); const t = mesh(ge, mat(c, i), g, (k - 1) * .13, .5, -.55); t.rotation.y = -(k - 1) * .35; t.rotation.x = .35; });
    [0, 1, 2].forEach(k => { const t = mesh(new T.ConeGeometry(.05, .28, 5), mat(['#ffd05a', '#7ddb9b', '#7cc6f2'][k], i), g, (k - 1) * .09, 1.1, 0); t.rotation.z = -(k - 1) * .4; }); g.userData.wings = w; return g;
  }

  /* ---------- 小男孩與陶笛精靈（照原圖） ---------- */
  function limb(m, parent, x, y, z, r, len) { const p = new T.Group(); p.position.set(x, y, z); parent.add(p); const g = new T.CapsuleGeometry(r, len, 5, 10); g.translate(0, -len / 2, 0); mesh(g, m, p, 0, 0, 0, OL); return p; }
  function boy() {
    const g = new T.Group(), skin = mat('#ffd9bd'), hair = mat('#6b4431'), knit = mat('#66758c'), pants = mat('#b98d5b'), shoe = mat('#3a3436'), red = mat('#cf3b32');
    const hd = new T.Group(); hd.position.y = 1.42; g.add(hd);
    mesh(blob(.43, .01, .95), skin, hd, 0, .3, 0);
    const hs = []; for (let k = 0; k < 34; k++) { const y = 1 - k / 34 * 1.15, r = Math.sqrt(Math.max(0, 1 - y * y)), a = k * 2.4, z = Math.sin(a) * r; if (z > .35 && y < .5) continue; hs.push({ x: Math.cos(a) * r * .41, y: .37 + y * .4, z: z * .41 - .04, s: rnd(.85, 1.2), ry: a }); }
    inst(blob(.17, .14, .9, 9), hair, hs, hd); mesh(blob(.4, .05), hair, hd, 0, .4, -.07); const cap = new T.SphereGeometry(.45, 30, 20, 0, 6.2832, 0, 1.75); cap.rotateX(-.42); fur(cap, '#7a4d36', undefined, hd, .13, 9, 0, .4, -.05);
    [-1, 1].forEach(s => { mesh(new T.SphereGeometry(.09, 8, 6), skin, hd, .43 * s, .26, 0); mesh(new T.SphereGeometry(.07, 8, 6), mat('#f6a99b'), hd, .24 * s, .17, .34, null).scale.z = .4; });
    eyes(hd, .15, .27, .39, .048); const mo = mesh(new T.SphereGeometry(.035, 8, 6), new T.MeshBasicMaterial({ color: '#a8503f' }), hd, 0, .13, .41, null); mo.scale.set(1.3, .6, .5);
    const bd = new T.CylinderGeometry(.25, .36, .66, 14, 4); mesh(bd, knit, g, 0, 1.08, 0); mesh(new T.CylinderGeometry(.33, .31, .2, 14), pants, g, 0, .72, 0);
    const sc = mesh(new T.TorusGeometry(.25, .1, 9, 20), red, g, 0, 1.41, 0); sc.rotation.x = Math.PI / 2; fur(new T.TorusGeometry(.25, .1, 12, 30), '#dc4a3c', undefined, g, .035, 14, 0, 1.41, 0).rotation.x = Math.PI / 2;
    const tail = new T.Group(); tail.position.set(-.14, 1.38, -.27); g.add(tail); const tg = new T.BoxGeometry(.2, .72, .06, 1, 5); tg.translate(0, -.34, 0); mesh(tg, red, tail); inst(new T.CylinderGeometry(.014, .014, .13, 4), red, [0, 1, 2, 3].map(k => ({ x: -.075 + k * .05, y: -.75, z: 0, s: 1 })), tail, null);
    const aL = limb(knit, g, -.31, 1.32, 0, .105, .42), aR = limb(knit, g, .31, 1.32, 0, .105, .42); [aL, aR].forEach((a, k) => { a.rotation.z = k ? .22 : -.22; mesh(new T.SphereGeometry(.09, 8, 6), skin, a, 0, -.55, 0); });
    const lL = limb(pants, g, -.16, .66, 0, .13, .34), lR = limb(pants, g, .16, .66, 0, .13, .34); [lL, lR].forEach(l => { const s = new T.SphereGeometry(.15, 10, 8); s.scale(.95, .72, 1.5); mesh(s, shoe, l, 0, -.55, .07); });
    g.userData = { arms: [aL, aR], legs: [lL, lR], tail, head: hd }; return g;
  }
  function elf() {
    const g = new T.Group(), clay = mat('#e08a60', undefined, { roughness: .32, envMapIntensity: 1.1 }), hd = new T.Group(); hd.position.y = .98; g.add(hd);
    const s = new T.Shape(); s.moveTo(-.66, .28); s.bezierCurveTo(-.4, .5, -.2, .6, .02, .95); s.quadraticCurveTo(.05, 1.0, .12, .97); s.bezierCurveTo(.28, .86, .36, .8, .42, .72); s.bezierCurveTo(.5, .62, .36, .56, .44, .44); s.bezierCurveTo(.52, .32, .6, .28, .55, .14); s.bezierCurveTo(.4, -.04, -.1, -.02, -.3, .06); s.bezierCurveTo(-.5, .14, -.74, .18, -.66, .28);
    const hg = new T.ExtrudeGeometry(s, { depth: .16, bevelEnabled: true, bevelSize: .06, bevelThickness: .17, bevelSegments: 7, curveSegments: 14 }); hg.translate(0, 0, -.08); mesh(hg, clay, hd);
    const dk = new T.MeshBasicMaterial({ color: '#3a2018' }); [[-.13, .2, .06], [.23, .2, .06], [.05, .11, .038]].forEach(e => { const m = mesh(new T.SphereGeometry(e[2], 10, 8), dk, hd, e[0], e[1], .25, null); m.scale.z = .4; });
    const b = new T.CapsuleGeometry(.17, .3, 5, 12); mesh(b, clay, g, 0, .74, 0); const aL = limb(clay, g, -.19, .93, 0, .055, .34), aR = limb(clay, g, .19, .93, 0, .055, .34); aL.rotation.z = -.2; aR.rotation.z = .2;
    const lL = limb(clay, g, -.09, .5, 0, .075, .34), lR = limb(clay, g, .09, .5, 0, .075, .34); g.userData = { arms: [aL, aR], legs: [lL, lR], head: hd }; return g;
  }

  /* ---------- 組合 ---------- */
  function build(scene) {
    const out = { wind, isles: [], obstacles: [], waters, tracked, DIM, bridges: [], labels: [], maps: [{}, {}, {}] };
    out.sky = sky(scene);
    ISLES.forEach((isl, i) => { const g = new T.Group(); g.position.set(isl.x, 0, isl.z); scene.add(g); out.isles.push({ g }); });
    const wall = (i, x, z, r) => out.obstacles.push({ x: ISLES[i].x + x, z: ISLES[i].z + z, r });
    const near = (x, z, a, b, r) => (x - a) ** 2 + (z - b) ** 2 < r * r;

    { // 1 星光草原：有小屋、溪流、立石的林間空地
      const g = out.isles[0].g, i = 0, SM = [[-14.2, -3.4], [-9.4, -2.6], [-6.4, -2.2], [-5.2, 0], [-6, 2.4], [-9, 3.9], [-13.9, 4.4]];
      ground(i, g, (c, S, u) => { c.fillStyle = '#a9c266'; c.fillRect(0, 0, S, S); strokes(c, S, ['#8bab50', '#c3d67c', '#9aba5a', '#7f9f4c'], 9000); path(c, SM.map(p => [u(p[0]), u(p[1])]), 45); path(c, [[u(.4), u(1.4)], [u(2.4), u(.6)], [u(4.6), u(-1.2)]], 32); path(c, [[u(.2), u(8.6)], [u(4), u(8.4)], [u(7.4), u(6.6)]], 34); path(c, [[u(0), u(9)], [u(-3.4), u(9.6)], [u(-6.2), u(9)]], 34); path(c, [[u(0), u(14.6)], [u(.3), u(10)], [u(0), u(6.5)], [u(.8), u(3)], [u(-.4), u(0)], [u(0), u(-3)], [u(.6), u(-15)]], 50); strokes(c, S, ['#b9cd70'], 900, 14); });
      const G = ['#4f8f63', '#5fa06c', '#3f7d5c', '#76b077'];
      [[-6.7, -4.6, 1.3], [-7.5, .2, 1.05], [-3.9, -7.4, 1.1], [3.7, -7.7, 1.05], [7.9, .9, .85]].forEach((t, k) => { kit(g, i, ['CommonTree_1', 'CommonTree_5', 'CommonTree_2', 'CommonTree_1', 'CommonTree_5'][k], [at(t[0], t[1], t[2] * .78, undefined, -.12)], ['#cfe0a8', '#bfe0b0'][k % 2]); wall(i, t[0], t[1], .6 * t[2]); });
      kit(g, i, 'Pine_1', [at(-8.2, -3.1, .62), at(6.9, -6, .7)]); kit(g, i, 'Pine_5', [at(-6, -7.2, .55), at(8.4, -2.6, .5)]);
      out.maps[0] = { path: [[0, 9], [.6, 3], [-.3, 0], [0, -3], [.6, -9]], water: SM, w: 1.15, home: [5.7, -3.5] }; const sc = out.stream = stream(g, SM, 1.15), sp = sc.getSpacedPoints(50), wet = (x, z, r) => sp.some(p => near(x, z, p.x, p.z, r)), home = [5.7, -3.5];
      const lane = (x, z) => Math.abs(x) < 1.0 + .25 * Math.sin(z * 2.3) && z > -3 || (x > 0 && x < 4.8 && Math.abs(z - 1.3 + x * .5) < .5) || (x > 0 && x < 7.4 && Math.abs(z - 8.7 + x * x * .038) < .5) || (x < 0 && x > -6.2 && Math.abs(z - 9.3) < .5), av = (x, z) => lane(x, z) || Math.abs(x) < 1.35 || near(x, z, 0, -3.2, 1.7) || near(x, z, ...home, 2.7) || wet(x, z, .95);
      const ho = cottage(g, i, ...home, -.62); wall(i, ...home, 2.2); out.home = ho.pl;
      [[-2.5, -6.1, 1.9, .35], [-.9, -7.2, 2.3, .1], [1.2, -7.3, 2.1, -.12], [2.7, -5.9, 1.7, -.4]].forEach(q => { const o = stone(g, i, ...q); wall(i, q[0], q[1], .5); (out.slabs = out.slabs || []).push({ o, y: o.position.y, h: q[2], w: out.obstacles[out.obstacles.length - 1] }); });
      const f0 = g.children.length; out.poles = [];
      [[-3.3, .2], [3.2, .3]].forEach(q => { const po = new T.Group(); out.poles.push(po); po.position.set(q[0], 0, q[1]); g.add(po); trunk(po, i, 4.2, .1, .08); wall(i, q[0], q[1], .12); }); lanterns(g, i, [[-6.3, 3.9, -3.6], [-3.2, 4.05, .2]], .55, 7); lanterns(g, i, [[3.25, 4.05, .3], [5.2, 2.5, -3]], .55, 7); out.fest = g.children.slice(f0);
      kit(g, i, 'Fern_1', [[-6.4, -.9, 1.1], [-4.2, -1.3, .9], [-6.5, 2.2, 1.2], [-4.3, 4, .8], [-6.3, 4.6, 1.1], [3.4, -4.6, 1], [7.4, -1.4, 1.1], [4, -6.4, 1], [-5, -6, 1.2], [6.6, 3.2, 1], [3.9, 7, .9], [-2.2, -7.9, .9]].map(p => at(p[0], p[1], p[2] * .2)));
      kit(g, i, 'Mushroom_Common', [[-6.6, -3.2, 1.2], [-6.3, -3.5, .8], [6.9, .3, 1], [2.9, -7, 1.2], [-4.1, 6.4, .9], [3.1, 3.5, .8], [-3.3, -6.6, 1.1]].map(p => at(p[0], p[1], p[2] * 1.05)));
      const bk = sp.filter((_, k) => k % 3 === 1 && k > 3 && k < 47).map((p, k) => [p.x + (k % 2 ? .78 : -.78) + rnd(-.1, .1), p.z + rnd(-.2, .2), rnd(.35, .75)]); [0, 1, 2].forEach(k => kit(g, i, 'Rock_Medium_' + (k + 1), bk.filter((_, q) => q % 3 === k).map(p => at(p[0], p[1], p[2] * .34, undefined, -.06))));
      kit(g, i, 'Bush_Common_Flowers', [at(-8.1, -1.6, .95), at(7.6, -4.4, 1), at(-5.7, 7, .85), at(5.6, 6.6, .9)]); kit(g, i, 'Bush_Common', [at(8.4, 2.6, .9), at(-7.7, 3.4, .85), at(4.9, 6.9, .6), at(-3, 8, .5), at(3.2, 6.1, .45), at(-8.6, 1.5, .7)]);
      kit(g, i, 'Plant_1_Big', [at(-3.1, 6.6, .22), at(6.9, 4.6, .24), at(-7.1, -6, .24)]); kit(g, i, 'Rock_Medium_1', [at(-6.9, 5.9, .5), at(8.1, -1, .42)]); kit(g, i, 'Rock_Medium_3', [at(4.6, 5.6, .3), at(-8.5, -.6, .45)]); shafts(g, [[-3.6, 4, -3.8, 1.5, .2], [-.8, 4.6, -5, 2, .16], [2.9, 4.3, -4.4, 1.3, .2], [6, 4.6, -6, 2.2, .14]]);
      kit(g, i, 'Grass_Common_Short', scatter(i, 560, (x, z) => lane(x, z) || near(x, z, 0, -3.2, 1.2) || near(x, z, ...home, 2.4) || wet(x, z, .9)).map(p => at(p.x, p.z, rnd(.3, .46))));
      kit(g, i, 'Grass_Wispy_Tall', scatter(i, 36, (x, z) => av(x, z) || Math.hypot(x, z) < 5.5).map(p => at(p.x, p.z, rnd(.34, .5))));
      turf(g, i, 10000, (x, z) => lane(x, z) || near(x, z, 0, -3.2, 1.05) || near(x, z, ...home, 2.1) || wet(x, z, .68), ['#6f9a45', '#a9c465']);
      { const F = [[-1.6, 5.2], [1.7, 6.6], [2.2, 4.3], [-1.9, 7.6], [1.9, 2.6], [-1.6, .8], [2.6, 8], [-2.4, 3.2], [-1.5, 8.6]].map(p => ({ x: p[0], z: p[1] })).concat(scatter(i, 90, av)); kit(g, i, 'Flower_3_Group', F.filter((_, k) => k % 3 === 0).map(p => at(p.x, p.z, rnd(.36, .5)))); kit(g, i, 'Flower_4_Group', F.filter((_, k) => k % 3 === 1).map(p => at(p.x, p.z, rnd(.32, .44)))); kit(g, i, 'Clover_1', F.filter((_, k) => k % 3 === 2).map(p => at(p.x, p.z, rnd(.42, .6)))); }
      { const P = scatter(i, 16, (x, z) => !lane(x, z) || Math.abs(x) < .5); kit(g, i, 'Pebble_Round_1', P.filter((_, k) => k % 2).map(p => at(p.x, p.z, rnd(.3, .6)))); kit(g, i, 'Pebble_Round_3', P.filter((_, k) => !(k % 2)).map(p => at(p.x, p.z, rnd(.3, .6)))); } falls(g, i, 2.835, 1.3); falls(g, i, .95, .5);
      out.glowgrass = [[-3.2, 1.6], [3.5, 1.2], [-3.9, -3.4], [4.6, -6.6], [5.4, 3.9]].map(p => { const h = new T.Group(); h.position.set(p[0], 0, p[1]); g.add(h); [-.28, 0, .25].forEach((x, k) => { const st = mesh(new T.CylinderGeometry(.025, .04, .9 + k * .2, 5), mat('#4c8a55', i), h, x, .45, k * .08, null); st.rotation.z = -x * .5; const s = mesh(starGeo(.17, .05), mat('#ffe27a', i, { emissive: '#b27a10' }), h, x * 1.6, .95 + k * .2, k * .08); s.rotation.y = x; }); const gl = glow('#ffd76a', 2.2, .35); gl.position.y = 1; h.add(gl); h.userData.gl = gl; return h; });
      wall(i, 3.1, 2.6, .55); const a = furball(i); a.position.set(3.1, 0, 2.6); g.add(a); out.isles[0].pet = a;
      out.labels.push({ i, x: 3.1, z: 2.6, h: 2, n: '毛球精靈', f: 2, pet: a, id: 'fur' }, { i, x: -3.2, z: 1.6, h: 1.9, n: '星光草', f: 1, id: 'grass' });
    }
    { // 2 月光湖
      const g = out.isles[1].g, i = 1, lx = -2.9, lz = -1.2, lr = 4.5;
      ground(i, g, (c, S, u) => { c.fillStyle = '#93b46f'; c.fillRect(0, 0, S, S); strokes(c, S, ['#7a9d60', '#aac885', '#6c9160'], 8000); path(c, [[u(-1), u(11)], [u(1), u(7)], [u(3.8), u(3.4)], [u(3.7), u(-1)], [u(2.8), u(-5)], [u(-1.6), u(-11)]], 74); c.fillStyle = '#d9c6a0'; c.beginPath(); c.arc(u(lx), u(lz), (lr + .55) / (ISLES[1].R * 2.3) * S, 0, 7); c.fill(); });
      const wt = tex(canvas(512, 512, c => { const q = c.createRadialGradient(256, 256, 20, 256, 256, 256); q.addColorStop(0, '#5a92d8'); q.addColorStop(.7, '#4f9ccf'); q.addColorStop(1, '#8fd6dc'); c.fillStyle = q; c.fillRect(0, 0, 512, 512); for (let k = 0; k < 420; k++) { c.strokeStyle = ['rgba(255,255,255,.35)', 'rgba(40,80,160,.3)', 'rgba(255,240,180,.35)'][k % 3]; c.lineWidth = rnd(1.5, 3.5); const x = rnd(512), y = rnd(512), l = rnd(12, 46); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 5, x + l, y); c.stroke(); } for (let k = 0; k < 90; k++) { const y = 150 + k * 2.6, w = 58 * (1 - k / 110); c.strokeStyle = 'rgba(255,241,190,.6)'; c.lineWidth = 3; const x = 256 + rnd(-14, 14); c.beginPath(); c.moveTo(x - w * rnd(.3, 1), y); c.lineTo(x + w * rnd(.3, 1), y); c.stroke(); } }));
      const lake = new T.Mesh(new T.CircleGeometry(lr, 48), mat('#ffffff', i, { map: wt, emissive: '#10295a' })); lake.rotation.x = -Math.PI / 2; lake.position.set(lx, .2, lz); lake.receiveShadow = true; g.add(lake); wall(i, lx, lz, lr + .1); out.lake = lake;
      const rs = []; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283 + rnd(.15); rs.push([lx + Math.cos(a) * (lr + .12), lz + Math.sin(a) * (lr + .12), rnd(.5, 1.05)]); } rocks(g, i, rs.filter(q => !near(q[0], q[1], 1.6, -2.6, 1.5)));
      [[-6.8, -5.6, 1.1], [-4.6, -7.4, 1.3], [-8.2, -2.4, 1], [2.2, -8.2, 1.05], [6.8, -5, 1.25], [7.8, -2.2, 1], [5.2, -7, 1], [-7.6, 4.2, 1], [7.4, 6, .8]].forEach((p, k) => { kit(g, i, ['Pine_1', 'Pine_5', 'Pine_3'][k % 3], [at(p[0], p[1], p[2] * [.68, .56, .7][k % 3], undefined, -.1)], ['#b4dcd6', '#a6d2cc'][k % 2]); wall(i, p[0], p[1], .7 * p[2]); });
      const RP = [[.1, 1.5], [3, 2.4], [6.5, 2.45], [10.25, 2.4]]; stream(g, RP, 4.5, .17); falls(g, i, .24, 3.6); out.maps[1] = { path: [[-1, 9], [1, 7], [3.8, 4.8], [3.7, -1], [2.8, -5], [-1.6, -9]], water: RP, w: 4.5, lake: [lx, lz, lr] }; out.maps[2] = { path: [[1.4, 9], [.6, 6], [-.4, 2], [0, -2]] };
      const inRv = (x, z) => x > .3 && z > .05 && z < 4.8; rocks(g, i, [1.6, 3.1, 4.9, 6.6, 8.3].flatMap((x, k) => [[x + .3, 4.95, .5 + k % 2 * .2], [x - .2, -.12, .45 + (k + 1) % 2 * .25]]).filter(q => Math.abs(q[0] - 3.9) > .8));
      const lily = (x, z, s) => { const h = new T.Group(); h.position.set(x, .24, z); h.scale.setScalar(s); g.add(h); mesh(new T.CylinderGeometry(.55, .55, .05, 18, 1, false, .3, 5.8), mat('#5da070', i), h); const pet = new T.SphereGeometry(.2, 8, 6); pet.scale(.5, 1.25, .3); const L = []; for (let r = 0; r < 2; r++) for (let k = 0; k < 7; k++) { const a = k / 7 * 6.283 + r * .4; L.push({ x: Math.cos(a) * (.23 - r * .1), y: .2 + r * .06, z: Math.sin(a) * (.23 - r * .1), ry: Math.PI / 2 - a, rx: .75 - r * .4, s: 1 }); } inst(pet, mat('#fbf3ff', i, { emissive: '#3d3560' }), L, h, null); mesh(new T.SphereGeometry(.1, 8, 6), mat('#ffd76a', i, { emissive: '#8a5a00' }), h, 0, .28, 0, null); const q = glow('#dfe8ff', 1.8, .35); q.position.y = .3; h.add(q); return h; };
      out.lilies = [lily(-1.3, 1.7, 1.1), lily(-4.6, 1.3, .9), lily(-5.6, -2.4, 1)];
      const av = (x, z) => inRv(x, z) || near(x, z, 5.3, -1.15, .8) || near(x, z, lx, lz, lr + 1) || (x > 1.6 && x < 5.2 && z < 5) || near(x, z, 1, 7.5, 2.4) || near(x, z, -1, -8, 2);
      const dry = (x, z) => av(x, z) || near(x, z, -.35, .1, 1) || Math.abs(z - 2.4) < 2.9 && x > -.4;
      { const F = scatter(i, 40, dry); kit(g, i, 'Flower_4_Group', F.filter((_, k) => k % 3 === 0).map(p => at(p.x, p.z, rnd(.34, .46))), '#c9b8ff'); kit(g, i, 'Clover_1', F.filter((_, k) => k % 3 === 1).map(p => at(p.x, p.z, rnd(.42, .6))), '#b8dcff'); kit(g, i, 'Flower_3_Group', F.filter((_, k) => k % 3 === 2).map(p => at(p.x, p.z, rnd(.34, .46))), '#d8c8ff'); }
      kit(g, i, 'Grass_Common_Short', scatter(i, 260, dry).map(p => at(p.x, p.z, rnd(.3, .46))), '#a9d8c0'); kit(g, i, 'Bush_Common', [at(-8.6, 1.2, .8), at(8.2, .2 - 1.6, .7), at(-5.4, 7, .8), at(6.6, 6.9, .75)], '#a8d4c4'); kit(g, i, 'Mushroom_Common', [at(-6.2, -6.6, 1.2), at(6.1, -5.8, 1.1), at(-7.3, 3.1, 1), at(4.6, -7.9, 1)], '#d9d6ff'); kit(g, i, 'Plant_1_Big', [at(-7.9, 5.4, .22), at(7.2, -3.8, .22)]);
      turf(g, i, 4600, (x, z) => inRv(x, z) || near(x, z, 5.3, -1.15, .6) || near(x, z, lx, lz, lr + .8) || (x > 2.1 && x < 4.6 && z < 5) || near(x, z, 1.6, 6.4, 1.6) || near(x, z, -.4, 9, 1.4) || near(x, z, .8, -7.4, 1.3), ['#4f8258', '#8fb873']); ferns(g, i, [[-7.4, 1.6, 1], [6.4, -3.2, 1.1], [6.5, -1.7, 1], [-6, 5.6, 1], [5.9, 6.4, .9], [-3.4, -7.2, 1]]); falls(g, i, 1.95, 1.8); falls(g, i, .9, .6);
      const a = moonfish(i); a.position.set(-.35, 0, .1); g.add(a); out.isles[1].pet = a;
      out.labels.push({ i, x: 5.3, z: -1.15, h: 1.9, n: '龍蛋', f: 7, id: 'egg' }, { i, x: -.35, z: .1, h: 2.4, n: '月亮魚', f: 4, pet: a, r: 3.3, id: 'fish' }, { i, x: -1.3, z: 1.7, h: 1.2, n: '月光睡蓮', f: 3, r: 2.7, id: 'lily' });
    }
    { // 3 彩虹雲島
      const g = out.isles[2].g, i = 2;
      ground(i, g, (c, S, u) => { c.fillStyle = '#b4cd77'; c.fillRect(0, 0, S, S); strokes(c, S, ['#98b75e', '#cde08f', '#a3c367'], 8500); path(c, [[u(1.4), u(11)], [u(.6), u(6)], [u(-.4), u(2)], [u(0), u(-2)]], 74); for (let k = 0; k < 260; k++) { c.fillStyle = ['#ff9fb8', '#ffd05a', '#8fd0f2', '#c79bf0'][k % 4]; c.globalAlpha = .5; c.beginPath(); c.arc(rnd(S), rnd(S), rnd(2, 6), 0, 7); c.fill(); } c.globalAlpha = 1; });
      ['#f07a76', '#f8a95c', '#fbdc6c', '#8fd08a', '#77b9ec', '#b492e2'].forEach((c, k) => { const t = mesh(new T.TorusGeometry(5.9 - k * .36, .19, 10, 56, Math.PI), mat(c, i, { emissive: new T.Color(c).multiplyScalar(.18) }), g, 0, .2, -5, k === 0 || k === 5 ? OL : null); });
      const cl = []; [-1, 1].forEach(s => [[5, .5, 1.5], [6.3, .4, 1.15], [3.9, .35, 1.05], [5.4, 1.35, 1.05], [4.6, .3, 1], [6.9, .1, .7]].forEach((p, k) => cl.push({ x: p[0] * s, y: p[1], z: -5 + (k === 4 ? 1.1 : (k % 2) * .4), s: p[2], ry: k })));
      inst(blob(1, .05, .85, 16), mat('#fff0f0', i, { emissive: '#4a3050' }), cl, g); [-1, 1].forEach(s => { wall(i, 5.2 * s, -4.8, 2.1); });
      [[-7, 1.4, .85], [6.9, 2.4, .9]].forEach((t, k) => { kit(g, i, ['CommonTree_1', 'CommonTree_2'][k], [at(t[0], t[1], t[2] * .72, undefined, -.12)], ['#ffb3d2', '#cdb2ff'][k], true); wall(i, t[0], t[1], .6); });
      [['CommonTree_5', -6.6, 5, .5, '#cdb2ff'], ['CommonTree_5', 7, 5.6, .5, '#ffc0b0']].forEach(t => { kit(g, i, t[0], [at(t[1], t[2], t[3], undefined, -.1)], t[4], true); wall(i, t[1], t[2], .5); });
      const av = (x, z) => Math.abs(x) < 1.6 || (z < -3 && Math.abs(x) > 2.8) || near(x, z, 0, -2.4, 2.2);
      { const F = scatter(i, 66, (x, z) => av(x, z) || near(x, z, 3.3, 1.4, 1.2) || near(x, z, -3, 1.6, 1.1)); [['Flower_3_Group', '#ffffff', .4], ['Flower_4_Group', '#ffffff', .38], ['Flower_3_Group', '#d9c4ff', .4], ['Clover_1', '#ffffff', .5]].forEach(([n, c, z], q) => kit(g, i, n, F.filter((_, k) => k % 4 === q).map(p => at(p.x, p.z, z * rnd(.85, 1.15))), c)); }
      kit(g, i, 'Grass_Common_Short', scatter(i, 260, av).map(p => at(p.x, p.z, rnd(.3, .44)))); kit(g, i, 'Bush_Common_Flowers', [at(-8, 3.2, .8), at(8.2, 4, .75), at(-4.6, 7.4, .7)]); kit(g, i, 'Bush_Common', [at(4.8, 7.2, .7), at(8.4, .6, .7)], '#ffb8d4', true); kit(g, i, 'Mushroom_Common', [at(-6.1, 1.9, 1.1), at(6, 3.2, 1.1), at(-5.7, 5.9, 1)], '#ffd9e6');
      turf(g, i, 4600, (x, z) => Math.abs(x - z * .06) < 1.05 || near(x, z, 0, -2.4, 1.1), ['#7fa84c', '#bcd47c']); ferns(g, i, [[-7.6, -.6, 1], [7.4, .2, 1], [6.4, 4.8, .9], [-5.8, 5.4, 1]]);
      falls(g, i, 1.0, 1.2); falls(g, i, 2.2, .7);
      const mh = new T.Group(); mh.position.set(3.3, 0, 1.4); g.add(mh); out.moss = ['#f07a76', '#f8a95c', '#fbdc6c', '#8fd08a', '#77b9ec', '#b492e2'].map((c, k) => { const m = mesh(blob(.34, .09, .75, 14), mat(c, i, { emissive: new T.Color(c).multiplyScalar(.16) }), mh, Math.cos(k * 1.05) * .52, .16, Math.sin(k * 1.05) * .46); return m; }); mesh(blob(.42, .08, .9, 14), mat('#a6d07e', i), mh, 0, .26, 0); wall(i, 3.3, 1.4, .75);
      wall(i, -3, 1.6, .5); const a = bird(i); a.position.set(-3, 0, 1.6); g.add(a); out.isles[2].pet = a;
      out.labels.push({ i, x: -3, z: 1.6, h: 1.9, n: '彩色小鳥', f: 6, pet: a, id: 'bird' }, { i, x: 3.3, z: 1.4, h: 1.5, n: '彩虹苔', f: 5, id: 'moss' });
    }
    // 每座島的星星
    const sg = starGeo(.95, .28);
    ISLES.forEach((isl, i) => {
      const h = new T.Group(); h.position.set(isl.star[0], 0, isl.star[1]); out.isles[i].g.add(h);
      const base = mat('#e2d2b4', i); mesh(new T.CylinderGeometry(.75, .95, .34, 18), base, h, 0, .17, 0); mesh(new T.CylinderGeometry(.1, .15, 1.25, 8), base, h, 0, .9, 0);
      const m = new T.MeshStandardMaterial({ color: '#b9b4cf', map: grain, roughness: .45, emissive: '#000' }), s = mesh(sg, m, h, 0, 2.45, 0, OLbig), gl = glow('#ffd566', 5.5, .12); gl.position.y = 2.45; h.add(gl);
      const beam = new T.Mesh(new T.CylinderGeometry(.25, .7, 15, 24, 1, true), new T.MeshBasicMaterial({ color: '#ffe59a', transparent: true, opacity: .1, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, alphaMap: tex(canvas(8, 128, c => { const q = c.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#000'); q.addColorStop(1, '#fff'); c.fillStyle = q; c.fillRect(0, 0, 8, 128); })) })); beam.position.y = 8.2; h.add(beam);
      Object.assign(out.isles[i], { star: s, starMat: m, starGlow: gl, beam }); wall(i, isl.star[0], isl.star[1], 1.05);
    });
    // 星星橋
    for (let i = 0; i < ISLES.length - 1; i++) {
      const A = ISLES[i], B = ISLES[i + 1], an = Math.atan2(B.z - A.z, B.x - A.x), bn = an + Math.PI;
      const a = V(A.x + Math.cos(an) * (edge(i, an) - .9), 0, A.z + Math.sin(an) * (edge(i, an) - .9)), b = V(B.x + Math.cos(bn) * (edge(i + 1, bn) - .9), 0, B.z + Math.sin(bn) * (edge(i + 1, bn) - .9)), n = 11, g = new T.Group(), tiles = []; scene.add(g);
      const geo = starGeo(.74, .16); geo.rotateX(-Math.PI / 2);
      for (let k = 0; k < n; k++) { const t = (k + .5) / n, m = new T.MeshStandardMaterial({ color: '#ffd873', map: grain, roughness: .5, emissive: '#8a5210' }), o = mesh(geo, m, g, a.x + (b.x - a.x) * t, Math.sin(t * Math.PI) * 1.1 - .16, a.z + (b.z - a.z) * t, OL); o.rotation.y = k * .6; const q = glow('#ffd76a', 2, .16); q.position.y = .05; o.add(q); o.scale.setScalar(.001); tiles.push(o); }
      out.bridges.push({ a, b, tiles, t: 0, open: false });
    }
    // 螢火蟲與飄浮花粉
    const FN = 170, fp = new Float32Array(FN * 3), fs = new Float32Array(FN); for (let k = 0; k < FN; k++) { const s = ISLES[k % 3], a = rnd(6.283), d = Math.sqrt(rnd()) * 9; fp.set([s.x + Math.cos(a) * d, rnd(.3, 4), s.z + Math.sin(a) * d], k * 3); fs[k] = rnd(6.283); }
    const fg = new T.BufferGeometry(); fg.setAttribute('position', new T.BufferAttribute(fp, 3)); fg.setAttribute('ph', new T.BufferAttribute(fs, 1)); const ff = new T.Points(fg, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { wt: wind }, vertexShader: 'attribute float ph;uniform float wt;varying float a;void main(){vec3 p=position+vec3(sin(wt*.4+ph)*.8,sin(wt*.7+ph*2.)*.4,cos(wt*.35+ph)*.8);a=.35+.65*pow(.5+.5*sin(wt*1.6+ph*3.),2.);vec4 v=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;gl_PointSize=min(26.,130./-v.z);}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);float g=smoothstep(.5,0.,d);gl_FragColor=vec4(vec3(1.,.72,.28)*(g*g*1.6+smoothstep(.14,.04,d)*1.5),a*g);}' })); ff.frustumCulled = false; scene.add(ff);
    // 遠方島嶼：原圖
    new T.TextureLoader().load('img/isles.webp', t => {
      t.encoding = T.sRGBEncoding;
      [[-15, -1, -44], [16, 1, -52], [-19, 5, -76], [6, 8, -100], [21, 7, -84], [-9, 1, -92], [-34, 11, -112], [19, 17, -124], [-13, 18, -126]].forEach((p, k) => {
        const g = new T.PlaneGeometry(1, 1), u = g.attributes.uv; for (let j = 0; j < 4; j++) u.setXY(j, (k % 3 + u.getX(j)) / 3, 1 - (Math.floor(k / 3) + 1 - u.getY(j)) / 3);
        const m = new T.Mesh(g, new T.MeshBasicMaterial({ map: t, transparent: true, fog: false, depthWrite: false })); const s = 13 - p[2] * .02; m.scale.set(s * 1.33, s, 1); m.position.set(...p); m.userData.y = p[1]; scene.add(m); (out.far = out.far || []).push(m);
      });
    });
    return out;
  }
  return { mat, mesh, blob, eyes, ISLES, edge, bump, build, boy, elf, glow, V, starGeo, canvas, tex, kit, at, inst, ground, path, scatter, strokes, turf, trunk, lanterns, shafts, fur, sway, hook, bark, stream, falls, rocks, ferns, stone, card, furball, moonfish, bird };
})();
