/**
 * Tiny synthesized sound effects (Web Audio, no files). Cheap and optional:
 * if audio is unavailable or blocked, every call is a silent no-op.
 * Press M in game to mute.
 */
export type Sfx = 'select' | 'place' | 'deny' | 'open' | 'rewrite' | 'pickup' | 'complete';

let ctx: AudioContext | null = null;
let muted = false;

function audio(): AudioContext | null {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(a: AudioContext, freq: number, start: number, dur: number, type: OscillatorType, vol: number, slideTo?: number): void {
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(a.destination);
  o.start(start);
  o.stop(start + dur + 0.02);
}

function noise(a: AudioContext, start: number, dur: number, vol: number, from: number, to: number): void {
  const buf = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.setValueAtTime(from, start);
  f.frequency.exponentialRampToValueAtTime(to, start + dur);
  const g = a.createGain();
  g.gain.value = vol;
  src.connect(f).connect(g).connect(a.destination);
  src.start(start);
}

export function play(name: Sfx): void {
  if (muted) return;
  const a = audio();
  if (!a) return;
  const t = a.currentTime + 0.01;
  try {
    switch (name) {
      case 'select': tone(a, 660, t, 0.06, 'square', 0.03); break;
      case 'place': tone(a, 180, t, 0.18, 'triangle', 0.12, 90); break;
      case 'deny': tone(a, 300, t, 0.09, 'square', 0.04); tone(a, 220, t + 0.1, 0.12, 'square', 0.04); break;
      case 'open': noise(a, t, 0.25, 0.25, 2500, 800); break;
      case 'rewrite':
        noise(a, t, 0.6, 0.35, 300, 4000);
        [523, 659, 784].forEach((f, i) => tone(a, f, t + 0.25 + i * 0.07, 0.6, 'sine', 0.06));
        break;
      case 'pickup': [784, 988, 1175, 1568].forEach((f, i) => tone(a, f, t + i * 0.07, 0.25, 'triangle', 0.07)); break;
      case 'complete': [392, 494, 587, 784].forEach((f) => tone(a, f, t, 1.2, 'sine', 0.05)); break;
    }
  } catch {
    /* audio is decoration */
  }
}

export function toggleMute(): boolean {
  muted = !muted;
  return muted;
}
