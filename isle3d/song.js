/* isle3d/song.js：吹歌謠的三種看法（手寫檔，不會被同步蓋掉）。面板右上切換：數字、唱名、用聽的（不給答案，只聽聲音）。
   選過的記在 ocarina3d-nm；game.js 由 tools/isle3d-sync.py 換成呼叫 nm()、ear()。 */
(function () {
  'use strict';
  var KEY = 'ocarina3d-nm', DO = ['', 'Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'], MODE = ['數字', '唱名', '用聽的'];
  var mode = Math.max(0, Math.min(2, ISLE3D.store.getItem(KEY) | 0)), ring = document.getElementById('ring');
  ISLE3D.nm = function (n) { return mode ? DO[n] : n; };
  ISLE3D.ear = function () { return mode === 2; };
  if (!ring) return;
  var css = document.createElement('style');
  css.textContent = '#rmode{position:absolute;right:0;bottom:calc(100% + 10px);display:flex;padding:4px}#rmode button{height:40px;padding:0 12px;border:0;background:none;color:var(--ink);font-size:16px;border-radius:2px}#rmode button[aria-pressed=true]{background:var(--ink);color:var(--paper)}'
    + '#ring.solfa #rslots b{font-size:18px;letter-spacing:0}#ring.solfa #rkeys .btn{font-size:19px;letter-spacing:0}@media(max-width:360px){#rmode button{padding:0 8px;font-size:15px}#ring.solfa #rkeys .btn{font-size:17px}}';
  document.head.appendChild(css);
  var box = document.createElement('div'); box.id = 'rmode'; box.className = 'plate'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', '看數字、看唱名，或用聽的');
  MODE.forEach(function (t, k) { var b = document.createElement('button'); b.type = 'button'; b.textContent = t; b.onclick = function () { mode = k; ISLE3D.store.setItem(KEY, k); show(); game.ringUi(); }; box.appendChild(b); });
  ring.appendChild(box);
  function show() {
    ring.classList.toggle('solfa', mode > 0);
    [].forEach.call(box.children, function (b, k) { b.setAttribute('aria-pressed', k === mode); });
    [].forEach.call(document.getElementById('rkeys').children, function (b) { b.textContent = ISLE3D.nm(+b.dataset.v); });
  }
  show();
})();
