"use client";

// Tiny WebAudio feedback sounds + haptics. Mute state lives in localStorage.
let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    try {
      ctx = new AudioContext();
    } catch {
      return null;
    }
  }
  return ctx;
}

export function soundEnabled(): boolean {
  if (typeof window === "undefined") return false;
  return localStorage.getItem("skill-sound") !== "off";
}

export function setSoundEnabled(on: boolean) {
  localStorage.setItem("skill-sound", on ? "on" : "off");
}

function beep(freq: number, durationMs: number, type: OscillatorType = "sine", volume = 0.08) {
  if (!soundEnabled()) return;
  const c = audio();
  if (!c) return;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.value = volume;
  gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + durationMs / 1000);
  osc.connect(gain).connect(c.destination);
  osc.start();
  osc.stop(c.currentTime + durationMs / 1000);
}

export const sfx = {
  tap: () => beep(420, 70, "square", 0.04),
  correct: () => {
    beep(660, 120);
    setTimeout(() => beep(880, 160), 110);
    if (navigator.vibrate) navigator.vibrate(40);
  },
  wrong: () => {
    beep(220, 220, "sawtooth", 0.06);
    if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
  },
  win: () => {
    [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => beep(f, 180), i * 140));
    if (navigator.vibrate) navigator.vibrate([50, 30, 50, 30, 120]);
  },
};
