// 聲音：和音符小火車、3D 版同一套柔和的笛聲
window.Sound = (() => {
    let ac, bus, music, rev; const FREQ = { 1: 523.25, 2: 587.33, 3: 659.25, 4: 698.46, 5: 783.99, 6: 880, 7: 987.77, 8: 1046.5, a: 1174.66, b: 1318.51 };
    // iPhone 側邊開靜音時，Web Audio 預設沒聲音：改成「播放」類別就聽得到。從 3D 島開進來時，外層那頁也要設
    let quiet; const was = new Map(); // 記住原本的類別，離開時還原，外層頁的麥克風才不受影響
    addEventListener('pagehide', () => { was.forEach((t, a) => { try { a.type = t; } catch (e) { } }); was.clear(); });
    function loud() {
      let ok = false; for (const w of [window, window.parent]) try { const a = w.navigator.audioSession; if (a) { if (!was.has(a)) was.set(a, a.type); a.type = 'playback'; ok = true; } } catch (e) { }
      if (ok || !/iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) || !navigator.maxTouchPoints) return;
      if (!quiet) { // 舊 iPhone 沒有這個設定：循環播一段無聲音檔，效果相同
        const n = 4000, b = new DataView(new ArrayBuffer(44 + n)), t = (o, x) => [...x].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); t(0, 'RIFF'); b.setUint32(4, 36 + n, true); t(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 8000, true); b.setUint16(32, 1, true); b.setUint16(34, 8, true); t(36, 'data'); b.setUint32(40, n, true); for (let i = 0; i < n; i++) b.setUint8(44 + i, 128);
        quiet = new Audio(URL.createObjectURL(new Blob([b.buffer], { type: 'audio/wav' }))); quiet.loop = true; quiet.setAttribute('playsinline', '');
      }
      if (quiet.paused) { const p = quiet.play(); if (p) p.catch(() => { }); }
    }
    // iPhone 切出去、鎖屏或開過別的有聲頁面，狀態會變成 'interrupted'；叫不醒就整組重建
    const LOUD = 1.7; let stuck = 0;
    function wake() {
      loud();
      if (ac && ac.state !== 'running') { if (!stuck) stuck = Date.now(); else if (Date.now() - stuck > 600) { try { ac.close(); } catch (e) { } ac = null; } } else stuck = 0;
      if (!ac) {
        stuck = 0;
        ac = new (window.AudioContext || window.webkitAudioContext)(); bus = ac.createGain(); bus.gain.value = LOUD; const wet = ac.createGain(), cv = ac.createConvolver(), n = ac.sampleRate * 1.6 | 0, ir = ac.createBuffer(2, n, ac.sampleRate);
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
    function hush() { if (!ac) return; bus.gain.setTargetAtTime(0, ac.currentTime, .03); bus = ac.createGain(); bus.gain.value = LOUD; bus.connect(ac.destination); bus.connect(rev); }
    // iPhone 只認放開手指與點擊，按下去那一刻不算
    ['touchend', 'pointerup', 'click', 'keydown'].forEach(k => addEventListener(k, () => { if (ac && (ac.state !== 'running' || (quiet && quiet.paused))) wake(); }, true));
    return { wake, tone: (...a) => tone(...a), bell, drum, hush, sleep: () => { if (ac) { stuck = 0; ac.suspend(); } if (quiet) quiet.pause(); }, get ctx() { return ac; }, get out() { return bus; } };
})();
