// audio.js — the examination office in sound: a wax stamp thump for a find,
// a dry scratch for a wrong stamp, a low bell when the forger strikes.
// Synthesised with WebAudio; no files, no network.

let ctx = null;
let muted = false;
let unlocked = false;
// Browsers refuse audio before a gesture; stay silent (and console-clean)
// until the player first touches the desk.
if (typeof window !== 'undefined') {
  const unlock = (event) => { if (event.isTrusted) unlocked = true; };
  window.addEventListener('pointerdown', unlock, { once: true });
  window.addEventListener('keydown', unlock, { once: true });
}

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensure() {
  if (!unlocked) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(g).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

function noise(dur, gain, filterFreq) {
  if (muted) return;
  const ac = ensure();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * dur);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass'; filter.frequency.value = filterFreq;
  const g = ac.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start();
}

export const sfx = {
  find(streak = 0) { noise(0.12, 0.5, 900); tone(392 + streak * 40, 0.22, 'sine', 0.16, 587 + streak * 40); },
  wrong() { noise(0.18, 0.3, 2400); tone(160, 0.2, 'square', 0.05, 110); },
  hint() { tone(880, 0.3, 'sine', 0.1, 1174); },
  forger() { tone(98, 0.7, 'sine', 0.3, 73); noise(0.25, 0.4, 500); },
  seal() { noise(0.16, 0.6, 700); tone(262, 0.4, 'triangle', 0.18, 392); },
  win() { [392, 494, 587, 784].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.16), i * 130)); },
  lose() { [330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.14), i * 180)); },
  tick() { tone(1200, 0.05, 'sine', 0.04); },
};
