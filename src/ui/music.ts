/** Soft background music, made on the spot so there's nothing to download. Off unless chosen. */
import { audio } from './sounds';

const KEY = 'b10-music';
export const musicOn = () => localStorage.getItem(KEY) === 'on';

// Four gentle chords, each with its notes in hertz.
const CHORDS = [
  [220, 261.6, 329.6],
  [174.6, 220, 261.6],
  [196, 246.9, 293.7],
  [164.8, 196, 246.9],
];
const BAR = 4;

let timer: ReturnType<typeof setInterval> | null = null;
let bar = 0;

function note(ctx: AudioContext, at: number, pitch: number, length: number, volume: number) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = pitch;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + length * 0.3);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(ctx.destination);
  osc.start(at);
  osc.stop(at + length);
}

function playBar() {
  const ctx = audio();
  if (!ctx || document.hidden) return;
  const chord = CHORDS[bar++ % CHORDS.length];
  const at = ctx.currentTime + 0.05;
  chord.forEach((pitch) => note(ctx, at, pitch, BAR + 0.5, 0.025));
  // A few plucked notes over the top, never quite the same.
  for (let i = 0; i < 4; i++) {
    if (Math.random() < 0.6) note(ctx, at + i, chord[Math.floor(Math.random() * chord.length)] * 2, 0.9, 0.03);
  }
}

function start() {
  if (timer) return;
  playBar();
  timer = setInterval(playBar, BAR * 1000);
}

export function setMusicOn(on: boolean) {
  localStorage.setItem(KEY, on ? 'on' : 'off');
  if (on) return start();
  if (timer) clearInterval(timer);
  timer = null;
}

// Browsers only allow sound after a touch, so wait for one.
if (typeof window !== 'undefined') addEventListener('pointerdown', () => { if (musicOn()) start(); });
