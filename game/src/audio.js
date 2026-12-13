// All sound is synthesized with WebAudio: no audio files, no network.
// Gentle lagoon ambience (filtered noise swells) under short musical SFX.

let ctx = null, master = null, muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.55;
  master.connect(ctx.destination);
  startAmbience();
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.55;
  return muted;
}
export const isMuted = () => muted;

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function startAmbience() {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(4); src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = 420;
  const gain = ctx.createGain(); gain.gain.value = 0.035;
  const lfo = ctx.createOscillator(); lfo.frequency.value = 0.11;
  const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain); lfoGain.connect(gain.gain);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(); lfo.start();
}

function tone(freq, dur, { type = 'sine', gain = 0.18, at = 0, slide = 0 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g); g.connect(master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise(dur, { freq = 900, gain = 0.16, at = 0, sweep = 0, q = 0.8 } = {}) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const src = ctx.createBufferSource(); src.buffer = noiseBuffer(dur + 0.1);
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass'; filter.Q.value = q;
  filter.frequency.setValueAtTime(freq, t0);
  if (sweep) filter.frequency.exponentialRampToValueAtTime(Math.max(60, freq + sweep), t0 + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter); filter.connect(g); g.connect(master);
  src.start(t0); src.stop(t0 + dur + 0.1);
}

const NOTE = { C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, A5: 880, C6: 1046.5, E6: 1318.5, G4: 392, A4: 440 };

export function playEvent(name) {
  if (!ctx || muted) return;
  switch (name) {
    case 'cast': noise(0.45, { freq: 500, sweep: 1600, gain: 0.1, q: 2 }); break;
    case 'splash': noise(0.35, { freq: 1100, sweep: -700, gain: 0.16 }); break;
    case 'splashBig': noise(0.55, { freq: 800, sweep: -500, gain: 0.24 }); tone(180, 0.3, { slide: -90, gain: 0.1 }); break;
    case 'nibble': tone(740, 0.09, { type: 'triangle', gain: 0.07 }); break;
    case 'bite': tone(NOTE.E6, 0.14, { type: 'triangle', gain: 0.2 }); tone(NOTE.E6, 0.14, { type: 'triangle', gain: 0.2, at: 0.16 }); break;
    case 'hook': tone(220, 0.16, { type: 'square', gain: 0.08, slide: 160 }); noise(0.3, { freq: 900, sweep: -500, gain: 0.14 }); break;
    case 'perfect': [NOTE.C6, NOTE.E6].forEach((f, i) => tone(f, 0.22, { type: 'triangle', gain: 0.18, at: i * 0.09 })); break;
    case 'reelClick': tone(1500 + Math.random() * 500, 0.03, { type: 'square', gain: 0.025 }); break;
    case 'struggle': noise(0.25, { freq: 600, sweep: -250, gain: 0.08 }); break;
    case 'snap': noise(0.12, { freq: 2600, gain: 0.2, q: 4 }); tone(880, 0.35, { slide: -640, gain: 0.1 }); break;
    case 'escape': tone(520, 0.4, { type: 'triangle', gain: 0.1, slide: -260 }); break;
    case 'caught':
      [NOTE.C5, NOTE.E5, NOTE.G5, NOTE.C6].forEach((f, i) => tone(f, 0.32, { type: 'triangle', gain: 0.16, at: i * 0.1 }));
      tone(1568, 0.2, { gain: 0.08, at: 0.42 }); break;
    case 'junk': tone(NOTE.G4, 0.2, { type: 'triangle', gain: 0.12 }); tone(330, 0.3, { type: 'triangle', gain: 0.12, at: 0.14 }); break;
    case 'upgrade': [NOTE.G5, NOTE.C6, NOTE.E6].forEach((f, i) => tone(f, 0.3, { type: 'triangle', gain: 0.15, at: i * 0.09 })); break;
    case 'dayend': [NOTE.C5, NOTE.D5, NOTE.E5, NOTE.G5, NOTE.A5].forEach((f, i) => tone(f, 0.45, { type: 'triangle', gain: 0.14, at: i * 0.13 })); break;
    case 'gameover': [NOTE.A4, NOTE.G4, 349.23, 293.66].forEach((f, i) => tone(f, 0.55, { type: 'triangle', gain: 0.13, at: i * 0.22 })); break;
    default: break;
  }
}
