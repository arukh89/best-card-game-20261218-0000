// Emberledger sound: tiny WebAudio synth, no audio files, no network.
let ctx = null;
let muted = false;
export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }
function tone(freq, dur = 0.12, type = 'sine', gain = 0.06, when = 0) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + when;
    const osc = ctx.createOscillator(); const amp = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    amp.gain.setValueAtTime(gain, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur + 0.02);
  } catch { /* sound is decoration; never break the game for it */ }
}
export function sfx(name) {
  if (name === 'play') { tone(520, 0.09, 'triangle'); tone(780, 0.12, 'triangle', 0.05, 0.05); }
  else if (name === 'hit') tone(160, 0.16, 'sawtooth', 0.05);
  else if (name === 'block') tone(300, 0.1, 'square', 0.03);
  else if (name === 'combo') [660, 880, 1100].forEach((f, i) => tone(f, 0.14, 'triangle', 0.06, i * 0.07));
  else if (name === 'win') [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.07, i * 0.11));
  else if (name === 'lose') [392, 330, 262, 196].forEach((f, i) => tone(f, 0.26, 'sine', 0.07, i * 0.13));
  else if (name === 'coin') { tone(990, 0.08, 'square', 0.03); tone(1320, 0.12, 'square', 0.03, 0.06); }
  else if (name === 'click') tone(700, 0.05, 'sine', 0.03);
  else if (name === 'turn') tone(440, 0.1, 'sine', 0.04);
}
