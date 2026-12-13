// audio.js: every sound is synthesised with WebAudio — no audio files,
// no network. A short blip, a splash of noise, a little catch jingle.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function context() {
    if (!ctx) {
      try {
        const AC = window.AudioContext ?? window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    const ac = context();
    if (!ac || muted) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  function noise(dur, vol, lowpass) {
    const ac = context();
    if (!ac || muted) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ac.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start();
  }

  return {
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() {
      return muted;
    },
    cast() {
      noise(0.25, 0.12, 1800);
      tone(520, 0.18, 'sine', 0.08, 240);
    },
    plip() {
      tone(880, 0.12, 'sine', 0.14, 1320);
      noise(0.08, 0.08, 3000);
    },
    bite() {
      tone(660, 0.09, 'square', 0.09);
      setTimeout(() => tone(990, 0.09, 'square', 0.09), 90);
    },
    reelTick() {
      tone(1400 + Math.random() * 400, 0.03, 'triangle', 0.05);
    },
    splash() {
      noise(0.4, 0.2, 1200);
    },
    snap() {
      noise(0.15, 0.25, 900);
      tone(180, 0.25, 'sawtooth', 0.12, 60);
    },
    escape() {
      tone(420, 0.3, 'sine', 0.1, 160);
    },
    catchJingle() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.12), i * 110));
    },
    // A soft dawn chorus for the day summary — three low notes, unhurried.
    dayEnd() {
      [392, 330, 262].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'sine', 0.07), i * 220));
    },
    coin() {
      tone(1320, 0.1, 'sine', 0.1);
      setTimeout(() => tone(1760, 0.16, 'sine', 0.1), 80);
    },
    click() {
      tone(700, 0.05, 'sine', 0.06);
    },
  };
}
