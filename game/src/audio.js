// Synthesized WebAudio: water, casts, bites and a small harbour tune.
// Nothing is loaded; every sound is built from oscillators and noise.

let ctx = null;
let muted = false;
let musicTimer = 0;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  const ac = ensure(); if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator(); const amp = ac.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  amp.gain.setValueAtTime(gain, t0);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, cutoff = 900, delay = 0) {
  const ac = ensure(); if (!ac || muted) return;
  const t0 = ac.currentTime + delay;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource(); src.buffer = buffer;
  const filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = cutoff;
  const amp = ac.createGain(); amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.35, 0.06, 1600); tone(520, 0.3, 'sine', 0.04, 180); },
  splash(big = false) { noise(big ? 0.5 : 0.28, big ? 0.18 : 0.1, 700); },
  nibble() { tone(880, 0.09, 'sine', 0.07, 660); },
  bite() { tone(1240, 0.16, 'square', 0.06, 1560); tone(1560, 0.2, 'sine', 0.1, 1980, 0.07); },
  hook() { noise(0.2, 0.14, 1200); tone(340, 0.22, 'triangle', 0.12, 520); },
  reelTick() { tone(1900, 0.03, 'square', 0.018); },
  strain() { tone(140, 0.18, 'sawtooth', 0.035, 110); },
  snap() { noise(0.16, 0.2, 2600); tone(900, 0.3, 'sine', 0.08, 220, 0.03); },
  catchFish(rarity = 1) {
    const base = 523 + rarity * 40;
    [0, 4, 7, 12].forEach((step, i) =>
      tone(base * Math.pow(2, step / 12), 0.34, 'triangle', 0.11, null, i * 0.09));
    noise(0.45, 0.12, 800, 0.05);
  },
  coin() { tone(1568, 0.12, 'square', 0.05); tone(2093, 0.22, 'square', 0.05, null, 0.08); },
  buy() { sfx.coin(); tone(1046, 0.3, 'triangle', 0.09, null, 0.16); },
  denied() { tone(196, 0.22, 'square', 0.06, 147); },
  click() { tone(740, 0.06, 'sine', 0.05); },
};

// A slow pentatonic harbour loop, one note every couple of seconds.
const TUNE = [392, 440, 523, 587, 659, 587, 523, 440, 392, 330, 392, 440];
export function updateMusic(dt, playing) {
  if (!playing || muted || !ctx) return;
  musicTimer -= dt;
  if (musicTimer <= 0) {
    musicTimer = 2.1;
    const note = TUNE[Math.floor(Math.random() * TUNE.length)];
    tone(note, 1.6, 'sine', 0.028);
    tone(note / 2, 2.0, 'triangle', 0.02);
  }
}
export function wakeAudio() { ensure(); }
