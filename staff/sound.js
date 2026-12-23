// 聲音：和音符小火車、3D 版同一套柔和的笛聲
window.Sound = (() => {
    let ac, bus, music, rev; const FREQ = { 1: 523.25, 2: 587.33, 3: 659.25, 4: 698.46, 5: 783.99, 6: 880, 7: 987.77, 8: 1046.5, a: 1174.66, b: 1318.51 };
    function wake() {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)(); bus = ac.createGain(); const wet = ac.createGain(), cv = ac.createConvolver(), n = ac.sampleRate * 1.6 | 0, ir = ac.createBuffer(2, n, ac.sampleRate);
        for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { y += ((Math.random() * 2 - 1) - y) * .35; d[i] = y * Math.exp(-i / ac.sampleRate * 3.6); } }
        rev = cv; cv.buffer = ir; wet.gain.value = .32; bus.connect(ac.destination); bus.connect(cv); cv.connect(wet); wet.connect(ac.destination); music = ac.createGain(); music.gain.value = 1; music.connect(bus);
      }
      if (ac.state === 'suspended') ac.resume();
    }
    function tone(n, at = 0, len = .55, vol = .2, out = bus) {
      if (!ac) return; const t = ac.currentTime + at + .02, g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .04); g.gain.setValueAtTime(vol, t + Math.max(.05, len - .09)); g.gain.linearRampToValueAtTime(0, t + len); g.connect(out);
      const vib = ac.createOscillator(), vg = ac.createGain(); vib.frequency.value = 5; vg.gain.value = 3; vib.connect(vg); vib.start(t); vib.stop(t + len);
      [[1, 1], [2, .08], [3, .05]].forEach(([k, a]) => { const o = ac.createOscillator(), q = ac.createGain(); o.frequency.value = (FREQ[n] || n) * k; vg.connect(o.frequency); q.gain.value = a; o.connect(q).connect(g); o.start(t); o.stop(t + len); });
    }
    function bell(f, at = 0, vol = .06, out = bus) { if (!ac) return; const t = ac.currentTime + at + .02; [[1, 1, 1.6], [2, .3, .8], [3.01, .14, .4]].forEach(([k, a, d]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = (FREQ[f] || f) * k; g.gain.setValueAtTime(vol * a, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d); }); }
    function drum(at = 0, hi = false, vol = .3, out = bus) { if (!ac) return; const t = ac.currentTime + at + .02, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(hi ? 520 : 240, t); o.frequency.exponentialRampToValueAtTime(hi ? 300 : 110, t + .09); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + .16); o.connect(g).connect(out); o.start(t); o.stop(t + .17); }
    function hush() { if (!ac) return; bus.gain.setTargetAtTime(0, ac.currentTime, .03); bus = ac.createGain(); bus.connect(ac.destination); bus.connect(rev); }
    return { wake, tone: (...a) => tone(...a), bell, drum, hush, sleep: () => { if (ac) ac.suspend(); } };
})();
