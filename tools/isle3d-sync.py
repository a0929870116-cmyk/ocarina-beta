#!/usr/bin/env python3
"""把 3D 版（石陣版）同步進測試站的 isle3d/。
用法：python3 tools/isle3d-sync.py /mnt/project-files/3d/石陣版
只讀來源、不改來源。每個替換都要剛好找到指定次數，找不到就停下來、什麼都不寫。
link.js、spots.js、hide.js、song.js、grow.js、cover*.jpg、spot-*.jpg、three.min.js 是測試站自己的檔，不會被覆蓋。"""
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
game = sub(game, 'if (S.done === 3) S.done = 0;', 'if (S.done === 3) S.done = 0; S.done = Math.max(S.done, ISLE3D.isle - 1);')
game = sub(game, 'world.bridges[i].open = true; gotShard(i);', 'world.bridges[i].open = i + 1 < ISLE3D.max; gotShard(i);')
game = sub(game, "tip('星星橋亮了', 4000)", "tip(S.done < ISLE3D.max ? '星星橋亮了' : ISLE3D.bridgeTip(), 4000)")
game = sub(game, "if (S.done < 3) T_.push(['cs',", "if (S.done < ISLE3D.max) T_.push(['cs',")

# 島上的小關卡入口（見 spots.js）
game = sub(game, 'function talk(l, key) {', 'function talk(l, key) { if (l.spot) return ISLE3D.open(l.spot);')
game = sub(game, "tag ? (tag.pet ? '說話'", "tag ? (tag.act ? tag.act : tag.pet ? '說話'")
game = sub(game, 'if (stop) return; requestAnimationFrame(frame);', 'if (stop) return; requestAnimationFrame(frame); if (ISLE3D.isBusy()) { last = ts; return; }')

# 選關卡後帶路：羅盤指向選的地方、精靈走在前面（見 spots.js）
game = sub(game, "if (S.done < ISLE3D.max) T_.push(['cs',", "const go_ = ISLE3D.goal(); if (go_ || S.done < ISLE3D.max) T_.push(['cs', go_ ? go_ :")
game = sub(game, "const rg = S.talk && S.talk.ring, tx = rg ? S.elfAt[0] :", "const rg = S.talk && S.talk.ring, ld = !rg && ISLE3D.lead(dt), tx = rg ? S.elfAt[0] : ld ? ld.x :")
game = sub(game, 'tz = rg ? S.elfAt[1] :', 'tz = rg ? S.elfAt[1] : ld ? ld.z :')
game = sub(game, 'window.game = { ride,', 'window.game = { bell, tone, burst, tip, elf, jump: () => hop = 1, audio: () => ({ ac, bus }), ride,')
# 精靈捉迷藏（見 hide.js）：進行中不跳星星題目，背景音樂先停
game = sub(game, 'S.armed && at === S.done) openStar', '!ISLE3D.hiding() && S.armed && at === S.done) openStar')
game = sub(game, 'if (!m.told) {', 'if (!m.told && !ISLE3D.hiding()) {')
game = sub(game, 'quiet = S.quiz || S.talk || cross;', 'quiet = S.quiz || S.talk || cross || ISLE3D.hiding();')
# 吹歌謠：數字、唱名、用聽的（見 song.js）
game = sub(game, 'RKEY.map(n => `<button class="btn" data-v="${n}">${n}</button>`)', 'RKEY.map(n => `<button class="btn" data-v="${n}">${ISLE3D.nm(n)}</button>`)')
game = sub(game, 'see = done || lv === 0 || lv === 1 && ring.demo >= k || lv === 2 && k === 0;', 'see = done || !ISLE3D.ear() && (lv === 0 || lv === 1 && ring.demo >= k || lv === 2 && k === 0);')
game = sub(game, "${see ? n : ''}</b>`; }).join('');", "${see ? ISLE3D.nm(n) : ''}</b>`; }).join('');")
game = sub(game, "b.classList.toggle('hint', !lv && !ring.wait &&", "b.classList.toggle('hint', !lv && !ISLE3D.ear() && !ring.wait &&")
game = sub(game, 'd = ring.demo, see = d >= 0 ?', 'd = ring.demo, see = ISLE3D.ear() ? false : d >= 0 ?')
game = sub(game, 'window.game = { bell,', 'window.game = { ringUi, bell,')
# 第二冊：修好的那一刻、長草開花亮燈（見 grow.js）
game = sub(game, 'lit[i] += ((on ? 1 : base) - lit[i])', 'lit[i] += (ISLE3D.lit(i, on ? 1 : base) - lit[i])')
game = sub(game, 'advTick(dt); cam.lookAt(look);', 'advTick(dt); ISLE3D.growTick(dt, cam, look); cam.lookAt(look);')
game = sub(game, 'window.game = { ringUi, bell,', 'window.game = { ringUi, quietUi, caption, bell,')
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
# 花草模型留下名字，grow.js 才分得出草和花
world = sub(world, "im.castShadow = !name.startsWith('Grass');", "im.name = name; im.isFlower = m === 'Flowers'; im.castShadow = !name.startsWith('Grass');")
for name, t in (('world.js', world), ('kit.js', kit)):
    if 'localStorage' in t:
        sys.exit(f'停止：{name} 直接用了 localStorage。')

tag = lambda t: hashlib.sha1(t.encode()).hexdigest()[:8]
link, spots, hide, song, grow = ((dst / n).read_text('utf-8') for n in ('link.js', 'spots.js', 'hide.js', 'song.js', 'grow.js'))
html = (src / 'index.html').read_text('utf-8')
if 'localStorage' in html:
    sys.exit('停止：index.html 直接用了 localStorage。')
html = sub(html, '<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>',
           f'<script src="../save-core.js"></script>\n<script src="link.js?v={tag(link)}"></script>\n<script src="three.min.js"></script>')
for name, t in (('kit.js', kit), ('world.js', world), ('game.js', game)):
    html = sub(html, f'<script src="{name}"></script>', f'<script src="{name}?v={tag(t)}"></script>')

html = sub(html, '<script src="game.js?', f'<script src="spots.js?v={tag(spots)}"></script>\n<script src="hide.js?v={tag(hide)}"></script>\n<script src="song.js?v={tag(song)}"></script>\n<script src="grow.js?v={tag(grow)}"></script>\n<script src="game.js?')

for name, t in (('game.js', game), ('world.js', world), ('kit.js', kit), ('index.html', html)):
    (dst / name).write_text(t, 'utf-8')
shutil.copytree(src / 'img', dst / 'img', dirs_exist_ok=True)
print('已同步 →', dst)
