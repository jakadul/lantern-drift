// Synthesised sound with the Web Audio API: engine rumble, scan ping, discovery chord, crashes. No audio files.
export function createAudio() {
  let ctx = null;
  let engineGain = null;
  let master = null;

  function start() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    // Engine: looping noise through a low-pass filter whose level follows the throttle.
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 260;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    src.connect(lp); lp.connect(engineGain); engineGain.connect(master);
    src.start();
  }

  function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master);
    o.start(t0); o.stop(t0 + dur + 0.05);
  }

  const sounds = {
    scan: () => { tone(220, 1.3, 'sine', 0.22, 880); tone(110, 1.3, 'triangle', 0.12, 440); },
    ping: () => tone(1320, 0.5, 'sine', 0.18, 990),
    discover: () => [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.9, 'triangle', 0.18, null, i * 0.09)),
    crash: () => { tone(90, 0.4, 'sawtooth', 0.28, 40); tone(300, 0.2, 'square', 0.1, 80); },
    mine: () => { tone(400, 0.15, 'square', 0.1, 900); tone(600, 0.2, 'triangle', 0.1, 300, 0.05); },
    dock: () => { tone(330, 0.3, 'triangle', 0.18); tone(495, 0.5, 'triangle', 0.18, null, 0.12); },
    buy: () => { tone(700, 0.1, 'square', 0.1); tone(1050, 0.18, 'square', 0.1, null, 0.08); },
    deny: () => tone(150, 0.25, 'sawtooth', 0.15, 100),
    start: () => [262, 392, 523].forEach((f, i) => tone(f, 0.7, 'sine', 0.2, null, i * 0.12)),
  };

  return {
    start,
    play(name) { if (sounds[name]) sounds[name](); },
    setEngine(level) {
      if (!ctx || !engineGain) return;
      engineGain.gain.setTargetAtTime(level * 0.35, ctx.currentTime, 0.06);
    },
  };
}
