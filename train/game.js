// 音符小火車：一個座位＝一拍，乘客坐幾個位子就唱幾拍
{
  const $ = id => document.getElementById(id), T = window.THREE, W = window.World, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let renderer; try { if (!W) throw 0; renderer = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('start').hidden = true; $('fail').hidden = false; }
  if (renderer) {
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .92; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 600), rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
    scene.fog = new T.Fog('#b7a3d6', 34, 100); scene.add(new T.HemisphereLight('#cdd4ff', '#8a7466', .5));
    const sun = new T.DirectionalLight('#ffdcae', 1.9); sun.position.set(-7, 11, 10); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 9, bottom: -9, far: 40 }); sun.shadow.bias = -.002; sun.shadow.normalBias = .04; scene.add(sun);
    const back = new T.DirectionalLight('#9fb0ff', .7); back.position.set(5, 6, -10); scene.add(back); W.sky(scene);
    { const pm = new T.PMREMGenerator(renderer), e = new T.Scene(); e.add(new T.Mesh(new T.SphereGeometry(50, 24, 16), new T.MeshBasicMaterial({ side: T.BackSide, map: W.tex(W.canvas(64, 64, g => { const q = g.createLinearGradient(0, 0, 0, 64); [[0, '#7b8ae0'], [.45, '#e7b8d4'], [.55, '#ffd9a8'], [.62, '#6f7a4a'], [1, '#3e4a30']].forEach(x => q.addColorStop(...x)); g.fillStyle = q; g.fillRect(0, 0, 64, 64); })) }))); scene.environment = pm.fromScene(e, .02).texture; pm.dispose(); }

    /* ----- 沿路風景：三段輪流往右流動 ----- */
    const CW = 26, NC = 4, at = (x, z, s, y = 0) => ({ x, z, y, s, ry: rnd(6.283) }), many = (n, z0, z1, s0, s1) => Array.from({ length: n }, (_, k) => at((k + rnd(.1, .9)) / n * CW - CW / 2, rnd(z0, z1), rnd(s0, s1)));
    const road = W.tex(W.canvas(512, 512, (g, w) => { g.fillStyle = '#7f9f4a'; g.fillRect(0, 0, w, w); for (let k = 0; k < 5200; k++) { g.strokeStyle = pick(['#6b8c3e', '#98b65c', '#648238']); g.lineWidth = rnd(1, 2.4); const x = rnd(w), y = rnd(w); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-4, 4), y - rnd(5, 13)); g.stroke(); } })); road.wrapS = road.wrapT = T.RepeatWrapping; road.repeat.set(4, 11);
    const wood = W.mat('#8a5f42'), iron = W.mat('#8b8794', undefined, { roughness: .35, metalness: .5 }), chunks = Array.from({ length: NC }, (_, c) => {
      const g = new T.Group(); scene.add(g); const p = new T.Mesh(new T.PlaneGeometry(CW + .05, 70), new T.MeshStandardMaterial({ map: road, roughness: 1, envMapIntensity: .3 })); p.rotation.x = -Math.PI / 2; p.position.z = -1; p.receiveShadow = true; g.add(p);
      const bed = new T.Mesh(new T.BoxGeometry(CW + .05, .1, 2.3), W.mat('#c9b08c')); bed.position.y = .02; bed.receiveShadow = true; g.add(bed); W.inst(new T.BoxGeometry(.26, .1, 1.9), wood, Array.from({ length: 26 }, (_, k) => ({ x: k - CW / 2 + .5, y: .1, z: 0, s: 1 })), g);
      const u = undefined; W.kit(g, u, 'Grass_Common_Short', many(70, 1.5, 6, .3, .5).concat(many(80, -8, -1.6, .35, .6))); W.kit(g, u, 'Flower_3_Group', many(4, 1.7, 4, .32, .42)); W.kit(g, u, 'Flower_4_Group', many(6, -4, -1.8, .34, .46)); W.kit(g, u, 'Mushroom_Common', many(3, 1.6, 3.4, .9, 1.2));
      W.kit(g, u, 'Bush_Common_Flowers', many(3, -5.5, -2.6, .7, .9)); W.kit(g, u, 'Rock_Medium_1', many(2, -4, -2, .25, .4)); const t = (n, k, z0, z1, a, b, c1, gr) => W.kit(g, u, n, many(k, z0, z1, a, b), c1, gr);
      [() => { t('CommonTree_1', 3, -9, -5.5, .55, .8); t('CommonTree_2', 2, -15, -10, .8, 1.1); }, () => { t('Pine_1', 4, -10, -5.5, .55, .8, '#b4dcc0'); t('Pine_3', 4, -17, -11, .8, 1.1, '#a6d2cc'); }, () => { t('CommonTree_1', 3, -9, -6, .5, .75, '#ffb3d2', true); t('CommonTree_5', 3, -15, -10, .7, 1, '#cdb2ff', true); }, () => { W.cottage(g, undefined, -4, -6.2, .15); t('CommonTree_2', 2, -15, -11, .9, 1.1); t('CommonTree_5', 1, -7, -6, .6, .7); }][c]();
      return g; }); let scroll = 0;
    { const hm = [W.mat('#7fa05a'), W.mat('#8f9fb8'), W.mat('#a58fc0')]; [[-30, -34, 15, 5, 0], [-11, -36, 13, 3.6, 0], [9, -34, 14, 4.6, 0], [30, -35, 16, 5.4, 0], [-22, -44, 15, 9, 1], [0, -46, 17, 7.6, 1], [22, -44, 14, 9.6, 1], [-38, -52, 20, 13, 2], [12, -54, 20, 12, 2], [42, -50, 18, 13, 2]].forEach(q => { const m = W.mesh(new T.SphereGeometry(1, 28, 16), hm[q[4]], scene, q[0], -1, q[1]); m.scale.set(q[2], q[3], 5); m.castShadow = m.receiveShadow = false; }); }
    [-.62, .62].forEach(z => W.mesh(new T.BoxGeometry(CW * NC, .09, .09), iron, scene, 0, .2, z));

    /* ----- 火車：車頭在左邊，一節車廂＝一小節，座位從左到右就是第 1 拍、第 2 拍… ----- */
    const SW = 1.3, X0 = -2 * SW, FL = .82, train = new T.Group(), wheels = []; scene.add(train); const gold = W.mat('#e3b65c', undefined, { roughness: .35, emissive: '#3a2200' }), teal = W.mat('#3f7f86', undefined, { roughness: .5 }), red = W.mat('#b9483a', undefined, { roughness: .45 }), dark = W.mat('#3a3446', undefined, { roughness: .5 });
    const box = (w, h, d, m, x, y, z, p = train) => W.mesh(new T.BoxGeometry(w, h, d), m, p, x, y, z), wheel = (x, z, r, p = train) => { const g = new T.Group(); g.position.set(x, .24 + r, z); p.add(g); const a = W.mesh(new T.CylinderGeometry(r, r, .12, 26), dark, g); a.rotation.x = Math.PI / 2; const b = W.mesh(new T.TorusGeometry(r * .86, .035, 8, 26), gold, g, 0, 0, .07); [0, 1.047, 2.094].forEach(q => { const s = W.mesh(new T.BoxGeometry(r * 1.6, .05, .03), gold, g, 0, 0, .075); s.rotation.z = q; }); wheels.push([g, r]); };
    const wagon = n => { const g = new T.Group(), L = n * SW, c = X0 + L / 2; train.add(g); g.visible = n === 4; box(L + .3, .16, 1.7, wood, c, FL - .1, 0, g); box(L + .3, .95, .1, teal, c, FL + .45, -.8, g); box(L + .34, .08, .16, gold, c, FL + .95, -.8, g); [-1, 1].forEach(s => box(.1, .8, 1.7, teal, c + s * (L / 2 + .12), FL + .36, 0, g));
      const p = Array.from({ length: n }, (_, k) => { const m = W.mat('#d9c08e', undefined, { emissive: '#ff8a1e', emissiveIntensity: 0, map: panelMap }); box(SW - .07, .76, .1, m, X0 + SW * (k + .5), FL + .2, .82, g); if (k) box(.05, .42, .9, gold, X0 + SW * k, FL + .2, -.3, g); return m; }); box(L + .34, .07, .16, gold, c, FL + .6, .82, g); box(L + .34, .07, .16, gold, c, FL - .2, .82, g);
      (n === 4 ? [-2, -.75, .75, 2] : n === 3 ? [-1.35, 0, 1.35] : [-.7, .7]).forEach(x => wheel(c + x, .7, .3, g)); return { g, p }; }, panelMap = W.tex(W.canvas(128, 64, g => { g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#b8925a'; g.lineWidth = 3; g.strokeRect(7, 7, 114, 50); })), wagons = { 2: wagon(2), 3: wagon(3), 4: wagon(4) };
    { const e = new T.Group(); e.position.x = X0 - .42; train.add(e); const m = W.mesh; box(2.5, .18, 1.5, dark, -1.2, FL - .1, 0, e); box(.95, 1.75, 1.45, red, -.55, FL + .85, 0, e); box(1.25, .13, 1.75, gold, -.55, FL + 1.78, 0, e); const w = box(.5, .5, .05, W.mat('#ffe3a0', undefined, { emissive: '#ffab45', emissiveIntensity: 1.2 }), -.55, FL + 1.18, .73, e); w.castShadow = false;
      const b = m(new T.CylinderGeometry(.56, .56, 1.45, 28), teal, e, -1.72, FL + .6, 0); b.rotation.z = Math.PI / 2; [-1.15, -1.72, -2.3].forEach(x => { const r = m(new T.TorusGeometry(.57, .045, 8, 30), gold, e, x, FL + .6, 0); r.rotation.y = Math.PI / 2; }); m(new T.CylinderGeometry(.15, .13, .6, 16), dark, e, -2.05, FL + 1.4, 0); m(new T.CylinderGeometry(.26, .16, .2, 16), gold, e, -2.05, FL + 1.75, 0); m(new T.SphereGeometry(.2, 16, 12), gold, e, -1.4, FL + 1.16, 0); const l = m(new T.SphereGeometry(.17, 14, 10), W.mat('#fff0b8', undefined, { emissive: '#ffc04a', emissiveIntensity: 1.6 }), e, -2.5, FL + .6, 0); l.castShadow = false; const q = W.glow('#ffd27a', 2, .5); q.position.set(-2.6, FL + .6, .1); e.add(q); const st = m(W.starGeo(.22, .06), gold, e, -.55, FL + .45, .76); }
    [-3.45, -4.45, -5.05].forEach((x, k) => wheel(x, .7, k ? .27 : .4));
    const puffs = Array.from({ length: 9 }, () => { const s = W.mesh(W.blob(.3, .08, 1, 12), new T.MeshStandardMaterial({ color: '#fff4ee', roughness: 1, transparent: true, opacity: 0 }), scene, 0, -20, 0); s.castShadow = false; s.userData.t = 9; return s; }); let puffK = 0;

    /* ----- 乘客 ----- */
    function makeDragon() {
    const dragon = new T.Group(), dSkin = W.mat('#b9a2f2', undefined, { roughness: .55 }), dBelly = W.mat('#fff0cd'), dHorn = W.mat('#f3c25c', undefined, { roughness: .4 }), dWing = W.mat('#fff0cd', undefined, { side: T.DoubleSide, roughness: .6 }), dH = new T.Group(), dW = [], dT = [], dL = [];
    { const g = dragon, m = W.mesh; m(W.blob(.55, .02, 1.05, 24), dSkin, g, 0, .78, 0); const be = m(W.blob(.45, .01, 1.05, 20), dBelly, g, 0, .73, .19); be.scale.z = .85;
      dH.position.set(0, 1.42, .12); g.add(dH); m(W.blob(.56, .012, .92, 26), dSkin, dH, 0, .22, 0); const sn = m(W.blob(.31, .01, .72, 20), dSkin, dH, 0, .06, .44); sn.scale.x = 1.15; m(W.blob(.24, .01, .4, 16), dBelly, dH, 0, -.06, .47).scale.x = 1.15;
      [-1, 1].forEach(s => { m(new T.SphereGeometry(.028, 8, 6), new T.MeshBasicMaterial({ color: '#5a3a30' }), dH, .1 * s, .15, .71); m(new T.SphereGeometry(.09, 10, 8), W.mat('#ff9fa6'), dH, .36 * s, .08, .38).scale.z = .45; const h = m(new T.ConeGeometry(.085, .36, 10), dHorn, dH, .23 * s, .77, -.12); h.rotation.set(-.4, 0, -.22 * s); const e = m(new T.ConeGeometry(.13, .4, 8), dSkin, dH, .56 * s, .36, -.1); e.rotation.set(-.3, 0, -1.15 * s); e.scale.z = .45; });
      W.eyes(dH, .21, .34, .46, .105);
      [[0, .82, -.05, .13], [0, .66, -.4, .13], [0, .3, -.55, .11]].forEach(q => { const o = m(W.starGeo(q[3], .03), dHorn, dH, q[0], q[1], q[2]); o.rotation.y = 1.57; }); [[1.12, -.5, .13], [.84, -.58, .13]].forEach(q => { m(W.starGeo(q[2], .03), dHorn, g, 0, q[0], q[1]).rotation.y = 1.57; });
      let p = g; for (let k = 0; k < 5; k++) { const t = new T.Group(); t.position.set(0, k ? .02 : .5, k ? -.2 : -.42); p.add(t); m(W.blob(.27 - k * .042, .01, .9, 14), dSkin, t, 0, 0, -.08); dT.push(t); p = t; } m(W.starGeo(.2, .05), dHorn, p, 0, .05, -.3).rotation.y = 1.57;
      const w = new T.Shape(); w.moveTo(0, 0); w.quadraticCurveTo(.25, .62, .95, .72); w.quadraticCurveTo(.8, .42, .86, .16); w.quadraticCurveTo(.62, .22, .56, -.06); w.quadraticCurveTo(.32, .08, 0, -.12); const wg = new T.ExtrudeGeometry(w, { depth: .02, bevelSize: .025, bevelThickness: .02, bevelSegments: 2, curveSegments: 10 });
      [-1, 1].forEach(s => { const a = new T.Group(); a.position.set(.3 * s, 1.08, -.34); g.add(a); const o = m(wg, dWing, a); if (s < 0) o.rotation.y = Math.PI; dW.push([a, s]); const l = new T.Group(); l.position.set(.27 * s, .36, .1); g.add(l); m(W.blob(.2, .01, .95, 14), dSkin, l, 0, -.14, 0); m(W.blob(.15, .01, .55, 12), dBelly, l, 0, -.27, .12); dL.push(l); const r = m(W.blob(.12, .01, 1.35, 12), dSkin, g, .48 * s, .84, .3); r.rotation.set(-.8, 0, .4 * s); }); }

      return dragon;
    }
    const KIND = { h: { d: 1, nt: '兩個八分音符', n: '啾啾鳥', say: '兩隻一起擠一個位子' }, 1: { d: 1, nt: '四分音符', n: '陶笛精靈', say: '一個人坐一個位子' }, 2: { d: 2, nt: '二分音符', n: '毛球精靈', say: '個子大，坐兩個位子' }, 4: { d: 4, nt: '全音符', n: '小飛龍', say: '最大隻，坐四個位子' } };
    const build = { h: () => { const g = new T.Group(); [-1, 1].forEach(s => { const b = W.bird(); b.scale.setScalar(.72); b.position.set(.31 * s, .34, .1); g.add(b); }); return g; }, 1: () => { const g = new T.Group(), e = W.elf(); e.scale.setScalar(.82); g.add(e); e.position.y = .02; return g; }, 2: () => { const g = new T.Group(), e = W.furball(); e.scale.setScalar(1.42); g.add(e); return g; }, 4: () => { const g = new T.Group(), e = makeDragon(); e.scale.setScalar(1.38); g.add(e); return g; } }, pool = { h: [], 1: [], 2: [], 4: [] };
    const take = k => { let o = pool[k].find(q => !q.used); if (!o) { o = { g: new T.Group(), k, sing: 0 }; o.g.add(build[k]()); scene.add(o.g); pool[k].push(o); } o.used = true; o.g.visible = true; return o; };
    ['h', '1', '2', '4'].forEach(k => { const o = take(k); o.used = false; o.g.visible = false; });

    let ac, bus, music, rev; const FREQ = { 1: 523.25, 2: 587.33, 3: 659.25, 4: 698.46, 5: 783.99, 6: 880, 7: 987.77, 8: 1046.5, a: 1174.66, b: 1318.51 };
    // iPhone 側邊開靜音時，Web Audio 預設沒聲音：改成「播放」類別就聽得到。外層頁也要設，離開時還原，才不會影響外層收音
    let quiet, stuck = 0, before = null;
    function loud() {
      let ok = false; const ws = window.parent === window ? [window] : [window, window.parent], first = !before; if (first) before = [];
      for (const w of ws) try { const a = w.navigator.audioSession; if (a) { if (first) before.push([a, a.type]); if (a.type !== 'playback') a.type = 'playback'; ok = true; } } catch (e) { }
      if (ok || !/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) || !navigator.maxTouchPoints) return;
      if (!quiet) { // 舊 iPhone 沒有這個設定：循環播一段無聲音檔，效果相同
        const n = 4000, b = new DataView(new ArrayBuffer(44 + n)), t = (o, x) => [...x].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); t(0, 'RIFF'); b.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); t(36, 'data'); b.setUint32(40, n, true); for (let i = 0; i < n; i++) b.setUint8(44 + i, 128);
        quiet = new Audio(URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }))); quiet.loop = true; quiet.setAttribute('playsinline', '');
      }
      if (quiet.paused) { const p = quiet.play(); if (p) p.catch(() => { }); }
    }
    function sleep() { if (ac) { stuck = 0; ac.suspend(); } if (quiet) quiet.pause(); }
    addEventListener('pagehide', () => { sleep(); (before || []).forEach(([a, t]) => { try { a.type = t; } catch (e) { } }); before = null; });
    ['touchend', 'pointerup', 'click', 'keydown'].forEach(k => addEventListener(k, () => { if (ac && (ac.state !== 'running' || (quiet && quiet.paused))) wake(); }, true));
    // iPhone 切出去、鎖屏後狀態會變成 'interrupted'；叫不醒就整組重建
    function wake() {
      loud(); if (ac && ac.state !== 'running') { if (!stuck) stuck = Date.now(); else if (Date.now() - stuck > 600) { try { ac.close(); } catch (e) { } ac = null; stuck = 0; } } else stuck = 0;
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)(); bus = ac.createGain(); const wet = ac.createGain(), cv = ac.createConvolver(), n = ac.sampleRate * 1.6 | 0, ir = ac.createBuffer(2, n, ac.sampleRate);
        for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { y += ((Math.random() * 2 - 1) - y) * .35; d[i] = y * Math.exp(-i / ac.sampleRate * 3.6); } }
        rev = cv; cv.buffer = ir; wet.gain.value = .32; bus.connect(ac.destination); bus.connect(cv); cv.connect(wet); wet.connect(ac.destination); music = ac.createGain(); music.gain.value = 1; music.connect(bus);
      }
      if (ac.state !== 'running') { const c = ac, p = c.resume(); if (p) p.then(() => { if (c === ac) stuck = 0; }).catch(() => { }); }
    }
    function tone(n, at = 0, len = .55, vol = .2, out = bus) {
      if (!ac) return; const t = ac.currentTime + at + .02, g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .04); g.gain.setValueAtTime(vol, t + Math.max(.05, len - .09)); g.gain.linearRampToValueAtTime(0, t + len); g.connect(out);
      const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 5; vg.gain.value = 3; vib.connect(vg); vib.start(t); vib.stop(t + len);
      [[1, 1], [2, .08], [3, .05]].forEach(([k, a]) => { const o = ac.createOscillator(), q = ac.createGain(); o.frequency.value = (FREQ[n] || n) * k; vg.connect(o.frequency); q.gain.value = a; o.connect(q).connect(g); o.start(t); o.stop(t + len); });
    }
    function bell(f, at = 0, vol = .06, out = bus) { if (!ac) return; const t = ac.currentTime + at + .02; [[1, 1, 1.6], [2, .3, .8], [3.01, .14, .4]].forEach(([k, a, d]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = (FREQ[f] || f) * k; g.gain.setValueAtTime(vol * a, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d); }); }
    function drum(at = 0, hi = false, vol = .3, out = bus) { if (!ac) return; const t = ac.currentTime + at + .02, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(hi ? 520 : 240, t); o.frequency.exponentialRampToValueAtTime(hi ? 300 : 110, t + .09); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .16); o.connect(g).connect(out); o.start(t); o.stop(t + .17); }

    /* ----- 存檔：放在網站裡時走 save-core，單獨開時用瀏覽器 ----- */
    // 用 olm_set_ 開頭：save-core 不會把它當成學習進度，才不會影響雲端存檔的新舊判斷
    const store = { get: k => { try { return window.OLMSave ? OLMSave.raw.get('olm_set_' + k) : localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { window.OLMSave ? OLMSave.raw.set('olm_set_' + k, String(v)) : localStorage.setItem(k, v); } catch (e) { } } };

    /* ----- 狀態 ----- */
    const S = { mode: null, q: 0, seats: [], target: null, solved: false, spd: 1, bad: -1, n: 5, sel: null, notes: true, cars: null, car: 0, nb: 4 }, BPM = [60, 84, 116], NQ = 3, FR = n => `<span class="fr"><b>${n}</b><b>4</b></span>`, NUM = n => n === 8 ? '<b class="hi">1</b>' : `<b>${n}</b>`;
    S.notes = store.get('ocarina-train-notes') !== '0'; const open = () => S.mode === 'free' || S.mode === 'make';
    let run = null, clock = 0, vel = 0; const now = () => performance.now() / 1000, ord = l => l.slice().sort((a, b) => a.at - b.at), sig = l => ord(l).map(p => p.k).join(''), total = l => l.reduce((n, p) => n + KIND[p.k].d, 0);
    const toList = a => { let t = 0; return a.map(k => { const p = { k: String(k), at: t }; t += KIND[k].d; return p; }); };
    const BANK = [[[2, 1, 1], [1, 1, 2], [2, 2]], [['h', 1, 2], [1, 'h', 1, 1], [2, 'h', 1], [1, 1, 'h', 1]], [['h', 'h', 2], [2, 1, 'h'], ['h', 1, 'h', 1], [1, 'h', 2]]]; let lastQ = '';

    /* ----- 上車、下車 ----- */
    function fit(d) { for (let a = 0; a + d <= S.nb; a++) if (!S.seats.some(p => p.at < a + d && a < p.at + KIND[p.k].d)) return a; return -1; }
    function board(k) {
      wake(); if (S.solved || (run && run.who !== 'free')) return; const a = fit(KIND[k].d); if (a < 0) { say(total(S.seats) === S.nb ? '坐滿了，點乘客請他下車' : `位子不夠，${KIND[k].n}要坐 ${KIND[k].d} 格`); drum(0, false, .2); return; }
      const o = take(k); o.at = a; o.d = KIND[k].d; o.t = 0; o.n = S.mode === 'make' ? S.n : 5; S.sel = S.mode === 'make' ? o : null; o.x = X0 + SW * (a + o.d / 2); S.seats.push(o); S.bad = -1; if (!run) sing(k, 0, .5, o.n); say(S.mode === 'make' && total(S.seats) === S.nb && S.car < 3 && !S.cars[S.car + 1].length ? '坐滿了，點上面的下一節車廂' : S.mode === 'make' || S.notes && S.mode === 'free' ? `${KIND[k].nt}，坐 ${KIND[k].d} 格` : KIND[k].say); keep(); strip();
    }
    function off(o) { if (S.solved || (run && run.who !== 'free')) return; wake(); o.used = false; o.g.visible = false; S.seats = S.seats.filter(p => p !== o); if (S.sel === o) S.sel = null; S.bad = -1; drum(0, true, .14); keep(); strip(); }
    function clear() { (S.cars ? S.cars.flat() : S.seats).forEach(o => { o.used = false; o.g.visible = false; }); S.cars = null; S.seats = []; S.sel = null; S.bad = -1; }

    /* ----- 編一首歌：四節車廂，一次看一節 ----- */
    const songKey = () => 'ocarina-train-song' + (S.nb === 4 ? '' : '-' + S.nb); // 每種拍號各存一首，換拍號不會弄丟
    function keep() { if (S.mode !== 'make' || !S.cars) return; S.cars[S.car] = S.seats; store.set(songKey(), JSON.stringify(S.cars.map(c => ord(c).map(o => [o.k, o.at, o.n])))); }
    function load() {
      let d = null; try { d = JSON.parse(store.get(songKey())); } catch (e) { } S.cars = [0, 1, 2, 3].map(c => { const l = []; (Array.isArray(d) && Array.isArray(d[c]) ? d[c] : []).forEach(q => { const [k, a, n] = Array.isArray(q) ? q : [], K = KIND[k]; if (!K || !(a >= 0 && a + K.d <= S.nb && a % 1 === 0) || !(n >= 1 && n <= 8 && n % 1 === 0) || l.some(p => p.at < a + K.d && a < p.at + p.d)) return; const o = take(k); Object.assign(o, { at: a, d: K.d, t: 1, n, x: X0 + SW * (a + K.d / 2) }); o.g.visible = false; l.push(o); }); return l; }); S.seats = []; turn(0);
    }
    function turn(c, hop) { S.seats.forEach(o => o.g.visible = false); S.car = c; S.seats = S.cars[c]; S.sel = null; S.bad = -1; S.seats.forEach(o => { o.g.visible = true; o.t = hop ? .55 : 1; }); strip(); }
    /* 拍號：一節車廂幾個座位 */
    function seatsN(n) { S.nb = n; Object.entries(wagons).forEach(([k, w]) => w.g.visible = +k === n); }
    function meter(n) {
      wake(); $('sigs').hidden = true; if (n !== S.nb) { stop(); if (S.mode === 'make') { clear(); seatsN(n); store.set('ocarina-train-beats', n); load(); } else { S.seats.filter(o => o.at + o.d > n).forEach(o => { o.used = false; o.g.visible = false; }); S.seats = S.seats.filter(o => o.used); seatsN(n); strip(); } } for (let k = 0; k < n; k++) drum(k * .4, !k, k ? .11 : .2); say(`一節車廂 ${n} 個座位，就是 ${n} 拍`); ui(); layout();
    }

    /* ----- 唱：一拍有多長，由火車速度決定 ----- */
    function pitch(n) { wake(); S.n = n; const o = S.sel; if (o) { o.n = n; keep(); strip(); } if (!run) { if (o) sing(o.k, 0, .5, n); else tone(n, 0, .35, .2); } ui(); }
    function sing(k, delay, beat, n = 5) { if (k === 'h') { tone(n, delay, beat * .4, .2); tone(n, delay + beat / 2, beat * .4, .2); } else tone(n, delay, beat * KIND[k].d * .92, .2); }
    // 自由坐、編一首歌：先用節拍器打一小節預備拍，火車才開；自由坐唱兩次就到站
    function go(who, list) { wake(); hush(); if (who === 'song') turn(S.cars.findIndex(c => c.length), true); const beat = 60 / BPM[S.spd], pre = who === 'free' || who === 'song' ? S.nb : 0; run = { who, list, t0: now() + (pre ? .3 + pre * beat : who === 'target' ? .35 : .95), beat, n: -1 - pre, left: 2, fired: new Set() }; if (pre) { S.sel = null; strip(); $('q').innerHTML = '<span class="pre">預備' + '<i></i>'.repeat(pre) + '</span>'; } ui(); }
    function click(at, hi) { bell(hi ? 2093 : 1568, at, .16); drum(at, true, hi ? .2 : .12); }
    function stop() { hush(); run = null; ui(); strip(); }
    const hush = () => { if (!ac) return; const o = bus; o.gain.setTargetAtTime(0, ac.currentTime, .03); bus = ac.createGain(); bus.connect(ac.destination); bus.connect(rev); };
    function whistle() { [[8, 0, .22], [8, .3, .42]].forEach(q => { tone(q[0], q[1], q[2], .07); tone(5, q[1], q[2], .06); }); }
    function runTick() {
      if (!run) return; const b = (now() - run.t0) / run.beat, L = run.who === 'target' ? run.list : S.seats;
      const bn = Math.floor(b + .12 / run.beat); if (bn > run.n && bn < 0) { run.n = bn; const k = bn + S.nb; if (k >= 0) { click(Math.max(0, run.t0 + bn * run.beat - now()), !k); [...$('q').querySelectorAll('i')].forEach((e, x) => e.classList.toggle('on', x <= k)); } }
      if (bn > run.n && bn < S.nb && bn >= 0) { if (!bn && $('q').querySelector('.pre')) say(run.who === 'song' ? '聽聽看，這是你編的歌' : '坐幾個位子，就唱幾拍'); run.n = bn; const dl = Math.max(0, run.t0 + bn * run.beat - now()); drum(dl, bn === 0, bn ? .11 : .2); L.forEach(p => { if (p.at === bn) sing(p.k, dl, run.beat, p.n); }); if (!calm) puffAt(); }
      run.b = b; if (b >= S.nb) { const nx = run.who === 'song' ? S.cars.findIndex((c, k) => k > S.car && c.length) : 0; if (run.who === 'free' && --run.left <= 0) { run = null; whistle(); say('唱完兩次，到站了'); ui(); } else if (run.who === 'free' || (run.who === 'song' && nx > 0)) { if (nx > 0) turn(nx, true); run.t0 += S.nb * run.beat; run.n = -1; run.b = b - S.nb; } else if (run.who === 'song') { run = null; [5, 8].forEach((n, k) => bell(n, k * .14, .08)); burst(); say('到站了，這是你編的歌'); ui(); } else { const w = run.who; run = null; w === 'mine' ? judge() : listened(); ui(); } } strip2();
    }
    function speed(k) { S.spd = k; if (run) { const b = (now() - run.t0) / run.beat; run.beat = 60 / BPM[k]; run.t0 = now() - b * run.beat; } if (S.mode === 'free') say('火車快或慢，座位都一樣'); ui(); }

    /* ----- 玩法：自由坐、闖關、編一首歌 ----- */
    function start(m) { wake(); stop(); clear(); S.mode = m; S.q = 0; S.solved = false; $('start').hidden = $('end').hidden = $('sigs').hidden = true; seatsN(m === 'make' && [2, 3].includes(+store.get('ocarina-train-beats')) ? +store.get('ocarina-train-beats') : 4); $('hud').hidden = $('tray').hidden = $('strip').hidden = $('cards').hidden = false; S.n = 5; if (open()) { S.target = null; if (m === 'make') load(); else strip(); say(m === 'make' ? '選一個音，再請乘客上車' : '請乘客上車，坐幾格唱幾拍'); ui(); layout(); if (!store.get(SEEN[m])) help(); } else if (store.get(SEEN.quest)) ask(); else { strip(); ui(); say(''); after = ask; help(); } layout(); }
    function ask() { clear(); S.solved = false; let a; do a = pick(BANK[S.q]); while (a.join('') === lastQ); lastQ = a.join(''); S.target = toList(a); strip(); ui(); if (S.mode === 'listen') { say('仔細聽，誰搭了這班火車'); later(() => go('target', S.target), 500); } else say(S.mode === 'notes' ? '看音符，請乘客上車' : '看簡譜，請乘客上車'); }
    function listened() { say('換你請乘客上車'); }
    function judge() {
      const a = ord(S.seats), b = S.target; if (sig(S.seats) === b.map(p => p.k).join('')) { S.solved = true; S.q++; say(pick(['答對了，我們一起出發', '大家都坐對位子了'])); [1, 3, 5, 8].forEach((n, k) => bell(n, k * .1, .1)); burst(); strip(); ui(); later(() => S.q >= NQ ? finish() : ask(), 2600); return; }
      let k = 0; while (a[k] && b[k] && a[k].k === b[k].k) k++; S.bad = a[k] ? a[k].at : -1; say(S.mode === 'listen' ? '這裡不太一樣，再聽一次' : '這裡不太一樣，再看看'); drum(0, false, .2); strip();
    }
    function finish() { S.solved = false; $('end').hidden = false; $('tray').hidden = $('strip').hidden = $('cards').hidden = true; $('endT').textContent = { listen: '你聽得出誰坐了火車', read: '你看得懂簡譜的拍子了', notes: '你認識音符家族了' }[S.mode]; const v = LV.indexOf(S.mode); store.set('ocarina-train-lv', (v + 1) % 3); $('endH').textContent = v < 2 ? `第 ${v + 1} 關到站了` : '三關都到站了'; $('endN').textContent = v < 2 ? `第 ${v + 2} 關` : '編一首歌'; whistle(); }
    /* 闖關：聽一聽 → 看簡譜 → 看音符，下次從還沒過的那關接著玩 */
    const LV = ['listen', 'read', 'notes'], LVN = ['聽一聽', '看簡譜', '看音符'], level = () => { const n = +store.get('ocarina-train-lv'); return n === 1 || n === 2 ? n : 0; }, menu = () => $('lvT').textContent = `第 ${level() + 1} 關 ${LVN[level()]}`;
    // 說明分三種：整個遊戲、闖關、編歌，各在第一次自動跳出
    const SEEN = { free: 'ocarina-train-open', quest: 'ocarina-train-quest', make: 'ocarina-train-make' }, topic = () => S.mode === 'make' ? 'make' : LV.includes(S.mode) ? 'quest' : 'free'; let after = null; let timers = []; const later = (f, ms) => timers.push(setTimeout(f, ms)), cancel = () => { timers.forEach(clearTimeout); timers = []; };
    function home() { after = null; cancel(); stop(); clear(); S.mode = null; S.solved = false; if (!$('help').hidden) shut(); ['hud', 'tray', 'strip', 'cards', 'cars', 'sigs', 'end'].forEach(k => $(k).hidden = true); $('start').hidden = false; menu(); seatsN(4); layout(); }

    /* ----- 畫面文字與座位格 ----- */
    const say = t => $('q').textContent = t, STAR = 'M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.300L12 17.2 6.4 20.300l1.2-6.300L3 9.600l6.3-.8z';
    const HD = (x, o) => `<ellipse class="${o ? 'open' : 'full'}" cx="${x}" cy="31" rx="6.6" ry="4.8" transform="rotate(-20 ${x} 31)"/>`, GL = { h: ['0 0 48 40', HD(12) + HD(34) + '<path d="M18 29V8M40 29V8"/><path class="beam" d="M17 8h24"/>'], 1: ['0 0 24 40', HD(10) + '<path d="M16 29V5"/>'], 2: ['0 0 24 40', HD(10, 1) + '<path d="M16 29V5"/>'], 4: ['0 0 24 40', '<ellipse class="open" cx="12" cy="22" rx="8.4" ry="5.4"/>'], r: ['0 0 24 40', '<path class="rest" d="M9 6l7 9c-5 4-5 6 0 12-7-3-9 2-3 7"/>'] }, glyph = k => `<svg viewBox="${GL[k][0]}">${GL[k][1]}</svg>`;
    const note = p => p.k === 'h' ? `<span class="half">${NUM(p.n || 5)}${NUM(p.n || 5)}</span>` : `<span>${NUM(p.n || 5)}</span>` + '<span><b>－</b></span>'.repeat(KIND[p.k].d - 1);
    function strip() {
      if (!S.mode) return; const read = S.mode === 'read', look = S.mode === 'notes', L = read ? S.target : S.seats, plain = read && S.q > 0 && !S.solved, hideN = (S.mode === 'listen' || look) && !S.solved, out = []; let k = 0;
      while (k < S.nb) { const p = L.find(q => q.at === k); if (p) { const d = KIND[p.k].d, seated = S.seats.find(q => q.at === k); out.push(`<button class="blk${plain ? ' plain' : ''}${seated && S.bad === k ? ' bad' : ''}${seated && seated === S.sel ? ' sel' : ''}" data-at="${k}" style="flex:${d} ${d} 0" aria-label="${KIND[p.k].n}，${p.k === 'h' ? '半拍兩個' : d + ' 拍'}"><i></i>${hideN ? Array(d).fill('<span></span>').join('') : note(p)}</button>`); k += d; } else { out.push(`<div class="blk none" data-at="${k}" style="flex:1 1 0"><i></i><span>${open() ? '<b>0</b>' : ''}</span></div>`); k++; } } $('strip').innerHTML = out.join('');
      [...$('strip').querySelectorAll('button')].forEach(e => e.onclick = () => { const o = S.seats.find(q => q.at === +e.dataset.at); if (!o) return; if (S.mode !== 'make') { off(o); return ui(); } if (run) return; wake(); S.sel = o; S.n = o.n; if (!run) sing(o.k, 0, .5, o.n); say('選一個音，幫他換歌聲'); strip(); ui(); });
      { const M = look ? S.target : S.seats, vis = look || S.solved || (S.mode === 'free' && S.notes) || S.mode === 'make', h = []; let a = 0; if (vis) while (a < S.nb) { const p = M.find(q => q.at === a), d = p ? KIND[p.k].d : 1; h.push(`<div style="flex:${d} ${d} 0"><span style="width:${100 / d}%">${p ? glyph(p.k) : open() && S.seats.length ? glyph('r') : ''}</span>${d > 1 ? '<i></i>' : ''}</div>`); a += d; } $('cards').innerHTML = h.join(''); }
      if (S.cars) { S.cars[S.car] = S.seats; $('cars').innerHTML = S.cars.map((c, i) => { let a = 0, h = ''; while (a < S.nb) { const p = c.find(q => q.at === a), d = p ? p.d : 1; h += `<span class="${p ? '' : 'no'}${p && p.k === 'h' ? ' hf' : ''}" style="flex:${d} ${d} 0">${p ? p.k === 'h' ? NUM(p.n) + NUM(p.n) : NUM(p.n) + '<b>－</b>'.repeat(d - 1) : ''}</span>`; a += d; } return `<button data-c="${i}" aria-pressed="${i === S.car}" aria-label="第 ${i + 1} 節車廂">${h}</button>`; }).join(''); }
    }
    function strip2() { const b = run ? run.b : -1; [...$('strip').children].forEach(e => { const a = +e.dataset.at, d = parseFloat(e.style.flexGrow) || 1; e.firstElementChild.style.width = Math.max(0, Math.min(1, (b - a) / d)) * 100 + '%'; }); }
    function ui() {
      const free = open(), make = S.mode === 'make'; $('mode').textContent = LV.includes(S.mode) ? `第 ${LV.indexOf(S.mode) + 1} 關` : ''; $('stars').hidden = free; $('stars').innerHTML = Array.from({ length: NQ }, (_, k) => `<svg class="${k < S.q ? 'on' : ''}" viewBox="0 0 24 24"><path d="${STAR}"/></svg>`).join('');
      $('keys').hidden = $('cars').hidden = !make; $('mode').hidden = free; $('sig').hidden = !free; $('sigT').innerHTML = `${FR(S.nb)}一節 ${S.nb} 拍`; [...$('sigs').children].forEach(e => e.setAttribute('aria-pressed', +e.dataset.b === S.nb)); [...$('keys').children].forEach(e => e.setAttribute('aria-pressed', +e.dataset.n === S.n)); $('eye').hidden = S.mode !== 'free'; $('eye').setAttribute('aria-pressed', S.notes); $('again').hidden = S.mode !== 'listen'; const on = run && (run.who === 'free' || run.who === 'song'); $('goT').textContent = on ? '停車' : '開車'; $('goI').setAttribute('d', on ? 'M7 5h10v14H7z' : 'M7 4l13 8-13 8z'); $('drive').disabled = !!S.solved || !!(run && !on); $('again').disabled = !!run || S.solved; [...document.querySelectorAll('#spd button')].forEach((e, k) => e.setAttribute('aria-pressed', k === S.spd)); [...document.querySelectorAll('#who button')].forEach(e => e.disabled = !!S.solved || !!(run && run.who !== 'free') || KIND[e.dataset.k].d > S.nb);
    }
    $('who').innerHTML = ['h', 1, 2, 4].map(k => `<button data-k="${k}" aria-label="${KIND[k].n}，${KIND[k].say}"><img src="img/p${k}.webp" alt=""><span class="${k === 'h' ? 'hf' : ''}">${'<i></i>'.repeat(k === 'h' ? 2 : k)}</span></button>`).join('');
    $('keys').innerHTML = [1, 2, 3, 4, 5, 6, 7, 8].map(n => `<button data-n="${n}" aria-label="${n === 8 ? '高音 1' : n}">${NUM(n)}</button>`).join(''); $('keys').onclick = e => { const b = e.target.closest('button'); if (b) pitch(+b.dataset.n); };
    $('eye').onclick = () => { S.notes = !S.notes; store.set('ocarina-train-notes', S.notes ? 1 : 0); say(S.notes ? '音符卡出來了' : '音符卡收起來了'); strip(); ui(); };
    $('who').onclick = e => { const b = e.target.closest('button'); if (b) { board(b.dataset.k); ui(); } };
    $('drive').onclick = () => { wake(); if (run && (run.who === 'free' || run.who === 'song')) { stop(); return say(S.mode === 'make' ? '選一個音，再請乘客上車' : '請乘客上車，坐幾格唱幾拍'); } if (S.mode === 'make') { if (!S.cars.flat().length) return say('先請一位乘客上車'); return go('song'); } if (S.mode === 'free') { if (!S.seats.length) return say('先請一位乘客上車'); return go('free'); } if (total(S.seats) < 4) return say(`還有 ${4 - total(S.seats)} 個空位`); S.bad = -1; strip(); go('mine'); };
    $('again').onclick = () => { wake(); say('仔細聽'); go('target', S.target); }; $('spd').onclick = e => { const b = e.target.closest('button'); if (b) { wake(); speed(+b.dataset.s); } };
    $('cars').onclick = e => { const b = e.target.closest('button'); if (!b || run) return; wake(); turn(+b.dataset.c, true); say(`第 ${S.car + 1} 節車廂`); }; $('sig').onclick = () => { $('sigs').hidden = !$('sigs').hidden; $('sig').setAttribute('aria-expanded', !$('sigs').hidden); }; $('sigs').onclick = e => { const b = e.target.closest('button'); if (b) { meter(+b.dataset.b); $('sig').setAttribute('aria-expanded', false); } }; $('sigs').innerHTML = [2, 3, 4].map(n => `<button data-b="${n}">${FR(n)}一節 ${n} 拍</button>`).join(''); addEventListener('pointerdown', e => { if (!$('sigs').hidden && !e.target.closest('#sigs,#sig')) { $('sigs').hidden = true; $('sig').setAttribute('aria-expanded', false); } });
    $('homeB').onclick = home; document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => start(b.dataset.m === 'quest' ? LV[level()] : b.dataset.m)); $('endN').onclick = () => start({ listen: 'read', read: 'notes', notes: 'make' }[S.mode]); $('endA').onclick = () => start(S.mode);

    /* ----- 陶笛精靈說明：和毛球精靈一樣的輕短音 ----- */
    let sayT = 0; function help() { stop(); $('help').hidden = false; clearTimeout(sayT); const tp = topic(); document.querySelectorAll('#help [data-h]').forEach(e => e.hidden = e.dataset.h !== tp); const q = [...document.querySelectorAll('#help p:not([hidden])')].flatMap(p => { const t = p.textContent; p.innerHTML = [...t].map(c => `<span class="ch off">${c}</span>`).join(''); return [...p.children]; }); let k = 0; $('teller').classList.add('talk'); const st = () => { if (k >= q.length) return $('teller').classList.remove('talk'); q[k++].classList.remove('off'); if (k % 3 === 1) tone(pick([5, 6, 8]), 0, .08, .035); sayT = setTimeout(st, 55); }; if (calm) q.forEach(e => e.classList.remove('off')); else st(); $('ok').focus({ preventScroll: true }); }
    function shut() { clearTimeout(sayT); document.querySelectorAll('.ch.off').forEach(e => e.classList.remove('off')); $('help').hidden = true; store.set(SEEN[topic()], 1); const f = after; after = null; if (f) f(); }
    $('guide').onclick = () => { wake(); help(); }; $('ok').onclick = () => { wake(); shut(); }; addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('help').hidden) shut(); else if (S.mode) home(); } });

    /* ----- 鏡頭：座位格永遠對齊在座位正下方 ----- */
    const v3 = new T.Vector3(); let dist = 20, lookY = 1, camX = 0, pxW = 390, pxH = 733;
    function layout() {
      const w = pxW = innerWidth, h = pxH = innerHeight; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); cam.aspect = w / h; const wide = w / h > 1.1, tan = Math.tan(cam.fov * Math.PI / 360), th = S.mode && !$('tray').hidden ? $('tray').offsetHeight + 12 : wide ? h * .2 : $('start').querySelector('.plate:not(a)').offsetHeight + 26, py = h - th - (S.mode ? $('strip').offsetHeight + 26 : 20), cut = (4 - S.nb) * SW / 2, halfW = wide ? S.mode ? 5.3 - cut : 7 : S.mode ? 2.78 - cut : 4.6; camX = wide ? S.mode ? -1.5 - cut : .7 : S.mode ? -cut : -1.5;
      dist = Math.max(halfW / (tan * cam.aspect), 3.6 / Math.max(80, py - (h < 430 ? 8 : S.mode === 'make' && !wide ? 126 : 74)) * h / 2 / tan); const upp = 2 * dist * tan / h; lookY = .25 + (py - h / 2) * upp; cam.position.set(camX, lookY + dist * .1, dist); cam.lookAt(camX, lookY, 0); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); scene.fog.near = dist + 12; scene.fog.far = dist + 80;
      const p = x => (v3.set(x, .3, .85).project(cam).x + 1) / 2 * w, a = p(X0), b = p(X0 + S.nb * SW), y = (1 - v3.set(0, .2, .85).project(cam).y) / 2 * h; Object.assign($('strip').style, { left: a + 'px', width: b - a + 'px', top: Math.min(y + 6, h - th - $('strip').offsetHeight - 12) + 'px' }); const py2 = q => (1 - v3.set(0, q, .88).project(cam).y) / 2 * h, c0 = py2(FL + .57), c1 = py2(FL - .17); Object.assign($('cards').style, { left: a + 'px', width: b - a + 'px', top: c0 + 'px', height: c1 - c0 + 'px' });
    }
    addEventListener('resize', layout); $('c').addEventListener('pointerdown', e => { if (!S.mode) return; const r = $('strip').getBoundingClientRect(), k = Math.floor((e.clientX - r.left) / r.width * S.nb); if (k < 0 || k >= S.nb || e.clientY > r.top || e.clientY < r.top - r.width * 3 / S.nb) return; const o = S.seats.find(q => q.at <= k && k < q.at + q.d); if (o) off(o); ui(); });

    /* ----- 每一格 ----- */
    function puffAt() { const s = puffs[puffK++ % puffs.length]; s.userData.t = 0; s.position.set(X0 - 2.47, FL + 2, 0); }
    const sparks = Array.from({ length: 40 }, () => { const s = W.glow('#ffd76a', .4, 0); s.userData.l = 0; scene.add(s); return s; }); function burst() { if (calm) return; sparks.forEach(s => { s.position.set(rnd(-2.6, 2.6), 1.8, .9); s.userData.v = [rnd(-1.5, 1.5), rnd(2, 5), rnd(0, 1)]; s.userData.l = 1; }); }
    function update(dt) {
      clock += dt; const t = clock; if (!calm) W.wind.value = t; runTick(); const tv = run && run.b >= 0 ? BPM[S.spd] / 60 * 1.5 : S.solved ? 3 : S.mode ? 0 : 1.2; vel += (tv - vel) * Math.min(1, dt * 2.2); if (!calm) scroll += vel * dt; const span = CW * NC; chunks.forEach((g, k) => g.position.x = ((k * CW + scroll) % span + span) % span - span / 2 + CW / 2 - CW); { const vw = (dist + 16) * Math.tan(cam.fov * Math.PI / 360) * cam.aspect + CW / 2 + 2; chunks.forEach(g => g.visible = Math.abs(g.position.x - camX) < vw); } wheels.forEach(([g, r]) => g.rotation.z = scroll / r); train.position.y = calm ? 0 : Math.abs(Math.sin(scroll * 3.1)) * .018 * Math.min(1, vel);
      const b = run ? run.b : -9; wagons[S.nb].p.forEach((m, k) => { const on = b >= k && b < k + 1; m.emissiveIntensity += ((on ? 1.3 : 0) - m.emissiveIntensity) * Math.min(1, dt * 14); });
      S.seats.forEach(o => { o.t = Math.min(1, o.t + dt * 2.6); const u = calm ? 1 : o.t, on = run && run.who !== 'target' && b >= o.at && b < o.at + o.d, f = on ? b - o.at : 0; o.sing += ((on ? 1 : 0) - o.sing) * Math.min(1, dt * 12); const beat = on ? Math.abs(Math.sin((o.k === 'h' ? f * 2 : f) * Math.PI)) : 0; o.g.position.set(o.x, FL + .2 + (1 - u) * -1 + Math.sin(u * Math.PI) * 1.3 + (o.k === 'h' ? beat * .28 : o.sing * .1) + (S.solved ? Math.abs(Math.sin(t * 6 + o.at)) * .22 : 0) + (S.bad === o.at ? Math.abs(Math.sin(t * 5)) * .1 : 0), (1 - u) * 2.2 - .05); const q = 1 + .06 * o.sing * (o.k === 'h' ? beat : 1) + (o.k !== 'h' && on ? .025 * Math.sin(t * 9) : 0); o.g.scale.set(2 - q, q, 2 - q); o.g.rotation.z = calm ? 0 : Math.sin(t * 1.8 + o.at) * .025 + (on && o.k !== 'h' ? Math.sin(f * Math.PI) * .07 : 0); if (on && !calm && Math.random() < dt * 5) { const s = sparks[Math.random() * 40 | 0]; if (s.userData.l <= 0) { s.position.set(o.x + rnd(-.3, .3), FL + 1.5, .6); s.userData.v = [rnd(-.3, .3), 1.2, .2]; s.userData.l = .8; } } });
      sparks.forEach(s => { const d = s.userData; if (d.l <= 0) { s.material.opacity = 0; return; } d.l -= dt * .8; d.v[1] -= dt * 3; s.position.x += d.v[0] * dt; s.position.y += d.v[1] * dt; s.position.z += d.v[2] * dt; s.material.opacity = Math.max(0, d.l) * .9; });
      puffs.forEach(s => { const d = s.userData; d.t += dt; const u = d.t / 2.2; if (u >= 1) { s.material.opacity = 0; s.position.y = -20; return; } s.position.x += (vel * .9 + .2) * dt; s.position.y += (1.1 - u * .6) * dt; s.scale.setScalar(.5 + u * 1.7); s.material.opacity = .85 * (1 - u); });
      if (!S.mode && !calm && Math.floor(t * 1.3) !== Math.floor((t - dt) * 1.3)) puffAt();
    }
    menu(); layout(); if (!store.get(SEEN.free)) help(); let raf, last = 0; const loop = q => { raf = requestAnimationFrame(loop); const dt = Math.min(.05, (q - last) / 1000 || 0); last = q; update(dt); renderer.render(scene, cam); }; raf = requestAnimationFrame(loop); document.addEventListener('visibilitychange', () => { if (document.hidden) { if (run) stop(); sleep(); } });
    [...document.querySelectorAll('#start [data-m]')].forEach(b => b.disabled = false); if (document.fonts) document.fonts.ready.then(layout);
    window.train = { S, start, home, board, update, layout, draw: () => renderer.render(scene, cam), halt: () => cancelAnimationFrame(raf), get run() { return run; }, info: renderer.info, build, scene, KIND };
  }
}
