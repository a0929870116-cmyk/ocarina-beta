// 玩法：走路、鏡頭、聽音題、進度
{
  const $ = id => document.getElementById(id), T = window.THREE, W = window.World;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let renderer;
  try { if (!W) throw 0; renderer = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('start').hidden = true; $('fail').hidden = false; }
  if (renderer) {
    renderer.outputEncoding = T.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, .1, 600); scene.fog = new T.Fog('#a99bd2', 22, 105);
    scene.add(new T.HemisphereLight('#b9c4ff', '#6d5f70', .3));
    const sun = new T.DirectionalLight('#ffcf90', 1.75); sun.castShadow = true; { const q = matchMedia('(pointer:coarse)').matches ? 1024 : 2048; sun.shadow.mapSize.set(q, q); }; Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, far: 50 }); sun.shadow.bias = -.002; sun.shadow.normalBias = .04; sun.shadow.radius = 3; scene.add(sun, sun.target);
    const back = new T.DirectionalLight('#8ea2ff', .7); back.position.set(-6, 5, -10); scene.add(back); // 冷色逆光，勾出輪廓
    const world = W.build(scene), boy = W.boy(), elf = W.elf(); boy.scale.setScalar(.92); scene.add(boy, elf);
    { const pm = new T.PMREMGenerator(renderer), e = new T.Scene(); const d = new T.Mesh(new T.SphereGeometry(50, 24, 16), new T.MeshBasicMaterial({ side: T.BackSide, map: W.tex(W.canvas(64, 64, g => { const q = g.createLinearGradient(0, 0, 0, 64); [[0, '#7b8ae0'], [.45, '#e7b8d4'], [.55, '#ffd9a8'], [.62, '#6f7a4a'], [1, '#3e4a30']].forEach(x => q.addColorStop(...x)); g.fillStyle = q; g.fillRect(0, 0, 64, 64); })) })); e.add(d); scene.environment = pm.fromScene(e, .02).texture; pm.dispose(); }

    /* ----- 後製：光暈、電影色調、暗角 ----- */
    const hdr = renderer.capabilities.isWebGL2 && (renderer.extensions.has('EXT_color_buffer_float') || renderer.extensions.has('EXT_color_buffer_half_float')), RT = (n, o) => new T.WebGLRenderTarget(4, 4, { type: hdr ? T.HalfFloatType : T.UnsignedByteType, depthBuffer: !n, ...o });
    const rtA = RT(0, { samples: 4 }), rtB = RT(1), rtC = RT(1), qs = new T.Scene(), qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), quad = new T.Mesh(new T.PlaneGeometry(2, 2)); quad.frustumCulled = false; qs.add(quad);
    const pass = (u, f) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, uniforms: u, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;' + f });
    const pBright = pass({ t: { value: null }, d: { value: new T.Vector2() } }, 'uniform vec2 d;void main(){vec3 c=vec3(0.);for(int i=0;i<4;i++){vec2 o=vec2(i<2?-1.:1.,(i==0||i==2)?-1.:1.);c+=min(texture2D(t,u+o*d).rgb,vec3(6.));}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.72,1.5,l),1.);}');
    const pBlur = pass({ t: { value: null }, d: { value: new T.Vector2() } }, 'uniform vec2 d;void main(){vec3 c=texture2D(t,u).rgb*.2;c+=(texture2D(t,u+d*1.4).rgb+texture2D(t,u-d*1.4).rgb)*.18;c+=(texture2D(t,u+d*3.3).rgb+texture2D(t,u-d*3.3).rgb)*.13;c+=(texture2D(t,u+d*5.4).rgb+texture2D(t,u-d*5.4).rgb)*.09;gl_FragColor=vec4(c,1.);}');
    const pOut = pass({ t: { value: null }, b: { value: null }, k: { value: .85 } }, `uniform sampler2D b;uniform float k;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec3 c=texture2D(t,u).rgb+texture2D(b,u).rgb*k;c=aces(c*.74);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.12);c=mix(c*vec3(.93,.96,1.1),c*vec3(1.05,1.,.93),smoothstep(.05,.6,l));vec2 q=u-.5;c*=1.-dot(q,q)*.62;gl_FragColor=vec4(pow(c,vec3(1./2.2)),1.);}`);
    const blit = (m, src, to, dx, dy) => { m.uniforms.t.value = src.texture; if (m.uniforms.d) m.uniforms.d.value.set(dx, dy); quad.material = m; renderer.setRenderTarget(to); renderer.render(qs, qc); };
    function draw() { ISLE3D.shade(renderer); renderer.setRenderTarget(rtA); renderer.render(scene, cam); const w = rtB.width, h = rtB.height; blit(pBright, rtA, rtB, .25 / w, .25 / h); for (let k = 1; k < 3; k++) { blit(pBlur, rtB, rtC, k / w, 0); blit(pBlur, rtC, rtB, 0, k / h); } pOut.uniforms.b.value = rtB.texture; blit(pOut, rtA, null); }

    /* ----- 聲音：接近陶笛的圓潤音色，加上殘響 ----- */
    let ac, bus, music; const FREQ = { 1: 523.25, 2: 587.33, 3: 659.25, 4: 698.46, 5: 783.99, 6: 880, 7: 987.77, 8: 1046.5, 9: 1174.66, 10: 1318.51, 11: 1396.91, a: 1174.66, b: 1318.51 };
    // iPhone 側邊開靜音時也要有聲音：改成「播放」類別；舊 iPhone 循環播一段無聲音檔
    let quiet, before = null; addEventListener('pagehide', () => { if (quiet) quiet.pause(); (before || []).forEach(([a, t]) => { try { a.type = t; } catch (e) { } }); before = null; });
    function loud() {
      const first = !before; before = before || []; let ok = false; for (const w of new Set([window, window.parent])) try { const a = w.navigator.audioSession; if (a) { if (first) before.push([a, a.type]); a.type = ISLE3D.session(); ok = true; } } catch (e) { }
      if (ok || !/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) || !navigator.maxTouchPoints) return;
      if (!quiet) { // 舊 iPhone 沒有這個設定：循環播一段無聲音檔，效果相同
        const n = 4000, b = new DataView(new ArrayBuffer(44 + n)), t = (o, x) => [...x].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); t(0, 'RIFF'); b.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); t(36, 'data'); b.setUint32(40, n, true); for (let i = 0; i < n; i++) b.setUint8(44 + i, 128);
        quiet = new Audio(URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }))); quiet.loop = true; quiet.setAttribute('playsinline', '');
      }
      if (quiet.paused) { const p = quiet.play(); if (p) p.catch(() => { }); }
    }
    function wake() {
      loud();
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)(); bus = ac.createGain(); const wet = ac.createGain(), cv = ac.createConvolver(), n = ac.sampleRate * 1.6 | 0, ir = ac.createBuffer(2, n, ac.sampleRate);
        for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { y += ((Math.random() * 2 - 1) - y) * .35; d[i] = y * Math.exp(-i / ac.sampleRate * 3.6); } }
        cv.buffer = ir; wet.gain.value = .32; bus.connect(ac.destination); bus.connect(cv); cv.connect(wet); wet.connect(ac.destination); music = ac.createGain(); music.gain.value = S.mute ? 0 : 1; music.connect(bus);
      }
      if (ac.state !== 'running') { const p = ac.resume(); if (p) p.catch(() => { }); }
    }
    function tone(n, at = 0, len = .55, vol = .2, out = bus) { ISLE3D.heard(at + len);
      if (!ac) return; const t = ac.currentTime + at + .02, g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .04); g.gain.setValueAtTime(vol, t + Math.max(.05, len - .09)); g.gain.linearRampToValueAtTime(0, t + len); g.connect(out);
      const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 5; vg.gain.value = 3; vib.connect(vg); vib.start(t); vib.stop(t + len);
      [[1, 1], [2, .08], [3, .05]].forEach(([k, a]) => { const o = ac.createOscillator(), q = ac.createGain(); o.frequency.value = (FREQ[n] || n) * k; vg.connect(o.frequency); q.gain.value = a; o.connect(q).connect(g); o.start(t); o.stop(t + len); });
    }
    function bell(f, at = 0, vol = .06, out = bus) { if (out !== music) ISLE3D.heard(at + 1); if (!ac) return; const t = ac.currentTime + at + .02; [[1, 1, 1.6], [2, .3, .8], [3.01, .14, .4]].forEach(([k, a, d]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = (FREQ[f] || f) * k; g.gain.setValueAtTime(vol * a, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d); }); }
    function drum(at = 0, hi = false, vol = .3, out = bus) { ISLE3D.heard(at + .2); if (!ac) return; const t = ac.currentTime + at + .02, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(hi ? 520 : 240, t); o.frequency.exponentialRampToValueAtTime(hi ? 300 : 110, t + .09); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .16); o.connect(g).connect(out); o.start(t); o.stop(t + .17); }

    /* ----- 狀態 ----- */
    const S = { done: 0, playing: false, quiz: null, talk: null, armed: true, ended: false, lv: 0, friends: {}, mute: false, spot: null };
    try { S.lv = Math.min(2, ISLE3D.store.getItem('ocarina3d-lv') | 0); S.seen = +ISLE3D.store.getItem('ocarina3d-tip') || 0; S.seenR = +ISLE3D.store.getItem('ocarina3d-river') || 0; S.seenO = +ISLE3D.store.getItem('ocarina3d-old') || 0; S.heard = +ISLE3D.store.getItem('ocarina3d-heard') || 0; S.friends = JSON.parse(ISLE3D.store.getItem('ocarina3d-friends') || '{}') || {}; } catch (e) { }
    const pos = new T.Vector3(0, 0, 10.4), vel = new T.Vector3(), ePos = new T.Vector3(1.2, 0, 11.2); let face = Math.PI, eFace = Math.PI, jy = 0, jv = 0, clock = 0, walk = 0, here = -1;
    const lit = Array(12).fill(0), look = new T.Vector3(0, 1.4, 2), input = { x: 0, y: 0 }, keys = {};
    const save = () => { try { ISLE3D.store.setItem('ocarina3d', S.done); ISLE3D.store.setItem('ocarina3d-friends', JSON.stringify(S.friends)); ISLE3D.store.setItem('ocarina3d-lv', S.lv); ISLE3D.store.setItem('ocarina3d-heard', S.heard | 0); } catch (e) { } };
    const load = d => { let n = d && d.done; if (n === undefined) try { n = +ISLE3D.store.getItem('ocarina3d'); } catch (e) { } S.done = Math.min(3, Math.max(0, n | 0)); S.done = Math.max(S.done, Math.min(3, ISLE3D.isle - 1)); for (let i = 0; i < S.done; i++) { lit[i] = 1; if (world.bridges[i]) world.bridges[i].open = i + 1 < ISLE3D.max; } if (S.done) spawn(ISLE3D.isle - 1); S.crossed = S.done >= 2; };
    function spawn(i) { const s = W.ISLES[i]; pos.set(s.x + (i === 1 ? .6 : i ? .8 : 0), 0, s.z + (i ? 6.4 : 10.4)); ePos.copy(pos).add(W.V(1.2, 0, .8)); here = -1; }

    /* ----- 能走的範圍：島、已開的橋 ----- */
    const onIsle = (x, z, m = .75) => W.ISLES.findIndex((s, i) => i <= ISLE3D.reach(S.done) && Math.hypot(x - s.x, z - s.z) < W.edge(i, Math.atan2(z - s.z, x - s.x)) - m);
    function onBridge(x, z) { for (const b of world.bridges) { if (!b.open) continue; const dx = b.b.x - b.a.x, dz = b.b.z - b.a.z, L = dx * dx + dz * dz, t = Math.max(0, Math.min(1, ((x - b.a.x) * dx + (z - b.a.z) * dz) / L)), cx = b.a.x + dx * t, cz = b.a.z + dz * t, d = Math.hypot(x - cx, z - cz); if (d < 1.7 && t > 0 && t < 1) return { cx, cz, d, t }; } }
    function fix(p) {
      for (let n = 0; n < 8; n++) { const x = p.x, z = p.z; push(p); if (Math.abs(p.x - x) + Math.abs(p.z - z) < .002) break; }
      const k = p.ok, bad = world.obstacles.some(o => Math.hypot(p.x - o.x, p.z - o.z) < o.r + .36); if (bad && k && Math.hypot(p.x - k[0], p.z - k[1]) < 1.5) { p.x = k[0]; p.z = k[1]; } else if (!bad) p.ok = [p.x, p.z];
    }
    function push(p) {
      for (const o of world.obstacles) { const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), r = o.r + .38; if (d < r && d > .001) { p.x = o.x + dx / d * r; p.z = o.z + dz / d * r; } }
      if (onIsle(p.x, p.z) >= 0) return; const b = onBridge(p.x, p.z);
      if (b) { if (b.d > .75) { p.x = b.cx + (p.x - b.cx) * .75 / b.d; p.z = b.cz + (p.z - b.cz) * .75 / b.d; } return; }
      let k = 0, best = 1e9; W.ISLES.forEach((s, i) => { const d = Math.hypot(p.x - s.x, p.z - s.z); if (i <= Math.max(S.done, ISLE3D.reach(S.done)) && d < best) { best = d; k = i; } });
      const s = W.ISLES[k], a = Math.atan2(p.z - s.z, p.x - s.x), r = W.edge(k, a) - .76; p.x = s.x + Math.cos(a) * r; p.z = s.z + Math.sin(a) * r;
    }
    function height(x, z) { const i = onIsle(x, z, 0); const b = onBridge(x, z), hb = b ? Math.sin(b.t * Math.PI) * 1.1 : 0; if (i < 0) return hb; const s = W.ISLES[i]; return Math.max(hb, W.bump(x - s.x, z - s.z), i === 9 && ISLE3D.deck ? ISLE3D.deck(x, z) : -9); }

    /* ----- 題目 ----- */
    const pick = a => a[Math.floor(Math.random() * a.length)], mixUp = a => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(v => v[1]);
    const up = '<svg viewBox="0 0 24 24"><path d="M4 19L19 5M10 5h9v9"/></svg>', dn = '<svg viewBox="0 0 24 24"><path d="M4 5l15 14M19 10v9h-9"/></svg>';
    // 旋律線：音越高，點越高
    const lineSvg = m => { const lo = Math.min(...m), hi = Math.max(...m), P = m.map((v, k) => [8 + k * 74 / (m.length - 1), hi === lo ? 20 : 34 - (v - lo) / (hi - lo) * 28]); return `<svg class="line" viewBox="0 0 90 40"><path d="M${P.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L')}"/>${P.map(p => `<circle cx="${p[0]}" cy="${p[1]}" r="3.6" fill="currentColor"/>`).join('')}</svg>`; };
    const shape = m => m.slice(1).map((v, k) => Math.sign(v - m[k])).join();
    const PENTA = [1, 2, 3, 5, 6];
    function phrase(n, set = PENTA) { const s = [pick(set)]; while (s.length < n) { const v = pick(set); if (v !== s[s.length - 1]) s.push(v); } return s; }
    const TYPES = {
      updown(L) { const gap = [4, 2, 1][L], a = 1 + Math.floor(Math.random() * (8 - gap)), u = Math.random() > .5; return { text: '第二個音，往哪走？', seq: u ? [a, a + gap] : [a + gap, a], opts: mixUp([[1, up + '變高'], [0, dn + '變低']]).sort((x, y) => y[0] - x[0]), ans: [u ? 1 : 0], move: ['1', '-1'] }; },
      contour(L) { const n = [3, 4, 5][L], a = phrase(n), o = [a], c = L ? 3 : 2; let g = 0; while (o.length < c && g++ < 200) { const b = phrase(n); if (o.every(x => shape(x) !== shape(b))) o.push(b); } const M = mixUp(o); return { text: '哪條線，像這段歌？', seq: a, opts: M.map(m => [m === a ? 1 : -Math.random(), lineSvg(m)]), ans: [1], move: M.map(shape) }; },
      note(L) { const set = [[1, 3, 5], [1, 2, 3, 5], [1, 2, 3, 5, 6]][L], a = pick(set.slice(1)); return { text: '先聽 1，再聽是誰？', seq: [1, a], opts: set.slice(1).map(v => [v, ISLE3D.key(v)]), ans: [a], say: true }; },
      blank(L) { const n = [3, 4, 5][L], a = phrase(n, L ? PENTA : [1, 3, 5]), k = 1 + Math.floor(Math.random() * (n - 1)), o = new Set([a[k]]); while (o.size < 3) o.add(pick(L ? PENTA : [1, 3, 5])); return { text: '空格裡是哪個音？', seq: a, show: a.map((v, j) => j === k ? '' : v), hole: k, opts: [...o].sort().map(v => [v, ISLE3D.key(v)]), ans: [a[k]], say: true }; },
      echo(L) { const a = phrase([3, 4, 5][L], L ? [1, 2, 3, 5] : [1, 3, 5]); return { text: '照順序按出來', seq: a, opts: (L ? [1, 2, 3, 5] : [1, 3, 5]).map(v => [v, ISLE3D.key(v)]), ans: a, multi: true, say: true }; },
      score(L) { const n = [3, 4, 5][L], a = phrase(n), o = [a]; let g = 0; while (o.length < (L ? 3 : 2) && g++ < 200) { const b = a.slice(), k = Math.floor(Math.random() * n), v = pick(PENTA); b[k] = v; if (L < 2) { const j = (k + 1) % n; b[j] = pick(PENTA); } if (o.every(x => x.join() !== b.join())) o.push(b); } return { text: '哪一行簡譜是對的？', seq: a, opts: mixUp(o).map(m => [m === a ? 1 : -Math.random(), m.map(ISLE3D.nm).join(' ')]), ans: [1], tall: true }; },
      ending() { const A = pick([[3, 5, 3, 2], [5, 3, 5, 6], [1, 3, 2, 3]]), good = A.concat(1), bad = A.concat(pick([2, 6])), first = Math.random() > .5; return { text: '哪一句，像唱完了？', two: first ? [good, bad] : [bad, good], seq: [], opts: [[0, '第1句'], [1, '第2句']], ans: [first ? 0 : 1] }; },
      rhythm(L) { return { text: '聽完，換你拍', beat: pick([[[0, 1, 2], [0, 2, 3], [0, 1, 3]], [[0, 1, 1.5, 2], [0, .5, 1, 2], [0, 1, 2, 2.5]], [[0, .5, 1, 1.5, 2], [0, 1, 1.5, 2.5, 3], [0, .5, 1.5, 2, 3]]][L]), opts: [], ans: [], rhythm: true }; },
      song(L, i) { return { text: '跟著光點，一起合奏', song: SONGS[i].filter(n => n[2] <= L), opts: (L ? [1, 2, 3, 5] : [1, 3, 5]).map(v => [v, ISLE3D.key(v)]), ans: [] }; }
    };
    // 合奏曲（原創）：[第幾拍, 音, 難度]
    const SONGS = [
      [[0, 1, 0], [1, 3, 0], [2, 5, 0], [3, 5, 1], [4, 3, 0], [5, 3, 1], [6, 1, 0], [7, 2, 2], [8, 1, 0], [9, 2, 1], [9.5, 3, 2], [10, 5, 0], [11, 3, 1], [12, 3, 0], [13, 2, 1], [13.5, 2, 2], [14, 1, 0]],
      [[0, 5, 0], [1, 3, 0], [2, 5, 0], [2.5, 3, 2], [3, 2, 1], [4, 1, 0], [5, 2, 1], [6, 3, 0], [7, 3, 1], [7.5, 5, 2], [8, 5, 0], [9, 3, 0], [9.5, 2, 2], [10, 1, 0], [11, 2, 1], [12, 3, 0], [13, 5, 1], [13.5, 3, 2], [14, 1, 0]],
      [[0, 1, 0], [.5, 2, 2], [1, 3, 0], [2, 3, 1], [2.5, 5, 2], [3, 5, 0], [4, 5, 0], [5, 3, 0], [5.5, 2, 2], [6, 3, 0], [7, 1, 1], [8, 1, 0], [8.5, 1, 2], [9, 2, 1], [10, 3, 0], [11, 5, 0], [12, 5, 1], [12.5, 3, 2], [13, 3, 0], [13.5, 2, 2], [14, 1, 0]]
    ];
    const BARS = [[130.81, 261.63, 329.63, 392], [110, 261.63, 329.63, 440], [87.31, 220, 261.63, 349.23], [130.81, 261.63, 329.63, 392]];
    const STAR = [['updown', 'contour'], ['blank', 'song'], // 第 1 島的合奏改成石陣的古老歌謠
      // 第 2 島的認音改成踩音石過河
       ['echo', 'score', 'song']], PET = { fur: ['rhythm'], fish: ['contour'], bird: ['ending'] };
    // 過關難度：連續答對幾題才過（簡單／中間／困難）、每題可重聽幾次、合奏要接住幾成
    const NEED = [2, 3, 3], REPLAY = [Infinity, Infinity, 1], PASS = .8;
    const songGoal = q => Math.ceil(q.song.length * PASS);

    let timers = [], sbus = null; const later = (f, ms) => timers.push(setTimeout(f, ms));
    let pulse = 0, petHop = 0, song = null;
    const hush = () => { ISLE3D.heard(-1); timers.forEach(clearTimeout); timers = []; if (sbus) { const b = sbus; try { b.gain.linearRampToValueAtTime(0, ac.currentTime + .08); } catch (e) { } setTimeout(() => b.disconnect(), 200); sbus = null; } song = null; };
    const newBus = () => { if (!ac) return; sbus = ac.createGain(); sbus.gain.setValueAtTime(1, ac.currentTime); sbus.connect(bus); };
    const beatLen = () => 60 / [76, 90, 104][S.lv];
    const kick = () => { pulse = 1; petHop = 1; };
    function playSeq() {
      const z = S.quiz; if (!z || z.lock) return; const q = z.q; hush(); newBus(); const out = sbus || bus; if (!q.song) z.busy = performance.now() + lasts(q);
      if (q.rhythm) { z.taps = []; dots(); const B = .62; q.beat.forEach((b, k) => { drum(b * B, k === 0, .32, out); later(() => { kick(); dots(k + 1); }, b * B * 1000); }); later(() => { dots(0); $('q').textContent = '換你拍'; }, (q.beat[q.beat.length - 1] + 1) * B * 1000); return; }
      if (q.song) { const B = beatLen(); q.song.forEach(n => { tone(n[1], n[0] * B, B * .8, .16, out); later(kick, n[0] * B * 1000); }); return; }
      if (q.two) { q.two.forEach((m, j) => m.forEach((n, k) => { const t = j * 2.7 + k * .42; tone(n, t, k === 4 ? .8 : .4, .2, out); later(() => { kick(); mark(j); }, t * 1000); })); later(() => mark(-1), 5300); return; }
      const st = q.seq.length > 2 ? .5 : .75; q.seq.forEach((n, k) => { tone(n, k * st, st * .94, .2, out); later(kick, k * st * 1000); });
    }
    const mark = j => [...$('opts').children].forEach((b, k) => b.classList.toggle('hit', k === j));
    function openQuiz(o) { hush(); S.quiz = { n: 0, run: 0, ...o }; input.x = input.y = 0; ['jump', 'tip', 'stick', 'act', 'talk', 'note'].forEach(k => $(k).hidden = true); $('quiz').hidden = false; $('opts').innerHTML = $('q').textContent = ''; $('slots').hidden = $('lane').hidden = true; runs(); if (S.seen || o.replay) ask(); else help(); }
    const openStar = (i, only) => i === 2 && S.wind && S.done === 2 ? blowAway() : !i && only && (DR.got[0] || 0) & 2 ? openRing(true) : openQuiz({ star: i, at: starPos(i), list: only && (DR.got[i] || 0) & 2 ? ['song'] : STAR[i], replay: only });
    function closeQuiz() { S.quiz = null; hush(); tag = null; $('quiz').hidden = $('help').hidden = true; $('jump').hidden = false; }
    function ask() {
      const z = S.quiz; if (!z) return; const type = z.list[z.n]; let g = 0, q; do q = TYPES[type](S.lv, z.star); while (key(q) === z.prev && g++ < 9 && !q.song && type !== 'note'); z.prev = key(q); // 認音選項少，排除重複會讓人猜到
      z.q = q; z.got = []; z.taps = []; z.lock = false; z.left = q.song ? Infinity : REPLAY[S.lv]; z.busy = 0; runs(); playBtn(); $('step').textContent = z.star === undefined ? z.who : z.replay && z.list.length < 2 ? '星星合奏' : `第 ${z.star + 1} 島　${z.n + 1}／${z.list.length}`; $('q').textContent = q.song ? `跟著光點合奏，接住 ${songGoal(q)} 顆` : q.text; slots(); $('lane').hidden = !q.song;
      $('opts').className = q.song ? 'pads' : ''; $('opts').style.flexDirection = q.tall ? 'column' : '';
      $('opts').innerHTML = q.rhythm ? '<button class="btn main" id="tap">拍</button>' : q.song ? '<button class="btn main" id="begin">開始</button>' : q.opts.map(o => `<button class="btn" data-v="${o[0]}"${q.tall ? ' style="flex:none"' : ''}>${o[1]}</button>`).join('');
      if (q.song) drawLane(-9); else later(playSeq, 380);
    }
    const key = q => JSON.stringify(q.two || q.beat || q.seq);
    // 連對的星星：答對亮一顆，答錯退一顆
    function runs() { const z = S.quiz, song = z.list[z.n] === 'song', n = NEED[S.lv]; $('run').hidden = song; $('run').innerHTML = Array.from({ length: n }, (_, k) => starSvg(k < z.run)).join(''); $('run').setAttribute('aria-label', `連對 ${z.run} 題，要 ${n} 題`); }
    function playBtn() { const z = S.quiz, lim = z.left !== Infinity; $('play').disabled = lim && z.left < 1; $('play').lastElementChild.textContent = !lim ? '聽音' : z.left > 0 ? `再聽 ${z.left} 次` : '想想看'; }
    const lasts = q => q.two ? 5300 : q.beat ? (q.beat[q.beat.length - 1] + 1) * 620 : q.seq.length * (q.seq.length > 2 ? 500 : 750);
    function help() { $('helpStars').innerHTML = Array.from({ length: NEED[S.lv] }, () => starSvg(true)).join(''); $('helpN').textContent = NEED[S.lv]; $('help').hidden = false; hush(); $('ok').focus({ preventScroll: true }); }
    function helpDone() { $('help').hidden = true; const first = !S.seen; S.seen = 1; try { ISLE3D.store.setItem('ocarina3d-tip', 1); } catch (e) { } if (S.quiz && (first || !S.quiz.q)) ask(); }
    $('ok').onclick = () => { wake(); helpDone(); }; $('how').onclick = () => { const z = S.quiz; if (z && z.lock) return; if (song) { resetSong(); } help(); };
    function dots(n = 0) { const q = S.quiz && S.quiz.q; if (!q || !q.rhythm) return; $('slots').hidden = false; $('slots').innerHTML = q.beat.map((b, k) => { const gap = k + 1 < q.beat.length ? q.beat[k + 1] - b : 1; return `<b style="border:0;width:${gap < 1 ? 26 : 44}px;text-align:left"><svg width="22" height="22" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="${k < n ? '#B8925A' : 'none'}"/></svg></b>`; }).join(''); }
    function slots() { const z = S.quiz, q = z.q; if (q.rhythm) return dots(); $('slots').hidden = !(q.multi || q.show); $('slots').innerHTML = q.multi ? q.ans.map((a, k) => `<b>${z.got[k] ? ISLE3D.nm(z.got[k]) : ''}</b>`).join('') : q.show ? q.show.map((v, k) => `<b${k === q.hole ? ' style="border:2px solid #B8925A"' : ''}>${v ? ISLE3D.nm(v) : z.got.length ? ISLE3D.nm(z.got[0]) : ''}</b>`).join('') : ''; }
    function good() { const z = S.quiz; z.lock = true; z.run++; runs(); $('q').textContent = pick(['答對了', '耳朵好靈', '就是它']); pulse = 1; petHop = 1; burst(z.at.clone().setY(z.star === undefined ? 1.4 : 2.5), 18); later(z.run >= NEED[S.lv] ? step : ask, 1000); }
    function step() { const z = S.quiz; if (!z) return; z.n++; z.run = 0; if (z.n < z.list.length) return ask();
      if (z.star === 0) { ISLE3D.candy('isle1-star'); closeQuiz(); S.earMiss = !!z.miss; S.ear = 1; S.armed = false; if (z.replay) return openRing(true); S.heard = 1; save(); burst(starPos(0), 40); tip('石陣記得一首古老的歌', 5000); return; }
      if (z.star !== undefined) { award(z); return z.replay ? closeQuiz() : win(z.star); } const id = z.id; S.friends[id] = 1; ISLE3D.candy({ fur: 'isle1-fur', fish: 'isle2-fish', bird: 'isle3-bird' }[id]); save(); closeQuiz(); [1, 3, 5, 8].forEach((n, k) => bell(n, k * .1, .09)); burst(z.at.clone().setY(1.4), 50); petHop = 3; talk(z.l, 'friend'); }
    // 答錯：亮出正確答案、再放一次聲音，然後換一題，連對退一格
    function wrong() {
      const z = S.quiz, q = z.q; hush(); z.lock = true; z.miss = true; z.run = Math.max(0, z.run - 1); runs(); $('q').textContent = '差一點，再聽一次看看吧';
      if (q.rhythm) { $('q').textContent = '差一點，換一題聽聽看'; later(ask, 1500); return; }
      if (q.multi) z.got = q.ans.slice(); else { z.got = [q.ans[0]]; [...$('opts').children].forEach(b => { b.disabled = true; b.classList.toggle('hit', +b.dataset.v === q.ans[0]); }); } slots();
      const m = q.two ? q.two[q.ans[0]] : q.seq, st = m.length > 2 ? .48 : .7; later(() => { newBus(); m.forEach((n, k) => { tone(n, k * st, st * .94, .2, sbus || bus); later(kick, k * st * 1000); }); later(ask, m.length * st * 1000 + 700); }, 700);
    }
    $('opts').addEventListener('click', e => {
      const b = e.target.closest('button'), z = S.quiz; if (!b || !z || z.lock) return; wake(); if (b.id === 'begin') return startSong(); if (b.id === 'tap') { if (e.detail === 0) tapBeat(); return; } if (z.q.song) { if (e.detail === 0) hit(+b.dataset.v); return; }
      const v = +b.dataset.v, ok = v === z.q.ans[z.got.length]; if (z.q.say && !ISLE3D.blew()) { hush(); tone(v, 0, .4); }
      if (!ok) { b.classList.add('no'); return wrong(); }
      z.got.push(v); slots(); if (z.got.length < z.q.ans.length) return; if (!z.q.multi) b.classList.add('hit'); good();
    });
    $('opts').addEventListener('pointerdown', e => { const b = e.target.closest('button'), z = S.quiz; if (!b || !z) return; if (b.id === 'tap') { wake(); tapBeat(); } else if (z.q.song && song && b.dataset.v) { wake(); hit(+b.dataset.v); } });
    // 節奏：比較每一拍的間隔，不要求絕對速度
    function tapBeat() {
      const z = S.quiz, q = z.q; if (z.lock) return; if (!z.taps.length) hush(); drum(0, !z.taps.length); petHop = 1; z.taps.push(performance.now()); dots(z.taps.length); if (z.taps.length < q.beat.length) return;
      const T0 = z.taps[0], a = z.taps.map(t => t - T0), k = a[a.length - 1] / q.beat[q.beat.length - 1], ok = k > 250 && k < 1300 && a.every((t, j) => Math.abs(t / k - q.beat[j]) < [.36, .27, .2][S.lv]); z.taps = [];
      if (ok) good(); else wrong();
    }
    /* 合奏：光點落到線上時按對應的音 */
    function startSong() {
      const z = S.quiz, q = z.q, B = beatLen(); hush(); newBus(); $('opts').innerHTML = q.opts.map(o => `<button class="btn" data-v="${o[0]}">${o[1]}</button>`).join('');
      song = { t0: performance.now() / 1000 + B * 4, B, notes: q.song.map(n => ({ b: n[0], n: n[1], s: 0 })), hits: 0, stray: 0, say: '', sayT: 0, end: 17 }; const out = sbus || bus;
      for (let k = 0; k < 4; k++) drum(k * B, k === 0, .14, out);
      if (ISLE3D.mic()) for (let k = 4; k < 20; k++) drum(k * B, k % 4 > 0, .05, out); else BARS.forEach((c, k) => { const t = (4 + k * 4) * B; bell(c[0], t, .16, out); bell(c[0], t + 2 * B, .11, out); [1, 2, 3, 2].forEach((x, j) => bell(c[x], t + j * B, .045, out)); if (S.friends.fur) [0, 1, 2, 3].forEach(j => { drum(t + j * B, j % 2 > 0, .11, out); if (j % 2) drum(t + (j + .5) * B, true, .05, out); }); if (S.friends.fish) { tone(c[0] * 2, t, B * 1.8, .1, out); tone(c[3] / 2, t + 2 * B, B * 1.8, .08, out); } if (S.friends.bird) [2, 3, 2.5].forEach((j, x) => bell(c[3 - x % 2] * 4, t + j * B, .022, out)); });
    }
    const songBeat = () => (performance.now() / 1000 - song.t0) / song.B;
    function hit(v) {
      if (!song) return; const now = songBeat(), W = [.42, .33, .27][S.lv]; let best = null, bd = W; song.notes.forEach(n => { const d = Math.abs(n.b - now); if (!n.s && n.n === v && d < bd) { bd = d; best = n; } });
      if (!ISLE3D.blew()) tone(v, 0, .42, best ? .22 : .07); if (!best && now > -.5) song.stray++; if (best) { best.s = 1; best.at = now; song.hits++; song.say = bd < W * .45 ? '剛剛好' : best.b > now ? '早一點點' : '晚一點點'; song.sayT = now; kick(); burst(S.quiz.at.clone(), 5); }
    }
    const lane = $('lane'), lx = lane.getContext('2d');
    function drawLane(now) {
      const q = S.quiz && S.quiz.q; if (!q || !q.song) return; const d = Math.min(devicePixelRatio || 1, 2), w = lane.clientWidth, h = lane.clientHeight; if (!w) return; if (lane.width !== Math.round(w * d)) { lane.width = Math.round(w * d); lane.height = Math.round(h * d); } lx.setTransform(d, 0, 0, d, 0, 0); lx.clearRect(0, 0, w, h);
      const L = q.opts.map(o => o[0]), cw = (w - 10 * (L.length - 1)) / L.length, X = v => L.indexOf(v) * (cw + 10) + cw / 2, Y = h - 30; lx.textAlign = 'center'; lx.textBaseline = 'middle';
      L.forEach(v => { lx.strokeStyle = '#B8925A66'; lx.lineWidth = 1; lx.beginPath(); lx.moveTo(X(v), 0); lx.lineTo(X(v), h); lx.stroke(); lx.strokeStyle = '#3B2F24'; lx.lineWidth = 1.5; lx.beginPath(); lx.arc(X(v), Y, 19, 0, 7); lx.stroke(); });
      if (now < 0) { lx.fillStyle = '#3B2F24'; lx.font = '500 34px Huninn,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif'; if (now > -4) lx.fillText(Math.min(4, Math.ceil(-now)), w / 2, h * .32); }
      const N = song ? song.notes : q.song.map(n => ({ b: n[0], n: n[1], s: 0 })), t = song ? now : 0; const pathG = v => { lx.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 9 : 18; lx[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } lx.closePath(); };
      N.forEach(n => { const y = Y - (n.b - t) * 46; if (n.s === 1) { const u = (t - n.at) * 2.4; if (u < 1) { lx.strokeStyle = `rgba(184,146,90,${1 - u})`; lx.lineWidth = 3; lx.beginPath(); lx.arc(X(n.n), Y, 19 + u * 20, 0, 7); lx.stroke(); } return; } if (y < -24 || y > h + 24) return; lx.save(); lx.translate(X(n.n), y); lx.globalAlpha = n.s === 2 ? .25 : 1; lx.fillStyle = '#B8925A'; lx.strokeStyle = '#3B2F24'; lx.lineWidth = 1.5; lx.beginPath(); lx.arc(0, 0, 16, 0, 7); lx.fill(); lx.stroke(); lx.fillStyle = '#3B2F24'; ISLE3D.paint(lx, n.n, 0, 0, 17); lx.restore(); });
    }
    function songTick() {
      if (!song) return; const now = songBeat(), z = S.quiz; song.notes.forEach(n => { if (!n.s && now - n.b > .5) n.s = 2; }); drawLane(now); if (now > -.2) $('q').textContent = now - song.sayT < 1.1 && song.say ? song.say : '跟著光點，一起合奏';
      if (now > 15.6 && !z.lock) {
        // 多按幾下沒關係；亂按（超過音數的三分之一）才會拉低成績
        const n = song.notes.length, h = song.hits, goal = songGoal(z.q), mash = Math.max(0, song.stray - Math.ceil(n / 3)), ok = h - mash >= goal; z.lock = true; song = null;
        if (ok) { z.perfect = h === n && !mash; $('q').textContent = h === n ? '完美的合奏' : '好棒的合奏'; pulse = 1; petHop = 2; burst(z.at.clone(), 40); later(step, 1500); }
        else { $('q').textContent = h >= goal ? '等光點到了再按按看' : `接住 ${h} 顆，還差 ${goal - h} 顆就過關`; later(() => { if (S.quiz) { z.lock = false; resetSong(); } }, 2200); }
      }
    }
    function resetSong() { hush(); $('opts').innerHTML = '<button class="btn main" id="begin">開始</button>'; drawLane(-9); }
    $('play').onclick = () => { wake(); const z = S.quiz; if (!z || z.lock || !z.q) return; if (song) resetSong(); if (z.left !== Infinity) { if (performance.now() < z.busy || z.left < 1) return; z.left--; playBtn(); } playSeq(); }; $('x').onclick = () => { S.armed = false; closeQuiz(); };
    function win(i) {
      if (i === 2) return blowAway(closeQuiz());
      closeQuiz(); S.done = i + 1; S.armed = false; save(); [1, 3, 5, 8].forEach((n, k) => tone(n, k * .16, .5, .18)); burst(starPos(i), 70); hud(); hop = 1; petHop = 3;
      if (world.bridges[i]) { world.bridges[i].open = i + 1 < ISLE3D.max; gotShard(i); }
    }

    /* ----- 對話 ----- */
    const TALK = {
      fur: { first: ['嗨，我是毛球精靈。', '這裡的風很安靜，剛好適合聽音。', '我最會跳節奏了，要不要學我？'], friend: ['你拍得好準！', '合奏的時候，我來幫你打拍子。'], later: ['星光草會唱歌，你聽到了嗎？', '從低音走到高音，會有好事喔。'] },
      fish: { first: ['我是月亮魚，月亮的小朋友。', '我跳高，音就高；跳低，音就低。', '看得出我的歌，長什麼樣子嗎？'], friend: ['你聽得到我的形狀耶！', '合奏的時候，我唱低低的聲音。'], later: ['我一跳，水面就盪出銀色的圈。', '睡蓮喜歡輕輕的聲音。'] },
      bird: { first: ['啾！你是來找星星的嗎？', '有的歌唱完了，有的還沒回家。', '你聽得出來，哪一句到家了嗎？'], friend: ['對，回到 1 就像回家！', '合奏的時候，我在高高的地方唱。'], later: ['彩虹苔的每個顏色，都是一個音。', '大家一起唱，最好聽了。'] },
      grass: { first: ['星光草，晚上會發光。', '五叢草，各唱一個音。', '走過去聽聽看，再從低走到高。'], done: ['五叢草都記住你的腳步了。'] },
      lily: { first: ['睡蓮碰到月光，會慢慢打開。', '它們一起唱 1、3、5，聽起來很和諧。'] },
      cotton: { first: ['雲絮花，像一朵朵小小的雲。', '精靈拿花瓣，做成午睡的枕頭。'] }, glowfern: { first: ['螢光蕨，新芽捲得像小蝸牛。', '聽到聲音，它就跟著跳舞。'] }, lampfruit: { first: ['燈籠果，掛在樹上的小燈。', '天越黑，它就越亮。'] }, stardust: { first: ['星塵花，花瓣上都是星星。', '貓頭鷹拿它的花露配鬆餅。'] }, seaglass: { first: ['海玻璃草，風一吹就叮咚響。', '葉尖的鹽糖，寄居蟹最愛。'] }, noteflower: { first: ['音符花，花心是圓圓的音符。', '星星一唱歌，就一朵朵打開。'] }, iceflower: { first: ['極光冰花，花瓣像透明的水晶。', '聽到溫暖的歌，它會發亮。'] }, snowlotus: { first: ['星峰雪蓮，金色瓣尖會發光。', '寒風再大，它也照樣開花。'] }, shadowrose: { first: ['影子玫瑰，花瓣邊緣有微光。', '聞一聞，會想起溫暖的事。'] }, moss: { first: ['彩虹苔，摸起來軟軟的。', '六個顏色，從 1 唱到 6。'] }
    };
    let typer;
    function talk(l, key) { if (l.spot) return ISLE3D.open(l.spot); if (!TALK[l.id]) return;
      hush(); const s = W.ISLES[l.i], T_ = TALK[l.id]; key = key || (S.friends[l.id] ? (T_.later ? 'later' : 'first') : l.id === 'grass' && S.secret ? 'done' : 'first'); S.talk = { l, key, k: -1, lines: T_[key], at: W.V(s.x + l.x, 0, s.z + l.z) };
      if (l.id === 'fur' || l.id === 'moss') S.spot = [S.talk.at.x - 1.45, S.talk.at.z + .5]; else if (l.id === 'bird' || l.id === 'grass') S.spot = [S.talk.at.x + 1.35, S.talk.at.z + .5]; else if (l.id.startsWith('mon')) S.spot = null; else S.spot = !S.crossed || pos.z - I1.z > 4 ? null : l.id === 'fish' ? [S.talk.at.x + 2.6, S.talk.at.z + .1] : [S.talk.at.x + 2.6, S.talk.at.z + 2.2];
      input.x = input.y = 0; ['jump', 'tip', 'stick', 'act', 'note'].forEach(k => $(k).hidden = true); $('talk').hidden = false; $('fig').textContent = `圖 ${l.f}`; $('who').textContent = l.n; if (l.id === 'lily') [1, 3, 5].forEach((n, k) => bell(n, .2 + k * .28, .1)); if (l.id === 'moss') [1, 2, 3, 4, 5, 6].forEach((n, k) => { bell(n, .2 + k * .22, .09); later(() => mossHop[k] = 1, 200 + k * 220); }); say();
    }
    const mossHop = [0, 0, 0, 0, 0, 0];
    function say() {
      const t = S.talk; t.k++; const L = t.lines[t.k], play = PET[t.l.id] && t.key === 'first' && t.k === t.lines.length - 1; clearInterval(typer); let n = 0; $('say').textContent = ''; t.full = L; petHop = 1;
      typer = setInterval(() => { n++; $('say').textContent = L.slice(0, n); if (t.l.pet && n % 3 === 1) tone(pick(t.l.id === 'fish' ? [1, 2, 3] : t.l.id === 'bird' ? [8, 'a', 'b'] : [5, 6, 8]), 0, .08, .035); if (n >= L.length) clearInterval(typer); }, 55);
      const last = t.k === t.lines.length - 1; t.play = play || (last && t.key === 'later'); $('next').textContent = t.play ? '玩吧' : last ? '好喔' : '繼續'; $('bye').hidden = !t.play;
    }
    function bye() { if (S.talk && (S.talk.story || S.talk.ride || S.talk.fin)) return closeAdv(); if (S.talk && S.talk.care) return closeCare(); if (S.talk && S.talk.ring) return closeRing(); clearInterval(typer); hush(); S.talk = null; S.spot = null; tag = null; $('talk').hidden = true; $('jump').hidden = false; }
    $('next').onclick = () => { wake(); const t = S.talk; if (!t) return; if ($('say').textContent !== t.full) { clearInterval(typer); $('say').textContent = t.full; return; } if (t.k < t.lines.length - 1) return say(); if (!t.play) return bye(); const l = t.l, at = t.at, sp = S.spot; bye(); S.spot = sp; openQuiz({ id: l.id, l, who: l.n, at, list: PET[l.id] }); };
    $('bye').onclick = bye;
    $('act').onclick = () => { wake(); if (S.atRing && S.heard) return openRing(); if (cross) { if (clock < cross.busy || cross.left < 1 || sweep || hopTo) return; if (cross.left !== Infinity) cross.left--; playTune(); return; } if (S.near !== undefined && S.near !== null) openStar(S.near, true); else if (tag) tag.id === 'egg' ? pickEgg() : talk(tag); };

    /* ----- 流水：掉進水裡會被沖走，再由泡泡送回岸上 ----- */
    const RC = [[1, 3, 5], [1, 2, 3, 5], [1, 2, 3, 5, 6]], RROWS = [3, 3, 4], RCX = 4.2; let cross = null, sweep = null, hopTo = null, pads = [], safe = [0, 0];
    const I1 = W.ISLES[1], river = (x, z) => { const a = x - I1.x, b = z - I1.z; if (a < .5 || b < .15 || b > 4.65 || Math.hypot(a, b) > 11) return false; return true; };
    const brook = world.stream.getSpacedPoints(70), wetAt = (x, z) => river(x, z) ? 2 : brook.some(p => Math.hypot(p.x - x, p.z - z) < .42) ? 1 : 0;
    const splash = p => { drum(0, false, .3); [8, 5, 3, 2, 1].forEach((n, k) => tone(n, k * .11, .13, .09)); burst(W.V(p.x, .3, p.z), 34); };
    function wash(kind) {
      hush(); const pts = kind === 1 ? brook.slice(brook.reduce((b, p, k) => p.distanceTo(W.V(pos.x, 0, pos.z)) < brook[b].distanceTo(W.V(pos.x, 0, pos.z)) ? k : b, 0)).map(p => [p.x, p.z]) : [[pos.x, pos.z], [I1.x + 8, I1.z + 2.4], [I1.x + 10.3, I1.z + 2.4]];
      sweep = { pts, k: 0, t: 0, ph: 0, back: kind === 2 ? [I1.x + (cross ? RCX : Math.max(1, Math.min(7, pos.x - I1.x))), I1.z + (S.crossed && pos.z - I1.z > 2.4 ? -.5 : 5.3)] : safe.slice() }; if (cross) cross.row = -1; vel.set(0, 0, 0); jy = jv = 0; dropStick(); splash(pos); tip('沒關係，被水沖走了再試試', 2600);
    }
    // 回傳男孩的高度
    function washTick(dt) {
      const w = sweep; w.t += dt; face += dt * 5;
      if (w.ph === 0) { const q = w.pts[w.k + 1]; if (!q) { w.ph = 1; w.t = 0; w.dx = Math.sign(w.pts[w.pts.length - 1][0] - w.pts[Math.max(0, w.pts.length - 2)][0]) * (w.pts.length > 3 ? 0 : 1); w.dz = w.dx ? 0 : 1; return -.35; } const dx = q[0] - pos.x, dz = q[1] - pos.z, d = Math.hypot(dx, dz), v = 6 * dt; if (d <= v) w.k++; else { pos.x += dx / d * v; pos.z += dz / d * v; } if (Math.random() < .35) burst(W.V(pos.x, .2, pos.z), 2); return -.4 + Math.sin(w.t * 9) * .1; }
      if (w.ph === 1) { pos.x += w.dx * 2.4 * dt; pos.z += w.dz * 2.4 * dt; if (w.t > .75) { w.ph = 2; w.t = 0; pos.set(w.back[0], 0, w.back[1]); ePos.set(w.back[0] + 1, 0, w.back[1] + .5); face = Math.PI; [1, 3, 5].forEach((n, k) => bell(n, k * .12, .08)); } return -.35 - w.t * w.t * 11; }
      face = Math.PI; bubble.visible = true; const u = Math.min(1, w.t / 1.3), y = 3.2 * (1 - u) * (1 - u); if (u >= 1) { sweep = null; bubble.visible = false; burst(W.V(pos.x, .8, pos.z), 26); if (cross) newTune(); return 0; } return y + .02;
    }
    const bubble = new T.Mesh(new T.SphereGeometry(1.25, 28, 20), new T.MeshStandardMaterial({ color: '#cfe6ff', roughness: .08, transparent: true, opacity: .3, envMapIntensity: 2.2, depthWrite: false })); bubble.visible = false; scene.add(bubble);

    /* ----- 第 2 島：聽旋律，照順序踩音石過河 ----- */
    const padG = new T.Group(); padG.position.set(I1.x, 0, I1.z); scene.add(padG);
    function makePads() {
      padG.clear(); const C = RC[S.lv], R = RROWS[S.lv], sx = [1.75, 1.4, 1.14][S.lv]; pads = [];
      for (let r = 0; r < R; r++) C.forEach((n, c) => { const g = new T.Group(), rad = [.6, .56, .48][S.lv]; g.position.set(RCX + (c - (C.length - 1) / 2) * sx, .1, 4.05 - r * (3.3 / (R - 1))); W.mesh(W.blob(rad, .05, .42, 16), W.mat('#7d7886'), g, 0, 0, 0); const top = new T.Mesh(new T.CircleGeometry(rad * .8, 28), new T.MeshStandardMaterial({ map: W.tex(W.canvas(128, 128, k => { k.fillStyle = '#c9b88f'; k.fillRect(0, 0, 128, 128); k.strokeStyle = '#7a5630'; k.lineWidth = 7; k.beginPath(); k.arc(64, 64, 57, 0, 7); k.stroke(); k.fillStyle = '#3b2f24'; ISLE3D.paint(k, n, 64, 66, 62); })), emissive: '#ffb648', emissiveIntensity: 0, roughness: .6 })); top.rotation.x = -Math.PI / 2; top.position.y = rad * .47; g.add(top); padG.add(g); pads.push({ g, top, n, r, y: .1, on: 0 }); });
    }
    function enterCross() { makePads(); cross = { row: -1, seq: [], left: REPLAY[S.lv] }; vel.set(0, 0, 0); dropStick(); if (S.seenR) newTune(); else { $('help2').hidden = false; $('ok2').focus({ preventScroll: true }); } }
    function leaveCross() { cross = null; hush(); }
    function newTune() { const o = cross.seq.join(); do cross.seq = phrase(RROWS[S.lv], RC[S.lv]); while (cross.seq.join() === o); cross.row = -1; cross.left = REPLAY[S.lv]; pads.forEach(p => { p.y = .1; p.on = 0; }); playTune(); tip(ISLE3D.mic() ? '聽旋律，照順序吹出來' : '聽旋律，依序點河上的音石', 5000); }
    function playTune() { hush(); newBus(); const o = sbus || bus; cross.seq.forEach((n, k) => { tone(n, .35 + k * .62, .56, .22, o); later(() => pulse = 1, 350 + k * 620); }); cross.busy = clock + .35 + cross.seq.length * .62; }
    $('ok2').onclick = () => { wake(); $('help2').hidden = true; S.seenR = 1; try { ISLE3D.store.setItem('ocarina3d-river', 1); } catch (e) { } if (cross) newTune(); };
    function jumpTo(x, z, y, f) { hopTo = { x0: pos.x, z0: pos.z, y0: hopTo ? 0 : height(pos.x, pos.z), x, z, y, t: 0, f }; face = Math.atan2(x - pos.x, z - pos.z); }
    function stepOn(p) {
      if (!cross || hopTo || sweep || !cross.seq.length || p.r !== cross.row + 1) return; hush(); const ok = p.n === cross.seq[p.r];
      jumpTo(I1.x + p.g.position.x, I1.z + p.g.position.z, .38, () => { tone(p.n, 0, .5, .24); if (!ok) { p.y = -1.3; return wash(2); } cross.row = p.r; p.on = 1; burst(W.V(pos.x, .6, pos.z), 12); if (cross.row + 1 === cross.seq.length) later(() => jumpTo(I1.x + 3.7, I1.z - .45, 0, () => { S.crossed = true; cross = null; ISLE3D.candy('isle2-river'); pads.forEach(q => { q.y = -1.6; q.on = 0; }); [1, 3, 5, 8].forEach((n, k) => bell(n, k * .1, .1)); burst(W.V(pos.x, 1, pos.z), 50); tip(DR.seen & 1 ? '過河了，星星就在前面喔' : '河邊好像有一顆蛋', 4200); }), 420); });
    }
    function tapAt(x, y) { if (!cross || !pads.length) return; let b = null, bd = 64; pads.forEach(p => { if (p.r !== cross.row + 1) return; v3.set(I1.x + p.g.position.x, .3, I1.z + p.g.position.z).project(cam); const d = Math.hypot((v3.x + 1) / 2 * innerWidth - x, (1 - v3.y) / 2 * innerHeight - y); if (d < bd) { bd = d; b = p; } }); if (b) stepOn(b); }
    function waterTick(dt) { // 回傳高度；沒事時回傳 undefined
      const a = pos.x - I1.x, b = pos.z - I1.z, free = S.playing && !S.quiz && !S.talk && !sweep && !hopTo;
      if (free && S.done >= 1 && !S.crossed) { if (!cross && b > 4.65 && b < 5.9 && a > .3 && a < 8.5) enterCross(); else if (cross && cross.row < 0 && (b > 6.9 || a < -.4 || a > 9)) leaveCross(); }
      pads.forEach(p => { p.g.visible = p.g.position.y > -1.3; p.g.position.y += (p.y + (calm ? 0 : Math.sin(clock * 1.6 + p.n + p.r) * .02) - p.g.position.y) * Math.min(1, dt * 6); const w = p.on ? .5 : cross && p.r === cross.row + 1 ? .09 + .07 * Math.sin(clock * 4) : 0; p.top.material.emissiveIntensity += (w - p.top.material.emissiveIntensity) * Math.min(1, dt * 7); });
      if (sweep) return washTick(dt);
      if (hopTo) { const h = hopTo; h.t += dt / .42; const u = Math.min(1, h.t); pos.x = h.x0 + (h.x - h.x0) * u; pos.z = h.z0 + (h.z - h.z0) * u; const y = h.y0 + (h.y - h.y0) * u + Math.sin(u * Math.PI) * .85; if (u >= 1) { hopTo = null; h.f(); } return y; }
      if (cross && cross.row >= 0) return .38; 
      if (free && jy < .05) { const w = wetAt(pos.x, pos.z); if (w) { wash(w); return -.2; } if (sweep === null && onIsle(pos.x, pos.z) >= 0 && !brook.some(p => Math.hypot(p.x - pos.x, p.z - pos.z) < 1)) safe = [pos.x, pos.z]; }
    }

    /* ----- 養龍：按住音鍵吹長音，蛋會孵化、長大；音符果是點心 ----- */
    const STAGES = [{ n: '龍蛋', at: 0 }, { n: '小龍寶寶', at: 6, s: .5, c: '#8fd68a', w: .55 }, { n: '少年龍', at: 26, s: .7, c: '#6fd0c6', w: .85 }, { n: '飛天龍', at: 60, s: .92, c: '#b9a2f2', w: 1.25 }];
    const FLAME = ['#ff7a12', '#ff2f7e', '#1f9cff', '#3fc42f', '#8f4bff'], BEATS = [[2, 3, 4], [3, 4, 4], [4, 4, 6]], BEAT = .9;
    const DR = { sec: 0, candy: 0, got: {}, col: 0, seen: 0 }; try { Object.assign(DR, JSON.parse(ISLE3D.store.getItem('ocarina3d-dragon2') || '{}')); } catch (e) { }
    const saveD = () => { try { ISLE3D.store.setItem('ocarina3d-dragon2', JSON.stringify(DR)); } catch (e) { } };
    const stageOf = () => STAGES.reduce((k, s, i) => DR.sec >= s.at ? i : k, 0); let stg = stageOf();
    const NEST = W.V(W.ISLES[1].x + 5.3, W.bump(5.3, -1.15), W.ISLES[1].z - 1.15), dPos = NEST.clone(); let dFace = .5, dY = 0, grow = 1, flip = 0, chew = 0;
    const nest = new T.Group(); nest.position.copy(NEST); scene.add(nest);
    { const tw = W.mat('#a5794f'); for (let k = 0; k < 26; k++) { const a = k * 2.4, m = W.mesh(new T.CylinderGeometry(.035, .045, .75, 5), tw, nest, Math.cos(a) * .5, .1 + (k % 3) * .07, Math.sin(a) * .5); m.rotation.set(1.57, 0, a + 1.57 + (k % 5 - 2) * .16); m.rotation.order = 'ZYX'; m.rotation.set(1.5, -a + (k % 5 - 2) * .2, 0, 'YXZ'); } }
    const egg = new T.Group(); egg.position.set(NEST.x, NEST.y + .2, NEST.z); scene.add(egg); const eggM = W.mat('#f6e7bd', undefined, { roughness: .4, emissive: '#ff9d3c', emissiveIntensity: 0 });
    { const g = new T.SphereGeometry(.42, 28, 20), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k); p.setXYZ(k, p.getX(k) * (1 - y * .35), y * 1.28, p.getZ(k) * (1 - y * .35)); } g.computeVertexNormals(); W.mesh(g, eggM, egg, 0, .45, 0); [[.2, .75, .27, .1], [-.2, .5, .36, .13], [.12, .28, .39, .09], [-.05, .88, .2, .07], [.33, .48, .24, .09]].forEach(q => { const s = W.mesh(W.starGeo(q[3], .02), W.mat('#e3a94a', undefined, { roughness: .4 }), egg, q[0], q[1], q[2]); s.lookAt(egg.position.x + q[0] * 6, egg.position.y + .45 + (q[1] - .45) * 4, egg.position.z + q[2] * 6); }); }
    const eggGlow = W.glow('#ffb85a', 2.6, .2); eggGlow.position.y = .5; egg.add(eggGlow);
    // 龍的模型：圓頭短身，翅膀隨階段變大
    const dragon = new T.Group(), dSkin = W.mat('#8fd68a', undefined, { roughness: .55 }), dBelly = W.mat('#fff0cd'), dHorn = W.mat('#f3c25c', undefined, { roughness: .4 }), dWing = W.mat('#fff0cd', undefined, { side: T.DoubleSide, roughness: .6 }), dH = new T.Group(), dW = [], dT = [], dL = []; scene.add(dragon);
    { const g = dragon, m = W.mesh; m(W.blob(.55, .02, 1.05, 24), dSkin, g, 0, .78, 0); const be = m(W.blob(.45, .01, 1.05, 20), dBelly, g, 0, .73, .19); be.scale.z = .85;
      dH.position.set(0, 1.42, .12); g.add(dH); m(W.blob(.56, .012, .92, 26), dSkin, dH, 0, .22, 0); const sn = m(W.blob(.31, .01, .72, 20), dSkin, dH, 0, .06, .44); sn.scale.x = 1.15; m(W.blob(.24, .01, .4, 16), dBelly, dH, 0, -.06, .47).scale.x = 1.15;
      [-1, 1].forEach(s => { m(new T.SphereGeometry(.028, 8, 6), new T.MeshBasicMaterial({ color: '#5a3a30' }), dH, .1 * s, .15, .71); m(new T.SphereGeometry(.09, 10, 8), W.mat('#ff9fa6'), dH, .36 * s, .08, .38).scale.z = .45; const h = m(new T.ConeGeometry(.085, .36, 10), dHorn, dH, .23 * s, .77, -.12); h.rotation.set(-.4, 0, -.22 * s); const e = m(new T.ConeGeometry(.13, .4, 8), dSkin, dH, .56 * s, .36, -.1); e.rotation.set(-.3, 0, -1.15 * s); e.scale.z = .45; });
      W.eyes(dH, .21, .34, .46, .105);
      [[0, .82, -.05, .13], [0, .66, -.4, .13], [0, .3, -.55, .11]].forEach(q => { const o = m(W.starGeo(q[3], .03), dHorn, dH, q[0], q[1], q[2]); o.rotation.y = 1.57; }); [[1.12, -.5, .13], [.84, -.58, .13]].forEach(q => { m(W.starGeo(q[2], .03), dHorn, g, 0, q[0], q[1]).rotation.y = 1.57; });
      let p = g; for (let k = 0; k < 5; k++) { const t = new T.Group(); t.position.set(0, k ? .02 : .5, k ? -.2 : -.42); p.add(t); m(W.blob(.27 - k * .042, .01, .9, 14), dSkin, t, 0, 0, -.08); dT.push(t); p = t; } m(W.starGeo(.2, .05), dHorn, p, 0, .05, -.3).rotation.y = 1.57;
      const w = new T.Shape(); w.moveTo(0, 0); w.quadraticCurveTo(.25, .62, .95, .72); w.quadraticCurveTo(.8, .42, .86, .16); w.quadraticCurveTo(.62, .22, .56, -.06); w.quadraticCurveTo(.32, .08, 0, -.12); const wg = new T.ExtrudeGeometry(w, { depth: .02, bevelSize: .025, bevelThickness: .02, bevelSegments: 2, curveSegments: 10 });
      [-1, 1].forEach(s => { const a = new T.Group(); a.position.set(.3 * s, 1.08, -.34); g.add(a); const o = m(wg, dWing, a); if (s < 0) o.rotation.y = Math.PI; dW.push([a, s]); const l = new T.Group(); l.position.set(.27 * s, .36, .1); g.add(l); m(W.blob(.2, .01, .95, 14), dSkin, l, 0, -.14, 0); m(W.blob(.15, .01, .55, 12), dBelly, l, 0, -.27, .12); dL.push(l); const r = m(W.blob(.12, .01, 1.35, 12), dSkin, g, .48 * s, .84, .3); r.rotation.set(-.8, 0, .4 * s); }); }
    // 火焰：越穩越長
    const flames = Array.from({ length: 16 }, () => { const s = W.glow('#ffb04a', .5, 0); s.material.blending = T.NormalBlending; s.renderOrder = 3; scene.add(s); return s; }), snack = new T.Group(), mouth = new T.Vector3(); { const m = (c, e) => W.mat(c, undefined, { roughness: .35, emissive: e }), b = W.mesh(new T.SphereGeometry(.15, 16, 12), m('#ffa3bd', '#80304a'), snack, 0, 0, 0); b.scale.set(1.2, .92, 1); W.mesh(new T.CylinderGeometry(.022, .026, .42, 8), m('#7a5236', '#2a1608'), snack, .14, .24, 0); const l = W.mesh(new T.SphereGeometry(.1, 12, 8), m('#8fc46a', '#28451a'), snack, .24, .38, 0); l.scale.set(1.3, .45, .6); l.rotation.z = -.6; snack.position.y = -50; scene.add(snack); }
    const care = { on: false, round: 0, beats: 0, note: 1, t: 0, hold: false, total: 0, rest: 0, v: null };
    function voice(n) { if (!ac) return null; const t = ac.currentTime, g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .06); g.connect(bus); const o = [[1, 1], [2, .08], [3, .05]].map(([k, a]) => { const o = ac.createOscillator(), q = ac.createGain(); o.frequency.value = FREQ[n] * k; q.gain.value = a; o.connect(q).connect(g); o.start(); return o; }); return () => { const e = ac.currentTime; g.gain.cancelScheduledValues(e); g.gain.setTargetAtTime(0, e, .05); o.forEach(x => x.stop(e + .4)); }; }
    const candySvg = on => `<svg class="${on ? 'on' : ''}" viewBox="0 0 24 24"><path fill="none" d="M14.6 16V4"/><path d="M14.6 4c1 3.4 5.6 3.2 5.6 8-1.2-2.2-4.2-2-5.6-3.4z"${on ? ' style="fill:#a9cc84"' : ''}/><ellipse cx="9.6" cy="16.6" rx="5.4" ry="4.300" transform="rotate(-18 9.6 16.6)"/></svg>`;
    // 過河後撿到龍蛋：先抱著走，隨時可以放下來吹長音
    function pickEgg() { wake(); DR.seen |= 1; saveD(); drakeUi(); [3, 5, 8].forEach((n, k) => bell(n, k * .12, .1)); burst(W.V(NEST.x, 1, NEST.z), 40); tag = null; $('act').hidden = $('note').hidden = true; tip('撿到龍蛋了，吹長音給它聽', 4200); }
    const showStars = v => world.isles.forEach(o => { if (o.star) o.star.parent.visible = v || o.star.getWorldPosition(new T.Vector3()).distanceTo(dPos) > 5; }); // 餵龍時不讓星星擋住
    function openCare() {
      wake(); if (S.quiz || sweep || hopTo || cross) return; hush(); dropStick(); care.on = true; care.round = care.total = 0; if (!stg) { const c = [-1.55, 1.55].map(q => [pos.x + q, pos.z + .15]).find(q => onIsle(...q, 1) >= 0 && !wetAt(...q)) || [pos.x, pos.z + 1]; dPos.set(c[0], 0, c[1]); } showStars(false);
      S.talk = { care: 1, l: {}, at: dPos }; S.spot = stg ? [dPos.x + 1.75, dPos.z - .15] : null; if (S.spot && (wetAt(...S.spot) || onIsle(...S.spot) < 0)) S.spot = null; ['jump', 'tip', 'stick', 'act', 'note', 'drake'].forEach(k => $(k).hidden = true); $('care').hidden = false; nextRound(); if (!(DR.seen & 2)) { $('help3').hidden = false; $('ok3').focus({ preventScroll: true }); }
    }
    function closeCare() { letGo(true); care.on = false; showStars(true); S.talk = null; S.spot = null; tag = null; $('care').hidden = $('help3').hidden = true; $('jump').hidden = false; }
    function nextRound() { const b = BEATS[S.lv]; care.beats = b[care.round % 3]; let n; do n = pick(RC[S.lv]); while (n === care.note); care.note = n; care.t = 0; care.rest = 0; careUi(ISLE3D.breath(care.beats)); }
    function careUi(text) {
      if (text) $('cq').textContent = text; const s = STAGES[stg], nx = STAGES[stg + 1]; $('cname').textContent = s.n; $('cbar').firstElementChild.style.width = (nx ? Math.min(1, (DR.sec - s.at) / (nx.at - s.at)) * 100 : 100) + '%'; $('cbar').setAttribute('aria-label', nx ? `離${nx.n}還差 ${Math.ceil(nx.at - DR.sec)} 秒` : '已經是飛天龍');
      $('beats').innerHTML = Array.from({ length: care.beats }, () => '<i><b></b></i>').join(''); beatUi(); $('hold').innerHTML = ISLE3D.verb() + ISLE3D.nm(care.note); $('feed').disabled = !DR.candy || !stg; $('feedN').textContent = DR.candy; }
    const beatUi = () => [...$('beats').children].forEach((e, k) => e.firstElementChild.style.width = Math.max(0, Math.min(1, care.t / BEAT - k)) * 100 + '%');
    function press() { if (!care.on || care.hold || care.rest > 0 || !$('help3').hidden) return; wake(); care.hold = true; care.t = 0; care.v = ISLE3D.mic() ? null : voice(care.note); $('cq').textContent = '穩住，吹到最後一拍'; $('hold').classList.add('down'); }
    function letGo(quiet) {
      if (!care.hold) return; care.hold = false; if (care.v) care.v(); care.v = null; $('hold').classList.remove('down'); const full = care.beats * BEAT, got = Math.min(care.t, full); DR.sec += got; saveD(); if (quiet) { evolve(); return; }
      const r = got / full; $('cq').textContent = r > .93 ? '好穩的長音' : r > .6 ? '差一點點，再長一點' : '再吹久一點看看'; if (r > .93) { ISLE3D.steady(); bell(5, 0, .08); bell(8, .1, .08); burst(W.V(dPos.x, dY + 1, dPos.z), 14); } care.round++; care.rest = 1.5; careUi(); beatUi(); evolve();
    }
    function evolve() { const n = stageOf(); if (n <= stg) return; const was = stg; stg = n; grow = 0; skin(); [1, 3, 5, 8, 'b'].forEach((k, j) => bell(k, j * .1, .1)); burst(W.V(dPos.x, .8, dPos.z), 80); care.rest = 3; if (!was) { S.spot = null; } if (care.on) { careUi(was ? `長大了，是${STAGES[n].n}` : '孵出來了，是小龍寶寶'); } drakeUi(); }
    function skin() { const s = STAGES[Math.max(1, stg)]; dSkin.color.set(s.c); dW.forEach(([a]) => a.scale.setScalar(s.w)); egg.visible = !stg; dragon.visible = stg > 0; }
    function feed() { if (!DR.candy || !stg || chew > 0 || care.hold) return; wake(); DR.candy--; DR.col = (DR.col + 1) % FLAME.length; saveD(); chew = 2.2; careUi('好好吃，火焰變顏色了'); care.rest = 2.3; [5, 6, 8].forEach((n, k) => bell(n, .7 + k * .09, .08)); drakeUi(); }
    function drakeUi() { $('drakeN').textContent = DR.candy; $('drakeN').hidden = !DR.candy; $('drake').setAttribute('aria-label', `${STAGES[stg].n}，音符果 ${DR.candy} 顆`); }
    // 破關拿音符果：過關、聽音沒退星、合奏全接住，各一顆；重玩只補還沒拿到的
    let rewT; function award(z) { ISLE3D.candy(['isle1-stone', 'isle2-star', 'isle3-star'][z.star]);
      const old = DR.got[z.star] || 0, now = old | 1 | (!z.replay || z.list.length > 1 ? (z.miss ? 0 : 2) : 0) | (z.perfect ? 4 : 0), bits = [1, 2, 4], add = bits.filter(b => now & b && !(old & b)).length; DR.got[z.star] = now; DR.candy += add; saveD(); drakeUi();
      $('rewIcons').innerHTML = bits.map((b, k) => `<div${now & b && !(old & b) ? ' class="new"' : ''}>${candySvg(now & b)}<small>${['過關', '聽音全對', z.star ? '合奏全接住' : '歌謠沒斷'][k]}</small></div>`).join(''); $('rewText').textContent = add ? `拿到 ${add} 顆音符果，${stg ? '去餵龍吧' : DR.seen & 1 ? '孵出小龍就能餵' : '先收好'}` : now === 7 ? '三顆都拿到了' : '還有音符果沒拿到'; $('reward').hidden = false; $('tip').hidden = true; clearTimeout(rewT); rewT = setTimeout(() => $('reward').hidden = true, 4200); if (add) [5, 6, 8].forEach((n, k) => bell(n, .9 + k * .12, .07));
    }
    function dragonTick(dt) {
      const t = clock, near = S.playing && !S.quiz && !S.talk; if (care.on) { if (care.hold) { const b0 = Math.floor(care.t / BEAT); care.t += dt; const b1 = Math.floor(care.t / BEAT); if (b1 > b0 && b1 < care.beats && !ISLE3D.mic()) drum(0, true, .1); beatUi(); if (care.t >= care.beats * BEAT) letGo(); } else if (care.rest > 0) { care.rest -= dt; if (care.rest <= 0) nextRound(); } }
      const off = !near || !!cross || !!sweep || !!hopTo || !$('end').hidden || !(DR.seen & 1); if ($('drake').hidden !== off) $('drake').hidden = off;
      const pw = care.hold ? Math.min(1, care.t / (care.beats * BEAT)) : 0; if (!stg) { const k = Math.min(1, DR.sec / STAGES[1].at); eggM.emissiveIntensity = .05 + k * .25 + pw * .55; eggGlow.material.opacity = .14 + k * .2 + pw * .5 + Math.sin(t * 2) * .04; egg.rotation.z = Math.sin(t * (care.hold ? 26 : 2)) * (care.hold ? .05 + pw * .1 : .02); { const got = DR.seen & 1; if (care.on) { egg.position.set(dPos.x, height(dPos.x, dPos.z) + pw * .06 * Math.abs(Math.sin(t * 15)), dPos.z); egg.scale.setScalar(1); } else if (got) { egg.scale.setScalar(.78); egg.position.set(boy.position.x - Math.sin(face) * .5, boy.position.y + .42, boy.position.z - Math.cos(face) * .5); } } dragon.visible = false; flames.forEach(f => f.material.opacity = 0); snack.position.y = -50; return; }
      const s = STAGES[stg], fly = stg === 3; grow = Math.min(1, grow + dt * 1.1); chew = Math.max(0, chew - dt);
      let mv = 0; if (!care.on) { const sd = fly ? 1.7 : 1.25, bk = fly ? -.2 : .75, tx = pos.x - Math.cos(face) * sd - Math.sin(face) * bk, tz = pos.z + Math.sin(face) * sd - Math.cos(face) * bk, dx = tx - dPos.x, dz = tz - dPos.z, d = Math.hypot(dx, dz); if (d > 14) dPos.set(tx, 0, tz); else if (d > .3) { dPos.x += dx * Math.min(1, dt * 3.2); dPos.z += dz * Math.min(1, dt * 3.2); mv = Math.min(1, d); } dFace = lerpA(dFace, d > .6 ? Math.atan2(dx, dz) : face, Math.min(1, dt * 5)); } else dFace = lerpA(dFace, care.hold ? -.5 : -.2, Math.min(1, dt * 5));
      const wet = wetAt(dPos.x, dPos.z) || onIsle(dPos.x, dPos.z, .2) < 0, ty = height(dPos.x, dPos.z) + (fly ? (care.on ? .35 : .95) + Math.sin(t * 2.2) * .13 : wet || sweep ? .7 + Math.sin(t * 4) * .08 : Math.abs(Math.sin(t * 9)) * .12 * mv); dY += (ty - dY) * Math.min(1, dt * 6);
      const eat = chew > 0 && chew < 1.4 ? 1 - chew / 1.4 : 0, k = s.s * (grow < 1 ? Math.max(.05, 1 + Math.sin(grow * 9) * .25 * (1 - grow) - Math.pow(1 - grow, 4)) : 1); dragon.scale.setScalar(k); dragon.position.set(dPos.x, dY + Math.sin(eat * Math.PI) * .9, dPos.z); dragon.rotation.set(-eat * Math.PI * 2, dFace, 0, 'YXZ');
      const flap = fly || wet || eat ? Math.sin(t * (fly ? 7 : 15)) * .55 : Math.sin(t * 2.4) * .12; dW.forEach(([a, q]) => { a.rotation.z = q * (.15 + flap); a.rotation.y = q * .35; }); dT.forEach((q, j) => { q.rotation.y = Math.sin(t * 2.6 - j * .7) * .2; q.rotation.x = j ? .16 : .1; }); dL.forEach((q, j) => q.rotation.x = fly ? .6 : Math.sin(t * 11 + j * Math.PI) * .6 * mv); dH.rotation.set(care.hold ? -.12 : Math.sin(t * 1.3) * .05, care.on ? 0 : Math.sin(t * .7) * .2, Math.sin(t * 1.1) * .05);
      mouth.set(0, 1.46, .95).multiplyScalar(k).applyEuler(dragon.rotation).add(dragon.position); const len = (.6 + pw * 1.9) * (.7 + .3 * s.s); flames.forEach((f, j) => { const u = (j / 16 + t * 1.7) % 1; f.material.color.set(j % 5 === 0 ? '#ffe08a' : FLAME[DR.col]); f.material.opacity = care.hold ? Math.pow(1 - u, .6) * .95 : 0; f.position.set(mouth.x + Math.sin(dFace) * u * len + Math.sin(t * 20 + j) * .05 * u, mouth.y + Math.cos(t * 17 + j * 2) * .06 * u - u * len * .22, mouth.z + Math.cos(dFace) * u * len); f.scale.setScalar(.32 + u * 1.05 * (.6 + pw * .6)); });
      if (chew > 1.4) { const u = 1 - (chew - 1.4) / .8; snack.position.set(pos.x + (mouth.x - pos.x) * u, 1.2 + (mouth.y - 1.2) * u + Math.sin(u * Math.PI) * .9, pos.z + (mouth.z - pos.z) * u); snack.rotation.y = t * 9; } else snack.position.y = -50;
    }
    $('drake').innerHTML = '<svg viewBox="0 0 32 32"><path d="M9 12L7 5l6 4M20 9l5-5-1 8M7 14c0-3 4-6 9-6s10 3 10 8-4 10-10 10S7 24 5.500 21c-.7-1.500.5-2.500 1.500-3z"/><circle cx="14" cy="15" r="1.300" fill="currentColor"/><path d="M10 21c2 1.200 4 1.200 6 .3"/></svg><b id="drakeN"></b>'; $('drake').onclick = openCare; $('cx').onclick = closeCare; $('feed').onclick = feed;
    $('hold').addEventListener('pointerdown', e => { e.preventDefault(); try { $('hold').setPointerCapture(e.pointerId); } catch (x) { } press(); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(k => $('hold').addEventListener(k, () => letGo())); $('hold').addEventListener('contextmenu', e => e.preventDefault()); $('hold').addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); if (!e.repeat) press(); } }); $('hold').addEventListener('keyup', () => letGo()); addEventListener('blur', () => letGo());
    $('ok3').onclick = () => { wake(); $('help3').hidden = true; DR.seen |= 2; saveD(); };
    $('feedI').innerHTML = $('h3c').innerHTML = candySvg(1); skin(); drakeUi();

    /* ----- 石陣：聽一句、吹一句，古老的歌謠會點亮石頭（旋律：公版〈小星星〉） ----- */
    const OLD = [[1, 1, 5, 5], [6, 6, 5], [4, 4, 3, 3], [2, 2, 1]], RKEY = [1, 2, 3, 4, 5, 6], RAT = W.V(.1, 0, -6.8);
    const ring = { on: false, ph: 0, k: 0, miss: false, demo: -1, wait: false, left: Infinity }, rGlow = world.slabs.map(q => { const g = W.glow('#ffc861', 3.4, 0); g.position.set(q.o.position.x, q.y + .1, q.o.position.z + .35); scene.add(g);
      const b = new T.Mesh(new T.CylinderGeometry(.75, .5, 5, 20, 1, true), new T.MeshBasicMaterial({ color: '#ffd77a', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, alphaMap: W.tex(W.canvas(8, 128, c => { const q = c.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, '#000'); q.addColorStop(1, '#fff'); c.fillStyle = q; c.fillRect(0, 0, 8, 128); })) })); b.position.set(q.o.position.x, 2.4, q.o.position.z); scene.add(b); return { g, b, v: 0, p: 0 }; }), WARM = new T.Color('#ffd38a');
    function openRing(replay) {
      hush(); dropStick(); Object.assign(ring, { on: true, ph: 0, k: 0, last: 1, demo: -1, miss: false, replay: !!replay }); S.talk = { ring: 1, l: {}, at: RAT }; S.spot = [0, -1.45]; S.elfAt = [1.35, -1.1]; clearView(true); tag = null;
      ['jump', 'tip', 'stick', 'act', 'note', 'drake'].forEach(k => $(k).hidden = true); $('ring').hidden = false; $('rkeys').innerHTML = RKEY.map(n => `<button class="btn" data-v="${n}">${ISLE3D.key(n)}</button>`).join(''); ringPhrase(!S.seenO); if (!S.seenO) ringHelp();
    }
    // 吹奏時把星星、燈串收起來，四塊石頭才不會被擋住
    const wall0 = world.obstacles.find(o => Math.hypot(o.x, o.z + 3.2) < .1);
    function clearView(v) { world.isles[0].star.parent.visible = !v; world.fest.forEach(o => o.visible = !v); wall0.r = v ? -9 : 1.05; }
    const rockSvg = c => `<svg class="${c}" viewBox="0 0 24 34"><path d="M4 32L6 6l7-4 6 5 1 25z"/></svg>`;
    function closeRing() { hush(); ring.on = false; clearView(false); S.talk = null; S.spot = null; $('ring').hidden = $('help4').hidden = true; $('jump').hidden = false; }
    function ringPhrase(quiet) { ring.k = 0; ring.left = REPLAY[S.lv]; rocksUi(); ringUi(); if (!quiet) later(ringPlay, 500); }
    const rocksUi = () => { $('rstep').innerHTML = OLD.map((_, k) => rockSvg(k < ring.ph ? 'on' : k === ring.ph ? 'now' : '')).join(''); $('rstep').setAttribute('aria-label', `亮了 ${ring.ph} 塊石頭，共 ${OLD.length} 塊`); };
    // 先示範一句；示範時不能按
    function ringPlay() { hush(); newBus(); const m = OLD[ring.ph], o = sbus || bus; ring.k = 0; ring.wait = true; $('rq').textContent = '聽，石頭在唱'; m.forEach((n, k) => { const L = k === m.length - 1; tone(n, k * .52, L ? .9 : .48, .22, o); later(() => { ring.demo = k; rGlow[ring.ph].p = 1; ringUi(); }, k * 520); }); later(() => { ring.demo = -1; ring.wait = false; $('rq').textContent = '換你吹給它聽'; ringUi(); }, m.length * 520 + 350); ringUi(); }
    // 簡單：看著數字吹；中間：示範時才看得到；困難：只給第一個音
    function ringUi() {
      fingUi();
      const m = OLD[ring.ph], lv = S.lv; $('rslots').innerHTML = m.map((n, k) => { const done = !ring.wait && k < ring.k, see = done || !ISLE3D.ear() && (lv === 0 || lv === 1 && ring.demo >= k || lv === 2 && k === 0); return `<b class="${done || ring.demo === k ? 'on' : !ring.wait && k === ring.k ? 'now' : ''}">${see ? ISLE3D.nm(n) : ''}</b>`; }).join('');
      [...$('rkeys').children].forEach(b => { b.disabled = ring.wait; b.classList.toggle('hint', !lv && !ISLE3D.ear() && !ring.wait && +b.dataset.v === m[ring.k]); });
      const lim = ring.left !== Infinity; $('rplay').disabled = ring.wait || lim && ring.left < 1; $('rplay').lastElementChild.textContent = lim ? ring.left : ''; $('rplay').setAttribute('aria-label', !lim ? '再聽一次' : `再聽，還有 ${ring.left} 次`);
    }
    function ringNote(v) {
      if (!ring.on || ring.wait || !$('help4').hidden) return; const m = OLD[ring.ph]; ring.last = v; if (!ISLE3D.blew()) tone(v, 0, .45, .24);
      if (v !== m[ring.k]) { ring.miss = true; ring.wait = true; ring.k = 0; $('rq').textContent = '歌謠斷掉了，再聽一次'; ringUi(); later(ringPlay, 1100); return; }
      ring.k++; fingUi(); rGlow[ring.ph].p = 1; petHop = 1; { const q = world.slabs[ring.ph].o.position; burst(W.V(q.x, 1.2, q.z + .4), 5); } if (ring.k < m.length) return ringUi();
      ring.wait = true; ringUi(); ring.ph++; const q = world.slabs[ring.ph - 1].o.position; burst(W.V(q.x, 1.6, q.z + .4), 34); [1, 3, 5].forEach((n, k) => bell(n, .25 + k * .09, .08)); $('rq').textContent = `第 ${ring.ph} 塊石頭醒了`; rocksUi(); later(ring.ph < OLD.length ? () => ringPhrase() : ringDone, 1300);
    }
    // 四塊都亮：石陣把整首歌唱回來，再沉下去，讓出星星橋
    function ringDone() {
      hush(); newBus(); const o = sbus || bus, B = .36; let t = 0; $('ring').hidden = true; tip('石陣想起來了，一起唱', 5200);
      OLD.forEach((m, j) => { bell([1, 4, 4, 5][j], t * B, .12, o); m.forEach((n, k) => { tone(n, t * B, B * .92, .18, o); bell(n, t * B, .05, o); later(() => { rGlow[j].p = 1; hop = .3; }, t * B * 1000); t += k === m.length - 1 && m.length < 4 ? 2 : 1; }); });
      later(() => { const re = ring.replay, z = { star: 0, miss: S.earMiss, perfect: !ring.miss, replay: re, list: S.ear ? ['a', 'b'] : ['song'] }; closeRing(); pos.set(1.7, 0, -2.4); S.ear = 0; award(z); if (re) burst(starPos(0), 40); else win(0); }, t * B * 1000 + 500);
    }
    function ringTick(dt) {
      rGlow.forEach((r, j) => { r.p = Math.max(0, r.p - dt * 2.2); const lit_ = ring.on ? (j < ring.ph ? 1 : 0) : S.done ? 1 : 0, to = lit_ || (ring.on && j === ring.ph ? .22 + .1 * Math.sin(clock * 3) : S.heard ? .14 + .1 * Math.sin(clock * 2 + j) : 0); r.v += (to - r.v) * Math.min(1, dt * 5); const q = world.slabs[j]; q.o.material.emissiveIntensity = .25 + r.v * 3 + r.p * 1.6; r.g.position.y = q.o.position.y + .1; r.g.material.opacity = q.o.visible ? r.v * .6 + r.p * .3 : 0; q.o.material.color.lerp(WARM, Math.min(1, r.v * .8 + r.p * .25)); r.b.material.opacity = ring.on ? Math.max(0, r.v - .35) * .5 + r.p * .12 : r.b.material.opacity * .94; r.b.visible = r.b.material.opacity > .01; });
      S.atRing = !S.done && S.playing && !S.quiz && !S.talk && Math.hypot(pos.x - .1, pos.z + 5.4) < 2.6; if (S.atRing && !S.heard && !S.told) { S.told = 1; tip('石陣睡著了，先去找星星', 3600); }
    }
    const ringHelp = () => { hush(); $('help4').hidden = false; $('ok4').focus({ preventScroll: true }); };
    $('ok4').onclick = () => { wake(); $('help4').hidden = true; S.seenO = 1; try { ISLE3D.store.setItem('ocarina3d-old', 1); } catch (e) { } if (ring.on) ringPlay(); };
    $('rhow').onclick = () => { if (ring.ph < OLD.length && $('rq').textContent.indexOf('醒了') < 0) ringHelp(); }; $('rx').onclick = closeRing;
    $('rplay').onclick = () => { wake(); if (ring.wait) return; if (ring.left !== Infinity) { if (ring.left < 1) return; ring.left--; } ringPlay(); };
    $('rkeys').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); wake(); ringNote(+b.dataset.v); } }); $('rkeys').addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail === 0) ringNote(+b.dataset.v); });

    /* ----- 冒險主線：星空地圖碎片、走音怪的線索、騎龍追碎片、結尾合唱 ----- */
    const SH = [[[-2.5, -1.7], [-.9, -1.7], [-.6, -.7], [-1, .1], [-.5, .9], [-.8, 1.7], [-2.5, 1.7]], [[-.9, -1.7], [.9, -1.7], [.6, -.8], [1.05, 0], [.7, .8], [1, 1.7], [-.8, 1.7], [-.5, .9], [-1, .1], [-.6, -.7]], [[.9, -1.7], [2.5, -1.7], [2.5, 1.7], [1, 1.7], [.7, .8], [1.05, 0], [.6, -.8]]], SHX = [-1.65, 0, 1.65];
    const mapArt = crack => W.canvas(1000, 680, g => {
      const X = x => (x + 2.5) * 200, Y = y => (1.7 - y) * 200; g.fillStyle = '#ead9b0'; g.fillRect(0, 0, 1000, 680); for (let k = 0; k < 900; k++) { g.fillStyle = ['rgba(150,110,60,.07)', 'rgba(255,250,225,.12)'][k % 2]; g.beginPath(); g.arc(Math.random() * 1000, Math.random() * 680, 4 + Math.random() * 26, 0, 7); g.fill(); }
      g.strokeStyle = '#8a6334'; g.lineWidth = 7; g.strokeRect(22, 22, 956, 636); g.lineWidth = 2.5; g.strokeRect(38, 38, 924, 604);
      const st = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .48 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); g.stroke(); };
      g.setLineDash([16, 13]); g.lineWidth = 5; g.strokeStyle = '#a6543a'; g.beginPath(); g.moveTo(170, 430); g.quadraticCurveTo(330, 210, 500, 330); g.quadraticCurveTo(680, 470, 830, 250); g.stroke(); g.setLineDash([]);
      [[170, 430, '#8fae5a'], [500, 330, '#6fa6c9'], [830, 250, '#c79bd0']].forEach(([x, y, c]) => { g.strokeStyle = '#5a4022'; g.lineWidth = 5; g.fillStyle = c; g.beginPath(); g.ellipse(x, y + 40, 96, 34, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = '#a98a5c'; g.beginPath(); g.moveTo(x - 86, y + 54); g.quadraticCurveTo(x - 20, y + 150, x + 8, y + 158); g.quadraticCurveTo(x + 40, y + 120, x + 86, y + 54); g.quadraticCurveTo(x, y + 92, x - 86, y + 54); g.fill(); g.stroke(); st(x, y - 18, 46, '#f3c65a'); });
      g.strokeStyle = '#8a6334'; g.lineWidth = 2; [[90, 110], [260, 90], [410, 130], [620, 100], [760, 90], [920, 110], [90, 600], [370, 590], [640, 600], [910, 570], [300, 300], [660, 300]].forEach(([x, y], k) => st(x, y, 9 + k % 3 * 4, '#d9a441'));
      if (crack) { g.lineJoin = 'round'; [['#a06a1e', 13], ['#ffdf86', 6]].forEach(([c, w]) => { g.strokeStyle = c; g.lineWidth = w; [SH[0].slice(1, 6), [[.9, -1.7], [.6, -.8], [1.05, 0], [.7, .8], [1, 1.7]]].forEach(l => { g.beginPath(); l.forEach(p => g.lineTo(X(p[0]), Y(p[1]))); g.stroke(); }); }); }
    });
    const mapTex = W.tex(mapArt()), shards = SH.map((pt, k) => { const s = new T.Shape(pt.map(p => new T.Vector2(p[0] - SHX[k], p[1]))), geo = new T.ShapeGeometry(s), a = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < a.count; i++) uv.setXY(i, (a.getX(i) + SHX[k] + 2.5) / 5, (a.getY(i) + 1.7) / 3.4); const g = new T.Group(), m = new T.Mesh(geo, new T.MeshBasicMaterial({ map: mapTex, color: new T.Color(1.12, 1.06, .96), side: T.DoubleSide, fog: false })), h = W.glow('#ffd98a', 4.2, .4); h.material.fog = false; h.position.z = -.12; g.add(m, h); g.userData.h = h; g.visible = false; scene.add(g); return g; });
    $('mapE').src = mapArt(true).toDataURL('image/jpeg', .82);
    const ease = u => u * u * (3 - 2 * u), clamp1 = u => Math.max(0, Math.min(1, u)), aV = new T.Vector3(), aV2 = new T.Vector3(), aQ = new T.Quaternion();
    const hideShards = () => shards.forEach(g => { g.visible = false; g.scale.setScalar(1); g.rotation.set(0, 0, 0); });
    const quietUi = on => { ['jump', 'tip', 'stick', 'act', 'note', 'drake', 'reward'].forEach(k => $(k).hidden = true); $('hud').hidden = on; if (!on) $('jump').hidden = false; };
    // 把地圖排在鏡頭正前方；sp＝三塊分開多少
    function mapFacing(dist, dy, sp, s, wob) { cam.updateMatrixWorld(); cam.getWorldQuaternion(aQ); const tall = innerHeight > innerWidth, S_ = s * (tall ? .62 : .8); shards.forEach((g, k) => { g.visible = true; g.quaternion.copy(aQ); g.scale.setScalar(S_); g.position.copy(aV.set((SHX[k] + (k - 1) * sp) * S_, dy + (k === 1 ? -sp * .3 : sp * .2) + Math.sin(clock * 1.3 + k * wob) * .05, -dist).applyQuaternion(aQ)).add(cam.position); }); }

    /* 開場：地圖碎成三塊，飛向三座島 */
    const story = { on: false, t: 0, n: -1, tour: false, from: [] }, SAY = [[0, '這是星星的地圖'], [2.7, '啊，地圖碎了！星星忘了歌'], [6.7, '去三座島，把碎片找回來']];
    let capT; function caption(t) { clearInterval(capT); $('cap').hidden = !t; let n = 0; $('capT').textContent = ''; if (!t) return; capT = setInterval(() => { n++; $('capT').textContent = t.slice(0, n); if (n % 3 === 1) tone(pick(CHIRPS), 0, .08, .035); if (n >= t.length) clearInterval(capT); }, 55); }
    function openStory(tour) { hush(); dropStick(); intro = 1; quietUi(true); Object.assign(story, { on: true, t: 0, n: -1, tour, from: [] }); S.talk = { story: 1, l: {}, at: starPos(0) }; S.spot = null; tag = null; $('capX').hidden = false; }
    function closeStory() { story.on = false; hideShards(); caption(''); $('capX').hidden = true; S.talk = null; quietUi(false); try { ISLE3D.store.setItem('ocarina3d-story', 1); } catch (e) { } if (story.tour) { story.tour = false; openTour(); } else tip('拖曳畫面，走向星星', 5000); }
    function storyTick(dt) {
      const t0 = story.t, t = story.t += dt, tall = innerHeight > innerWidth; SAY.forEach(([at, s], k) => { if (t >= at && story.n < k) { story.n = k; caption(s); } });
      const u = ease(clamp1((t - 3.6) / 2.6)); cam.position.set(1, 9 + u * 7, 21 + u * 5); look.set(0, 9.4 - u * 9, u * -24); cam.lookAt(look);
      if (t0 < 2.7 && t >= 2.7) { [6, 4, 2].forEach((n, k) => tone(n, k * .09, .25, .14)); drum(0, false, .3); }
      if (t < 3.6) { mapFacing(6.4, tall ? .5 : .55, ease(clamp1((t - 2.7) / .7)) * .5, clamp1(t * 1.6), t < 2.7 ? 0 : 1.9); return; }
      if (!story.from.length) { story.from = shards.map(g => ({ p: g.position.clone(), s: g.scale.x })); [8, 5, 3].forEach((n, k) => bell(n, k * .3, .1)); }
      shards.forEach((g, k) => { const v = ease(clamp1((t - 3.6 - k * .3) / 2.5)), a = story.from[k], b = starPos(k); g.position.set(a.p.x + (b.x - a.p.x) * v, a.p.y + (b.y + 1 - a.p.y) * v + Math.sin(v * Math.PI) * 2.4, a.p.z + (b.z - a.p.z) * v); g.scale.setScalar(a.s * (1 - v * .3)); g.rotation.set(v * 5, v * 7, v * 3); g.visible = v < 1; if (v > .05 && v < 1 && Math.random() < .5) burst(g.position, 1); if (v === 1 && !a.end) { a.end = 1; burst(b, 26); } });
      if (t > 9.4) closeStory();
    }
    $('capX').onclick = () => { wake(); if (story.on) closeStory(); else if (fin.on) closeFin(); };

    /* 找到一塊碎片：從星星飄下來，停在男孩頭上 */
    const got = { i: -1, t: 0 }; function gotShard(i) { got.i = i; got.t = 0; }
    function gotTick(dt) { if (got.i < 0) return; const t = got.t += dt, g = shards[got.i], a = starPos(got.i), v = ease(clamp1(t / 1.6)), out = clamp1((t - 4) / .5); if (t - dt < 1.6 && t >= 1.6) { [3, 5, 8].forEach((n, k) => bell(n, k * .1, .09)); tip(`找到第 ${got.i + 1} 塊地圖`, 2600); later(() => tip(S.done < ISLE3D.max ? '星星橋亮了' : ISLE3D.bridgeTip(), 4000), 2700); } g.visible = true; g.position.set(a.x + (pos.x - a.x) * v, a.y + (boy.position.y + 2.75 - a.y) * v + Math.sin(t * 2.4) * .07, a.z + (pos.z - a.z) * v); g.scale.setScalar(.42 * Math.min(1, t * 3) * (1 - out)); g.rotation.set(0, Math.sin(t * 1.5) * .35 + (1 - v) * 6, 0); if (out === 1) { got.i = -1; hideShards(); } }

    /* 走音怪：偷偷跟著，靠近就躲起來，只留下腳印（故事大綱：第 9 島才現身） */
    const MB = [[-2.35, 4.7, .62, '#ffffff'], [5.1, -4, .66, '#a8d4c4'], [2.7, 4.7, .62, '#ffb8d4']], mons = MB.map(([x, z, s, c], i) => {
      const I = W.ISLES[i], y = W.bump(x, z), g = new T.Group(); W.kit(world.isles[i].g, i, 'Bush_Common', [W.at(x, z, s, i * 2, -.03)], c, i === 2); world.obstacles.push({ x: I.x + x, z: I.z + z, r: .5 });
      const fur_ = W.mat('#3a2a26', undefined, { roughness: .95 }), dot = W.mat('#7fa3a6'), b = W.mesh(new T.SphereGeometry(.3, 18, 14), fur_, g, 0, .82, 0); b.scale.set(1.15, .9, .8); [-1, 1].forEach(q => { const e = W.mesh(new T.ConeGeometry(.19, .95, 12), fur_, g, .2 * q, 1.42, 0); e.rotation.z = -.17 * q; e.scale.z = .6; for (let k = 0; k < 4; k++) W.mesh(new T.SphereGeometry(.022, 6, 5), dot, g, (.15 + k * .035) * q + (k % 2 ? .05 : -.04), 1.2 + k * .16, .1 - k * .018).scale.y = 1.9; });
      const eyes = [-1, 1].map(q => { const e = W.mesh(new T.SphereGeometry(.085, 14, 10), new T.MeshBasicMaterial({ color: '#ffb52e' }), g, .15 * q, .92, .2); e.scale.set(1.25, .8, .5); W.mesh(new T.SphereGeometry(.03, 8, 6), new T.MeshBasicMaterial({ color: '#2a1512' }), e, 0, 0, .075).scale.y = 2; return e; });
      g.position.set(I.x + x, y, I.z + z - .72); scene.add(g);
      const ft = new T.Group(); scene.add(ft); const fg = new T.CircleGeometry(.1, 14), fm = new T.MeshBasicMaterial({ color: '#7fd0d8', transparent: true, opacity: 0, depthWrite: false }); for (let k = 0; k < 9; k++) { const u = k / 8, fx = x + .5 + u * 1.5 * (i ? -1 : 1) + (k % 2 ? .13 : -.13) * .4, fz = z + .5 + u * 1.1 + (k % 2 ? .13 : -.13), f = new T.Mesh(fg, fm); f.rotation.set(-1.57, 0, i ? .9 : -.9); f.scale.set(.75, 1.35, 1); f.position.set(I.x + fx, W.bump(fx, fz) + .05, I.z + fz); ft.add(f); }
      const l = { i, x: x + (i ? -.7 : .7), z: z + .8, h: 1.5, n: '小腳印', f: 8 + i, id: 'mon' + i, r: 1.6, hide: true }; world.labels.push(l); return { g, eyes, fm, l, k: 1, hid: false, y };
    });
    Object.assign(TALK, { mon0: { first: ['咦，好小的腳印。', '是誰剛剛躲在這裡？'] }, mon1: { first: ['又是一樣的腳印。', '有人一直跟在我們後面。'] }, mon2: { first: ['腳印停在這裡，還有歌聲。', '音走掉了，可是唱得好用力。'] } });
    const OFF = { x1: 523.25 * 1.045, x3: 659.25 * .955, x5: 783.99 * 1.04, x4: 698.46 * .97 }; Object.assign(FREQ, OFF); let humT = 9; const hum = (v = .05, at = 0) => ['x1', 'x3', 'x5', 'x4', 'x1'].forEach((n, k) => tone(n, at + k * .38, .42, v));
    function monTick(dt) {
      const free = S.playing && !S.quiz && !S.talk && !ride.on; humT -= dt; if (free && here >= 0 && humT < 0) { humT = 34 + Math.random() * 14; if (here <= S.done && !cross && !S.mute) hum(.028); }
      mons.forEach((m, i) => { const d = Math.hypot(pos.x - m.g.position.x, pos.z - m.g.position.z); if (!m.hid && d < 2.7 && free) { m.hid = true; m.l.hide = false; hum(.05, .15); burst(aV.copy(m.g.position).setY(1.3), 5); if (!m.told && !ISLE3D.hiding()) { m.told = 1; tip('有人躲起來了', 2200); } } else if (m.hid && d > 9) { m.hid = false; m.l.hide = true; } m.k += ((m.hid ? 0 : 1) - m.k) * Math.min(1, dt * (m.hid ? 9 : 1.6)); m.g.visible = m.k > .03 && !story.on; m.g.position.y = m.y - (1 - m.k) * 2; m.g.rotation.z = Math.sin(clock * 1.1 + i) * .05 * m.k; m.g.rotation.y = Math.atan2(pos.x - m.g.position.x, pos.z - m.g.position.z) * .4; const bl = (clock * .4 + i * .3) % 1 > .96 ? .1 : .8; m.eyes.forEach(e => e.scale.y = bl); m.fm.opacity += ((m.hid ? .62 + Math.sin(clock * 3) * .14 : 0) - m.fm.opacity) * Math.min(1, dt * 4); });
    }

    /* 騎龍：碎片被風吹走。按高的音往上飛、低的音往下飛，連起來是〈小星星〉 */
    const RC0 = W.V(0, 0, -29), RX = 25, RZ = 50, RY = n => 5.6 + (n - 1) * .98, GAP = [1.75, 1.4, 1.15], RV = 5.2, ride = { on: false, a: 0, s: 0, y: 8, n: 3, ph: 0, gates: [], fl: 0, wait: 0, wind: 0, miss: 0, keep: false };
    const rp = (s, o) => { const a = -1.9 - s / 38; return o.set(RC0.x + Math.cos(a) * RX, 0, RC0.z + Math.sin(a) * RZ); }, tanA = s => { const a = -1.9 - s / 38; return Math.atan2(Math.sin(a) * RX, -Math.cos(a) * RZ); }, slen = s => { const a = -1.9 - s / 38; return Math.hypot(Math.sin(a) * RX, Math.cos(a) * RZ) / 38; };
    const adv = (s, d) => { for (let k = 0; k < 8; k++) s += d / 8 / slen(s); return s; };
    const gGeo = new T.TorusGeometry(.78, .075, 10, 40), numT = [1, 2, 3, 4, 5, 6].map(n => W.tex(W.canvas(128, 128, g => { g.font = '600 96px Huninn,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 12; g.lineJoin = 'round'; g.strokeStyle = '#5a3a20'; g.fillStyle = '#fff3cf'; ISLE3D.paint(g, n, 64, 64, 70, true); }))), pool = Array.from({ length: 4 }, () => { const g = new T.Group(), m = new T.Mesh(gGeo, new T.MeshBasicMaterial({ color: '#ffc861', transparent: true, fog: false })), h = W.glow('#ffc861', 2.6, .3), n = new T.Sprite(new T.SpriteMaterial({ map: numT[0], transparent: true, depthWrite: false, fog: false })); n.scale.setScalar(.95); g.add(m, h, n); g.visible = false; scene.add(g); return { g, m, h, n }; });
    const windP = Array.from({ length: 12 }, () => { const m = new T.Mesh(new T.PlaneGeometry(2.4, .035), new T.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: .4, depthWrite: false, side: T.DoubleSide, fog: false })); m.visible = false; scene.add(m); return m; });
    function blowAway() { S.wind = 1; try { ISLE3D.store.setItem('ocarina3d-wind', 1); } catch (e) { } hush(); dropStick(); quietUi(true); hideShards(); Object.assign(ride, { wind: .001, on: false }); S.talk = { ride: 1, l: {}, at: starPos(2) }; S.spot = null; tag = null; caption('風把最後一塊吹走了！'); [8, 6, 5, 3].forEach((n, k) => tone(n, k * .11, .3, .1)); }
    function windTick(dt) { const t = ride.wind += dt, g = shards[2], a = starPos(2), v = ease(clamp1((t - .8) / 2.2)); g.visible = true; g.scale.setScalar(.5); g.position.set(a.x + v * 13 + Math.sin(t * 5) * .3, a.y + .4 + Math.min(1, t) * .6 + v * 7, a.z + 1 - v * 9); g.rotation.set(t * 1.2, t * 3 * v, Math.sin(t * 6) * .5); cam.position.set(a.x + 1.5, 4.4, a.z + 11.5); look.set(a.x + 1 + v * 4, 2.6 + v * 3.4, a.z - v * 3); pos.x += (a.x - 1.2 - pos.x) * Math.min(1, dt * 3); pos.z += (a.z + 2.9 - pos.z) * Math.min(1, dt * 3); if (t > 2.4 && !ride.said) { ride.said = 1; caption(stageOf() === 3 ? '飛天龍，我們追上去' : '星星的光，喚來了飛天龍'); hop = 1; } if (t > 5) { ride.wind = 0; ride.said = 0; openRide(); } }
    function openRide() {
      hush(); caption(''); quietUi(true); Object.assign(ride, { on: true, s: 0, y: RY(3), n: 3, ph: 0, wait: 0, miss: 0, fl: 0 }); S.talk = S.talk && S.talk.ride ? S.talk : { ride: 1, l: {}, at: starPos(2) }; stg = 3; skin(); $('ride').hidden = false; ridePhrase(1.6); let seen = 0; try { seen = +ISLE3D.store.getItem('ocarina3d-ride'); } catch (e) { } if (!seen) { $('help5').hidden = false; $('ok5').focus({ preventScroll: true }); }
      ride.cp = rp(-2, new T.Vector3()).setY(9); ride.lk = rp(1.5, new T.Vector3()).setY(8);
    }
    function closeRide() { ride.on = false; ride.wind = 0; ride.said = 0; hush(); caption(''); hideShards(); pool.forEach(p => p.g.visible = false); windP.forEach(m => m.visible = false); $('ride').hidden = $('help5').hidden = true; stg = stageOf(); skin(); elf.visible = true; (world.far || []).forEach(m => { if (m.userData.ry !== undefined) m.rotation.y = m.userData.ry; m.visible = true; }); S.talk = null; S.spot = null; S.armed = false; quietUi(false); boy.rotation.set(0, face, 0); boy.userData.legs.forEach(l => l.rotation.x = 0); cam.position.set(pos.x, 5, pos.z + 7); if (S.done === 3 && S.ended) $('end').hidden = true; }
    // 一句三、四個音：先唱一遍，圈圈跟著亮，再飛過去
    function ridePhrase(lead) { const m = OLD[ride.ph]; hush(); newBus(); const o = sbus || bus, D = .46; m.forEach((n, k) => { tone(n, lead * .25 + k * D, D * .95, .2, o); later(() => { if (pool[k]) pool[k].p = 1; }, (lead * .25 + k * D) * 1000); }); ride.fail = false; let s = adv(ride.s, RV * (lead + m.length * D + .9)); ride.gates = m.map((n, k) => { const g = { n, s, done: false, p: pool[k] }; s = adv(s, RV * GAP[S.lv]); return g; }); pool.forEach((p, k) => { const g = ride.gates[k]; p.g.visible = !!g; p.p = 0; if (!g) return; rp(g.s, p.g.position).setY(RY(g.n)); p.g.rotation.set(0, tanA(g.s), 0); p.n.material.map = numT[g.n - 1]; p.n.material.opacity = S.lv ? 0 : 1; p.m.material.color.set('#ffc861'); p.m.material.opacity = 1; p.g.scale.setScalar(1); }); rideUi('聽，再跟著飛'); }
    function rideUi(t) { if (t) $('rideQ').textContent = t; $('rideP').innerHTML = OLD.map((_, k) => starSvg(k < ride.ph)).join(''); $('rideP').setAttribute('aria-label', `飛完 ${ride.ph} 句，共 ${OLD.length} 句`); const nx = ride.gates.find(g => !g.done); [...$('rideK').children].forEach(b => { b.classList.toggle('on', +b.dataset.v === ride.n); b.classList.toggle('hint', !S.lv && !!nx && +b.dataset.v === nx.n && nx.n !== ride.n); }); }
    function rideNote(n) { if (!ride.on || ride.done || !$('help5').hidden || n < 1 || n > 6) return; ride.n = n; if (!ISLE3D.blew()) tone(n, 0, .45, .22); ride.fl = 1; rideUi(); }
    function rideTick(dt) {
      const held = !$('help5').hidden, tall = innerHeight > innerWidth; if (!held) ride.s = adv(ride.s, RV * dt); const s = ride.s; ride.y += (RY(ride.n) - ride.y) * Math.min(1, dt * 5.5); ride.fl = Math.max(0, ride.fl - dt * 1.5);
      const ang = tanA(s), k = 1.05, t = clock, y = ride.y + Math.sin(t * 2) * .07, climb = (RY(ride.n) - ride.y) * .16; rp(s, aV); dragon.visible = true; dragon.scale.setScalar(k); dragon.position.set(aV.x, y - .9, aV.z); dragon.rotation.set(.62 - climb, ang, Math.sin(t * 1.7) * .06, 'YXZ'); dW.forEach(([a, q]) => { a.rotation.z = q * (.25 + Math.sin(t * (7 + ride.fl * 6)) * .6); a.rotation.y = q * .2; }); dH.rotation.set(-.5 + climb * .5, 0, 0); dL.forEach(q => q.rotation.x = .9); egg.visible = false;
      aV2.set(0, .74, -.5).multiplyScalar(k).applyEuler(dragon.rotation).add(dragon.position); boy.position.copy(aV2); boy.rotation.set(.12 - climb * .5, ang, 0, 'YXZ'); boy.userData.legs.forEach(l => l.rotation.x = -1.35); boy.userData.arms.forEach(a => a.rotation.x = -.9); elf.visible = false; (world.far || []).forEach(m => { if (m.userData.ry === undefined) m.userData.ry = m.rotation.y; m.rotation.y = Math.atan2(cam.position.x - m.position.x, cam.position.z - m.position.z); m.visible = m.position.distanceTo(cam.position) > 26; });
      // 鏡頭：在龍的後上方，圈圈從旁邊依序靠近
      const fx = Math.sin(ang), fz = Math.cos(ang), rx = fz, rz = -fx, low = innerHeight < 480, bk = tall ? 8.2 : low ? 11.5 : 9, sd = tall ? -.7 : -2.2, my = RY(3.5); v3.set(aV.x - fx * bk + rx * sd, my + 1.2 + (ride.y - my) * (tall ? .3 : .5), aV.z - fz * bk + rz * sd); ride.cp.lerp(v3, Math.min(1, dt * 6)); v3.set(aV.x + fx * 7 + rx * (tall ? -.45 : -.8), my + (tall ? -.45 : low ? -.35 : -.5) + (ride.y - my) * (tall ? .2 : .5), aV.z + fz * 7 + rz * (tall ? -.45 : -.8)); ride.lk.lerp(v3, Math.min(1, dt * 6)); cam.position.copy(ride.cp); look.copy(ride.lk);
      const sg = shards[2]; sg.visible = true; const ahead = ride.done ? Math.max(.2, 9 - (ride.done += dt) * 5) : 21 - ride.ph * 3; rp(adv(s, ahead), sg.position).setY(ride.done ? sg.position.y + (y + 1.2 - sg.position.y) * Math.min(1, dt * 3) : my + 1.6 + Math.sin(t * 1.3) * 1.3); if (ride.done) sg.position.y = ride.sy += (y + 1.6 - ride.sy) * Math.min(1, dt * 3); else ride.sy = sg.position.y; sg.scale.setScalar(.8); sg.rotation.set(Math.sin(t * 3) * .4, ang + Math.PI + Math.sin(t * 2) * .7, Math.sin(t * 2.3) * .3);
      windP.forEach((m, j) => { const q = (j * .37 + t * (.5 + j % 3 * .12)) % 1, off = (j % 2 ? 1 : -1) * (2 + j % 5 * .9); m.visible = !calm; m.position.set(aV.x + fx * (14 - q * 24) + rx * off, 4.6 + j * .62, aV.z + fz * (14 - q * 24) + rz * off); m.rotation.set(0, ang + 1.571, 0); m.material.opacity = Math.sin(q * Math.PI) * .32; });
      if (Math.random() < .3) burst(aV2.set(dragon.position.x - fx, y - .4, dragon.position.z - fz), 1);
      ride.gates.forEach(g => { const p = g.p; p.p = Math.max(0, (p.p || 0) - dt * 1.6); p.h.material.opacity = .22 + p.p * .7; if (g.done) { p.g.scale.setScalar(p.g.scale.x + (g.ok ? dt * 3 : 0)); p.m.material.opacity = Math.max(0, p.m.material.opacity - dt * 2); p.n.material.opacity = Math.min(p.n.material.opacity, p.m.material.opacity); p.h.material.opacity *= p.m.material.opacity; return; } p.g.scale.setScalar(1 + p.p * .3);
        if (s >= g.s) { g.done = true; g.ok = Math.abs(ride.y - RY(g.n)) < .5; if (g.ok) { if (!ISLE3D.mic()) bell(g.n, 0, .13); burst(p.g.position, 16); petHop = 1; } else { ride.fail = true; ride.miss++; p.m.material.color.set('#9a93b8'); if (!ISLE3D.mic()) drum(0, false, .18); if (S.lv) { p.n.material.opacity = 1; } } rideUi(g.ok ? pick(['飛過去了', '好準', '抓到音了']) : `這個圈是 ${g.n}`); } });
      if (ride.gates.length && !ride.done && ride.gates.every(g => g.done)) { ride.gates = []; if (ride.fail) { rideUi('差一點，這句再飛一次'); later(() => ridePhrase(.9), 1000); } else { ride.ph++; rideUi(`第 ${ride.ph} 句連起來了`); [1, 3, 5].forEach((n, j) => bell(n, .15 + j * .09, .07)); if (ride.ph < OLD.length) later(() => ridePhrase(.9), 1000); else { ride.done = .001; $('rideK').style.visibility = 'hidden'; rideUi('抓到最後一塊了！'); later(rideDone, 2600); } } }
    }
    function rideDone() { ISLE3D.candy('isle3-ride'); const first = S.done < 3; ride.done = 0; $('rideK').style.visibility = ''; closeRide(); S.wind = 0; try { ISLE3D.store.removeItem('ocarina3d-wind'); } catch (e) { } if (first) { S.done = 3; S.armed = false; save(); hud(); } openFin(); }
    $('rideK').innerHTML = [1, 2, 3, 4, 5, 6].map(n => `<button class="btn" data-v="${n}">${ISLE3D.key(n)}</button>`).join(''); $('rideK').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); wake(); rideNote(+b.dataset.v); } }); $('rideK').addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail === 0) rideNote(+b.dataset.v); });
    $('ok5').onclick = () => { wake(); $('help5').hidden = true; try { ISLE3D.store.setItem('ocarina3d-ride', 1); } catch (e) { } if (ride.on) ridePhrase(1.2); }; $('rideH').onclick = () => { if (ride.done) return; hush(); $('help5').hidden = false; }; $('rideX').onclick = closeRide;
    addEventListener('keydown', e => { if (!ride.on || e.repeat) return; if (+e.key) rideNote(+e.key); else if (e.key === 'ArrowUp') rideNote(ride.n + 1); else if (e.key === 'ArrowDown') rideNote(ride.n - 1); });

    /* 結尾：地圖拼好，三顆星星輪唱、合唱，遠遠的有人跟著哼 */
    const fin = { on: false, t: 0, n: -1 }, FB = .4, FL = OLD.map(m => m.length < 4 ? 4 : 4).reduce((a, b) => a + b, 0) * FB, FSAY = [[0, '地圖拼好了'], [3, '三顆星星，一起唱'], [3.4 + FL, '遠遠的，有人跟著哼']];
    function openFin() { hush(); newBus(); quietUi(true); Object.assign(fin, { on: true, t: 0, n: -1 }); S.talk = { fin: 1, l: {}, at: starPos(2) }; S.spot = null; tag = null; $('capX').hidden = false; [1, 3, 5, 8].forEach((n, k) => bell(n, .9 + k * .12, .1)); const o = sbus || bus; let b = 0; OLD.forEach((m, j) => { [1, 4, 4, 5].slice(j, j + 1).forEach(c => { tone(c, 3 + b * FB, FB * 3.6, .06, o); }); m.forEach((n, k) => { const at = 3 + b * FB; tone(n, at, FB * (k === m.length - 1 && m.length < 4 ? 1.8 : .92), .17, o); if (j > 0) bell(n, at, .05, o); later(() => { const q = j < 3 ? [j] : [0, 1, 2]; q.forEach(i => { fin.p[i] = 1; burst(starPos(i), 9); }); }, at * 1000); b += k === m.length - 1 && m.length < 4 ? 2 : 1; }); }); later(() => hum(.06), (3.6 + FL) * 1000); fin.p = [0, 0, 0]; }
    function closeFin() { fin.on = false; hush(); hideShards(); caption(''); $('capX').hidden = true; S.talk = null; quietUi(false); S.ended = true; S.armed = false; $('end').hidden = false; }
    function finTick(dt) { const t = fin.t += dt; FSAY.forEach(([at, s], k) => { if (t >= at && fin.n < k) { fin.n = k; caption(s); } }); const u = ease(clamp1((t - 2) / 3)), tall = innerHeight > innerWidth, a = .25 + t * .018; cam.position.set(Math.sin(a) * (tall ? 34 : 26), 19 + u * 4, 14 + Math.cos(a) * 8); look.set(1, tall ? 1 : 0, -27); cam.lookAt(look); mapFacing(7.2, tall ? 2.3 * u : 1.55 * u, (1 - ease(clamp1(t / 1.1))) * 1.4, 1 - u * .5, 0); shards.forEach(g => g.userData.h.material.opacity = .3 + .3 * Math.max(0, 1 - Math.abs(t - 1.2))); fin.p.forEach((p, i) => { fin.p[i] = Math.max(0, p - dt * 2); world.isles[i].star.scale.setScalar(1 + fin.p[i] * .6); world.isles[i].starGlow.material.opacity = .7 + fin.p[i] * .3; }); if (t > FL + 7) closeFin(); }

    function advTick(dt) { gotTick(dt); monTick(dt); if (story.on) storyTick(dt); else if (ride.wind) windTick(dt); else if (ride.on) rideTick(dt); else if (fin.on) finTick(dt); }
    const closeAdv = () => { if (story.on) { story.tour = false; closeStory(); } else if (fin.on) { closeFin(); } else if (ride.on || ride.wind) closeRide(); };

    /* 石陣的指法圖（6 孔，依教材「基本指法 1-1」）：預設收起來；只在看得到數字時提示，否則顯示剛吹的音 */
    const FING6 = [[1, 1, 1, 1, 1, 1], [1, 0, 1, 1, 1, 1], [1, 1, 1, 0, 1, 1], [1, 0, 1, 0, 1, 1], [0, 0, 1, 1, 1, 1], [0, 0, 1, 0, 1, 1]], FH = [[10, 9], [20, 9], [10, 18], [20, 18], [5, 30], [25, 30]]; let fOn = false; try { fOn = ISLE3D.store.getItem('ocarina3d-fing') === '1'; } catch (e) { }
    const fingSvg = p => `<svg viewBox="0 0 30 35"><circle cx="15" cy="14" r="12.5"/>${FH.map((q, k) => `<circle cx="${q[0]}" cy="${q[1]}" r="${k < 4 ? 3.2 : 3.6}"${p[k] ? ' class="f"' : ''}/>`).join('')}</svg>`;
    function fingUi() { const m = OLD[ring.ph] || [], d = ring.demo, see = ISLE3D.ear() ? false : d >= 0 ? S.lv < 2 || d === 0 : !ring.wait && (!S.lv || S.lv === 2 && !ring.k), n = see ? m[d >= 0 ? d : ring.k] : ring.last; $('fing').setAttribute('aria-pressed', fOn); $('fingI').innerHTML = fOn ? fingSvg(FING6[(n || 1) - 1]) : ''; $('fingN').textContent = fOn ? ISLE3D.say(n || 1) : '看指法'; }
    $('fing').onclick = () => { wake(); fOn = !fOn; try { ISLE3D.store.setItem('ocarina3d-fing', fOn ? 1 : 0); } catch (e) { } fingUi(); };

    /* ----- 不擋視線：星星或燈柱擋在鏡頭和男孩中間時，先縮起來 ----- */
    const hiders = world.isles.map(o => ({ o: o.star.parent, r: 1.25 })).concat(world.poles.map(o => ({ o, r: .55 }))), hv = new T.Vector3();
    function hideTick(dt) { { const h = !S.playing || !!S.quiz || !!S.talk; if ($('guide').hidden !== h) $('guide').hidden = h; } hiders.forEach(h => { h.o.getWorldPosition(hv); const u = (cam.position.z - hv.z) / Math.max(.1, cam.position.z - pos.z), lx = cam.position.x + (pos.x - cam.position.x) * u, on = S.playing && !S.quiz && (care.on ? hv.distanceTo(cam.position) < 11 : u > .15 && u < .93 && Math.min(Math.abs(hv.x - lx), Math.abs(hv.x - cam.position.x - (ISLE3D.seek.fx(pos.x) - cam.position.x) * u)) < h.r + (h.on ? .35 : 0)); h.on = on; h.k = (h.k === undefined ? 1 : h.k) + ((on ? 0 : 1) - (h.k === undefined ? 1 : h.k)) * Math.min(1, dt * 7); h.o.scale.set(1, Math.max(.02, h.k), 1); const vis = h.k > .06 && !ring.on; if (h.o.visible !== vis) h.o.visible = vis; }); }

    /* ----- 陶笛精靈說明：說明打開時站出來，用和毛球精靈一樣的輕短音說話 ----- */
    const GUIDES = ['help', 'help2', 'help3', 'help4', 'help5', 'tour'].concat($('help6') ? 'help6' : [], ISLE3D.helps || []), CHIRPS = [5, 6, 8], calmText = matchMedia('(prefers-reduced-motion:reduce)').matches; let vOn = true, sayT = 0; try { vOn = ISLE3D.store.getItem('ocarina3d-voice') !== '0'; } catch (e) { }
    function hushElf() { clearTimeout(sayT); $('teller').classList.remove('talk'); document.querySelectorAll('.ch.off').forEach(c => c.classList.remove('off')); }
    function letters(p) { const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), l = []; while (w.nextNode()) if (!w.currentNode.parentNode.classList.contains('ch') && w.currentNode.data.trim()) l.push(w.currentNode); l.forEach(n => { const f = document.createDocumentFragment(); [...n.data].forEach(c => { const e = document.createElement('span'); e.className = 'ch'; e.textContent = c; f.append(e); }); n.replaceWith(f); }); return [...p.querySelectorAll('.ch')].filter(c => c.textContent.trim()); }
    function puff(k) { const e = document.createElement('i'); e.className = 'puff'; e.innerHTML = '<svg viewBox="0 0 24 24"><path d="M14 17V4c1 3 5 3 5 7"/><ellipse class="f" cx="10" cy="17.5" rx="4.5" ry="3.5"/></svg>'; e.style.left = `calc(50% + ${22 + k % 3 * 13}px)`; $('teller').append(e); e.onanimationend = () => e.remove(); }
    function elfSay(id) {
      hushElf(); if (!vOn) return; const q = []; (id === 'tour' ? [$('tourT')] : [...$(id).querySelectorAll('p')]).forEach(p => { const l = letters(p); l.forEach((e, k) => q.push({ e, end: k === l.length - 1 })); });
      if (!calmText) q.forEach(o => o.e.classList.add('off')); $('teller').classList.add('talk'); let k = 0;
      const step = () => { if (k >= q.length) return $('teller').classList.remove('talk'); const o = q[k++]; o.e.classList.remove('off'); if (k % 3 === 1) { tone(pick(CHIRPS), 0, .08, .035); if (k % 6 === 1 && !calmText) puff(k); } sayT = setTimeout(step, o.end ? 380 : 55); }; sayT = setTimeout(step, 250);
    }
    function voiceUi() { $('voice').setAttribute('aria-pressed', vOn); $('voice').innerHTML = `<svg viewBox="0 0 24 24"><path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15" r="2.5"/>${vOn ? '' : '<path d="M3 3l18 18"/>'}</svg>`; }
    let guide = null; function guideSync() { const id = GUIDES.find(k => !$(k).hidden) || null; if (id === guide) return; guide = id; elf.visible = !id; document.body.classList.toggle('guiding', !!id); if (!id) { $('teller').hidden = true; hushElf(); return; } $(id).append($('teller')); $('teller').hidden = false; voiceUi(); elfSay(id); }
    const watch = new MutationObserver(guideSync); GUIDES.forEach(k => watch.observe($(k), { attributes: true, attributeFilter: ['hidden'] }));
    $('voice').onclick = () => { wake(); vOn = !vOn; try { ISLE3D.store.setItem('ocarina3d-voice', vOn ? 1 : 0); } catch (e) { } voiceUi(); if (vOn) elfSay(guide); else hushElf(); };

    /* ----- 第一次使用導覽：三張圖，之後按「？」再看 ----- */
    const TOUR = ['按住畫面，拖曳就能走', '跟著羅盤，找到星星', '出現按鈕，就按一下']; let tn = 0;
    function tourUi() { [...document.querySelectorAll('#tour .pic')].forEach((e, k) => e.toggleAttribute('hidden', k !== tn)); $('tourT').textContent = TOUR[tn]; $('tourD').innerHTML = TOUR.map((_, k) => `<i class="${k === tn ? 'on' : ''}"></i>`).join(''); $('tourN').textContent = tn < TOUR.length - 1 ? '下一步' : '出發'; $('tourS').style.visibility = tn < TOUR.length - 1 ? '' : 'hidden'; }
    function openTour() { if (S.quiz || S.talk) return; dropStick(); tn = 0; tourUi(); $('tour').hidden = false; }
    function endTour() { $('tour').hidden = true; try { ISLE3D.store.setItem('ocarina3d-tour', 1); } catch (e) { } }
    $('tourN').onclick = () => { wake(); if (++tn < TOUR.length) { tourUi(); elfSay('tour'); } else endTour(); }; $('tourS').onclick = endTour; $('guide').onclick = () => { wake(); openTour(); };

    /* ----- 星光草：走過去會唱歌，由低到高會開花 ----- */
    const GN = [1, 5, 2, 3, 6], RANK = [0, 3, 1, 2, 4], gState = GN.map(() => ({ in: false, p: 0 })), numS = GN.map(n => { const c = W.canvas(128, 128, g => { g.font = '500 92px Huninn,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ffb83c'; g.shadowBlur = 16; g.fillStyle = '#fff6da'; ISLE3D.paint(g, n, 64, 64, 70); ISLE3D.paint(g, n, 64, 64, 70); }); const m = new T.Sprite(new T.SpriteMaterial({ map: W.tex(c), transparent: true, opacity: 0, depthWrite: false })); scene.add(m); return m; }); let order = 0;
    function grassTick(dt) {
      world.glowgrass.forEach((h, k) => { const x = W.ISLES[0].x + h.position.x, z = W.ISLES[0].z + h.position.z, d = Math.hypot(pos.x - x, pos.z - z), g = gState[k]; if (S.playing && !S.quiz && !S.talk) { if (d < 1.15 && !g.in) { g.in = true; g.p = 1; bell(GN[k], 0, .12); tone(GN[k], 0, .5, .09); burst(W.V(x, 1.2, z), 6); { const q = RANK[k]; order = q === order ? order + 1 : q === order - 1 ? order : q === 0 ? 1 : 0; } if (order === 5) { order = 0; S.secret = true; later(() => { [1, 2, 3, 5, 6, 8].forEach((n, j) => bell(n, j * .11, .1)); gState.forEach(q => q.p = 2.2); world.glowgrass.forEach(q => burst(W.V(W.ISLES[0].x + q.position.x, 1.3, W.ISLES[0].z + q.position.z), 24)); bloom = 1; tip('草地為你唱歌了', 3600); ISLE3D.candy('isle1-grass'); }, 500); } } if (d > 1.7) g.in = false; } g.p = Math.max(0, g.p - dt * .8); const p = Math.min(1, g.p); h.scale.setScalar(1 + .25 * p * Math.abs(Math.sin(clock * 9))); h.rotation.z = Math.sin(clock * 1.7 + k) * .05; h.userData.gl.material.opacity = .22 + .65 * p; const n = numS[k]; n.position.set(x, 1.9 + (1 - p) * .9, z); n.scale.setScalar(.95); n.material.opacity = Math.min(1, p * 1.8); });
    }
    let bloom = 0;
    /* 背景音樂：很輕的音樂盒，答題時安靜 */
    let nextB = 0, bi = 0; function bgm() { if (!ac || S.mute || !S.playing) return; const quiet = S.quiz || S.talk || cross || ISLE3D.hiding(); music.gain.setTargetAtTime(quiet ? 0 : 1, ac.currentTime, .15); if (ac.currentTime + .3 < nextB) return; if (nextB < ac.currentTime) nextB = ac.currentTime + .2; const c = BARS[Math.floor(bi / 8) % 4], at = nextB - ac.currentTime; if (bi % 8 === 0) bell(c[0] * 2, at, .035, music); if (bi % 2 === 0 || Math.random() > .6) bell(c[1 + (bi * 5 + (bi >> 3)) % 3] * 2, at, .014, music); nextB += .42; bi++; }
    const spk = on => `<svg viewBox="0 0 24 24"><path d="M9 18V6l10-2v11"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="15" r="2.5"/>${on ? '' : '<path d="M3 3l18 18"/>'}</svg>`; $('mute').innerHTML = spk(1); $('mute').onclick = () => { wake(); S.mute = !S.mute; music.gain.setTargetAtTime(S.mute ? 0 : 1, ac.currentTime, .1); $('mute').innerHTML = spk(!S.mute); $('mute').setAttribute('aria-pressed', !S.mute); };
    const setLv = v => { S.lv = v; document.querySelectorAll('.lv button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.lv === v)); }; document.querySelector('.lv').onclick = e => { const b = e.target.closest('button'); if (b) { setLv(+b.dataset.lv); save(); } }; setLv(S.lv);
    const starPos = i => W.V(W.ISLES[i].x + W.ISLES[i].star[0], 2.5, W.ISLES[i].z + W.ISLES[i].star[1]);

    /* ----- 光點 ----- */
    const PN = 160, pp = new Float32Array(PN * 3).fill(-99), pv = Array.from({ length: PN }, () => [0, 0, 0, 0]), pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3));
    const pts = new T.Points(pg, new T.PointsMaterial({ map: W.glow('#fff', 1).material.map, color: '#ffe08a', size: .55, transparent: true, depthWrite: false, blending: T.AdditiveBlending })); pts.frustumCulled = false; scene.add(pts); let pi = 0;
    function burst(p, n) { for (let k = 0; k < n; k++) { const i = pi++ % PN, a = Math.random() * 6.28, s = 1 + Math.random() * 4; pp.set([p.x, p.y, p.z], i * 3); pv[i] = [Math.cos(a) * s, 1 + Math.random() * 4, Math.sin(a) * s, 1.6]; } }

    /* ----- 介面 ----- */
    const starSvg = on => `<svg class="${on ? 'on' : ''}" viewBox="0 0 24 24"><path d="M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2 6.4 20.3l1.2-6.3L3 9.6l6.3-.8z"/></svg>`;
    function hud() { $('prog').innerHTML = [0, 1, 2].map(i => starSvg(i < S.done)).join(''); $('prog').setAttribute('aria-label', `已點亮 ${S.done} 座島`); }
    // 羅盤：前方是正中央，星星與夥伴依方向排列
    const cpS = 78; function compass() {
      if (!S.playing || S.quiz || S.talk) { $('compass').hidden = true; return; } $('compass').hidden = false; const T_ = [], k = ISLE3D.aim(S.done); const go_ = ISLE3D.goal(); if (go_ || ISLE3D.more(S.done) && !ISLE3D.seek.hid(ISLE3D.aim(S.done))) T_.push(['cs', go_ ? go_ : !S.done && S.heard ? W.V(.1, 0, -5.6) : starPos(k)]); const l = ISLE3D.seek.ask(here) || world.labels.find(q => q.pet && q.i === Math.max(0, here)); if (l) T_.push(['cp', W.V(W.ISLES[l.i].x + l.x, 0, W.ISLES[l.i].z + l.z)]); ['cs', 'cp'].forEach(id => { const q = T_.find(x => x[0] === id), e = $(id); e.hidden = !q; if (!q) return; const dx = q[1].x - pos.x, dz = q[1].z - pos.z, a = Math.atan2(dx, -dz), x = Math.max(-1, Math.min(1, a / 1.5)), n = Math.round(Math.hypot(dx, dz) * 1.4); e.style.transform = `translateX(${x * cpS}px)`; e.style.opacity = Math.abs(a) > 1.5 ? .5 : 1; if (e.dataset.n != n) { e.dataset.n = n; e.lastElementChild.textContent = n + ' 步'; } }); { const a = $('cs').hidden || $('cp').hidden ? 99 : Math.abs(new DOMMatrix($('cs').style.transform).e - new DOMMatrix($('cp').style.transform).e); $('cp').lastElementChild.style.visibility = a < 44 ? 'hidden' : ''; }
    }
    let tipT; function tip(t, ms) { $('tip').textContent = t; $('tip').hidden = false; clearTimeout(tipT); if (ms) tipT = setTimeout(() => $('tip').hidden = true, ms); }
    let hop = 0, tag = null, intro = 1;
    const c = $('c'); let pid = null, ox = 0, oy = 0;
    c.addEventListener('pointerdown', e => { if (!S.playing || S.quiz || S.talk || pid !== null) return; pid = e.pointerId; try { c.setPointerCapture(pid); } catch (x) { } ox = e.clientX; oy = e.clientY; downT = performance.now(); far = 0; $('stick').hidden = !!cross; $('stick').style.left = ox + 'px'; $('stick').style.top = oy + 'px'; $('stick').firstElementChild.style.transform = ''; });
    c.addEventListener('pointermove', e => { if (e.pointerId !== pid || S.quiz || S.talk) return; far = Math.max(far, Math.hypot(e.clientX - ox, e.clientY - oy)); if (cross && far < 14) return; $('stick').hidden = false; let x = (e.clientX - ox) / 46, y = (e.clientY - oy) / 46; const d = Math.hypot(x, y); if (d > 1) { x /= d; y /= d; } input.x = d < .15 ? 0 : x; input.y = d < .15 ? 0 : y; $('stick').firstElementChild.style.transform = `translate(${x * 40}px,${y * 40}px)`; });
    let downT = 0, far = 0; const dropStick = () => { pid = null; input.x = input.y = 0; $('stick').hidden = true; };
    const lift = e => { if (e.pointerId !== pid) return; dropStick(); }; c.addEventListener('pointerup', e => { const t = e.pointerId === pid && performance.now() - downT < 400 && far < 14; lift(e); if (t) { wake(); tapAt(e.clientX, e.clientY); } }); c.addEventListener('pointercancel', lift);
    const jump = () => { if (S.playing && !S.quiz && !S.talk && !sweep && !hopTo && !(cross && cross.row >= 0) && jy === 0) { jv = 6.2; tone(5, 0, .16, .07); } };
    $('jump').addEventListener('pointerdown', e => { e.preventDefault(); jump(); }); $('jump').addEventListener('click', e => { if (e.detail === 0) jump(); });
    addEventListener('keydown', e => { keys[e.key.toLowerCase()] = 1; if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); jump(); } if (e.key.startsWith('Arrow')) e.preventDefault(); if (ring.on && +e.key && !e.repeat) ringNote(+e.key); if (cross && +e.key) { const p = pads.find(q => q.r === cross.row + 1 && q.n === +e.key); if (p) stepOn(p); } if (e.key === 'Escape') { if (!$('help3').hidden) return $('ok3').click(); if (!$('help4').hidden) return $('ok4').click(); if (!$('help5').hidden) return $('ok5').click(); if (!$('tour').hidden) return endTour(); if (!$('help').hidden) helpDone(); else if (S.quiz) $('x').click(); else if (S.talk) bye(); } if (e.key === 'e' && !$('act').hidden) $('act').click(); });
    addEventListener('keyup', e => keys[e.key.toLowerCase()] = 0); addEventListener('blur', () => { for (const k in keys) keys[k] = 0; });
    $('go').onclick = () => { wake(); S.playing = true; $('start').hidden = true; $('hud').hidden = $('jump').hidden = false; save(); hud(); $('guide').hidden = false; intro = 0; tip('拖曳畫面，走向星星'); { let seen = 0; try { seen = +ISLE3D.store.getItem('ocarina3d-tour'); } catch (e) { } let st = 0; try { st = +ISLE3D.store.getItem('ocarina3d-story'); S.wind = +ISLE3D.store.getItem('ocarina3d-wind') || 0; } catch (e) { } if (!window.OCARINA_TEST) { if (!st && !S.done && !S.heard) openStory(!seen); else if (!seen) openTour(); } } $('go').blur(); };
    $('refly').onclick = () => { wake(); $('end').hidden = true; openRide(); };
    $('roam').onclick = () => { $('end').hidden = true; };
    $('again').onclick = () => { $('end').hidden = true; S.done = 0; S.heard = 0; S.crossed = false; leaveCross(); padG.clear(); pads = []; S.ended = false; S.friends = {}; S.secret = false; S.wind = 0; try { ISLE3D.store.removeItem('ocarina3d-wind'); } catch (e) { } save(); lit.fill(0); world.bridges.forEach(b => { b.open = false; b.t = 0; }); spawn(0); hud(); tip('拖曳畫面，走向星星'); };

    /* ----- 每一格 ----- */
    const lerpA = (a, b, t) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * t, col = new T.Color(), DARK = new T.Color('#b9b4cf'), GOLD = new T.Color('#ffe07a'), EM = new T.Color('#8f5a10'), v3 = new T.Vector3();
    function pose(o, w, sp, t) { const u = o.userData, s = Math.sin(w) * sp; u.legs[0].rotation.x = s * .85; u.legs[1].rotation.x = -s * .85; u.arms[0].rotation.x = -s * .7; u.arms[1].rotation.x = s * .7; u.head.rotation.z = Math.sin(t * 1.6) * .03; if (u.tail) u.tail.rotation.x = .12 + sp * .5 + Math.sin(t * 5) * .08 * (1 + sp); }
    function update(dt) {
      clock += dt; const t = clock;
      let ix = input.x + (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0), iz = input.y + (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0); const il = Math.hypot(ix, iz); if (il > 1) { ix /= il; iz /= il; } if (!S.playing || S.quiz || S.talk || !$('end').hidden || !$('help2').hidden || !$('tour').hidden || sweep || hopTo || (cross && cross.row >= 0)) ix = iz = 0;
      if (S.spot && (S.quiz || S.talk)) { pos.x += (S.spot[0] - pos.x) * Math.min(1, dt * 4); pos.z += (S.spot[1] - pos.z) * Math.min(1, dt * 4); } else if (!S.quiz && !S.talk) S.spot = null;
      vel.x += (ix * 5.6 - vel.x) * Math.min(1, dt * 10); vel.z += (iz * 5.6 - vel.z) * Math.min(1, dt * 10);
      if (!sweep && !hopTo && !(cross && cross.row >= 0)) { const x0 = pos.x, z0 = pos.z; pos.x += vel.x * dt; pos.z += vel.z * dt; fix(pos); if (dt > .001) { const ax = (pos.x - x0) / dt, az = (pos.z - z0) / dt; if (Math.hypot(ax, az) < Math.hypot(vel.x, vel.z) * .98) { vel.x = ax; vel.z = az; } } } else vel.set(0, 0, 0); const wy = waterTick(dt), sp = Math.min(1, Math.hypot(vel.x, vel.z) / 5.6); if (sp > .08) face = lerpA(face, Math.atan2(vel.x, vel.z), Math.min(1, dt * 12)); walk += dt * 11 * sp;
      if (sp > .5 && S.playing && !S.moved) { S.moved = 1; setTimeout(() => { if ($('tip').textContent.startsWith('拖曳')) $('tip').hidden = true; }, 1500); }
      if (jv || jy > 0) { jv -= 17 * dt; jy += jv * dt; if (jy <= 0) { jy = 0; jv = 0; } }
      const foc = S.quiz || S.talk; if (foc) { const p = foc.at; face = lerpA(face, Math.atan2(p.x - pos.x, p.z - pos.z), dt * 6); }
      const gy = wy === undefined ? height(pos.x, pos.z) : sweep ? 0 : wy; bubble.position.set(pos.x, (wy || 0) + 1, pos.z); boy.position.set(pos.x, (sweep ? wy : gy) + jy + Math.abs(Math.sin(walk)) * .06 * sp, pos.z); boy.rotation.y = face; pose(boy, walk, sp, t);
      // 精靈跟在旁邊
      const rg = S.talk && S.talk.ring, ld = !rg && ISLE3D.lead(dt), tx = rg ? S.elfAt[0] : ld ? ld.x : pos.x + Math.cos(face) * 1.0 - Math.sin(face) * .5, tz = rg ? S.elfAt[1] : ld ? ld.z : pos.z - Math.sin(face) * 1.0 - Math.cos(face) * .5, dx = tx - ePos.x, dz = tz - ePos.z, dd = Math.hypot(dx, dz), es = Math.min(1, dd * 1.6); if (dd > .12) { ePos.x += dx * Math.min(1, dt * 4.5); ePos.z += dz * Math.min(1, dt * 4.5); } fix(ePos); eFace = lerpA(eFace, dd > .5 ? Math.atan2(dx, dz) : face, Math.min(1, dt * 7)); hop = Math.max(0, hop - dt * .45);
      elf.position.set(ePos.x, height(ePos.x, ePos.z) + (wetAt(ePos.x, ePos.z) || river(ePos.x + .01, ePos.z) ? .75 + Math.sin(t * 3) * .1 : 0) + Math.abs(Math.sin(t * 7)) * (hop > 0 ? .5 : 0), ePos.z); elf.rotation.y = eFace; pose(elf, t * 11, es > .2 ? es : 0, t + 1);
      // 第 1 關完成後，立石沉入地下，讓出星星橋
      { const up = S.done < 1 || ring.on; world.slabs.forEach((q, k) => { q.k = q.k === undefined ? (up ? 0 : 1) : Math.max(0, Math.min(1, q.k + (up ? -dt : dt) / 1.8)); q.o.position.y = q.y - (q.h + .7) * q.k * q.k * (3 - 2 * q.k); q.o.visible = q.k < 1; q.w.r = q.k > .5 ? -9 : .5; if (!up && q.k > 0 && q.k < 1 && Math.random() < .25) burst(W.V(W.ISLES[0].x + q.o.position.x, .15, W.ISLES[0].z + q.o.position.z), 1); }); }
      // 島的明暗、星星
      W.ISLES.forEach((s, i) => {
        const on = i < S.done, I = world.isles[i]; (I.g.userData.turf || []).forEach(m => m.visible = Math.hypot(pos.x - s.x, pos.z - s.z) < 25); const base = i === S.done ? .6 : .12; lit[i] += (ISLE3D.lit(i, on ? 1 : base) - lit[i]) * Math.min(1, dt * 1.4); const L = lit[i];
        world.tracked[i].forEach(q => { q.m.color.copy(q.full).lerp(col.copy(q.full).multiply(world.DIM), 1 - L); q.m.emissive.copy(q.e).multiplyScalar(L); });
        const g = on ? 1 : S.quiz && S.quiz.star === i ? .3 + (S.quiz.n + S.quiz.run / NEED[S.lv]) * .2 : i === S.done ? (i || !S.heard ? .22 : .5) : 0; I.starMat.color.copy(DARK).lerp(GOLD, g); I.starMat.emissive.copy(EM).multiplyScalar(g); const k = i === (S.quiz ? S.quiz.star : -1) ? pulse : 0; I.star.scale.setScalar(1 + k * .22); I.star.rotation.y = Math.sin(t * .8 + i) * .35; I.star.position.y = 2.45 + (calm ? 0 : Math.sin(t * 1.5 + i) * .1); I.starGlow.material.opacity = .08 + g * .6 + k * .3; I.beam.material.opacity = i === S.done ? .05 + Math.sin(t * 2.4) * .02 : 0;
        const pet = I.pet, ph = t * 2.2 + i; if (i === 1) { const c = (t * .5) % 3; const u = Math.min(1, c); pet.position.y = -1.7 + Math.sin(u * Math.PI) * 2.9; pet.rotation.z = (u - .5) * -2; pet.visible = c < 1; } else { const mine = foc && (foc.l && foc.l.pet === pet || foc.star === i && S.friends[i ? 'bird' : 'fur']), near = tag && tag.pet === pet; pet.position.y = Math.max(0, Math.sin(ph)) * (near && !foc ? .3 : .08) + (mine || petHop > 1 ? Math.sin(Math.min(1, petHop % 1 || petHop) * Math.PI) * .5 : 0); pet.rotation.y = lerpA(pet.rotation.y, Math.atan2(pos.x - s.x - pet.position.x, pos.z - s.z - pet.position.z), dt * 3); if (pet.userData.wings) pet.userData.wings.forEach(([a, q]) => a.rotation.z = q * (.15 + pet.position.y * 1.6 + Math.sin(t * 16) * .3 * (near ? 1 : 0))); }
      });
      petHop = Math.max(0, petHop - dt * 3.2); pulse = Math.max(0, pulse - dt * 3); world.wind.value = calm ? 0 : t; bloom = Math.max(0, bloom - dt * .35); if (bloom > 0 && Math.random() < .5) burst(W.V(pos.x + (Math.random() - .5) * 12, 3 + Math.random() * 3, pos.z - 6 + (Math.random() - .5) * 9), 2); world.moss.forEach((m, k) => { mossHop[k] = Math.max(0, mossHop[k] - dt * 2.4); m.position.y = .16 + Math.sin(mossHop[k] * Math.PI) * .4; }); grassTick(dt); ringTick(dt); hideTick(dt); dragonTick(dt); songTick(); bgm(); if (!calm) world.waters.forEach(w => w.offset.y += dt * .55); world.lake.material.map.offset.x = Math.sin(t * .4) * .008; (world.far || []).forEach((m, k) => m.position.y = m.userData.y + (calm ? 0 : Math.sin(t * .5 + k) * .35)); world.lilies.forEach((l, k) => l.position.y = .23 + Math.sin(t * 1.3 + k) * .03);
      world.bridges.forEach(b => { if (b.open) b.t = Math.min(3, b.t + dt * 1.3); b.tiles.forEach((o, k) => { const u = Math.max(.001, Math.min(1, b.t * 5 - k * .9)); o.scale.setScalar(u < 1 ? u * (1.6 - .6 * u) : 1); }); });
      for (let i = 0; i < PN; i++) { const q = pv[i]; if (q[3] <= 0) continue; q[3] -= dt; q[1] -= 5 * dt; pp[i * 3] += q[0] * dt; pp[i * 3 + 1] += q[1] * dt; pp[i * 3 + 2] += q[2] * dt; if (q[3] <= 0) pp[i * 3 + 1] = -99; } pg.attributes.position.needsUpdate = true;
      // 現在在哪座島、是否走到星星
      const at = onIsle(pos.x, pos.z, .3); if (at >= 0 && at !== here) { here = at; $('place').innerHTML = `<small>第 ${at + 1} 島</small>${W.ISLES[at].name}`; }
      S.near = null; if (S.playing && !S.quiz && !S.talk && $('end').hidden) for (let i = 0; i < S.done; i++) { const p = starPos(i); if (Math.hypot(p.x - pos.x, p.z - pos.z) < 2.5) S.near = i; }
      if (S.playing && !S.quiz && !S.talk && S.done < 3 && !(S.done === 0 && S.heard)) { const p = starPos(S.done), d = Math.hypot(p.x - pos.x, p.z - pos.z); if (d < 2.4 && !ISLE3D.hiding() && S.armed && at === S.done) openStar(S.done); if (d > 3.1) S.armed = true; }
      // 圖鑑標籤
      let best = null, bd = 9; if (S.playing && !S.quiz && !S.talk) world.labels.forEach(l => { if (l.hide || l.id === 'egg' && (DR.seen & 1 || !S.crossed)) return; const s = W.ISLES[l.i], d = Math.hypot(s.x + l.x - pos.x, s.z + l.z - pos.z); if (d < (l.r || 2.1) && d - (l.spot ? 3 : 0) < bd) { bd = d - (l.spot ? 3 : 0); best = l; } });
      if (best !== tag) { tag = best; $('note').hidden = !tag; if (tag) { $('note').innerHTML = `${tag.f ? `<small>圖 ${tag.f}</small>` : ''}${tag.n}`; $('note').classList.toggle('tap', tag.act === ''); tone(tag.pet ? 6 : 3, 0, .25, .06); } }
      { const w = foc || !S.playing || !$('end').hidden || sweep || hopTo ? '' : cross ? (cross.left === Infinity ? '再聽一次' : cross.left ? '再聽 1 次' : '想想看') : S.atRing && S.heard ? '吹奏' : tag ? (tag.act !== undefined ? tag.act : tag.pet ? '說話' : tag.id === 'egg' ? '撿起來' : '觀察') : S.near !== null ? ((DR.got[S.near] || 0) === 7 ? (S.near ? '合奏' : '吹歌謠') : '再挑戰') : ''; if ($('act').hidden === !!w) { $('act').hidden = !w; } if (w) { if ($('act').textContent !== w) $('act').textContent = w; } }
      // 鏡頭
      const tall = innerHeight > innerWidth, q = foc ? foc.at : null, pt = q && foc.star === undefined, D = !S.playing ? 11 : pt ? (tall ? 7.4 : 5.6) : q ? (tall ? 10.5 : 8) : tall ? 7.6 : 6.2, H = pt ? 2.7 : q ? 3.4 : tall ? 4 : 3; const k = Math.min(1, dt * (S.playing ? 4 : 50));
      v3.set(q ? (pos.x + q.x) / 2 - (care.on ? .95 : 0) : pos.x, pt ? (tall ? -.5 : .1) : q ? (tall ? (S.quiz.q && S.quiz.q.song ? -.9 : .1) : .4) : gy + (tall ? 1.45 : 1.6), q ? (pos.z + q.z) / 2 : pos.z - 2.6); if (!cross || sweep) look.lerp(v3, k); v3.set((q ? (pos.x + q.x) / 2 - (care.on ? .95 : 0) : pos.x) + (S.playing ? 0 : 1), H + gy * .6, (q ? q.z : pos.z) + D); if (!cross || sweep) cam.position.lerp(v3, k);
      if (cross && !sweep || hopTo && cross) { look.lerp(v3.set(I1.x + RCX, 0, I1.z + (tall ? 2.6 : 2.2)), k); cam.position.lerp(v3.set(I1.x + RCX, tall ? 8.6 : 6.2, I1.z + (tall ? 12.6 : 9.4)), k); }
      if (S.talk && S.talk.ring) { look.lerp(v3.set(.1, tall ? -1.7 : -.6, -6.4), k); cam.position.lerp(v3.set(0, tall ? 7.4 : 5.6, tall ? 7 : 3.4), k); } // 看得到整個石陣
      // 開場：鏡頭從高空掠過三座島再降落
      if (intro < 1) { intro = calm ? 1 : Math.min(1, intro + dt / 3.4); const u = 1 - (1 - intro) ** 3; cam.position.set(v3.x + 9 * (1 - u), v3.y + 15 * (1 - u), v3.z - 14 * (1 - u) + 10 * (1 - u)); }
      advTick(dt); ISLE3D.growTick(dt, cam, look); cam.lookAt(look);
      world.sky.position.set(cam.position.x, 0, cam.position.z); sun.position.set(pos.x + 9, 13, pos.z + 3); sun.target.position.set(pos.x, 0, pos.z - 3);
      compass(); if (world.home) world.home.intensity = 1.6 * lit[0] * (1 + (calm ? 0 : Math.sin(t * 7) * .05 + Math.sin(t * 11.3) * .04));
      if (tag) { const s = W.ISLES[tag.i]; v3.set(s.x + tag.x, tag.h, s.z + tag.z).project(cam); const n = $('note'), w = n.offsetWidth; n.style.transform = `translate(${Math.max(12, Math.min(innerWidth - w - 12, (v3.x + 1) / 2 * innerWidth - w / 2))}px,${Math.max(74, (1 - v3.y) / 2 * innerHeight - 34)}px)`; }
    }
    function size() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.max(1, Math.sqrt(1.7e6 / (w * h)))) * quality); renderer.setSize(w, h, false); { const p = renderer.getPixelRatio(), W2 = Math.round(w * p), H2 = Math.round(h * p); rtA.setSize(W2, H2); [rtB, rtC].forEach(q => q.setSize(Math.max(8, W2 >> 2), Math.max(8, H2 >> 2))); } cam.aspect = w / h; cam.fov = w < h ? 58 : 46; cam.updateProjectionMatrix(); }
    let quality = 1, last = 0, slow = 0, stop = false; addEventListener('resize', size);
    function frame(ts) { if (stop) return; requestAnimationFrame(frame); if (ISLE3D.isBusy()) { last = ts; return; } const raw = (ts - last) / 1000; last = ts; const dt = Math.min(.05, raw || .016); update(dt); draw(); if (raw < .5) { ISLE3D.pace(raw, q => { quality = q; size(); }); } }
    ISLE3D.pal.label = () => tag; window.game = { wrong, ringUi, careUi, wake, hush, ringPlay, playSeq, playTune, songBeat, hit, quietUi, caption, voice, boy, renderer, cam, scene, sun, hiders, bell, tone, burst, tip, elf, jump: () => hop = 1, audio: () => ({ ac, bus }), ride, rideNote, story, fin, mons, shards, openRide, ring, ringNote, openRing, OLD, D: DR, care, pickEgg, openCare, closeCare, press, letGo, feed, award, dPos, get stage() { return stg; }, get cross() { return cross; }, get sweep() { return sweep; }, get pads() { return pads; }, stepOn, tapAt, S, pos, update, win, openStar, talk, hit, world, songBeat, get song() { return song; }, keys, draw, cam, halt: () => stop = true, info: renderer.info };
    /* ----- 快速測試版：跳到指定地方（只有測試連結才有 window.OCARINA_TEST） ----- */
    if (window.OCARINA_TEST) {
      let fast = true; const full = NEED.slice(), setFast = v => { fast = v; full.forEach((n, k) => NEED[k] = v ? 1 : n); $('tfast').setAttribute('aria-pressed', v); $('tfast').textContent = v ? '聽音答對 1 題就過：開' : '聽音答對 1 題就過：關'; };
      const leave = () => { closeQuiz(); if (S.talk) bye(); got.i = -1; S.wind = 0; hideShards(); if (ring.on) closeRing(); hush(); clearTimeout(tipT); clearTimeout(rewT); cross = sweep = hopTo = null; bubble.visible = false; vel.set(0, 0, 0); jy = jv = 0; ['start', 'end', 'help', 'help2', 'help3', 'help4', 'help5', 'tour', 'tip', 'note', 'act', 'reward', 'tmenu'].forEach(k => $(k).hidden = true); if (!S.playing) $('go').onclick(); intro = 1; };
      // done：已亮幾座島；heard：第 1 島聽音完成；crossed：已過河；egg：0 沒撿 1 撿到
      const stage_ = (done, heard, crossed, x, z) => { leave(); S.done = done; S.heard = heard; S.crossed = crossed; S.ended = false; S.armed = true; S.earMiss = false; S.ear = 0; S.near = null; padG.clear(); pads = []; world.bridges.forEach((b, i) => { b.open = i < done; b.t = i < done ? 3 : 0; }); lit.forEach((_, i) => lit[i] = i < done ? 1 : 0); pos.set(x, 0, z); ePos.set(x + 1, 0, z + .6); face = Math.PI; here = -1; save(); hud(); cam.position.set(x, 4, z + 7.6); look.set(x, 1.4, z - 2.6); tag = null; };
      const I2 = W.ISLES[1], I3 = W.ISLES[2], dragonTo = (seen, sec) => { DR.seen = seen; DR.sec = sec; stg = stageOf(); skin(); saveD(); drakeUi(); };
      const GO = { star1: () => stage_(0, 0, false, 0, 1.5), ring: () => stage_(0, 1, false, 1.7, -4.6), river: () => stage_(1, 1, false, I2.x + .6, I2.z + 7), egg: () => { dragonTo(2, 0); stage_(1, 1, true, I2.x + 3.9, I2.z - .5); }, fly: () => { if (DR.candy < 3) DR.candy = 3; dragonTo(3, 61); stage_(1, 1, true, I2.x + 3.9, I2.z - 1.5); }, star2: () => stage_(1, 1, true, I2.x + 1.6, I2.z + .6), isle3: () => stage_(2, 1, true, I3.x + .8, I3.z + 6.4) };
      $('tbtn').hidden = false; $('tbtn').onclick = () => { $('tmenu').hidden = !$('tmenu').hidden; }; $('ttour').onclick = () => { leave(); openTour(); }; $('tclose').onclick = () => $('tmenu').hidden = true; $('tfast').onclick = () => setFast(!fast);
      $('tmenu').addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) { wake(); GO[b.dataset.go](); } }); setFast(true); GO.story = () => { stage_(0, 0, false, 0, 6.4); openStory(false); }; GO.ride = () => { stage_(2, 1, true, I3.x + .8, I3.z + 1.5); S.armed = false; blowAway(); }; GO.fin = () => { stage_(3, 1, true, I3.x + .8, I3.z + 1.5); openFin(); }; window.testGo = GO;
    }
    window.claude?.hot?.snapshot?.(() => ({ done: S.done }));
    const boot = d => { load(d); size(); update(.016); $('go').disabled = false; $('go').lastElementChild.textContent = '出發'; requestAnimationFrame(frame); };
    window.claude?.hot?.ready ? window.claude.hot.ready(boot) : boot(window.claude?.hot?.data ?? {});
  }
}
