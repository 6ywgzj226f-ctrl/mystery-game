// 効果音。音声ファイルは使わず、ブラウザの中で音を合成する
window.Sound = (() => {
  let ctx = null, master = null, on = true;

  function init() {
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        master = ctx.createGain();
        master.gain.value = 0.55;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume();
    } catch (e) { ctx = null; }
  }

  function noise(sec) {
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * sec), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = ctx.createBufferSource();
    s.buffer = buf;
    return s;
  }

  function tone(freq, start, dur, vol, type = 'sine') {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(vol, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    o.connect(g).connect(master);
    o.start(start);
    o.stop(start + dur + 0.05);
  }

  const fx = {
    // 窓の外の強い風
    wind() {
      const t = ctx.currentTime, s = noise(3.2), f = ctx.createBiquadFilter(), g = ctx.createGain();
      f.type = 'bandpass'; f.Q.value = 0.9;
      f.frequency.setValueAtTime(280, t);
      f.frequency.linearRampToValueAtTime(950, t + 1.3);
      f.frequency.linearRampToValueAtTime(240, t + 3.1);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.4, t + 1.1);
      g.gain.linearRampToValueAtTime(0.0001, t + 3.1);
      s.connect(f).connect(g).connect(master);
      s.start(t); s.stop(t + 3.2);
    },
    // 明かりが消える音
    blackout() {
      const t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(90, t);
      o.frequency.exponentialRampToValueAtTime(28, t + 0.6);
      g.gain.setValueAtTime(0.7, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.8);
      o.connect(g).connect(master);
      o.start(t); o.stop(t + 0.9);
      const n = noise(0.05), ng = ctx.createGain();
      ng.gain.value = 0.25;
      n.connect(ng).connect(master);
      n.start(t);
    },
    // 明かりが戻る音
    lightson() {
      const t = ctx.currentTime;
      const n = noise(0.04), ng = ctx.createGain();
      ng.gain.value = 0.2;
      n.connect(ng).connect(master);
      n.start(t);
      tone(120, t + 0.05, 0.5, 0.08, 'sawtooth');
    },
    // グラスの音
    glass() {
      const t = ctx.currentTime;
      tone(2600, t, 0.9, 0.12);
      tone(3350, t + 0.02, 0.7, 0.07);
    },
    // 手がかり入手
    clue() {
      const t = ctx.currentTime;
      [1046, 1318, 1568].forEach((f, i) => tone(f, t + i * 0.08, 0.5, 0.08, 'triangle'));
    },
    // 選択
    choice() {
      tone(880, ctx.currentTime, 0.12, 0.06, 'triangle');
    },
    // どきっとする瞬間
    shock() {
      const t = ctx.currentTime;
      tone(220, t, 1.2, 0.12, 'sawtooth');
      tone(233, t, 1.2, 0.1, 'sawtooth');
    },
    // エンディング
    ending() {
      const t = ctx.currentTime;
      [523, 659, 784, 1046].forEach((f, i) => tone(f, t + i * 0.18, 1.8, 0.07, 'triangle'));
    },
  };

  return {
    init,
    set(v) { on = !!v; },
    play(name) {
      if (!on || !ctx || !fx[name]) return;
      try { fx[name](); } catch (e) {}
    },
  };
})();
