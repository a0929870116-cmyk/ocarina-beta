// 走進五線譜：山坡就是五線譜，走得越高，聲音越高
{
  const $ = id => document.getElementById(id), T = window.THREE, W = window.World, { wake, tone, bell, drum, hush, sleep } = window.Sound, calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let renderer; try { if (!W) throw 0; renderer = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('start').hidden = true; $('fail').hidden = false; }
  if (renderer) {
    renderer.outputEncoding = T.sRGBEncoding; renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .92; renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 600);
    const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };

    /* ----- 光線與天空（和音符小火車相同） ----- */
    scene.fog = new T.Fog('#b7a3d6', 34, 100); scene.add(new T.HemisphereLight('#cdd4ff', '#8a7466', .5));
    const sun = new T.DirectionalLight('#ffdcae', 1.75); sun.position.set(-7, 13, 9); sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 10, bottom: -8, far: 40 }); sun.shadow.bias = -.002; sun.shadow.normalBias = .04; scene.add(sun);
    W.sky(scene);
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
      const m = new T.Mesh(g, new T.MeshStandardMaterial({ map: lawn, color: '#cfd8c4', roughness: 1, envMapIntensity: .3 })); m.receiveShadow = true; scene.add(m);
      const put = (n, x0, x1, s0, s1, a, b) => Array.from({ length: n }, () => { const x = rnd(x0, x1), z = -rnd(s0, s1) * COS; return { x, z, y: height(z) - .03, s: rnd(a, b), ry: rnd(6.283) }; }), sides = (n, s0, s1, a, b) => put(n, -15, -7.6, s0, s1, a, b).concat(put(n, 7.6, 15, s0, s1, a, b));
      const kit = (n, l, c, grey) => W.kit(scene, undefined, n, l, c, grey);
      kit('Grass_Common_Short', put(120, -12, 12, -6, -1.3, .3, .5).concat(put(120, -13, 13, 5.5, 8, .35, .55), sides(50, -1.3, 6, .35, .6)));
      kit('Flower_3_Group', put(9, -9, 9, -3.6, -1.7, .28, .38).concat(sides(5, -1, 6, .32, .42))); kit('Flower_4_Group', put(14, -9, 9, 5.5, 6.6, .3, .42).concat(sides(5, -1, 6, .32, .42)));
      kit('Mushroom_Common', put(5, -7, 7, -3.4, -1.8, .8, 1.1)); kit('Bush_Common_Flowers', put(7, -13, 13, 7.5, 9.5, .6, .85).concat(sides(2, 0, 6, .6, .8))); kit('Rock_Medium_1', sides(2, -1, 6, .25, .4));
      kit('CommonTree_1', put(4, -15, 15, 10, 13, .5, .75)); kit('CommonTree_1', put(4, -14, 14, 10, 13, .5, .7), '#ffb3d2', true); kit('Pine_1', put(4, -17, 17, 11, 15, .55, .8), '#b4dcc0'); kit('CommonTree_5', sides(1, 5, 8, .5, .6), '#cdb2ff', true);
    }

    /* ----- 坡面上的東西：線、音符 ----- */
    const hill = new T.Group(); hill.rotation.x = TH - Math.PI / 2; scene.add(hill); const plane = new T.Plane(new T.Vector3(0, COS, SIN), 0);
    const LEN = 14.4, lines = Array.from({ length: 5 }, (_, k) => {
      const g = new T.Group(); g.position.y = k; hill.add(g); const m = new T.MeshStandardMaterial({ color: '#fff3d2', emissive: '#ffd98c', emissiveIntensity: .32, roughness: .6 });
      const bar = new T.Mesh(new T.BoxGeometry(LEN, .075, .05), m); bar.position.z = .045; bar.receiveShadow = true; g.add(bar);
      [-1, 1].forEach(s => { const w = W.mesh(new T.CylinderGeometry(.11, .13, .5, 12), W.mat('#8a5f42'), g, s * LEN / 2, 0, .2); w.rotation.x = Math.PI / 2; W.mesh(new T.SphereGeometry(.15, 14, 10), W.mat('#e3b65c', undefined, { roughness: .35, emissive: '#5a3500' }), g, s * LEN / 2, 0, .5); });
      return { g, bar, m, show: 0 };
    });
    const oval = (rx, ry) => { const s = new T.Shape(); s.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false, .24); return s; }, headGeo = new T.ShapeGeometry(oval(.58, .42), 40), rimGeo = (() => { const s = oval(.63, .47); s.holes.push(new T.Path(oval(.55, .39).getPoints(40))); return new T.ShapeGeometry(s, 40); })();
    function makeHead() {
      const g = new T.Group(), m = new T.MeshStandardMaterial({ color: '#f0a92e', emissive: '#ff9a1e', emissiveIntensity: .35, roughness: .5, transparent: true }), r = new T.MeshBasicMaterial({ color: '#4a2f16', transparent: true }), a = new T.Mesh(headGeo, m), b = new T.Mesh(rimGeo, r); a.position.z = .024; b.position.z = .03; g.add(a, b); hill.add(g); g.visible = false; return { g, m, r, fill: a, pop: 0 };
    }
    const place = (h, x, p) => { h.g.position.set(x, p / 2, 0); h.g.visible = true; }, hollow = (h, on) => { h.fill.visible = !on; h.r.color.set(on ? '#fff3d2' : '#4a2f16'); h.r.opacity = 1; };
    const heads = Array.from({ length: 6 }, makeHead), myHead = makeHead();

    /* ----- 角色 ----- */
    const who = (build, k, h) => { const g = new T.Group(), b = build(); b.scale.setScalar(k); g.add(b); scene.add(g); g.visible = false; return { g, h, x: 0, p: 0, fx: 0, fp: 0, t: 1, sing: 0, head: null }; };
    const elf = who(W.elf, .6), bird = who(W.bird, .72), fur = who(W.furball, .62), friends = [bird, fur]; elf.g.visible = true; friends.forEach(f => f.head = makeHead());
    const stand = (o, x, p) => { o.x = o.fx = x; o.p = o.fp = p; o.t = 1; };

    /* ----- 狀態 ----- */
    // 位置 p：0 是第一條線，1 是第一、二線中間，2 是第二條線……-1 是第一條線下面
    const FR = [587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5, 1174.66, 1318.51, 1396.91, 1567.98], FR1 = [523.25, 659.25, 783.99];
    const MODE = {
      1: { name: '一條線', n: 1, lo: -1, hi: 1, ex: [-1, 0, 1], gap: 1.3, w: 2.35, s: [-1.1, 2], end: '越往上走，聲音越高', next: '2' },
      2: { name: '兩條線', n: 2, lo: -1, hi: 3, ex: [-1, 0, 1, 2, 3], gap: 1.1, w: 3.3, s: [-1.1, 2.9], end: '音符住在線上，也在兩線中間', next: '3' },
      3: { name: '五條線', n: 5, lo: -1, hi: 9, ex: [0, 2, 4, 6, 8], gap: 1.1, w: 3.15, s: [-1.1, 6.5], end: '五線譜越上面，聲音越高', next: 'free' },
      free: { name: '寫一首歌', n: 5, lo: -1, hi: 9, w: 3.6, s: [-1.1, 6.5] }
    }, NC = 6, NQ = 3, SAMPLE = [0, 2, 4, 4, 2, 0];
    const S = { mode: null, phase: '', q: 0, qs: [], cur: null, lock: false, seen: new Set(), song: Array(NC).fill(null), opts: [], after: null, col: 0, play: null }; let clock = 0, colW = 1, viewW = 3;
    const M = () => MODE[S.mode], freq = p => S.mode === '1' ? FR1[p + 1] : FR[p + 1], colX = k => (k - (NC - 1) / 2) * colW, exX = p => { const e = M().ex; return ((p - e[0]) / (e[1] - e[0]) - (e.length - 1) / 2) * M().gap; };
    const store = { get: k => { try { return window.OLMSave ? OLMSave.raw.get('olm_set_' + k) : localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { window.OLMSave ? OLMSave.raw.set('olm_set_' + k, String(v)) : localStorage.setItem(k, v); } catch (e) { } } };
    let timers = []; const later = (f, ms) => timers.push(setTimeout(f, ms)), cancel = () => { timers.forEach(clearTimeout); timers = []; };
    const say = (a, b = '') => [[$('q'), a], [$('hint'), b]].forEach(([e, t]) => e.innerHTML = (t.match(/[^，]+，?/g) || []).map(x => `<span>${x}</span>`).join(''));
    function sing(o, p, at = 0, len = .6) { tone(freq(p), at, len, .2); if (o) later(() => { o.sing = 1; if (o.head) o.head.pop = 1; }, at * 1000); }

    /* ----- 走動 ----- */
    function walk(p, x, quiet) {
      p = clamp(p, M().lo, M().hi); if (S.phase === 'walk') { if (S.mode === '3') p = clamp(Math.round(p / 2) * 2, 0, 8); x = exX(p); } if (x === undefined) x = elf.x;
      const u = elf.t; elf.fx += (elf.x - elf.fx) * u; elf.fp += (elf.p - elf.fp) * u; elf.x = x; elf.p = p; elf.t = 0; place(myHead, x, p); myHead.pop = 1; if (!quiet) { hush(); sing(elf, p); }
      if (S.phase === 'walk' && !S.lock) { const k = M().ex.indexOf(p); if (k >= 0 && !S.seen.has(p)) { S.seen.add(p); hollow(heads[k], false); if (S.seen.size === M().ex.length) found(); } }
    }
    function step(d) {
      wake(); if (S.lock || S.phase === 'ask') return; if (S.phase === 'walk' && S.mode === '3') d *= 2; /* 五條線先一條一條走 */ if (S.mode === 'free') { stopSong(); const p = S.song[S.col]; return note(S.col, p === null ? clamp(elf.p + d, M().lo, M().hi) : clamp(p + d, M().lo, M().hi)); }
      if (elf.p + d < M().lo || elf.p + d > M().hi) { drum(0, false, .15); return; } walk(elf.p + d);
    }

    /* ----- 精靈先走一次，換孩子點圈圈走，再回答三題 ----- */
    function start(m) {
      wake(); cancel(); hush(); S.play = null; S.mode = m; S.q = 0; S.lock = true; S.opts = []; S.seen.clear(); heads.forEach(h => { h.g.visible = false; h.pop = 0; }); friends.forEach(gone); myHead.g.visible = false;
      ['start', 'end'].forEach(k => $(k).hidden = true); ['hud', 'tray'].forEach(k => $(k).hidden = false);
      if (m === 'free') { S.phase = 'free'; S.song = SAMPLE.slice(); S.col = 0; layout(); S.song.forEach((p, k) => { hollow(heads[k], false); place(heads[k], colX(k), p); }); stand(elf, -(NC / 2) * colW, 0); say('先聽精靈寫的歌', '等一下換你改'); }
      else {
        S.phase = 'walk'; const e = M().ex; e.forEach((p, k) => { place(heads[k], exX(p), p); hollow(heads[k], true); }); stand(elf, exX(e[0]) - .9, e[0]); say('先看精靈走一次', '越往上走，聲音越高');
        S.qs = m === '1' ? shuffle([1, -1, pick([1, -1])]).map(p => ({ k: 'hear', p })) : m === '2' ? [{ k: 'line' }, { k: 'gap' }, { k: 'who' }] : [{ k: 'high' }, { k: 'low' }, { k: 'who' }];
      }
      ui(); layout(); const go = m === 'free' ? () => later(() => { S.lock = false; song(); }, 700) : demo; if (store.get('ocarina-staff')) go(); else help(go);
    }
    function demo() {
      const e = M().ex, gap = 720; e.forEach((p, k) => later(() => { walk(p); hollow(heads[k], false); heads[k].pop = 1; }, 700 + k * gap));
      later(() => { hush(); myHead.g.visible = false; heads.forEach(h => hollow(h, true)); S.lock = false; say('換你，點圈圈走走看', '聽聽看，聲音怎麼變？'); ui(); }, 1300 + e.length * gap);
    }
    function found() { S.lock = true; say('每個圈圈都走過了'); [1, 3, 5].forEach((n, k) => bell(n, .7 + k * .1, .08)); later(ask, 1700); }
    const come = (f, x, p) => { stand(f, x, p); f.g.visible = true; f.in = 0; place(f.head, x, p); f.head.pop = 1; }, gone = f => { f.g.visible = false; f.head.g.visible = false; };
    // 每一題都直接點答案：S.opts 是山坡上可以點的地方
    function ask() {
      S.phase = 'ask'; S.lock = true; const c = S.cur = S.qs[S.q], five = S.mode === '3', x = Math.min(1.9, viewW - 1); heads.forEach(h => h.g.visible = false); friends.forEach(gone); S.opts = [];
      const ring = (x, p, ok) => { const h = heads[S.opts.length]; place(h, x, p); hollow(h, true); S.opts.push({ x, p, ok }); };
      if (c.k === 'hear') { ring(-1.3, -1, c.p < 0); ring(1.3, 1, c.p > 0); say('小鳥住上面，還是下面？', '聲音高住上面，聲音低住下面'); }
      if (c.k === 'line' || c.k === 'gap') { const t = shuffle([-1.3, 1.3]); ring(t[0], pick([0, 2]), c.k === 'line'); ring(t[1], 1, c.k === 'gap'); if (c.k === 'line') say('哪一個圈圈在線上？', '線會從中間穿過去'); else say('哪個圈圈在兩條線中間？', '上下都有線'); }
      if (c.k === 'who' || c.k === 'high' || c.k === 'low') {
        const a = five ? pick([0, 1, 2]) : pick([-1, 0]), b = five ? pick([6, 7, 8]) : pick([2, 3]), [f, g] = shuffle(friends), s = pick([-1, 1]); come(f, -x * s, a); come(g, x * s, b); c.t = c.k === 'high' ? g : c.k === 'low' ? f : pick([f, g]); S.opts = [f, g].map(q => ({ x: q.x, p: q.p, f: q, ok: q === c.t }));
        say(c.k === 'high' ? '誰的聲音比較高？' : c.k === 'low' ? '誰的聲音比較低？' : '聽聽看，是誰在唱歌？', '點一點他');
      }
      rest(); ui(); later(listen, 800); later(() => { S.lock = false; ui(); }, c.k === 'line' || c.k === 'gap' ? 500 : 2300);
    }
    function rest() { const c = S.cur.k, p = c === 'hear' ? 0 : S.mode === '3' ? 4 : 0; if (c === 'line' || c === 'gap') { elf.g.visible = false; myHead.g.visible = false; return; } elf.g.visible = true; stand(elf, 0, p); place(myHead, 0, p); }
    function listen() {
      hush(); const c = S.cur; if (c.k === 'hear') { sing(elf, 0, 0, .7); tone(freq(c.p), 1.05, .95, .2); later(() => { $('again').classList.remove('sing'); void $('again').offsetWidth; $('again').classList.add('sing'); }, 1050); }
      else if (c.k === 'who') tone(freq(c.t.p), 0, 1, .2); else if (c.t) friends.slice().sort((a, b) => a.p - b.p).forEach((f, k) => sing(f, f.p, k * .95, .8));
    }
    function answer(o) {
      S.lock = true; ui(); const c = S.cur; hush(); if (!elf.g.visible) { elf.g.visible = true; stand(elf, 0, -1); }
      if (o.f) { walk(o.p, o.x + (o.x > 0 ? -1.15 : 1.15), true); later(() => sing(o.f, o.p, 0, .8), 250); } else { S.opts.forEach((q, k) => { if (q === o) heads[k].g.visible = false; }); walk(o.p, o.x); }
      later(() => {
        if (o.ok) { S.q++; if (c.k === 'hear') { come(bird, 0, c.p); sing(bird, c.p, .1, .8); }[1, 3, 5, 8].forEach((n, k) => bell(n, .5 + k * .1, .1)); burst(); ui(); say({ hear: c.p > 0 ? '對了，聲音高，住上面' : '對了，聲音低，住下面', line: '對了，線穿過音符中間', gap: '對了，音符坐在兩條線中間', high: '對了，站得高，聲音也高', low: '對了，站得低，聲音也低', who: '對了，就是他唱的' }[c.k]); later(() => S.q >= NQ ? finish() : ask(), 2700); return; }
        drum(0, false, .2); say({ hear: '這裡不一樣，再聽小鳥唱', line: '這個在兩條線中間', gap: '這個在線上', high: '這位比較低，再聽一次', low: '這位比較高，再聽一次', who: '不是他，再聽一次' }[c.k], $('hint').textContent);
        later(() => { S.opts.forEach((q, k) => { if (!q.f) heads[k].g.visible = true; }); rest(); listen(); }, 1500); later(() => { S.lock = false; ui(); }, 1500 + (c.t || c.k === 'hear' ? 1900 : 0));
      }, 1000);
    }
    function finish() { S.phase = 'end'; elf.g.visible = true; $('end').hidden = false; $('tray').hidden = true; $('endT').textContent = M().end; $('endN').textContent = MODE[M().next].name; [1, 3, 5, 8, 'b'].forEach((n, k) => tone(n, k * .13, .3, .12)); layout(); }
    function home() { cancel(); hush(); S.after = null; shut(); S.play = null; S.mode = null; elf.g.visible = true; S.phase = ''; S.lock = false; heads.forEach(h => h.g.visible = false); friends.forEach(gone); $('hud').hidden = $('tray').hidden = $('end').hidden = true; $('start').hidden = false; intro(); layout(); }
    function intro() { stand(elf, -.2, 4); place(myHead, -.2, 4); come(bird, 1.5, 6); come(fur, -1.7, 1); [bird, fur].forEach(f => f.in = 1); }

    /* ----- 寫一首歌：六個位置，由左到右 ----- */
    function note(k, p) { S.song[k] = p; S.col = k; hollow(heads[k], false); place(heads[k], colX(k), p); heads[k].pop = 1; myHead.g.visible = false; walk(p, colX(k)); myHead.g.visible = false; say('越上面，聲音越高', S.song.every(q => q !== null) ? '按唱出來，聽聽看' : '再點一次就拿走'); ui(); }
    function stopSong() { if (!S.play) return; S.play = null; cancel(); hush(); ui(); }
    function song() { wake(); if (S.play) return stopSong(); if (S.song.every(p => p === null)) return say('先放一個音符'); hush(); cancel(); S.play = { k: -1 }; say('從左邊唱到右邊'); ui(); const beat = 620; S.song.forEach((p, k) => later(() => { S.col = k; if (p === null) return drum(0, false, .06); walk(p, colX(k), true); myHead.g.visible = false; heads[k].pop = 1; elf.sing = 1; tone(freq(p), 0, .55, .2); }, 350 + k * beat)); later(() => { S.play = null; const own = S.song.some((p, i) => p !== SAMPLE[i]); if (own) say('這是你寫的歌', '換個音符，再唱一次'); else say('換你，點山坡換音符', '越上面，聲音越高'); ui(); }, 500 + NC * beat); }
    function wipe() { wake(); stopSong(); S.song.fill(null); heads.forEach(h => h.g.visible = false); S.col = 0; stand(elf, -(NC / 2) * colW, 0); say('點山坡，放下音符', '再點一次就拿走'); ui(); }

    /* ----- 按鈕 ----- */
    const STAR = 'M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.300L12 17.2 6.4 20.300l1.2-6.300L3 9.600l6.3-.8z';
    function ui() {
      if (!S.mode) return; const f = S.mode === 'free', a = S.phase === 'ask'; $('mode').textContent = M().name; $('stars').hidden = f; $('stars').innerHTML = Array.from({ length: NQ }, (_, k) => `<svg class="${k < S.q ? 'on' : ''}" viewBox="0 0 24 24"><path d="${STAR}"/></svg>`).join('');
      $('again').hidden = !a || S.cur.k === 'line' || S.cur.k === 'gap'; $('again').classList.toggle('bird', a && S.cur.k === 'hear'); $('again').disabled = S.lock; $('b2').hidden = !f; $('ok2').textContent = S.play ? '停下來' : '唱出來';
      layout();
    }
    $('ok2').onclick = song; $('again').onclick = () => { wake(); listen(); }; $('wipe').onclick = wipe;
    $('homeB').onclick = home; document.querySelectorAll('[data-m]').forEach(b => b.onclick = () => start(b.dataset.m)); $('endA').onclick = () => start(S.mode); $('endN').onclick = () => start(M().next);
    addEventListener('keydown', e => { if (!$('help').hidden) { if (e.key === 'Escape') shut(); return; } if (!S.mode || S.phase === 'end') return; const d = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (d) { e.preventDefault(); if (!S.play) step(d); } if (e.key === 'Escape') home(); if (e.key === 'Enter' && e.target === document.body && S.mode === 'free') song(); const c = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (c && S.mode === 'free' && !S.play) { wake(); const k = clamp(S.col + c, 0, NC - 1); if (S.song[k] === null) note(k, elf.p); else { S.col = k; walk(S.song[k], colX(k)); myHead.g.visible = false; } } });
    const ray = new T.Raycaster(), hit = new T.Vector3();
    $('c').addEventListener('pointerdown', e => {
      if (!S.mode || S.lock || S.phase === 'end') return; wake(); ray.setFromCamera({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }, cam); if (!ray.ray.intersectPlane(plane, hit)) return; const s = hit.y / SIN;
      if (S.phase === 'ask') { let best = null, d = 1.5; S.opts.forEach(o => { const up = s - o.p / 2, q = Math.hypot(hit.x - o.x, up > 0 ? Math.max(0, up - (o.f ? 1 : 0)) : up); if (q < d) { d = q; best = o; } }); if (best) answer(best); return; }
      let p = Math.round(s * 2); if (p < M().lo - 1 || p > M().hi + 1) return; p = clamp(p, M().lo, M().hi);
      if (S.mode === 'free') { stopSong(); const k = clamp(Math.round(hit.x / colW + (NC - 1) / 2), 0, NC - 1); if (S.song[k] === p) { S.song[k] = null; heads[k].g.visible = false; drum(0, true, .14); ui(); return; } return note(k, p); }
      walk(p, clamp(hit.x, -viewW + .7, viewW - .7));
    });

    /* ----- 陶笛精靈說明：和毛球精靈一樣的輕短音 ----- */
    let sayT = 0; const SOFT = [783.99, 880, 1046.5];
    function help(after) { S.after = after || null; $('help').hidden = false; clearTimeout(sayT); const q = [...document.querySelectorAll('#help p')].flatMap(p => { const t = p.textContent; p.innerHTML = [...t].map(c => `<span class="ch off">${c}</span>`).join(''); return [...p.children]; }); let k = 0; $('teller').classList.add('talk'); const st = () => { if (k >= q.length) return $('teller').classList.remove('talk'); q[k++].classList.remove('off'); if (k % 3 === 1) tone(pick(SOFT), 0, .08, .035); sayT = setTimeout(st, 55); }; if (calm) q.forEach(e => e.classList.remove('off')); else st(); $('ok').focus({ preventScroll: true }); }
    function shut() { if ($('help').hidden) return; clearTimeout(sayT); document.querySelectorAll('.ch.off').forEach(e => e.classList.remove('off')); $('help').hidden = true; store.set('ocarina-staff', 1); const f = S.after; S.after = null; if (f) f(); }
    $('guide').onclick = () => { wake(); stopSong(); const m = S.mode; help(S.phase === 'walk' && S.lock ? () => start(m) : null); if (S.after) cancel(); }; $('ok').onclick = () => { wake(); shut(); };

    /* ----- 鏡頭：正對山坡，線看起來和譜紙一樣平 ----- */
    const PHI = 8 * Math.PI / 180, view = { mid: 2.4, d: 20, cx: 0, cy: 0 }, goal = { ...view };
    function layout(jump) {
      const w = innerWidth, h = innerHeight, wide = w / h > 1.1, low = h < 430; renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); renderer.setSize(w, h, false); cam.aspect = w / h;
      const m = S.mode ? M() : { w: 2.9, s: [-1, 5.4] }, r = { l: 0, r: w, t: S.mode ? low ? 52 : 70 : 14, b: h - 10 };
      if (wide) r.r = w - (S.mode ? $('tray').offsetWidth || w * .25 : $('start').lastElementChild.offsetWidth + w * .05) - 18; else r.b = h - (S.mode ? ($('tray').offsetHeight || 180) + 14 : $('start').lastElementChild.offsetHeight + 20);
      const tan = Math.tan(cam.fov * Math.PI / 360), aw = Math.max(120, r.r - r.l), ah = Math.max(90, r.b - r.t), upp = Math.max(2 * m.w / aw, (m.s[1] - m.s[0]) * Math.sin(TH + PHI) / ah);
      goal.d = upp * h / 2 / tan; goal.mid = (m.s[0] + m.s[1]) / 2; goal.cx = w / 2 - (r.l + r.r) / 2; goal.cy = h / 2 - (r.t + r.b) / 2; viewW = Math.min(5.5, upp * aw / 2);
      const cw = clamp((viewW - 1.05) / (NC / 2 - .5), .98, 1.45); if (cw !== colW) { colW = cw; if (S.mode === 'free') { heads.forEach((q, k) => q.g.position.x = colX(k)); stand(elf, S.song[S.col] === null ? -(NC / 2) * colW : colX(S.col), elf.p); } }
      if (jump === true || calm) Object.assign(view, goal); aim();
    }
    function aim() { const y = view.mid * SIN, z = -view.mid * COS; cam.position.set(0, y + Math.sin(PHI) * view.d, z + Math.cos(PHI) * view.d); cam.lookAt(0, y, z); cam.setViewOffset(innerWidth, innerHeight, view.cx, view.cy, innerWidth, innerHeight); cam.updateMatrixWorld(); scene.fog.near = view.d + 12; scene.fog.far = view.d + 80; }
    addEventListener('resize', () => layout(true));

    /* ----- 每一格 ----- */
    const sparks = Array.from({ length: 36 }, () => { const s = W.glow('#ffd76a', .4, 0); s.userData.l = 0; scene.add(s); return s; }); function burst() { if (calm) return; sparks.forEach(s => { s.position.set(elf.x + rnd(-.6, .6), elf.p / 2 * SIN + 1, -elf.p / 2 * COS + .3); s.scale.setScalar(view.d * .018); s.userData.v = [rnd(-1.8, 1.8), rnd(1, 4), rnd(0, 1)]; s.userData.l = 1; }); }
    function pose(o, dt) {
      o.t = Math.min(1, o.t + dt * 4.2); o.sing = Math.max(0, o.sing - dt * 1.7); const u = o.t * o.t * (3 - 2 * o.t), x = o.fx + (o.x - o.fx) * u, s = (o.fp + (o.p - o.fp) * u) / 2, far = Math.min(1, Math.hypot(o.x - o.fx, (o.p - o.fp) / 2)), k = Math.sin(o.sing * Math.PI);
      let y = Math.sin(o.t * Math.PI) * (.18 + .35 * far) + k * .1; if (o.in < 1) { o.in = Math.min(1, o.in + dt * 2); y += (1 - o.in) * (1 - o.in) * 4; }
      o.g.position.set(x, s * SIN + y + .03, -s * COS + .04); const q = 1 + .07 * k; o.g.scale.set(2 - q, q, 2 - q); o.g.rotation.y = o.t < 1 ? clamp((o.x - o.fx) * .5, -.6, .6) * Math.sin(o.t * Math.PI) : 0; o.g.rotation.z = calm ? 0 : Math.sin(clock * 1.8 + o.x * 3) * .03;
    }
    const headTick = (h, dt) => { h.pop = Math.max(0, h.pop - dt * 1.6); h.m.emissiveIntensity = .3 + h.pop * 1.1; h.g.scale.setScalar(1 + (calm ? 0 : Math.sin(h.pop * Math.PI) * .1 + (!h.fill.visible && !S.lock ? .05 + .05 * Math.sin(clock * 4.5) : 0))); };
    function update(dt) {
      clock += dt; if (!calm) W.wind.value = clock; const e = Math.min(1, dt * 4.5); for (const k in view) view[k] += (goal[k] - view[k]) * e; aim();
      const n = S.mode ? M().n : 5; lines.forEach((l, k) => { const to = k < n ? 1 : 0; l.show = calm ? to : l.show + clamp(to - l.show, -dt * 1.4, dt * 1.4); const u = l.show * l.show * (3 - 2 * l.show); l.g.visible = u > .002; l.g.scale.set(Math.max(.002, u), 1, 1); const on = S.mode && elf.p === k * 2 && myHead.pop > 0; l.m.emissiveIntensity += ((on ? 1.1 : .32) - l.m.emissiveIntensity) * Math.min(1, dt * 9); });
      pose(elf, dt); friends.forEach(f => { if (f.g.visible) pose(f, dt); headTick(f.head, dt); }); heads.forEach(h => headTick(h, dt)); headTick(myHead, dt);
      const w = bird.g.children[0].userData.wings; if (w) w.forEach(([a, s]) => a.rotation.z = s * (.15 + (bird.sing + (bird.in < 1 ? 1 : 0)) * .5 * Math.abs(Math.sin(clock * 14))));
      sparks.forEach(s => { const d = s.userData; if (d.l <= 0) { s.material.opacity = 0; return; } d.l -= dt * .8; d.v[1] -= dt * 3; s.position.x += d.v[0] * dt; s.position.y += d.v[1] * dt; s.position.z += d.v[2] * dt; s.material.opacity = Math.max(0, d.l) * .9; });
    }
    intro(); lines.forEach(l => l.show = 1); layout(true); let raf, last = 0; const loop = q => { raf = requestAnimationFrame(loop); const dt = Math.min(.05, (q - last) / 1000 || 0); last = q; update(dt); renderer.render(scene, cam); }; raf = requestAnimationFrame(loop);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { stopSong(); sleep(); } });
    document.querySelectorAll('#start [data-m]').forEach(b => b.disabled = false); if (document.fonts) document.fonts.ready.then(() => layout(true));
    window.staff = { S, elf, friends, start, update, view, goal, MODE, cam, draw: () => renderer.render(scene, cam), halt: () => cancelAnimationFrame(raf), info: renderer.info, xy: (x, p) => { const v = new T.Vector3(x, p / 2 * SIN, -p / 2 * COS).project(cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; } };
  }
}
