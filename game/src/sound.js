// Tiny synthesised sounds — no audio files. Everything is an oscillator or a
// burst of noise through the Web Audio API, created on the first gesture so
// browsers allow it. In a headless render there is no gesture, so it stays
// silent and never throws.
let ctx = null;

export function ensureAudio() {
  if (ctx) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  } catch {
    ctx = null;
  }
}

function tone(freq, seconds, gainValue, type = 'sine') {
  if (!ctx) return;
  try {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + seconds);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + seconds);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

/** A low thud when something lands hard; louder for harder hits. */
export function thud(strength) {
  tone(70 + Math.min(60, strength / 12), 0.14, Math.min(0.25, 0.04 + strength / 4000), 'triangle');
}

/** A wooden crack when a beam snaps or an egg breaks. */
export function crack() {
  tone(320, 0.09, 0.16, 'square');
  tone(180, 0.12, 0.12, 'sawtooth');
}

/** A bright chime when a challenge is completed. */
export function chime() {
  tone(660, 0.16, 0.14);
  setTimeout(() => tone(880, 0.22, 0.14), 120);
  setTimeout(() => tone(1320, 0.3, 0.12), 260);
}

/** A soft whoosh for a wind gust. */
export function whoosh() {
  tone(240, 0.35, 0.08, 'sawtooth');
}
