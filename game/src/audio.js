// Ember & Tide — tiny synthesized sounds, no audio files.
// A soft pluck for a card played, a low bell for the Keeper,
// a rising arpeggio for victory and a falling one for defeat.

let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}

function tone(freq, at, dur, type, gain) {
  const ac = ensureContext();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type || "sine";
  osc.frequency.value = freq;
  amp.gain.setValueAtTime(gain || 0.12, ac.currentTime + at);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + at + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(ac.currentTime + at);
  osc.stop(ac.currentTime + at + dur + 0.02);
}

export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

export function soundPlay(suit) {
  const base = { ember: 220, tide: 330, leaf: 392, star: 523 }[suit] || 300;
  tone(base, 0, 0.18, "triangle", 0.14);
  tone(base * 1.5, 0.05, 0.16, "sine", 0.08);
}

export function soundHurt() { tone(110, 0, 0.25, "sawtooth", 0.06); }
export function soundBell() { tone(196, 0, 0.7, "sine", 0.16); tone(294, 0, 0.5, "sine", 0.07); }
export function soundWin() { [392, 523, 659, 784].forEach((f, i) => tone(f, i * 0.13, 0.4, "triangle", 0.14)); }
export function soundLoss() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.16, 0.45, "sine", 0.13)); }
export function soundClick() { tone(660, 0, 0.07, "sine", 0.06); }
