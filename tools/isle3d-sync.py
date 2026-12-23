#!/usr/bin/env python3
"""把 3D 版（石陣版）同步進測試站的 isle3d/。
用法：python3 tools/isle3d-sync.py /mnt/project-files/3d/石陣版
只讀來源、不改來源。每個替換都要剛好找到指定次數，找不到就停下來、什麼都不寫。
link.js、spots.js、cover*.jpg、three.min.js 是測試站自己的檔，不會被覆蓋。"""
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
           'if (world.bridges[i]) world.bridges[i].open = i + 1 < ISLE3D.max; } if (S.done) spawn(Math.min(S.done, ISLE3D.max - 1));')
game = sub(game, 'world.bridges[i].open = true; gotShard(i);', 'world.bridges[i].open = i + 1 < ISLE3D.max; gotShard(i);')
game = sub(game, "tip('星星橋亮了', 4000)", "tip(S.done < ISLE3D.max ? '星星橋亮了' : '這座島亮了，再逛逛吧', 4000)")
game = sub(game, "if (S.done < 3) T_.push(['cs',", "if (S.done < ISLE3D.max) T_.push(['cs',")

# iPhone：側邊靜音開關開著也要有聲音；切出去再回來（interrupted）要能重開
game = sub(game, 'function wake() {', "function wake() { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { }")
game = sub(game, "if (ac.state === 'suspended') ac.resume();", "if (ac.state !== 'running') ac.resume();")
# 島上的小關卡入口（見 spots.js）
game = sub(game, 'function talk(l, key) {', 'function talk(l, key) { if (l.spot) return ISLE3D.open(l.spot);')
game = sub(game, "tag ? (tag.pet ? '說話'", "tag ? (tag.act ? tag.act : tag.pet ? '說話'")
game = sub(game, 'if (stop) return; requestAnimationFrame(frame);', 'if (stop) return; requestAnimationFrame(frame); if (ISLE3D.isBusy()) { last = ts; return; }')

world, kit = (src / 'world.js').read_text('utf-8'), (src / 'kit.js').read_text('utf-8')
for name, t in (('world.js', world), ('kit.js', kit)):
    if 'localStorage' in t:
        sys.exit(f'停止：{name} 直接用了 localStorage。')

tag = lambda t: hashlib.sha1(t.encode()).hexdigest()[:8]
link, spots = (dst / 'link.js').read_text('utf-8'), (dst / 'spots.js').read_text('utf-8')
html = (src / 'index.html').read_text('utf-8')
if 'localStorage' in html:
    sys.exit('停止：index.html 直接用了 localStorage。')
html = sub(html, '<script src="https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js"></script>',
           f'<script src="../save-core.js"></script>\n<script src="link.js?v={tag(link)}"></script>\n<script src="three.min.js"></script>')
for name, t in (('kit.js', kit), ('world.js', world), ('game.js', game)):
    html = sub(html, f'<script src="{name}"></script>', f'<script src="{name}?v={tag(t)}"></script>')

html = sub(html, '<script src="game.js?', f'<script src="spots.js?v={tag(spots)}"></script>\n<script src="game.js?')

for name, t in (('game.js', game), ('world.js', world), ('kit.js', kit), ('index.html', html)):
    (dst / name).write_text(t, 'utf-8')
shutil.copytree(src / 'img', dst / 'img', dirs_exist_ok=True)
print('已同步 →', dst)
