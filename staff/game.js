// 走進五線譜：山坡就是五線譜，走得越高，聲音越高
{
  const $ = id => document.getElementById(id), T = window.THREE, W = window.World, { wake, tone, bell, drum, hush, sleep } = window.Sound, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let renderer; try { if (!W) throw 0; renderer = new T.WebGLRenderer({ canvas: $('c'), antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (e) { $('start').hidden = true; $('fail').hidden = false; }
  if (renderer) {
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .92; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0, 0);
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 600);
    const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };

    /* ----- 光線與天空（和音符小火車相同） ----- */
    scene.fog = new T.Fog('#b7a3d6', 34, 100); scene.add(new T.HemisphereLight('#cdd4ff', '#8a7466', .5));
    const sun = new T.DirectionalLight('#ffdcae', 1.75); sun.position.set(-7, 13, 9); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 10, bottom: -8, far: 40 }); sun.shadow.bias = -.002; sun.shadow.normalBias = .04; scene.add(sun);
    const still = new T.Group(), live = new T.Group(); scene.add(still, live); W.sky(still);
    {
      const pm = new T.PMREMGenerator(renderer), e = new T.Scene(), sky = W.canvas(64, 64, g => { const q = g.createLinearGradient(0, 0, 0, 64);[[0, '#7b8ae0'], [.45, '#e7b8d4'], [.55, '#ffd9a8'], [.62, '#6f7a4a'], [1, '#3e4a30']].forEach(x => q.addColorStop(...x)); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
      e.add(new T.Mesh(new T.SphereGeometry(50, 24, 16), new T.MeshBasicMaterial({ side: T.BackSide, map: W.tex(sky) }))); scene.environment = pm.fromScene(e, .02).texture; pm.dispose();
    }

    /* ----- 山坡：s 是沿著坡往上的距離，第一條線在 s=0，線距是 1 ----- */
    const TH = 48 * Math.PI / 180, SIN = Math.sin(TH), COS = Math.cos(TH), TAN = Math.tan(TH), S0 = -2.4, S1 = 5.5;
    const table = []; { const ease = u => { u = clamp(u, 0, 1); return 1 - u * u * (3 - 2 * u); }; for (let z = 0, y = 0; z >= -45; z -= .1) { table[Math.round(z * 10) + 450] = y; const s = -z / COS; y += .1 * TAN * (s < S1 ? 1 : ease((s - S1) / 1.6)); } for (let z = 0, y = 0; z <= 20; z += .1) { table[Math.round(z * 10) + 450] = y; const s = -z / COS; y -= .1 * TAN * (s > S0 ? 1 : ease((S0 - s) / 3)); } }
    const height = z => { const q = clamp(z * 10 + 450, 0, 649), i = Math.floor(q); return table[i] + (table[i + 1] - table[i]) * (q - i); };
    {
      const g = new T.PlaneGeometry(90, 62, 1, 310); g.rotateX(-Math.PI / 2); g.translate(0, 0, -13); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, height(p.getZ(i))); g.computeVertexNormals();
      const lawn = W.tex(W.canvas(512, 512, (g, w) => { g.fillStyle = '#6f9345'; g.fillRect(0, 0, w, w); for (let k = 0; k < 5200; k++) { g.strokeStyle = pick(['#628639', '#7fa352', '#5b7d38']); g.lineWidth = rnd(1, 2.4); const x = rnd(w), y = rnd(w); g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-4, 4), y - rnd(5, 13)); g.stroke(); } })); lawn.wrapS = lawn.wrapT = T.RepeatWrapping; lawn.repeat.set(14, 10); lawn.anisotropy = 8;
      const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: lawn, color: '#cfd8c4', roughness: 1, envMapIntensity: .3 })); m.receiveShadow = true; still.add(m);
      const put = (n, x0, x1, s0, s1, a, b) => Array.from({ length: n }, () => { const x = rnd(x0, x1), z = -rnd(s0, s1) * COS; return { x, z, y: height(z) - .03, s: rnd(a, b), ry: rnd(6.283) }; }), sides = (n, s0, s1, a, b) => put(n, -15, -7.6, s0, s1, a, b).concat(put(n, 7.6, 15, s0, s1, a, b));
      const kit = (n, l, c, grey) => W.kit(still, undefined, n, l, c, grey);
      kit('Grass_Common_Short', put(120, -12, 12, -6, -1.3, .3, .5).concat(put(120, -13, 13, 5.5, 8, .35, .55), sides(50, -1.3, 6, .35, .6)));
      kit('Flower_3_Group', put(9, -9, 9, -3.6, -1.7, .28, .38).concat(sides(5, -1, 6, .32, .42))); kit('Flower_4_Group', put(14, -9, 9, 5.5, 6.6, .3, .42).concat(sides(5, -1, 6, .32, .42)));
      kit('Mushroom_Common', put(5, -7, 7, -3.4, -1.8, .8, 1.1)); kit('Bush_Common_Flowers', put(7, -13, 13, 7.5, 9.5, .6, .85).concat(sides(2, 0, 6, .6, .8))); kit('Rock_Medium_1', sides(2, -1, 6, .25, .4));
      kit('CommonTree_1', put(4, -15, 15, 10, 13, .5, .75)); kit('CommonTree_1', put(4, -14, 14, 10, 13, .5, .7), '#ffb3d2', true); kit('Pine_1', put(4, -17, 17, 11, 15, .55, .8), '#b4dcc0'); kit('CommonTree_5', sides(1, 5, 8, .5, .6), '#cdb2ff', true);
    }

    /* ----- 坡面上的東西：線、音符 ----- */
    const hill = new T.Group(); hill.rotation.x = TH - Math.PI / 2; live.add(hill); const plane = new T.Plane(new T.Vector3(0, COS, SIN), 0);
    const LEN = 14.4, lines = Array.from({ length: 5 }, (_, k) => {
      const g = new T.Group(); g.position.y = k; hill.add(g); const m = new T.MeshStandardMaterial({ color: '#fff3d2', emissive: '#ffd98c', emissiveIntensity: .32, roughness: .6 });
      const bar = new T.Mesh(new T.BoxGeometry(LEN, .075, .05), m); bar.position.z = .045; g.add(bar);
      [-1, 1].forEach(s => { const w = W.mesh(new T.CylinderGeometry(.11, .13, .5, 12), W.mat('#8a5f42'), g, s * LEN / 2, 0, .2); w.rotation.x = Math.PI / 2; W.mesh(new T.SphereGeometry(.15, 14, 10), W.mat('#e3b65c', undefined, { roughness: .35, emissive: '#5a3500' }), g, s * LEN / 2, 0, .5); });
      return { g, bar, m, show: 0 };
    });
    const oval = (rx, ry) => { const s = new T.Shape(); s.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false, .24); return s; }, headGeo = new T.ShapeGeometry(oval(.58, .42), 40), rimGeo = (() => { const s = oval(.63, .47); s.holes.push(new T.Path(oval(.55, .39).getPoints(40))); return new T.ShapeGeometry(s, 40); })();
    function makeHead() {
      const g = new T.Group(), m = new T.MeshStandardMaterial({ color: '#f0a92e', emissive: '#ff9a1e', emissiveIntensity: .35, roughness: .5, transparent: true }), r = new T.MeshBasicMaterial({ color: '#4a2f16', transparent: true }), a = new T.Mesh(headGeo, m), b = new T.Mesh(rimGeo, r); a.position.z = .024; b.position.z = .03; const l = new T.Mesh(new T.BoxGeometry(1.7, .075, .05), new T.MeshStandardMaterial({ color: '#fff3d2', emissive: '#ffd98c', emissiveIntensity: .32 })); l.position.z = .045; g.add(a, b, l); hill.add(g); g.visible = false; return { g, m, r, fill: a, short: l, pop: 0 };
    }
    const place = (h, x, p) => { h.g.position.set(x, p / 2, 0); h.g.visible = true; h.short.visible = p === -2; }, hollow = (h, on) => { h.fill.visible = !on; h.r.color.set(on ? '#fff3d2' : '#4a2f16'); h.r.opacity = 1; };
    const heads = Array.from({ length: 9 }, makeHead), myHead = makeHead();

    /* ----- 角色 ----- */
    const shadeGeo = new T.PlaneGeometry(1.05, .62), shadeMat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: .36, color: '#1c2410', map: W.tex(W.canvas(64, 64, g => { const q = g.createRadialGradient(32, 32, 4, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.55, 'rgba(255,255,255,.65)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); })) }); // 腳下的影子
    const who = (build, k, h) => { const g = new T.Group(), b = build(); b.scale.setScalar(k); g.add(b); live.add(g); g.visible = false; b.traverse(q => q.castShadow = q.receiveShadow = false); const sh = new T.Mesh(shadeGeo, shadeMat); sh.renderOrder = 1; hill.add(sh); return { g, h, sh, x: 0, p: 0, fx: 0, fp: 0, t: 1, sing: 0, head: null }; };
    const elf = who(W.elf, .6), bird = who(W.bird, .72), fur = who(W.furball, .62), friends = [bird, fur]; elf.g.visible = true; friends.forEach(f => f.head = makeHead());
    const stand = (o, x, p) => { o.x = o.fx = x; o.p = o.fp = p; o.t = 1; };

    /* ----- 狀態 ----- */
    // 位置 p：0 是第一線，1 是第一間，2 是第二線……-2 是最低的 Do
    const FR = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.51, 1396.91, 1567.98], SOL = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];
    const MODE = {
      know: { name: '認識五線譜', lo: 0, hi: 8, w: 3.1, s: [-1.1, 6.1], end: '魔法口訣：線、間、線、間', next: 'five' },
      five: { name: '走進五線譜', lo: -1, hi: 9, w: 3.3, s: [-1.1, 6.3], end: '五線譜越上面，聲音越高', next: 'free' },
      free: { name: '寫一首歌', lo: -2, hi: 9, w: 3.6, s: [-1.7, 6.3] }
    }, NC = 6, NQ = 3, SAMPLE = [0, 0, 1, 2, 2, 1];
    const title = p => `第${'一二三四五'[p >> 1]}${p % 2 ? '間' : '線'}`, zig = p => p % 2 ? 1 : -1, solfa = p => SOL[(p + 2) % 7], number = p => (p + 2) % 7 + 1, high = p => p >= 5, num = p => `<b${high(p) ? ' class="hi"' : ''}>${number(p)}</b>`;
    const S = { mode: null, phase: '', q: 0, qs: [], cur: null, lock: false, n: 5, next: 0, labs: new Set(), mark: null, song: Array(NC).fill(null), opts: [], after: null, col: 0, play: null }; let clock = 0, colW = 1, viewW = 3;
    const M = () => MODE[S.mode], freq = p => FR[p + 2], colX = k => (k - (NC - 1) / 2) * colW;
    const store = { get: k => { try { return window.OLMSave ? OLMSave.raw.get('olm_set_' + k) : localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { window.OLMSave ? OLMSave.raw.set('olm_set_' + k, String(v)) : localStorage.setItem(k, v); } catch (e) { } } };
    let timers = []; const later = (f, ms) => timers.push(setTimeout(f, ms)), cancel = () => { timers.forEach(clearTimeout); timers = []; };
    const say = (a, b = '') => [[$('q'), a], [$('hint'), b]].forEach(([e, t]) => e.innerHTML = (t.match(/[^，]+，?/g) || []).map(x => `<span>${x}</span>`).join(''));
    function sing(o, p, at = 0, len = .6) { tone(freq(p), at, len, .2); if (o) later(() => { o.sing = 1; if (o.head) o.head.pop = 1; }, at * 1000); }

    /* ----- 走動 ----- */
    function walk(p, x, quiet) {
      p = clamp(p, M().lo, M().hi); if (x === undefined) x = elf.x;
      const u = elf.t; elf.fx += (elf.x - elf.fx) * u; elf.fp += (elf.p - elf.fp) * u; elf.x = x; elf.p = p; elf.t = 0; place(myHead, x, p); myHead.pop = 1; S.mark = p; if (!quiet) { hush(); sing(elf, p); }
    }

    /* ----- 譜旁邊的名字：左邊是線，右邊是間 ----- */
    $('labs').innerHTML = Array.from({ length: 9 }, (_, p) => `<span>${title(p)}</span>`).join(''); const labs = [...$('labs').children];
    const ALL = [0, 1, 2, 3, 4, 5, 6, 7, 8], label = (...p) => { S.labs = new Set(p); }, chant = k => { $('chant').hidden = k === null; [...$('chant').children].forEach((e, i) => e.className = i < k ? 'on' : ''); };
    $('chant').innerHTML = ALL.map(p => `<span>${p % 2 ? '間' : '線'}</span>`).join('');

    function start(m) {
      wake(); cancel(); hush(); S.play = null; S.mode = m; S.q = 0; S.lock = true; S.opts = []; S.n = 5; S.mark = null; label(); chant(null); heads.forEach(h => { h.g.visible = false; h.pop = 0; }); friends.forEach(gone); myHead.g.visible = false; elf.g.visible = true;
      ['start', 'end'].forEach(k => $(k).hidden = true); ['hud', 'tray'].forEach(k => $(k).hidden = false);
      if (m === 'free') { S.phase = 'free'; S.song = SAMPLE.slice(); S.col = 0; say('先聽精靈寫的歌', '等一下換你改'); layout(); S.song.forEach((p, k) => { hollow(heads[k], false); place(heads[k], colX(k), p); }); stand(elf, -(NC / 2) * colW, 0); }
      if (m === 'know') { S.phase = 'show'; S.n = 0; lines.forEach(l => l.show = 0); stand(elf, -1, -1); say('五線譜有五條線', '從下面往上數'); }
      if (m === 'five') { S.phase = 'ask'; label(...ALL); S.cur = null; stand(elf, 0, 4); say('走進五線譜', '越往上走，聲音越高'); S.qs = [{ k: pick(['line', 'gap']) }, { k: pick(['high', 'low']) }, { k: 'who' }]; }
      chips(); measure(); ui(); const go = { know, five: () => later(ask, 900), free: () => later(() => { S.lock = false; song(); }, 700) }[m]; if (m === 'know' || store.get('ocarina-staff')) { store.set('ocarina-staff', 1); go(); } else help(go);
    }

    /* ----- 認識五線譜：數線、數間、唸口訣，換孩子走一次，再找三個地方 ----- */
    function know() {
      let t = 700; const at = (ms, f) => { later(f, t); t += ms; };
      for (let i = 0; i < 5; i++) at(780, () => { S.n = i + 1; walk(i * 2, -1); S.labs.add(i * 2); });
      at(700, () => { }); at(700, () => { say('線和線中間，叫做間', '也從下面往上數'); S.mark = null; });
      for (let i = 0; i < 4; i++) at(780, () => { walk(i * 2 + 1, 1); S.labs.add(i * 2 + 1); });
      at(700, () => { }); at(1300, () => { say('魔法口訣', '線、間、線、間，往上走'); chant(0); ui(); stand(elf, -1, 0); myHead.g.visible = false; S.mark = null; });
      ALL.forEach(p => at(620, () => { walk(p, zig(p)); chant(p + 1); })); t += 700; at(0, climb);
    }
    function climb() { S.phase = 'climb'; S.lock = false; S.next = 0; S.mark = null; myHead.g.visible = false; stand(elf, 1.1, -1); chant(0); say('換你，邊唸邊往上走', '點一點亮亮的圈圈'); ring(0); ui(); }
    function ring(p) { place(heads[p], zig(p), p); hollow(heads[p], true); }
    function hop() {
      const p = S.next++; walk(p, zig(p)); hollow(heads[p], false); heads[p].pop = 1; chant(S.next); if (S.next < 9) return ring(S.next);
      S.lock = true; say('你會唸口訣了'); [1, 3, 5, 8].forEach((n, k) => bell(n, .7 + k * .1, .1)); later(burst, 700); later(() => { S.qs = [0, 1, pick([2, 3, 4, 5, 6, 7])]; find(); }, 2600);
    }
    function find() { S.phase = 'find'; S.lock = false; heads.forEach(h => h.g.visible = false); myHead.g.visible = false; S.mark = null; label(); chant(null); stand(elf, 0, -1); const p = S.qs[S.q]; say(`${title(p)}在哪裡？`, p % 2 ? '在兩條線的中間' : '從下面往上數'); ui(); }
    function found(p, x) {
      if (p < 0 || p > 8) { say(`${title(S.qs[S.q])}在哪裡？`, '點五線譜裡面'); drum(0, false, .15); return; }
      S.lock = true; walk(p, x); label(p); if (p === S.qs[S.q]) { S.q++; ui(); say(`對了，這是${title(p)}`); [1, 3, 5, 8].forEach((n, k) => bell(n, .6 + k * .1, .1)); later(burst, 500); later(() => S.q >= NQ ? finish() : find(), 2500); return; }
      drum(.5, false, .2); say(`這是${title(p)}，再找找看`, '從下面往上數'); later(() => { label(); S.mark = null; myHead.g.visible = false; S.lock = false; }, 1700);
    }

    /* ----- 走進五線譜：三題，直接點答案 ----- */
    const come = (f, x, p) => { stand(f, x, p); f.g.visible = true; f.in = 0; place(f.head, x, p); f.head.pop = 1; }, gone = f => { f.g.visible = false; f.head.g.visible = false; };
    function ask() {
      S.phase = 'ask'; S.lock = true; const c = S.cur = S.qs[S.q], x = Math.min(1.45, viewW - 1.7); heads.forEach(h => h.g.visible = false); friends.forEach(gone); S.opts = []; S.mark = null;
      if (!('high low who'.includes(c.k))) {
        const a = pick([2, 4, 6]), b = a + pick([-1, 1]), t = shuffle([-1.2, 1.2]); [[t[0], a], [t[1], b]].forEach(([x, p], k) => { place(heads[k], x, p); hollow(heads[k], true); S.opts.push({ x, p, ok: (c.k === 'gap') === !!(p % 2) }); }); say(c.k === 'line' ? '哪個圈圈在線上？' : '哪個圈圈在間？', c.k === 'line' ? '線會從中間穿過去' : '上下都有線');
      } else {
        const [f, g] = shuffle(friends), s = pick([-1, 1]); come(f, -x * s, pick([0, 1, 2])); come(g, x * s, pick([6, 7, 8])); c.t = c.k === 'high' ? g : c.k === 'low' ? f : pick([f, g]); S.opts = [f, g].map(q => ({ x: q.x, p: q.p, f: q, ok: q === c.t }));
        say({ high: '誰的聲音比較高？', low: '誰的聲音比較低？', who: '聽聽看，是誰在唱歌？' }[c.k], '點一點他'); later(listen, 800);
      }
      rest(); ui(); later(() => { S.lock = false; ui(); }, c.t ? 2300 : 500);
    }
    function rest() { S.mark = null; myHead.g.visible = false; if (S.cur.t) { elf.g.visible = true; stand(elf, 0, 4); place(myHead, 0, 4); } else elf.g.visible = false; }
    function listen() { hush(); const c = S.cur; if (c.k === 'who') tone(freq(c.t.p), 0, 1, .2); else if (c.t) friends.slice().sort((a, b) => a.p - b.p).forEach((f, k) => sing(f, f.p, k * .95, .8)); }
    function answer(o) {
      S.lock = true; ui(); const c = S.cur; hush(); if (!elf.g.visible) { elf.g.visible = true; stand(elf, 0, -1); }
      if (o.f) { walk(o.p, o.x + (o.x > 0 ? -1.15 : 1.15), true); later(() => sing(o.f, o.p, 0, .8), 250); } else { S.opts.forEach((q, k) => { if (q === o) heads[k].g.visible = false; }); walk(o.p, o.x); }
      later(() => {
        if (o.ok) { S.q++; [1, 3, 5, 8].forEach((n, k) => bell(n, .5 + k * .1, .1)); burst(); ui(); say({ line: `對了，這是${title(o.p)}`, gap: `對了，這是${title(o.p)}`, high: '對了，站得高，聲音也高', low: '對了，站得低，聲音也低', who: '對了，就是他唱的' }[c.k]); later(() => S.q >= NQ ? finish() : ask(), 2700); return; }
        drum(0, false, .2); say({ line: `這是${title(o.p)}，再找找看`, gap: `這是${title(o.p)}，再找找看`, high: '這位比較低，再聽一次', low: '這位比較高，再聽一次', who: '不是他，再聽一次' }[c.k], $('hint').textContent);
        later(() => { S.opts.forEach((q, k) => { if (!q.f) heads[k].g.visible = true; }); rest(); listen(); }, 1500); later(() => { S.lock = false; ui(); }, 1500 + (c.t ? 1900 : 0));
      }, 1000);
    }
    function finish() { S.phase = 'end'; elf.g.visible = true; $('end').hidden = false; $('tray').hidden = true; label(); chant(null); $('endT').textContent = M().end; $('endN').textContent = MODE[M().next].name; [1, 3, 5, 8, 'b'].forEach((n, k) => tone(n, k * .13, .3, .12)); layout(); }
    function home() { cancel(); hush(); S.after = null; shut(); S.play = null; S.mode = null; S.n = 5; S.mark = null; label(); chant(null); chips(); elf.g.visible = true; S.phase = ''; S.lock = false; heads.forEach(h => h.g.visible = false); friends.forEach(gone); $('hud').hidden = $('tray').hidden = $('end').hidden = true; myHead.g.visible = false; $('start').hidden = false; intro(); layout(); }
    function intro() { stand(elf, -.2, 4); place(myHead, -.2, 4); come(bird, 1.5, 6); come(fur, -1.7, 1); [bird, fur].forEach(f => f.in = 1); }

    /* ----- 寫一首歌：六個位置，由左到右；放好就顯示唱名和簡譜 ----- */
    $('chips').innerHTML = '<div></div>'.repeat(NC); const chipE = [...$('chips').children];
    function chips() { const f = S.mode === 'free'; chipE.forEach((e, k) => { const p = S.song[k]; e.hidden = !f || p === null; if (f && p !== null) e.innerHTML = `<i>${solfa(p)}</i>${num(p)}`; }); }
    function note(k, p) { S.song[k] = p; S.col = k; hollow(heads[k], false); place(heads[k], colX(k), p); heads[k].pop = 1; myHead.g.visible = false; walk(p, colX(k)); myHead.g.visible = false; chips(); say(`${high(p) ? '高音 ' : ''}${solfa(p)}`, `簡譜 ${num(p)}`); ui(); }
    function stopSong() { if (!S.play) return; S.play = null; chipE.forEach(e => e.className = ''); cancel(); hush(); ui(); }
    function song() { wake(); if (S.play) return stopSong(); if (S.song.every(p => p === null)) return say('先放一個音符'); hush(); cancel(); S.play = { k: -1 }; say('從左邊唱到右邊'); ui(); const beat = 620; S.song.forEach((p, k) => later(() => { S.col = k; chipE.forEach((e, i) => e.className = i === k ? 'on' : ''); if (p === null) return drum(0, false, .06); walk(p, colX(k), true); myHead.g.visible = false; heads[k].pop = 1; elf.sing = 1; tone(freq(p), 0, .55, .2); }, 350 + k * beat)); later(() => { S.play = null; chipE.forEach(e => e.className = ''); const own = S.song.some((p, i) => p !== SAMPLE[i]); if (own) say('這是你寫的歌', '換個音符，再唱一次'); else say('換你，點山坡換音符', '按住往上拉，聲音變高'); ui(); }, 500 + NC * beat); }
    function wipe() { wake(); stopSong(); S.song.fill(null); chips(); heads.forEach(h => h.g.visible = false); S.col = 0; stand(elf, -(NC / 2) * colW, 0); say('點山坡，放下音符', '再點一次就拿走'); ui(); }

    /* ----- 按鈕 ----- */
    const STAR = 'M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.300L12 17.2 6.4 20.300l1.2-6.300L3 9.600l6.3-.8z';
    function ui() {
      if (!S.mode) return; const f = S.mode === 'free', a = S.phase === 'ask'; $('mode').textContent = M().name; $('stars').hidden = f; $('stars').innerHTML = Array.from({ length: NQ }, (_, k) => `<svg class="${k < S.q ? 'on' : ''}" viewBox="0 0 24 24"><path d="${STAR}"/></svg>`).join('');
      $('again').hidden = !a || !S.cur || !S.cur.t; $('again').disabled = S.lock; $('b2').hidden = !f; $('ok2').textContent = S.play ? '停下來' : '唱出來';
      layout();
    }
    $('ok2').onclick = song; $('again').onclick = () => { wake(); listen(); }; $('wipe').onclick = wipe;
    $('homeB').onclick = home; document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => start(b.dataset.m)); $('endA').onclick = () => start(S.mode); $('endN').onclick = () => start(M().next);
    addEventListener('keydown', e => {
      if (!$('help').hidden) { if (e.key === 'Escape') shut(); return; } if (!S.mode || S.phase === 'end') return; if (e.key === 'Escape') return home();
      const d = { ArrowUp: 1, ArrowDown: -1 }[e.key], c = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) e.preventDefault(); if (S.lock) return; if (S.phase === 'climb' && d === 1) { wake(); hop(); }
      if (S.mode !== 'free') return; if (e.key === 'Enter' && e.target === document.body) return song(); if (S.play || !(d || c)) return; wake(); const k = clamp(S.col + (c || 0), 0, NC - 1), p = S.song[k]; if (d || p === null) note(k, clamp((p === null ? elf.p : p) + (d || 0), M().lo, M().hi)); else { S.col = k; walk(p, colX(k)); myHead.g.visible = false; }
    });
    const ray = new T.Raycaster(), hit = new T.Vector3();
    const spot = e => { ray.setFromCamera({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }, cam); return ray.ray.intersectPlane(plane, hit) ? { x: hit.x, s: hit.y / SIN, p: Math.round(hit.y / SIN * 2) } : null; };
    let drag = null;
    $('c').addEventListener('pointerdown', e => {
      if (!S.mode || S.lock || S.phase === 'end') return; wake(); const q = spot(e); if (!q) return;
      if (S.phase === 'climb') { if (Math.hypot(q.x - zig(S.next), q.s - S.next / 2) < 1.1) hop(); else heads[S.next].pop = 1; return; }
      if (S.phase === 'find') return found(q.p, clamp(q.x, -viewW + 1.7, viewW - 1.7));
      if (S.phase === 'ask') { let best = null, d = 1.5; S.opts.forEach(o => { const up = q.s - o.p / 2, l = Math.hypot(q.x - o.x, up > 0 ? Math.max(0, up - (o.f ? 1 : 0)) : up); if (l < d) { d = l; best = o; } }); if (best) answer(best); return; }
      if (q.p < M().lo - 1 || q.p > M().hi + 1) return; stopSong(); const k = clamp(Math.round(q.x / colW + (NC - 1) / 2), 0, NC - 1), p = clamp(q.p, M().lo, M().hi); drag = { k, p, same: S.song[k] === p }; if (!drag.same) note(k, p);
    });
    // 按住上下拉：音符跟著手指走，邊拉邊唱
    addEventListener('pointermove', e => { if (!drag || S.mode !== 'free') return; const q = spot(e); if (!q) return; const p = clamp(q.p, M().lo, M().hi); if (p !== drag.p) { drag.p = p; drag.same = false; note(drag.k, p); } });
    addEventListener('pointerup', () => { if (drag && drag.same && S.mode === 'free') { S.song[drag.k] = null; heads[drag.k].g.visible = false; chips(); drum(0, true, .14); say('拿走了', '點山坡，再放一個'); } drag = null; }); addEventListener('pointercancel', () => drag = null);

    /* ----- 陶笛精靈說明：和毛球精靈一樣的輕短音 ----- */
    let sayT = 0; const SOFT = [783.99, 880, 1046.5];
    function help(after) { S.after = after || null; $('help').hidden = false; clearTimeout(sayT); const q = [...document.querySelectorAll('#help p')].flatMap(p => { const t = p.textContent; p.innerHTML = [...t].map(c => `<span class="ch off">${c}</span>`).join(''); return [...p.children]; }); let k = 0; $('teller').classList.add('talk'); const st = () => { if (k >= q.length) return $('teller').classList.remove('talk'); q[k++].classList.remove('off'); if (k % 3 === 1) tone(pick(SOFT), 0, .08, .035); sayT = setTimeout(st, 55); }; if (calm) q.forEach(e => e.classList.remove('off')); else st(); $('ok').focus({ preventScroll: true }); }
    function shut() { if ($('help').hidden) return; clearTimeout(sayT); document.querySelectorAll('.ch.off').forEach(e => e.classList.remove('off')); $('help').hidden = true; store.set('ocarina-staff', 1); const f = S.after; S.after = null; if (f) f(); }
    $('guide').onclick = () => { wake(); stopSong(); const m = S.mode; help(S.phase === 'show' || (S.phase === 'ask' && !S.cur) ? () => start(m) : null); if (S.after) cancel(); }; $('ok').onclick = () => { wake(); shut(); };

    /* ----- 鏡頭：正對山坡，線看起來和譜紙一樣平 ----- */
    const PHI = 8 * Math.PI / 180, view = { mid: 2.4, d: 20, cx: 0, cy: 0 }, goal = { ...view }, edge = { l: 8, r: 380, b: 700 };
    const size = {}; let shot = '', moved = true;
    T.DefaultLoadingManager.onLoad = () => { shot = ''; }; // 圖片載完才有顏色，風景要重畫一次
    function layout() {
      const w = innerWidth, h = innerHeight, wide = w / h > 1.1, low = h < 430; const dpr = Math.min(devicePixelRatio || 1, 2); if (size.w !== w || size.h !== h || size.dpr !== dpr) { Object.assign(size, { w, h, dpr }); renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); cam.aspect = w / h; }
      const m = S.mode ? M() : { w: 2.9, s: [-1, 5.4] }, r = { l: 0, r: w, t: S.mode ? low ? 52 : 70 : 14, b: h - 10 };
      if (wide) r.r = w - (S.mode ? $('tray').offsetWidth || w * .25 : $('start').lastElementChild.offsetWidth + w * .05) - 18; else r.b = h - (S.mode ? (S.trayH || $('tray').offsetHeight || 180) + 14 : $('start').lastElementChild.offsetHeight + 20);
      edge.b = r.b; if (S.mode === 'free') r.b -= low ? 44 : wide ? 104 : 66; // 留給唱名卡
      const tan = Math.tan(cam.fov * Math.PI / 360), aw = Math.max(120, r.r - r.l), ah = Math.max(90, r.b - r.t), upp = Math.max(2 * m.w / aw, (m.s[1] - m.s[0]) * Math.sin(TH + PHI) / ah);
      edge.l = r.l + 8; edge.r = r.r - 8; goal.d = upp * h / 2 / tan; goal.mid = (m.s[0] + m.s[1]) / 2; goal.cx = w / 2 - (r.l + r.r) / 2; goal.cy = h / 2 - (r.t + r.b) / 2; viewW = Math.min(5.5, upp * aw / 2);
      const cw = clamp((viewW - .95) / (NC / 2 - .5), .98, 1.45); if (cw !== colW) { colW = cw; if (S.mode === 'free') { heads.forEach((q, k) => q.g.position.x = colX(k)); stand(elf, S.song[S.col] === null ? -(NC / 2) * colW : colX(S.col), elf.p); } }
      Object.assign(view, goal); aim(); moved = true;
    }
    function aim() { const y = view.mid * SIN, z = -view.mid * COS; cam.position.set(0, y + Math.sin(PHI) * view.d, z + Math.cos(PHI) * view.d); cam.lookAt(0, y, z); cam.setViewOffset(innerWidth, innerHeight, view.cx, view.cy, innerWidth, innerHeight); cam.updateMatrixWorld(); scene.fog.near = view.d + 12; scene.fog.far = view.d + 80; }
    addEventListener('resize', () => { if (S.mode) measure(); layout(); });
    // 換題時按鈕會出現或收起：先量好最高的樣子，鏡頭就不用跟著動
    function measure() { const a = [$('chant'), $('again'), $('b2')], was = a.map(e => e.hidden), use = { know: 0, five: 1, free: 2 }[S.mode]; a.forEach((e, k) => e.hidden = k !== use); S.trayH = $('tray').offsetHeight; a.forEach((e, k) => e.hidden = was[k]); }
    function draw() {
      const key = [size.w, size.h, size.dpr, view.d, view.mid, view.cx, view.cy].join(); if (key !== shot) {
        shot = key; const b = $('bg'), c = renderer.domElement; live.visible = false; still.visible = true; renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam); b.width = c.width; b.height = c.height; b.getContext('2d').drawImage(c, 0, 0); live.visible = true; still.visible = false;
      }
      renderer.render(scene, cam);
    }

    /* ----- 每一格 ----- */
    const v3 = new T.Vector3();
    const sparks = Array.from({ length: 36 }, () => { const s = W.glow('#ffd76a', .4, 0); s.userData.l = 0; live.add(s); return s; }); function burst() { if (calm) return; sparks.forEach(s => { s.position.set(elf.x + rnd(-.6, .6), elf.p / 2 * SIN + 1, -elf.p / 2 * COS + .3); s.scale.setScalar(view.d * .018); s.userData.v = [rnd(-1.8, 1.8), rnd(1, 4), rnd(0, 1)]; s.userData.l = 1; }); }
    function pose(o, dt) {
      o.t = Math.min(1, o.t + dt * 4.2); o.sing = Math.max(0, o.sing - dt * 1.7); const u = o.t * o.t * (3 - 2 * o.t), x = o.fx + (o.x - o.fx) * u, s = (o.fp + (o.p - o.fp) * u) / 2, far = Math.min(1, Math.hypot(o.x - o.fx, (o.p - o.fp) / 2)), k = Math.sin(o.sing * Math.PI);
      let y = Math.sin(o.t * Math.PI) * (.18 + .35 * far) + k * .1; if (o.in < 1) { o.in = Math.min(1, o.in + dt * 2); y += (1 - o.in) * (1 - o.in) * 4; }
      o.g.position.set(x, s * SIN + y + .03, -s * COS + .04); const q = 1 + .07 * k; o.g.scale.set(2 - q, q, 2 - q); o.sh.position.set(x + .16 + y * .3, s + .1, .034); o.sh.scale.setScalar(1 - Math.min(.5, y * .3)); o.g.rotation.y = o.t < 1 ? clamp((o.x - o.fx) * .5, -.6, .6) * Math.sin(o.t * Math.PI) : 0; o.g.rotation.z = calm ? 0 : Math.sin(clock * 1.8 + o.x * 3) * .03;
    }
    const headTick = (h, dt) => { h.pop = Math.max(0, h.pop - dt * 1.6); h.m.emissiveIntensity = .3 + h.pop * 1.1; h.g.scale.setScalar(1 + (calm ? 0 : Math.sin(h.pop * Math.PI) * .1 + (!h.fill.visible && !S.lock ? .05 + .05 * Math.sin(clock * 4.5) : 0))); };
    let tags = '';
    function tag() {
      const px = (x, s) => { v3.set(x, s * SIN, -s * COS).project(cam); return [(v3.x + 1) / 2 * innerWidth, (1 - v3.y) / 2 * innerHeight]; };
      labs.forEach((e, p) => { const on = S.labs.has(p); if (e.hidden === on) e.hidden = !on; if (!on) return; e.className = S.mark === p ? 'on' : ''; e.style.transform = `translate(${p % 2 ? edge.r - e.offsetWidth : edge.l}px,${px(0, p / 2)[1] - e.offsetHeight / 2}px)`; });
      if (S.mode === 'free') chipE.forEach((e, k) => { if (!e.hidden) { const q = px(colX(k), -1.75); e.style.transform = `translate(${q[0] - e.offsetWidth / 2}px,${Math.min(q[1], edge.b - e.offsetHeight)}px)`; } });
    }
    function update(dt) {
      clock += dt; 
      const n = S.n; lines.forEach((l, k) => { const to = k < n ? 1 : 0; l.show = calm ? to : l.show + clamp(to - l.show, -dt * 1.4, dt * 1.4); const u = l.show * l.show * (3 - 2 * l.show); l.g.visible = u > .002; l.g.scale.set(Math.max(.002, u), 1, 1); const on = S.mode && S.mark === k * 2; l.m.emissiveIntensity += ((on ? 1.1 : .32) - l.m.emissiveIntensity) * Math.min(1, dt * 9); });
      pose(elf, dt); friends.forEach(f => { if (f.g.visible) pose(f, dt); headTick(f.head, dt); f.sh.visible = f.g.visible; }); elf.sh.visible = elf.g.visible; heads.forEach(h => headTick(h, dt)); headTick(myHead, dt);
      const key = [...S.labs].join() + '|' + S.mark + '|' + S.mode + S.song; if (moved || key !== tags) { moved = false; tags = key; tag(); }
      const w = bird.g.children[0].userData.wings; if (w) w.forEach(([a, s]) => a.rotation.z = s * (.15 + (bird.sing + (bird.in < 1 ? 1 : 0)) * .5 * Math.abs(Math.sin(clock * 14))));
      sparks.forEach(s => { const d = s.userData; if (d.l <= 0) { s.material.opacity = 0; return; } d.l -= dt * .8; d.v[1] -= dt * 3; s.position.x += d.v[0] * dt; s.position.y += d.v[1] * dt; s.position.z += d.v[2] * dt; s.material.opacity = Math.max(0, d.l) * .9; });
    }
    intro(); lines.forEach(l => l.show = 1); chant(null); chips(); layout(); let raf, last = 0; const loop = q => { raf = requestAnimationFrame(loop); const dt = Math.min(.05, (q - last) / 1000 || 0); last = q; update(dt); draw(); }; raf = requestAnimationFrame(loop);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { stopSong(); sleep(); } });
    document.querySelectorAll('#start [data-m]').forEach(b => b.disabled = false); if (document.fonts) document.fonts.ready.then(() => { if (S.mode) measure(); layout(); });
    window.staff = { S, colX, elf, friends, start, update, view, goal, MODE, cam, draw, halt: () => cancelAnimationFrame(raf), info: renderer.info, xy: (x, p) => { const v = new T.Vector3(x, p / 2 * SIN, -p / 2 * COS).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; } };
  }
}
