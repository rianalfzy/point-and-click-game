// Tiny WebAudio sounds, created only after the first click. No audio files.
window.MothAudio = (() => {
  let ctx = null;
  function ensure() {
    if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; } }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, gain, when, slideTo) {
    const c = ensure(); if (!c) return;
    const t = c.currentTime + (when || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain || 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  return {
    click() { tone(660, 0.07, 'triangle', 0.05); },
    step() { tone(180, 0.05, 'sine', 0.02); },
    pickup() { tone(523, 0.12, 'triangle', 0.07); tone(784, 0.16, 'triangle', 0.07, 0.09); },
    unlock() { tone(392, 0.1, 'square', 0.04); tone(587, 0.18, 'triangle', 0.07, 0.1); },
    creak() { tone(140, 0.35, 'sawtooth', 0.025, 0, 90); },
    meow() { tone(720, 0.28, 'sine', 0.06, 0, 430); },
    bell() { tone(1180, 0.7, 'sine', 0.07); tone(1770, 0.5, 'sine', 0.03); },
    pour() { tone(300, 0.4, 'sine', 0.04, 0, 180); },
    win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.45, 'triangle', 0.08, i * 0.16)); },
  };
})();
