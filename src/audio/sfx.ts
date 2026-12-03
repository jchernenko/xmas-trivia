import { getVolume, isMuted } from "./media";

/** Tiny synthesized sound effects (no files needed). */
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (isMuted()) return null;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

function tone(
  freq: number,
  start: number,
  dur: number,
  type: OscillatorType = "square",
  vol = 0.08,
) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime + start;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(Math.max(0.0001, vol * getVolume()), t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(gain).connect(c.destination);
  osc.start(t);
  osc.stop(t + dur);
}

export const sfx = {
  click: () => tone(1200, 0, 0.04, "square", 0.04),
  correct: () => {
    tone(784, 0, 0.12);
    tone(1047, 0.1, 0.25);
  },
  wrong: () => {
    tone(180, 0, 0.18, "sawtooth");
    tone(140, 0.16, 0.3, "sawtooth");
  },
  tick: () => tone(880, 0, 0.03, "sine", 0.05),
  // A startup-style chord arpeggio, ours not Microsoft's.
  startup: () =>
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.6, "triangle", 0.06)),
  drumroll: () => {
    for (let i = 0; i < 28; i++) tone(90 + (i % 2) * 15, i * 0.05, 0.05, "triangle", 0.09);
  },
  fanfare: () =>
    [523, 523, 523, 698, 880].forEach((f, i) => tone(f, i * 0.12, 0.2, "square", 0.06)),
};
