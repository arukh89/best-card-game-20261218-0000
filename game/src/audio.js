// Procedural WebAudio sounds: card flicks, a wooden knock for melds, and a
// little gamelan-ish gong when somebody tutup. No audio files, offline.
let ctx = null;
let muted = false;
export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }
function ensure() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, dur, type = 'sine', gain = 0.08, when = 0) {
  if (muted || !ensure()) return;
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}
function noise(dur = 0.07, gain = 0.05) {
  if (muted || !ensure()) return;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * dur, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = 2400;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start();
}
export const sfx = {
  draw() { noise(0.08, 0.06); },
  discard() { noise(0.05, 0.08); tone(180, 0.08, 'triangle', 0.05); },
  meld() { tone(320, 0.1, 'triangle', 0.09); tone(480, 0.12, 'triangle', 0.07, 0.07); },
  pull() { noise(0.1, 0.07); tone(520, 0.1, 'sine', 0.06, 0.05); },
  error() { tone(140, 0.15, 'square', 0.04); },
  tutup() { [392, 494, 587, 784].forEach((f, i) => tone(f, 0.35, 'sine', 0.09, i * 0.11)); },
  gong() { tone(98, 1.1, 'sine', 0.14); tone(147, 0.9, 'sine', 0.07, 0.02); },
};
