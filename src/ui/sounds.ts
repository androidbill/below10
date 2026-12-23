/** Short effects made with the Web Audio API, so there are no files to download and they work offline. */
export type Sound = 'deal' | 'play' | 'pair' | 'triple' | 'declare' | 'roundOver' | 'win';

const KEY = 'b10-sound';
export const soundOn = () => localStorage.getItem(KEY) !== 'off';
export const setSoundOn = (on: boolean) => localStorage.setItem(KEY, on ? 'on' : 'off');

let context: AudioContext | null = null;

// Browsers only allow sound after the person has touched the page.
function wake() {
  context ??= new AudioContext();
  if (context.state === 'suspended') void context.resume();
}
if (typeof window !== 'undefined') {
  addEventListener('pointerdown', wake);
  addEventListener('keydown', wake);
}

function envelope(ctx: AudioContext, at: number, length: number, volume: number) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(ctx.destination);
  return gain;
}

function tone(ctx: AudioContext, at: number, pitch: number, length: number, volume = 0.18, type: OscillatorType = 'triangle') {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = pitch;
  osc.connect(envelope(ctx, at, length, volume));
  osc.start(at);
  osc.stop(at + length);
}

/** A burst of filtered noise: the flick of a card. */
function flick(ctx: AudioContext, at: number, volume = 0.35) {
  const length = 0.07;
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 2400;
  source.connect(filter).connect(envelope(ctx, at, length, volume));
  source.start(at);
}

const EFFECTS: Record<Sound, (ctx: AudioContext, at: number) => void> = {
  deal: (ctx, at) => { for (let i = 0; i < 7; i++) flick(ctx, at + i * 0.09); },
  play: (ctx, at) => { flick(ctx, at, 0.5); tone(ctx, at, 180, 0.09, 0.12, 'sine'); },
  pair: (ctx, at) => { flick(ctx, at); flick(ctx, at + 0.09); tone(ctx, at + 0.1, 660, 0.14); tone(ctx, at + 0.22, 880, 0.2); },
  triple: (ctx, at) => { [0, 0.08, 0.16].forEach((d) => flick(ctx, at + d)); [660, 880, 1175].forEach((f, i) => tone(ctx, at + 0.18 + i * 0.11, f, 0.22)); },
  declare: (ctx, at) => { tone(ctx, at, 392, 0.18, 0.16, 'square'); tone(ctx, at + 0.16, 587, 0.45, 0.16, 'square'); },
  roundOver: (ctx, at) => { [784, 659, 523].forEach((f, i) => tone(ctx, at + i * 0.15, f, 0.3)); },
  win: (ctx, at) => {
    [523, 659, 784, 1047].forEach((f, i) => tone(ctx, at + i * 0.13, f, 0.25));
    [523, 659, 784, 1047].forEach((f) => tone(ctx, at + 0.58, f, 0.9, 0.09));
  },
};

export function play(sound: Sound, delay = 0) {
  // Lets a test hear what was asked for.
  dispatchEvent(new CustomEvent('b10-sound', { detail: sound }));
  if (!soundOn() || context?.state !== 'running') return;
  EFFECTS[sound](context, context.currentTime + delay);
}
