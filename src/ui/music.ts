/** A slow lounge loop, made on the spot so there's nothing to download. Off unless chosen. */
import { audio, output } from './sounds';

const KEY = 'b10-music';
export const musicOn = () => localStorage.getItem(KEY) === 'on';

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);
// A bass note and a jazzy chord for each bar: Dm9, G13, Cmaj9, A7b13.
const BARS = [
  { bass: [38, 45], chord: [53, 57, 60, 64] },
  { bass: [43, 38], chord: [53, 59, 64, 69] },
  { bass: [36, 43], chord: [52, 55, 59, 62] },
  { bass: [33, 40], chord: [55, 61, 65, 69] },
];
const BEAT = 0.68;
const BAR = BEAT * 4;

let timer: ReturnType<typeof setInterval> | null = null;
let bar = 0;

function note(ctx: AudioContext, at: number, pitch: number, length: number, volume: number, attack = 0.02) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.value = pitch;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(output().room);
  osc.start(at);
  osc.stop(at + length);
}

function playBar() {
  const ctx = audio();
  if (!ctx || document.hidden) return;
  const { bass, chord } = BARS[bar++ % BARS.length];
  const at = ctx.currentTime + 0.05;
  note(ctx, at, hz(bass[0]), BEAT * 2, 0.07);
  note(ctx, at + BEAT * 2, hz(bass[1]), BEAT * 2, 0.055);
  // Chords land on the off-beats, a little rolled.
  for (const beat of [0.65, 2.65]) chord.forEach((m, i) => note(ctx, at + beat * BEAT + i * 0.02, hz(m), BEAT * 1.4, 0.014));
  for (let i = 0; i < 4; i++) {
    if (Math.random() < 0.35) note(ctx, at + (i + (Math.random() < 0.5 ? 0.66 : 0)) * BEAT, hz(chord[Math.floor(Math.random() * chord.length)] + 12), 1, 0.022, 0.008);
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
