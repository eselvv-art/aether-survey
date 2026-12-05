// AETHER SURVEY — sound.
// All sounds are synthesized with WebAudio: no audio files, no network.
// A soft blip for scans, a warm chord for a discovery, a thud for a hit.

export function makeAudio() {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, when = 0) {
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }
  return {
    unlock() { ensure(); },
    scanTick() { tone(880, 0.06, "sine", 0.05); },
    discovered() {
      tone(523, 0.18, "triangle", 0.12);
      tone(659, 0.18, "triangle", 0.12, 0.09);
      tone(784, 0.3, "triangle", 0.12, 0.18);
    },
    hit() { tone(90, 0.25, "sawtooth", 0.15); },
    refuel() { tone(440, 0.12, "sine", 0.08); tone(660, 0.2, "sine", 0.08, 0.1); },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.35, "triangle", 0.12, i * 0.13));
    },
  };
}
