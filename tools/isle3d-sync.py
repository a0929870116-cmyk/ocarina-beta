#!/usr/bin/env python3
"""把 3D 版（石陣版）同步進測試站的 isle3d/。
用法：python3 tools/isle3d-sync.py /mnt/project-files/3d/石陣版
只讀來源、不改來源。每個替換都要剛好找到指定次數，找不到就停下來、什麼都不寫。
link.js、spots.js、hide.js、song.js、grow.js、species.js、pal.js、isle4.js～isle12.js、isles.js、cover*.jpg、spot-*.jpg、three.min.js 是測試站自己的檔，不會被覆蓋。"""
import hashlib, pathlib, shutil, sys

src = pathlib.Path(sys.argv[1])
dst = pathlib.Path(__file__).resolve().parent.parent / 'isle3d'

def sub(text, old, new, n=1):
    c = text.count(old)
    if c != n:
        sys.exit(f'停止：應該有 {n} 處、實際 {c} 處 → {old}\n3D 原始檔改過這一段，請對照後更新 tools/isle3d-sync.py。')
    return text.replace(old, new)

game = (src / 'game.js').read_text('utf-8')
# 存檔改走 save-core（見 link.js）
if 'localStorage.' not in game:
    sys.exit('停止：game.js 裡找不到 localStorage，存檔寫法可能改了。')
game = game.replace('localStorage.', 'ISLE3D.store.')
# 只開放已接進 2D 的島：橋不開、羅盤不指向下一座、重進時站在已接的島上
game = sub(game, 'if (world.bridges[i]) world.bridges[i].open = true; } if (S.done) spawn(S.done);',
           'if (world.bridges[i]) world.bridges[i].open = i + 1 < ISLE3D.max; } if (S.done) spawn(ISLE3D.isle - 1);')
# 從地圖直接進第 2 島時，前一座當作走過（只在這次有效，沒過關不會存）
# 三座都亮過就一直亮著，不歸零（要重來按結尾的「重玩」）
game = sub(game, 'if (S.done === 3) S.done = 0;', 'S.done = Math.max(S.done, Math.min(3, ISLE3D.isle - 1));')
game = sub(game, 'world.bridges[i].open = true; gotShard(i);', 'world.bridges[i].open = i + 1 < ISLE3D.max; gotShard(i);')
game = sub(game, "tip('星星橋亮了', 4000)", "tip(S.done < ISLE3D.max ? '星星橋亮了' : ISLE3D.bridgeTip(), 4000)")
game = sub(game, "if (S.done < 3) T_.push(['cs',", "if (S.done < ISLE3D.max) T_.push(['cs',")

# 島上的小關卡入口（見 spots.js）
game = sub(game, 'function talk(l, key) {', 'function talk(l, key) { if (l.spot) return ISLE3D.open(l.spot); if (!TALK[l.id]) return;')
game = sub(game, "tag ? (tag.pet ? '說話'", "tag ? (tag.act !== undefined ? tag.act : tag.pet ? '說話'")
game = sub(game, "$('note').innerHTML = `<small>圖 ${tag.f}</small>${tag.n}`; tone(", "$('note').innerHTML = `${tag.f ? `<small>圖 ${tag.f}</small>` : ''}${tag.n}`; $('note').classList.toggle('tap', tag.act === ''); tone(")
game = sub(game, "d < (l.r || 2.1) && d < bd) { bd = d; best = l; }", "d < (l.r || 2.1) && d - (l.spot ? 3 : 0) < bd) { bd = d - (l.spot ? 3 : 0); best = l; }")
game = sub(game, "const l = world.labels.find(q => q.pet && q.i === Math.max(0, here));", "const l = ISLE3D.seek.ask(here) || world.labels.find(q => q.pet && q.i === Math.max(0, here));")
game = sub(game, "window.game = { ", "ISLE3D.pal.label = () => tag; window.game = { ")
game = sub(game, 'if (stop) return; requestAnimationFrame(frame);', 'if (stop) return; requestAnimationFrame(frame); if (ISLE3D.isBusy()) { last = ts; return; }')

# 選關卡後帶路：羅盤指向選的地方、精靈走在前面（見 spots.js）
game = sub(game, "if (S.done < ISLE3D.max) T_.push(['cs',", "const go_ = ISLE3D.goal(); if (go_ || ISLE3D.more(S.done) && !ISLE3D.seek.hid(ISLE3D.aim(S.done))) T_.push(['cs', go_ ? go_ :")
game = sub(game, "const rg = S.talk && S.talk.ring, tx = rg ? S.elfAt[0] :", "const rg = S.talk && S.talk.ring, ld = !rg && ISLE3D.lead(dt), tx = rg ? S.elfAt[0] : ld ? ld.x :")
game = sub(game, 'tz = rg ? S.elfAt[1] :', 'tz = rg ? S.elfAt[1] : ld ? ld.z :')
game = sub(game, 'window.game = { ride,', 'window.game = { bell, tone, burst, tip, elf, jump: () => hop = 1, audio: () => ({ ac, bus }), ride,')
# 精靈捉迷藏（見 hide.js）：進行中不跳星星題目，背景音樂先停
game = sub(game, 'S.armed && at === S.done) openStar', '!ISLE3D.hiding() && S.armed && at === S.done) openStar')
game = sub(game, 'if (!m.told) {', 'if (!m.told && !ISLE3D.hiding()) {')
game = sub(game, 'quiet = S.quiz || S.talk || cross;', 'quiet = S.quiz || S.talk || cross || ISLE3D.hiding();')
# 音以簡譜數字為主、唱名為輔，可以按、可以吹（見 song.js）
game = sub(game, '`<button class="btn" data-v="${n}">${n}</button>`', '`<button class="btn" data-v="${n}">${ISLE3D.key(n)}</button>`', 2)
game = sub(game, 'see = done || lv === 0 || lv === 1 && ring.demo >= k || lv === 2 && k === 0;', 'see = done || !ISLE3D.ear() && (lv === 0 || lv === 1 && ring.demo >= k || lv === 2 && k === 0);')
game = sub(game, "${see ? n : ''}</b>`; }).join('');", "${see ? ISLE3D.nm(n) : ''}</b>`; }).join('');")
game = sub(game, "b.classList.toggle('hint', !lv && !ring.wait &&", "b.classList.toggle('hint', !lv && !ISLE3D.ear() && !ring.wait &&")
game = sub(game, 'd = ring.demo, see = d >= 0 ?', 'd = ring.demo, see = ISLE3D.ear() ? false : d >= 0 ?')
game = sub(game, "fOn ? n || 1 : '看指法'", "fOn ? ISLE3D.say(n || 1) : '看指法'")
game = sub(game, 'map(v => [v, v])', 'map(v => [v, ISLE3D.key(v)])', 4)
game = sub(game, "m.join(' ')]), ans: [1], tall: true", "m.map(ISLE3D.nm).join(' ')]), ans: [1], tall: true")
game = sub(game, "`<b>${z.got[k] || ''}</b>`", "`<b>${z.got[k] ? ISLE3D.nm(z.got[k]) : ''}</b>`")
game = sub(game, "${v || (z.got.length ? z.got[0] : '')}</b>`", "${v ? ISLE3D.nm(v) : z.got.length ? ISLE3D.nm(z.got[0]) : ''}</b>`")
game = sub(game, """lx.font = '500 18px "Noto Serif TC",serif'; lx.fillText(n.n, 0, 1);""", "ISLE3D.paint(lx, n.n, 0, 0, 17);")
game = sub(game, """k.font = '500 82px "Noto Serif TC",serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(n, 64, 69);""", "ISLE3D.paint(k, n, 64, 66, 62);")
game = sub(game, "g.strokeText(n, 64, 68); g.fillStyle = '#fff3cf'; g.fillText(n, 64, 68);", "g.fillStyle = '#fff3cf'; ISLE3D.paint(g, n, 64, 64, 70, true);")
game = sub(game, 'g.fillText(n, 64, 68); g.fillText(n, 64, 68);', 'ISLE3D.paint(g, n, 64, 64, 70); ISLE3D.paint(g, n, 64, 64, 70);')
game = sub(game, 'careUi(`吸一口氣，按住 ${care.beats} 拍`)', 'careUi(ISLE3D.breath(care.beats))')
game = sub(game, "$('hold').textContent = `按住 ${care.note}`", "$('hold').innerHTML = ISLE3D.verb() + ISLE3D.nm(care.note)")
# 用吹的：播放聲音時不收音；吹出來的音不再重播一次；養龍用孩子自己的聲音
game = sub(game, 'function tone(n, at = 0, len = .55, vol = .2, out = bus) {', 'function tone(n, at = 0, len = .55, vol = .2, out = bus) { ISLE3D.heard(at + len);')
game = sub(game, 'function bell(f, at = 0, vol = .06, out = bus) {', 'function bell(f, at = 0, vol = .06, out = bus) { if (out !== music) ISLE3D.heard(at + 1);')
game = sub(game, 'function drum(at = 0, hi = false, vol = .3, out = bus) {', 'function drum(at = 0, hi = false, vol = .3, out = bus) { ISLE3D.heard(at + .2);')
game = sub(game, 'const hush = () => {', 'const hush = () => { ISLE3D.heard(-1);')
game = sub(game, "a.type = 'playback'", 'a.type = ISLE3D.session()')
game = sub(game, 'if (z.q.say) { hush();', 'if (z.q.say && !ISLE3D.blew()) { hush();')
game = sub(game, 'tone(v, 0, .45, .24);', 'if (!ISLE3D.blew()) tone(v, 0, .45, .24);')
game = sub(game, 'care.v = voice(care.note);', 'care.v = ISLE3D.mic() ? null : voice(care.note);')
game = sub(game, 'if (b1 > b0 && b1 < care.beats) drum', 'if (b1 > b0 && b1 < care.beats && !ISLE3D.mic()) drum')
# 往上往下、旋律線也能用吹的：把每個選項的走向帶出來；合奏開麥克風時只留輕輕的拍子
game = sub(game, "ans: [u ? 1 : 0] }; },", "ans: [u ? 1 : 0], move: ['1', '-1'] }; },")
game = sub(game, "return { text: '哪條線，像這段歌？', seq: a, opts: mixUp(o).map(m => [m === a ? 1 : -Math.random(), lineSvg(m)]), ans: [1] }; },", "const M = mixUp(o); return { text: '哪條線，像這段歌？', seq: a, opts: M.map(m => [m === a ? 1 : -Math.random(), lineSvg(m)]), ans: [1], move: M.map(shape) }; },")
game = sub(game, 'BARS.forEach((c, k) => { const t = (4 + k * 4) * B;', 'if (ISLE3D.mic()) for (let k = 4; k < 20; k++) drum(k * B, k % 4 > 0, .05, out); else BARS.forEach((c, k) => { const t = (4 + k * 4) * B;')
game = sub(game, 'tone(v, 0, .42, best ? .22 : .07);', 'if (!ISLE3D.blew()) tone(v, 0, .42, best ? .22 : .07);')
game = sub(game, "tip('聽旋律，依序點河上的音石', 5000)", "tip(ISLE3D.mic() ? '聽旋律，照順序吹出來' : '聽旋律，依序點河上的音石', 5000)")
game = sub(game, 'window.game = { bell,', 'window.game = { wrong, ringUi, careUi, wake, hush, ringPlay, playSeq, playTune, songBeat, hit, bell,')
# 第二冊：修好的那一刻、長草開花亮燈（見 grow.js）
game = sub(game, 'lit[i] += ((on ? 1 : base) - lit[i])', 'lit[i] += (ISLE3D.lit(i, on ? 1 : base) - lit[i])')
game = sub(game, 'advTick(dt); cam.lookAt(look);', 'advTick(dt); ISLE3D.growTick(dt, cam, look); cam.lookAt(look);')
game = sub(game, 'songBeat, hit, bell,', 'songBeat, hit, quietUi, caption, bell,')
# 過關給星星糖（見 link.js 的 candy、../play-candy.js）；每一關一個固定代號
game = sub(game, 'let rewT; function award(z) {', "let rewT; function award(z) { ISLE3D.candy(['isle1-stone', 'isle2-star', 'isle3-star'][z.star]);")
game = sub(game, 'if (z.star === 0) { closeQuiz();', "if (z.star === 0) { ISLE3D.candy('isle1-star'); closeQuiz();")
game = sub(game, 'const id = z.id; S.friends[id] = 1;', "const id = z.id; S.friends[id] = 1; ISLE3D.candy({ fur: 'isle1-fur', fish: 'isle2-fish', bird: 'isle3-bird' }[id]);")
game = sub(game, "tip('草地為你唱歌了', 3600);", "tip('草地為你唱歌了', 3600); ISLE3D.candy('isle1-grass');")
game = sub(game, 'if (r > .93) { bell(5, 0, .08);', 'if (r > .93) { ISLE3D.steady(); bell(5, 0, .08);')
game = sub(game, 'S.crossed = true; cross = null;', "S.crossed = true; cross = null; ISLE3D.candy('isle2-river');")
game = sub(game, 'function rideDone() {', "function rideDone() { ISLE3D.candy('isle3-ride');")
# 騎龍也能用吹的：開麥克風時，穿過圈圈不出聲，才不會蓋掉下一個音
game = sub(game, 'bell(g.n, 0, .13); burst(p.g.position, 16);', 'if (!ISLE3D.mic()) bell(g.n, 0, .13); burst(p.g.position, 16);')
game = sub(game, 'drum(0, false, .18); if (S.lv)', 'if (!ISLE3D.mic()) drum(0, false, .18); if (S.lv)')
game = sub(game, 'ride.n = n; tone(n, 0, .45, .22);', 'ride.n = n; if (!ISLE3D.blew()) tone(n, 0, .45, .22);')
# 第 1 島放大，出發點往後退
game = sub(game, 'pos = new T.Vector3(0, 0, 6.4)', 'pos = new T.Vector3(0, 0, 10.4)')
game = sub(game, 'ePos = new T.Vector3(1.2, 0, 7.2)', 'ePos = new T.Vector3(1.2, 0, 11.2)')
game = sub(game, 's.z + 6.4); ePos.copy(pos)', 's.z + (i ? 6.4 : 10.4)); ePos.copy(pos)')

world, kit = (src / 'world.js').read_text('utf-8'), (src / 'kit.js').read_text('utf-8')
# 第 1 島半徑 9.5 → 14：原本的東西留在中間，外圈是新的空地（小關卡放這裡，樹在 spots.js 補）
world = sub(world, "name: '星光草原', x: 0, z: 0, R: 9.5", "name: '星光草原', x: 0, z: 0, R: 14")
world = sub(world, 'SM = [[-9.4, -2.6], [-6.4, -2.2], [-5.2, 0], [-5.4, 3], [-3.9, 5.6], [-3.6, 9.2]]',
            'SM = [[-14.2, -3.4], [-9.4, -2.6], [-6.4, -2.2], [-5.2, 0], [-6, 2.4], [-9, 3.9], [-13.9, 4.4]]')
world = sub(world, 'u(p[1])]), 66); path(c, [[u(.4), u(1.4)], [u(2.4), u(.6)], [u(4.6), u(-1.2)]], 46); path(c, [[u(0), u(6.5)],',
            'u(p[1])]), 45); path(c, [[u(.4), u(1.4)], [u(2.4), u(.6)], [u(4.6), u(-1.2)]], 32); path(c, [[u(.2), u(8.6)], [u(4), u(8.4)], [u(7.4), u(6.6)]], 34); path(c, [[u(0), u(9)], [u(-3.4), u(9.6)], [u(-6.2), u(9)]], 34); path(c, [[u(0), u(14.6)], [u(.3), u(10)], [u(0), u(6.5)],')
world = sub(world, '[u(0), u(-3)], [u(.6), u(-11)]], 74); strokes(c, S, [\'#b9cd70\'], 900, 14)', '[u(0), u(-3)], [u(.6), u(-15)]], 50); strokes(c, S, [\'#b9cd70\'], 900, 14)')
world = sub(world, 'Math.abs(z - 1.3 + x * .5) < .5), av =', 'Math.abs(z - 1.3 + x * .5) < .5) || (x > 0 && x < 7.4 && Math.abs(z - 8.7 + x * x * .038) < .5) || (x < 0 && x > -6.2 && Math.abs(z - 9.3) < .5), av =')
world = sub(world, "'Grass_Common_Short', scatter(i, 420,", "'Grass_Common_Short', scatter(i, 560,")
world = sub(world, "'Grass_Wispy_Tall', scatter(i, 26,", "'Grass_Wispy_Tall', scatter(i, 36,")
world = sub(world, 'turf(g, i, 6000,', 'turf(g, i, 10000,')
world = sub(world, 'concat(scatter(i, 60, av))', 'concat(scatter(i, 90, av))')
world = sub(world, 'falls(g, i, 1.944, 1.3);', 'falls(g, i, 2.835, 1.3);')
# 第 2 島有一棵松樹正好擋住往第 3 島的橋頭，往旁邊移
world = sub(world, '[-1.8, -8.2, 1.05]', '[2.2, -8.2, 1.05]')
# 第 4 島（isle4.js）：多一格材質、多一座橋、把蓋島用的工具借出去
world = sub(world, 'const tracked = [[], [], []];', 'const tracked = Array.from({ length: 12 }, () => []);')
world = sub(world, 'for (let i = 0; i < 2; i++) {\n      const A = ISLES[i], B = ISLES[i + 1]', 'for (let i = 0; i < ISLES.length - 1; i++) {\n      const A = ISLES[i], B = ISLES[i + 1]')
world = sub(world, 'tex, kit, at };', 'tex, kit, at, inst, ground, path, scatter, strokes, turf, trunk, lanterns, shafts, fur, sway, hook, bark, stream, falls, rocks, ferns, stone, card, tracked };')
game = sub(game, 'const lit = [0, 0, 0],', 'const lit = Array(12).fill(0),')
game = sub(game, 'k = Math.min(S.done, 2); const go_', 'k = ISLE3D.aim(S.done); const go_')
game = sub(game, "'help5', 'tour'], CHIRPS", "'help5', 'tour'].concat($('help6') ? 'help6' : [], ISLE3D.helps || []), CHIRPS")
game = sub(game, 'findIndex((s, i) => i <= S.done &&', 'findIndex((s, i) => i <= ISLE3D.reach(S.done) &&')
# 畫質：原本只要有 50 格慢於 34 毫秒就降，而且不會調回來（iPhone 省電模式剛好 33 毫秒，也會一直降）
game = sub(game, "slow = raw > .034 ? slow + 1 : Math.max(0, slow - 1); if (slow > 50 && quality > .55) { quality *= .8; slow = 0; size(); if (quality < .6) sun.castShadow = false; }",
    "ISLE3D.pace(raw, q => { quality = q; size(); });")
game = sub(game, 'quietUi, caption, bell,', 'quietUi, caption, voice, boy, renderer, cam, scene, sun, hiders, bell,')
game = sub(game, "moss: { first: ['彩虹苔，", "cotton: { first: ['雲絮花，像一朵朵小小的雲。', '精靈拿花瓣，做成午睡的枕頭。'] }, glowfern: { first: ['螢光蕨，新芽捲得像小蝸牛。', '聽到聲音，它就跟著跳舞。'] }, lampfruit: { first: ['燈籠果，掛在樹上的小燈。', '天越黑，它就越亮。'] }, stardust: { first: ['星塵花，花瓣上都是星星。', '貓頭鷹拿它的花露配鬆餅。'] }, seaglass: { first: ['海玻璃草，風一吹就叮咚響。', '葉尖的鹽糖，寄居蟹最愛。'] }, noteflower: { first: ['音符花，花心是圓圓的音符。', '星星一唱歌，就一朵朵打開。'] }, iceflower: { first: ['極光冰花，花瓣像透明的水晶。', '聽到溫暖的歌，它會發亮。'] }, snowlotus: { first: ['星峰雪蓮，金色瓣尖會發光。', '寒風再大，它也照樣開花。'] }, shadowrose: { first: ['影子玫瑰，花瓣邊緣有微光。', '聞一聞，會想起溫暖的事。'] }, moss: { first: ['彩虹苔，")
# 光暈不吃霧色，遠處才不會變成一片淡紫的圓
world = sub(world, 'opacity: op, blending: T.AdditiveBlending, depthWrite: false }))', 'opacity: op, blending: T.AdditiveBlending, depthWrite: false, fog: false }))')
# 動物、植物的造型改用 species.js（照生態圖鑑）
for n in ('furball', 'moonfish', 'bird'):
    world = sub(world, f'const a = {n}(i);', f'const a = SPECIES.{n}(i);')
world = sub(world, 'const lily = (x, z, s) => { const h', 'const lily = (x, z, s) => { return SPECIES.lily(g, i, x, z, s); const h')
i0 = world.index('.map(p => { const h = new T.Group(); h.position.set(p[0], 0, p[1]); g.add(h); [-.28, 0, .25]'); world = world[:i0] + '.map(p => { return SPECIES.glowgrass(g, i, p[0], p[1]);' + world[i0 + len('.map(p => {'):]
i0 = world.index("out.moss = ['#f07a76'"); i1 = world.index("wall(i, 3.3, 1.4, .75);"); world = world[:i0] + 'out.moss = SPECIES.moss(mh, i); ' + world[i1:]
# 手機負擔：畫面總點數設上限、影子隔一格更新一次、小花小草不投影（見 link.js 的 shade、isles.js 的 detail）
game = sub(game, 'renderer.setPixelRatio(Math.min(devicePixelRatio, 2) * quality)', 'renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.max(1, Math.sqrt(1.7e6 / (w * h)))) * quality)')
game = sub(game, 'function draw() { renderer.setRenderTarget(rtA);', 'function draw() { ISLE3D.shade(renderer); renderer.setRenderTarget(rtA);')
game = sub(game, 'sun.shadow.mapSize.set(2048, 2048)', "{ const q = matchMedia('(pointer:coarse)').matches ? 1024 : 2048; sun.shadow.mapSize.set(q, q); }")
# 光暈貼圖直接給數字，不經過畫布（iPhone 的畫布在很淡的地方會變成紫紅雜點）
i0 = world.index('  const glowTex = '); i1 = world.index('\n', i0)
world = world[:i0] + "  const glowTex = (() => { const n = 128, d = new Uint8Array(n * n * 4).fill(255); for (let k = 0; k < n * n; k++) { const r = Math.min(1, Math.hypot(k % n - 63.5, (k / n | 0) - 63.5) / 63.5); d[k * 4 + 3] = Math.round(255 * (r < .25 ? 1 - r * 2 : .5 * (1 - r) / .75)); } const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; return t; })();" + world[i1:]
# 高音 2～4
game = sub(game, 'a: 1174.66, b: 1318.51 }', '9: 1174.66, 10: 1318.51, 11: 1396.91, a: 1174.66, b: 1318.51 }')
# 擋鏡頭的東西：進出的界線拉開一點，站在界線上才不會一直縮放
game = sub(game, 'u > .15 && u < .93 && Math.abs(hv.x - lx) < h.r)', 'u > .15 && u < .93 && Math.abs(hv.x - lx) < h.r + (h.on ? .35 : 0))')
game = sub(game, 'h.k = (h.k === undefined ? 1 : h.k) + ((on', 'h.on = on; h.k = (h.k === undefined ? 1 : h.k) + ((on')
# 主角晃動：夾在兩個障礙物（或障礙物和島邊）中間時，原本每格被推來推去。改成多推幾次；真的擠不進去就留在上一格的位置，速度也跟著停
# 走到第 5 島以後的島邊，會被彈回第 4 島的島邊、下一格又彈回來，畫面一直閃（原本只認得 S.done 以內的島）
game = sub(game, 'if (i <= S.done && d < best)', 'if (i <= Math.max(S.done, ISLE3D.reach(S.done)) && d < best)')
game = sub(game, 'function fix(p) {', '''function fix(p) {
      for (let n = 0; n < 8; n++) { const x = p.x, z = p.z; push(p); if (Math.abs(p.x - x) + Math.abs(p.z - z) < .002) break; }
      const k = p.ok, bad = world.obstacles.some(o => Math.hypot(p.x - o.x, p.z - o.z) < o.r + .36); if (bad && k && Math.hypot(p.x - k[0], p.z - k[1]) < 1.5) { p.x = k[0]; p.z = k[1]; } else if (!bad) p.ok = [p.x, p.z];
    }
    function push(p) {''')
game = sub(game, 'pos.x += vel.x * dt; pos.z += vel.z * dt; fix(pos); }', 'const x0 = pos.x, z0 = pos.z; pos.x += vel.x * dt; pos.z += vel.z * dt; fix(pos); if (dt > .001) { const ax = (pos.x - x0) / dt, az = (pos.z - z0) / dt; if (Math.hypot(ax, az) < Math.hypot(vel.x, vel.z) * .98) { vel.x = ax; vel.z = az; } } }')
# 撿到的龍蛋改背在背後（1/1）：鏡頭都在主角背後，抱在胸前會完全看不到，像是不見了
game = sub(game, "egg.scale.setScalar(.62); egg.position.set(boy.position.x + Math.sin(face) * .5, boy.position.y + .68, boy.position.z + Math.cos(face) * .5); boy.userData.arms.forEach(a => a.rotation.x = -1.15);", "egg.scale.setScalar(.78); egg.position.set(boy.position.x - Math.sin(face) * .5, boy.position.y + .42, boy.position.z - Math.cos(face) * .5);")
# 第 10 島的冰湖：站在冰面上
game = sub(game, "return Math.max(hb, W.bump(x - s.x, z - s.z));", "return Math.max(hb, W.bump(x - s.x, z - s.z), i === 9 && ISLE3D.deck ? ISLE3D.deck(x, z) : -9);")
# 找星星：擋在藏星星的東西前面的燈柱也讓開
game = sub(game, 'Math.abs(hv.x - lx) < h.r + (h.on ? .35 : 0)', 'Math.min(Math.abs(hv.x - lx), Math.abs(hv.x - cam.position.x - (ISLE3D.seek.fx(pos.x) - cam.position.x) * u)) < h.r + (h.on ? .35 : 0)')
# 花草模型留下名字，grow.js 才分得出草和花
world = sub(world, "im.castShadow = !name.startsWith('Grass');", "im.name = name; im.isFlower = m === 'Flowers'; im.castShadow = !/^(Grass|Flower|Clover|Pebble)/.test(name);")
for name, t in (('world.js', world), ('kit.js', kit)):
    if 'localStorage' in t:
        sys.exit(f'停止：{name} 直接用了 localStorage。')

tag = lambda t: hashlib.sha1(t.encode()).hexdigest()[:8]
link, spots, hide, song, grow, species, pal, isle4, isles, isle5, isle6, isle7, isle8, isle9, isle10, isle11, isle12, hatch, seek, hides = ((dst / n).read_text('utf-8') for n in ('link.js', 'spots.js', 'hide.js', 'song.js', 'grow.js', 'species.js', 'pal.js', 'isle4.js', 'isles.js', 'isle5.js', 'isle6.js', 'isle7.js', 'isle8.js', 'isle9.js', 'isle10.js', 'isle11.js', 'isle12.js', 'hatch.js', 'seek.js', 'hides.js'))
html = (src / 'index.html').read_text('utf-8')
# 1/1 使用者：字體不要像標楷體 → 整個 3D 島改成圓體（粉圓 Huninn），載不到就用手機內建黑體
FONT = 'Huninn,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif'
html = sub(html, '"Noto Serif TC","Songti TC",serif', FONT)
html = sub(html, 'family=Noto+Serif+TC:wght@500&display=swap', 'family=Huninn&display=swap')
game = game.replace('"Noto Serif TC",serif', FONT)
if 'localStorage' in html:
    sys.exit('停止：index.html 直接用了 localStorage。')
html = sub(html, '<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>',
           f'<script src="../save-core.js?v=3"></script>\n<script src="../play-candy.js?v=1"></script>\n<script src="link.js?v={tag(link)}"></script>\n<script src="three.min.js"></script>')
for name, t in (('kit.js', kit), ('world.js', world), ('game.js', game)):
    html = sub(html, f'<script src="{name}"></script>', f'<script src="{name}?v={tag(t)}"></script>')

html = sub(html, '<script src="game.js?', f'<script src="spots.js?v={tag(spots)}"></script>\n<script src="hide.js?v={tag(hide)}"></script>\n<script src="song.js?v={tag(song)}"></script>\n<script src="grow.js?v={tag(grow)}"></script>\n<script src="species.js?v={tag(species)}"></script>\n<script src="pal.js?v={tag(pal)}"></script>\n<script src="isle4.js?v={tag(isle4)}"></script>\n<script src="isles.js?v={tag(isles)}"></script>\n<script src="isle5.js?v={tag(isle5)}"></script>\n<script src="isle6.js?v={tag(isle6)}"></script>\n<script src="isle7.js?v={tag(isle7)}"></script>\n<script src="isle8.js?v={tag(isle8)}"></script>\n<script src="isle9.js?v={tag(isle9)}"></script>\n<script src="isle10.js?v={tag(isle10)}"></script>\n<script src="isle11.js?v={tag(isle11)}"></script>\n<script src="isle12.js?v={tag(isle12)}"></script>\n<script src="hatch.js?v={tag(hatch)}"></script>\n<script src="seek.js?v={tag(seek)}"></script>\n<script src="hides.js?v={tag(hides)}"></script>\n<script src="game.js?')

# 第 4 島的說明卡 help6（isle4.js 建）沿用同一套樣式
if '#help5,#tour' not in html: sys.exit('停止：說明卡的樣式改了，第 4 島說明卡要重新對接。')
html = html.replace('#help5,#tour', '#help5,#help6,.ihelp,#tour').replace('#help4 .plate,#help5 .plate', '#help4 .plate,#help5 .plate,#help6 .plate,.ihelp .plate').replace('#help4 p,#help5 p', '#help4 p,#help5 p,#help6 p,.ihelp p').replace('#help4 p+p,#help5 p+p', '#help4 p+p,#help5 p+p,#help6 p+p,.ihelp p+p').replace('#help4 .btn.main,#help5 .btn.main', '#help4 .btn.main,#help5 .btn.main,#help6 .btn.main,.ihelp .btn.main')
for name, t in (('game.js', game), ('world.js', world), ('kit.js', kit), ('index.html', html)):
    (dst / name).write_text(t, 'utf-8')
shutil.copytree(src / 'img', dst / 'img', dirs_exist_ok=True)
print('已同步 →', dst)
