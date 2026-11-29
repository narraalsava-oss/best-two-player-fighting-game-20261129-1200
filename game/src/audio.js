// Synthesised sound effects (WebAudio, no audio files). The context is created on the
// first key press or click, so autoplay rules never block it. Every sound is a short
// envelope over an oscillator or a filtered noise burst.

export function createAudio() {
  let ctx = null;
  let master = null;
  let noiseBuf = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq0, freq1, dur, type, vol, when) {
    if (!ctx) return;
    const t = ctx.currentTime + (when || 0);
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq0, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freq1), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noise(dur, filterFreq, vol, when) {
    if (!ctx) return;
    const t = ctx.currentTime + (when || 0);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(master);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  return {
    /** Call on any key/click so later sounds are allowed. */
    unlock() { ensure(); },
    jab() { if (!ensure()) return; noise(0.07, 1800, 0.5); tone(190, 90, 0.08, 'triangle', 0.35); },
    kick() { if (!ensure()) return; noise(0.12, 700, 0.7); tone(130, 45, 0.16, 'sine', 0.6); },
    block() { if (!ensure()) return; tone(880, 660, 0.06, 'square', 0.18); noise(0.05, 3200, 0.25); },
    special() { if (!ensure()) return; noise(0.28, 1200, 0.45); tone(320, 720, 0.22, 'sawtooth', 0.16); },
    jump() { if (!ensure()) return; tone(280, 520, 0.1, 'sine', 0.1); },
    land() { if (!ensure()) return; noise(0.05, 300, 0.25); },
    ko() {
      if (!ensure()) return;
      noise(0.5, 300, 0.9);
      tone(90, 28, 0.55, 'sine', 0.9);
      tone(660, 110, 0.4, 'sawtooth', 0.18, 0.02);
    },
    round() { if (!ensure()) return; tone(523, 523, 0.09, 'triangle', 0.3); tone(784, 784, 0.14, 'triangle', 0.3, 0.1); },
    win() {
      if (!ensure()) return;
      [523, 659, 784, 1047].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.28, i * 0.11));
    },
  };
}
