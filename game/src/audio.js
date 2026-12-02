// Every sound is synthesised with WebAudio: no sound files, no network. The context is
// created lazily on the first user gesture (browsers block audio before one) and every call
// is a no-op until then. M toggles mute.

export function createAudio() {
  let ctx = null;
  let muted = false;
  let master = null;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AudioContext = window.AudioContext ?? window.webkitAudioContext;
      if (!AudioContext) return null;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c || c.state === 'suspended') return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noise(dur, vol, lowpass) {
    if (muted) return;
    const c = ensure();
    if (!c || c.state === 'suspended') return;
    const t0 = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buffer = c.createBuffer(1, len, c.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buffer;
    const filter = c.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  return {
    /** Call from any user gesture so the context is allowed to start. */
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    /** A crate lands in the boat: bright two-note pluck, higher with the combo. */
    catchCrate(multiplier) {
      const base = 520 + Math.min(7, multiplier - 1) * 60;
      tone(base, 0.09, 'square', 0.22);
      tone(base * 1.5, 0.12, 'square', 0.18);
    },
    golden() {
      tone(660, 0.1, 'triangle', 0.25);
      tone(880, 0.1, 'triangle', 0.25);
      tone(1320, 0.22, 'triangle', 0.22);
    },
    /** A mine slides past the hull: a rising whoosh that pays for risk. */
    nearMiss() {
      tone(300, 0.22, 'sine', 0.2, 900);
      noise(0.14, 0.1, 2400);
    },
    /** A mine hits: low thump plus noise. */
    explosion() {
      tone(120, 0.4, 'sawtooth', 0.4, 40);
      noise(0.45, 0.5, 900);
    },
    splash() {
      noise(0.18, 0.12, 1400);
    },
    /** The horn that opens each wave. */
    horn() {
      tone(196, 0.5, 'sawtooth', 0.16, 196);
      tone(294, 0.5, 'sawtooth', 0.12, 294);
    },
    /** OLD MAW surfaces: a low grinding roar. */
    roar() {
      tone(70, 1.1, 'sawtooth', 0.35, 38);
      tone(105, 0.9, 'square', 0.18, 55);
      noise(0.9, 0.16, 500);
    },
    tick() {
      tone(880, 0.06, 'square', 0.14);
    },
    gameOver(win) {
      if (win) {
        [523, 659, 784, 1046].forEach((f, i) => {
          setTimeout(() => tone(f, 0.22, 'triangle', 0.22), i * 130);
        });
      } else {
        [392, 330, 262, 196].forEach((f, i) => {
          setTimeout(() => tone(f, 0.3, 'triangle', 0.2), i * 160);
        });
      }
    },
  };
}
