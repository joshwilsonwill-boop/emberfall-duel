// audio.js - tiny procedural WebAudio sounds. No audio files, no network.

let ctx = null;
let muted = false;

export function isMuted() { return muted; }
export function toggleMute() { muted = !muted; return muted; }

function ensure() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo, delay = 0) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain, delay = 0) {
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const g = ac.createGain();
  g.gain.value = gain;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 1800;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
}

export const sfx = {
  deal() { noise(0.09, 0.12); },
  play() { tone(520, 0.1, 'triangle', 0.16, 780); noise(0.06, 0.08); },
  hit(big) { tone(big ? 130 : 180, 0.22, 'sawtooth', 0.2, 55); noise(0.14, 0.16); },
  shield() { tone(340, 0.16, 'sine', 0.18, 520); },
  heal() { tone(620, 0.2, 'sine', 0.14, 930); tone(930, 0.24, 'sine', 0.1, 1240, 0.09); },
  combo() { [660, 880, 1100].forEach((f, i) => tone(f, 0.12, 'triangle', 0.15, null, i * 0.06)); },
  denied() { tone(160, 0.14, 'square', 0.08, 120); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.34, 'triangle', 0.18, null, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.16, null, i * 0.15)); }
};
