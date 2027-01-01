/* isle3d/link.js：把 3D 島接進 2D 遊戲（12/23）。只有這個檔是手寫的；同資料夾其他檔由 tools/isle3d-sync.py 從 3D 原始檔產生，不要直接改。
   網址：index.html?isle=島號&back=地圖頁的查詢字串&pv=1（預覽：進度只留在這個分頁）
   存檔：走 save-core.js，放在 olm_elf_v1.i3d（已會上雲，換人登入會一起清掉），鍵名沿用 3D 版原本的 ocarina3d-*。 */
(function () {
  'use strict';
  var MAX = 12;   /* 已接進 2D 的 3D 島數；再加島時改這裡，並在 ../isle3d-link.js 的 LINKED 加島號 */
  var NAMES = ['星光草原', '月光湖', '彩虹雲島', '棉花雲島', '山谷河流', '燈籠森林', '星系燈塔', '海灘', '音符花園', '極光冰原', '山頂星峰', '神秘城堡'];
  var q = new URLSearchParams(location.search), pv = q.get('pv') === '1', back = q.get('back') || '', KEY = 'olm_elf_v1', PV = 'olm_isle3d_pv';
  var isle = Math.max(1, Math.min(MAX, parseInt(q.get('isle'), 10) || 1));

  var solo = isle > 3 && !!q.get('go'), over = {};   /* 從遊樂場直接玩這一關（go=1）：一進來就開始，進度只放在記憶體，不動學生的開島和關卡紀錄；星星糖和島上同一個代號，一起算次數 */

  function all() {
    try { var o = (pv ? JSON.parse(sessionStorage.getItem(PV) || '{}') : OLMSave.read(KEY).i3d) || {}; return solo ? Object.assign({}, o, over) : o; } catch (e) { return {}; }
  }
  var store = {
    getItem: function (k) {
      if (k === 'ocarina3d-story' || solo && k === 'ocarina3d-tour') return '1';   /* 開場「去三座島找碎片」和 2D 的序章重複，從地圖登島時不播 */
      var v = all()[k]; if (v === undefined && pv && isle > 2 && k === 'ocarina3d-dragon2') return '{"sec":8.1,"candy":0,"got":{},"col":0,"seen":3}';   /* 試玩直接到第 3 島以後：當作龍已經孵出來，跟在旁邊 */
      return v === undefined ? null : v;
    },
    setItem: function (k, v) {
      v = String(v); if (all()[k] === v) return;   /* 沒變就不寫，免得一直觸發上雲 */
      if (solo) { over[k] = v; return; }
      if (pv) { var o = all(); o[k] = v; sessionStorage.setItem(PV, JSON.stringify(o)); }
      else OLMSave.patch(KEY, function (o) { o.i3d = Object.assign({}, o.i3d); o.i3d[k] = v; });
    }
  };
  /* 畫質跟著手機速度走：每 2 秒看一次平均。連 24 張都不到才降一級，順了 6 秒就調回來；剛載入 3 秒和偶爾一卡不算。
     調回來又馬上變慢，就等久一點再試（30 秒、1 分、2 分…），免得畫面一直忽清楚忽模糊。 */
  var LV = [1, .85, .72, .6], lv = 0, sum = 0, cnt = 0, grace = 2, good = 0, need = 3, rose = 99, was = 0, cap = false, fr = 0;
  function pace(raw, set) {
    if (raw > .25) return; if (grace > 0) { grace -= raw; return; } sum += raw; cnt++; if (sum < 1.5) return;
    var avg = sum / cnt; sum = cnt = 0; rose++;
    if (!cap && lv === 3 && avg > .03 && avg < .036 && avg > was * .92) { cap = true; good = 0; set(LV[lv = 0]); return; }   /* 降到底還是剛好 30 格：是手機省電模式，不是畫不動，畫質還回去 */
    if (avg > (cap ? .042 : .0265) && lv < 3) { if (rose < 4) need = Math.min(120, Math.max(15, need * 2)); if (!lv) was = avg; good = 0; set(LV[++lv]); }
    else if (avg < (cap ? .036 : .0195) && lv && ++good >= need) { good = 0; rose = 0; set(LV[--lv]); } else if (avg >= (cap ? .036 : .0195)) good = 0;
  }
  /* 影子不用每格重畫：平常隔一格，手機吃力時隔兩格 */
  /* 隔格重畫時影子會慢一格，落在主角自己身上就一閃一閃像在抖，所以主角身上不接影子（地上的影子照舊） */
  function shade(r) { var b = window.game && game.boy; if (b && !b.userData.calm) { b.userData.calm = 1; b.traverse(function (m) { if (m.isMesh) m.receiveShadow = false; }); } r.shadowMap.autoUpdate = false; if (fr++ < 4 || fr % (lv ? 3 : 2) === 0) r.shadowMap.needsUpdate = true; }
  window.ISLE3D = { solo: solo, pace: pace, shade: shade, stages: [], reach: function (d) { return d; }, aim: function (d) { return Math.min(d, 2); }, more: function (d) { return d < 3; }, max: MAX, built: MAX,   /* 12/31 起：過關橋就通，不用等 2D 地圖開下一島（2D 開島仍只看星星罐） */
    isle: isle, store: store, bridgeTip: function () { return MAX >= 12 ? '十二座島，全都走完了' : '第 ' + (MAX + 1) + ' 島的橋還在蓋'; } };

  /* 星星糖（12/31）：過關時 game.js、hide.js 呼叫，規則在 ../play-candy.js（每關一天 3 次、每次 +2、一天 12 顆，和遊樂場共用）。
     和音符果分開顯示：音符果在島上的果子面板，星星糖從上方跳出來並說明放進星星罐。預覽網址只給看，不存。 */
  window.ISLE3D.candy = function (id) {
    if (!window.OLMPlay) return;
    setTimeout(function () { var g = pv ? { got: OLMPlay.CFG.each } : OLMPlay.give(id); if (!g) return;
      OLMPlay.toast({ got: 1 }); var c = document.getElementById('playCandy');   /* 拿滿了也說一聲，才不會以為壞掉 */
      if (c) c.lastChild.textContent = pv ? '星星糖 +' + g.got + '（試玩，不會存）' : OLMPlay.text(g);
      var r = document.getElementById('reward'); if (c && r && !r.hidden) c.style.top = r.getBoundingClientRect().bottom + 12 + 'px';   /* 音符果面板開著時，排在它下面 */
    }, 700);
  };

  /* 養龍：吹滿三次好穩的長音算一關 */
  var steady = 0; window.ISLE3D.steady = function () { if (++steady % 3 === 0) window.ISLE3D.candy('isle2-dragon'); };

  function home() { if (solo) { location.href = '../ocarina-playground.html'; return; } location.href = '../game-test.html' + (back.charAt(0) === '?' ? back.split('#')[0] : '') + '#map'; }
  try { if (parent !== window) parent.postMessage({ type: 'practice', on: true }, location.origin); } catch (e) { }   /* 3D 島有自己的音樂，外層背景音樂先停；回地圖時由地圖頁恢復 */

  /* 畫面：封面換成這座島＋兩句解說；左上角放「回地圖」 */
  var css = document.createElement('style');
  css.textContent = '#prog,#start .figs{display:none}'
    + '#start .map{width:100%;aspect-ratio:3/2;object-fit:cover;margin:18px 0 10px}'
    + '#start .how{margin:0 0 16px;font-size:17px;line-height:1.8}'
    + '#start .duo .btn{flex:1;min-width:0;padding:0 10px}'
    + '.home3{pointer-events:auto;height:44px;min-width:0;padding:0 12px;font-size:16px;gap:6px}.home3 svg{width:20px;height:20px}'
    + '@media(max-height:560px){#start .plate{padding:12px 24px 14px;width:min(560px,100%)}#start .sub,#start .rule,#start .head{display:none}#start h1{margin:0;font-size:24px}#start .map{aspect-ratio:auto;height:112px;margin:8px 0 6px}#start .how{margin:0 0 8px;line-height:1.5}#start .how br{display:none}#start .lv{margin:0 0 10px}#start .btn{height:48px}}';
  document.head.appendChild(css);
  function btn(cls) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + cls;
    b.innerHTML = '<svg viewBox="0 0 24 24"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/></svg><span>' + (solo ? '回遊樂場' : '回地圖') + '</span>'; b.onclick = home; return b;
  }
  var $ = function (s) { return document.querySelector(s); }, st = $('#start'), h = st.querySelectorAll('.head span'), go = $('#go');
  document.title = '登島逛逛｜' + NAMES[isle - 1];
  h[0].textContent = '第 ' + isle + ' 島'; h[1].textContent = solo ? '遊樂場' : '登島逛逛';
  st.querySelector('h1').textContent = NAMES[isle - 1];
  var im = st.querySelector('.map'); im.src = 'cover' + isle + '.jpg'; im.alt = '走在 3D 的' + NAMES[isle - 1] + '上';
  var how = document.createElement('p'); how.className = 'how'; how.innerHTML = solo ? '按「出發」，馬上開始玩。' : '按「關卡」，精靈帶你走過去。<br>左上角可以回地圖。'; im.after(how);
  var duo = document.createElement('div'); duo.className = 'duo'; go.before(duo); duo.append(btn(''), go);
  $('#hud').prepend(btn('home3'));
  $('#fail .plate').append(btn('main'));
})();
