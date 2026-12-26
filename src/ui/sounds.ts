/** Short effects made with the Web Audio API, so there are no files to download and they work offline. */
export type Sound = 'deal' | 'play' | 'pair' | 'triple' | 'declare' | 'roundOver' | 'win' | 'pop' | 'yourTurn' | 'tick' | 'caught' | 'out';

const KEY = 'b10-sound';
export const soundOn = () => localStorage.getItem(KEY) !== 'off';
export const setSoundOn = (on: boolean) => localStorage.setItem(KEY, on ? 'on' : 'off');

const BUZZ_KEY = 'b10-buzz';
export const buzzOn = () => localStorage.getItem(BUZZ_KEY) !== 'off';
export const setBuzzOn = (on: boolean) => localStorage.setItem(BUZZ_KEY, on ? 'on' : 'off');
/** iPhones don't let web apps vibrate, so this does nothing there. */
export const buzz = (pattern: number | number[]) => { if (buzzOn()) navigator.vibrate?.(pattern); };
/** The sound device, once a touch has woken it. */
export const audio = () => (context?.state === 'running' ? context : null);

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

/** A brassy note: two slightly detuned saws through a filter that opens as it starts. */
function trumpet(ctx: AudioContext, at: number, pitch: number, length: number) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(pitch * 2, at);
  filter.frequency.linearRampToValueAtTime(pitch * 6, at + 0.05);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.16, at + 0.025);
  gain.gain.setValueAtTime(0.14, at + length * 0.8);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  filter.connect(gain).connect(ctx.destination);
  for (const detune of [-6, 6]) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = pitch;
    osc.detune.value = detune;
    osc.connect(filter);
    osc.start(at);
    osc.stop(at + length);
  }
}

/** A breathy, pure note with a little vibrato. */
function flute(ctx: AudioContext, at: number, pitch: number, length: number) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(0.5, at + 0.06);
  gain.gain.setValueAtTime(0.45, at + length * 0.8);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(ctx.destination);
  const vibrato = ctx.createOscillator();
  vibrato.frequency.value = 5.5;
  const depth = ctx.createGain();
  depth.gain.value = pitch * 0.012;
  vibrato.connect(depth);
  vibrato.start(at);
  vibrato.stop(at + length);
  // The note itself and a quieter octave above it.
  for (const [multiple, level] of [[1, 1], [2, 0.18]]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = pitch * multiple;
    depth.connect(osc.frequency);
    const part = ctx.createGain();
    part.gain.value = level;
    osc.connect(part).connect(gain);
    osc.start(at);
    osc.stop(at + length);
  }
  // A puff of air as the note starts.
  flick(ctx, at, 0.12);
}

const EFFECTS: Record<Sound, (ctx: AudioContext, at: number) => void> = {
  pop: (ctx, at) => { tone(ctx, at, 520, 0.07, 0.14, 'sine'); tone(ctx, at + 0.05, 780, 0.1, 0.14, 'sine'); },
  // A riffle shuffle, then seven cards going out.
  deal: (ctx, at) => {
    for (let i = 0; i < 16; i++) flick(ctx, at + i * 0.028, 0.14 + i * 0.008);
    for (let i = 0; i < 7; i++) flick(ctx, at + 0.62 + i * 0.13);
  },
  yourTurn: (ctx, at) => { tone(ctx, at, 880, 0.18, 0.22, 'sine'); tone(ctx, at + 0.14, 1320, 0.35, 0.22, 'sine'); },
  tick: (ctx, at) => { tone(ctx, at, 1500, 0.05, 0.2, 'square'); },
  // The sad trombone.
  caught: (ctx, at) => {
    [[0, 311, 0.32], [0.36, 293, 0.32], [0.72, 277, 0.32], [1.08, 261, 1.0]].forEach(([start, pitch, length]) => trumpet(ctx, at + start, pitch, length));
  },
  out: (ctx, at) => { tone(ctx, at, 150, 0.5, 0.35, 'sawtooth'); tone(ctx, at + 0.12, 98, 0.7, 0.35, 'sawtooth'); },
  play: (ctx, at) => { flick(ctx, at, 0.5); tone(ctx, at, 180, 0.09, 0.12, 'sine'); },
  pair: (ctx, at) => { flick(ctx, at); flick(ctx, at + 0.09); tone(ctx, at + 0.1, 660, 0.14); tone(ctx, at + 0.22, 880, 0.2); },
  triple: (ctx, at) => { [0, 0.08, 0.16].forEach((d) => flick(ctx, at + d)); [660, 880, 1175].forEach((f, i) => tone(ctx, at + 0.18 + i * 0.11, f, 0.22)); },
  declare: (ctx, at) => { flute(ctx, at, 784, 0.22); flute(ctx, at + 0.2, 988, 0.22); flute(ctx, at + 0.4, 1175, 1.1); },
  roundOver: (ctx, at) => { [784, 659, 523].forEach((f, i) => tone(ctx, at + i * 0.15, f, 0.3)); },
  // A trumpet call: da-da-da daaa, da-daaaaa.
  win: (ctx, at) => {
    const call: [number, number, number][] = [[0, 523, 0.13], [0.15, 523, 0.13], [0.3, 523, 0.13], [0.46, 784, 0.45], [0.95, 659, 0.16], [1.13, 784, 0.85]];
    call.forEach(([start, pitch, length]) => trumpet(ctx, at + start, pitch, length));
  },
};

export function play(sound: Sound, delay = 0) {
  // Lets a test hear what was asked for.
  dispatchEvent(new CustomEvent('b10-sound', { detail: sound }));
  if (!soundOn() || context?.state !== 'running') return;
  EFFECTS[sound](context, context.currentTime + delay);
}
