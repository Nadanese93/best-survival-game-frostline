// audio.js — WebAudio-synthesised SFX only. No audio files, no network.
// One job: every sound the game makes.

let ctx = null;
let muted = false;

export function ensureAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch { /* audio is optional */ }
}

export function toggleMute() { muted = !muted; return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(vol || 0.12, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t0); o.stop(t0 + dur + 0.02);
  } catch { /* ignore */ }
}

function noise(dur, vol, filterFreq) {
  if (!ctx || muted) return;
  try {
    const t0 = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = filterFreq || 800;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.1, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(f); f.connect(g); g.connect(ctx.destination);
    src.start(t0);
  } catch { /* ignore */ }
}

export function sfx(name) {
  if (!ctx || muted) return;
  switch (name) {
    case 'pickup': tone(660, 0.09, 'sine', 0.14); setTimeout(() => tone(990, 0.12, 'sine', 0.12), 70); break;
    case 'craft': tone(180, 0.14, 'triangle', 0.2); noise(0.12, 0.12, 500); break;
    case 'thunk': noise(0.14, 0.2, 400); tone(120, 0.12, 'triangle', 0.18, 70); break;
    case 'bite': noise(0.16, 0.22, 900); tone(220, 0.12, 'sawtooth', 0.08, 110); break;
    case 'howl':
      tone(420, 0.9, 'sine', 0.07, 640);
      setTimeout(() => tone(640, 0.8, 'sine', 0.06, 380), 500);
      break;
    case 'chime': tone(523, 0.25, 'sine', 0.12); setTimeout(() => tone(784, 0.4, 'sine', 0.12), 160); break;
    case 'eat': tone(300, 0.08, 'triangle', 0.14, 500); break;
    case 'click': tone(880, 0.05, 'square', 0.06); break;
    case 'win': [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'sine', 0.13), i * 150)); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.12), i * 180)); break;
    default: break;
  }
}
