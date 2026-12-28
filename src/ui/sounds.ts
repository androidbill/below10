/** Short effects made with the Web Audio API, so there are no files to download and they work offline. */
export type Sound = 'tap' | 'select' | 'draw' | 'deal' | 'play' | 'pair' | 'triple' | 'declare' | 'roundOver' | 'win' | 'pop' | 'yourTurn' | 'tick' | 'caught' | 'out' | 'star' | 'level' | 'drum';

const KEY = 'b10-sound';
export const soundOn = () => localStorage.getItem(KEY) !== 'off';
export const setSoundOn = (on: boolean) => localStorage.setItem(KEY, on ? 'on' : 'off');

const BUZZ_KEY = 'b10-buzz';
export const buzzOn = () => localStorage.getItem(BUZZ_KEY) !== 'off';
export const setBuzzOn = (on: boolean) => localStorage.setItem(BUZZ_KEY, on ? 'on' : 'off');
/** iPhones don't let web apps vibrate, so this does nothing there. */
export const buzz = (pattern: number | number[]) => { if (buzzOn() && navigator.userActivation?.hasBeenActive !== false) navigator.vibrate?.(pattern); };

let context: AudioContext | null = null;
let dry: AudioNode;
let room: AudioNode;

/** The sound device, once a touch has woken it. */
export const audio = () => (context?.state === 'running' ? context : null);
/** Where music and effects should be sent: straight out, or through the room's echo. */
export const output = () => ({ dry, room });

/** A small room, made from fading noise, so the notes don't sound like a microwave. */
function build(ctx: AudioContext) {
  const master = ctx.createDynamicsCompressor();
  master.connect(ctx.destination);
  const echo = ctx.createConvolver();
  const length = Math.floor(ctx.sampleRate * 1.6);
  const impulse = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = impulse.getChannelData(ch);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3);
  }
  echo.buffer = impulse;
  const wet = ctx.createGain();
  wet.gain.value = 0.22;
  echo.connect(wet).connect(master);
  const send = ctx.createGain();
  send.connect(master);
  send.connect(echo);
  dry = master;
  room = send;
}

// Browsers only allow sound after the person has touched the page.
function wake() {
  if (!context) {
    context = new AudioContext();
    build(context);
  }
  if (context.state === 'suspended') void context.resume();
}
if (typeof window !== 'undefined') {
  addEventListener('pointerdown', wake);
  addEventListener('keydown', wake);
}

function envelope(ctx: AudioContext, at: number, length: number, volume: number, to: AudioNode, attack = 0.006) {
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  gain.connect(to);
  return gain;
}

function tone(ctx: AudioContext, at: number, pitch: number, length: number, volume = 0.12, type: OscillatorType = 'sine', to = room) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.value = pitch;
  osc.connect(envelope(ctx, at, length, volume, to));
  osc.start(at);
  osc.stop(at + length);
}

/** A struck bell or chip: a note with a couple of quieter, faster-fading partials. */
function bell(ctx: AudioContext, at: number, pitch: number, length: number, volume = 0.14) {
  tone(ctx, at, pitch, length, volume);
  tone(ctx, at, pitch * 2.76, length * 0.4, volume * 0.28);
  tone(ctx, at, pitch * 5.4, length * 0.2, volume * 0.1);
}

/** Filtered noise that sweeps: a card sliding over felt. */
function swish(ctx: AudioContext, at: number, length = 0.11, from = 900, to = 3800, volume = 0.3) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.Q.value = 0.9;
  filter.frequency.setValueAtTime(from, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + length);
  source.connect(filter).connect(envelope(ctx, at, length, volume, dry, length * 0.35));
  source.start(at);
}

/** The thud of a card landing. */
function thock(ctx: AudioContext, at: number, volume = 0.3) {
  const osc = ctx.createOscillator();
  osc.frequency.setValueAtTime(190, at);
  osc.frequency.exponentialRampToValueAtTime(70, at + 0.08);
  osc.connect(envelope(ctx, at, 0.11, volume, dry, 0.003));
  osc.start(at);
  osc.stop(at + 0.12);
  swish(ctx, at, 0.035, 2600, 1500, volume * 0.8);
}

/** A brassy note: two slightly detuned saws through a filter that opens as it starts. */
function brass(ctx: AudioContext, at: number, pitch: number, length: number, volume = 0.1) {
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(pitch * 2, at);
  filter.frequency.linearRampToValueAtTime(pitch * 6, at + 0.05);
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.03);
  gain.gain.setValueAtTime(volume * 0.85, at + length * 0.75);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  filter.connect(gain).connect(room);
  for (const detune of [-7, 7]) {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.value = pitch;
    osc.detune.value = detune;
    osc.connect(filter);
    osc.start(at);
    osc.stop(at + length);
  }
}

const EFFECTS: Record<Sound, (ctx: AudioContext, at: number) => void> = {
  tap: (ctx, at) => tone(ctx, at, 620, 0.05, 0.08, 'triangle', dry),
  select: (ctx, at) => { swish(ctx, at, 0.05, 2000, 4200, 0.16); tone(ctx, at, 980, 0.06, 0.05, 'triangle', dry); },
  draw: (ctx, at) => { swish(ctx, at, 0.14); thock(ctx, at + 0.16, 0.14); },
  pop: (ctx, at) => { tone(ctx, at, 520, 0.08); tone(ctx, at + 0.05, 780, 0.12); },
  // A riffle shuffle, then seven cards going out.
  deal: (ctx, at) => {
    for (let i = 0; i < 18; i++) swish(ctx, at + i * 0.026, 0.035, 2200, 3600, 0.1 + i * 0.006);
    for (let i = 0; i < 7; i++) swish(ctx, at + 0.6 + i * 0.12, 0.09);
  },
  yourTurn: (ctx, at) => { bell(ctx, at, 784, 0.5); bell(ctx, at + 0.13, 1175, 0.8); },
  tick: (ctx, at) => tone(ctx, at, 1400, 0.045, 0.16, 'triangle', dry),
  // A falling, muted phrase.
  caught: (ctx, at) => {
    [[0, 311, 0.3], [0.33, 293, 0.3], [0.66, 277, 0.3], [0.99, 233, 1.1]].forEach(([s, p, l]) => brass(ctx, at + s, p, l));
  },
  out: (ctx, at) => { thock(ctx, at, 0.6); tone(ctx, at, 98, 0.9, 0.3, 'sawtooth'); },
  play: (ctx, at) => { swish(ctx, at, 0.09); thock(ctx, at + 0.08); },
  pair: (ctx, at) => { thock(ctx, at); thock(ctx, at + 0.08); bell(ctx, at + 0.12, 988, 0.5); bell(ctx, at + 0.22, 1319, 0.7); },
  triple: (ctx, at) => { [0, 0.07, 0.14].forEach((d) => thock(ctx, at + d)); [784, 988, 1175, 1568].forEach((f, i) => bell(ctx, at + 0.18 + i * 0.08, f, 0.8)); },
  declare: (ctx, at) => {
    tone(ctx, at, 65, 1.4, 0.4);
    swish(ctx, at, 0.4, 400, 5000, 0.2);
    [392, 523, 659, 784].forEach((f) => brass(ctx, at + 0.3, f, 1.1, 0.055));
  },
  roundOver: (ctx, at) => { [659, 784, 1047].forEach((f, i) => bell(ctx, at + i * 0.12, f, 0.9)); },
  win: (ctx, at) => {
    const call: [number, number, number][] = [[0, 523, 0.13], [0.15, 523, 0.13], [0.3, 523, 0.13], [0.46, 784, 0.45], [0.95, 659, 0.16], [1.13, 784, 0.85]];
    call.forEach(([s, p, l]) => { brass(ctx, at + s, p, l, 0.11); brass(ctx, at + s, p / 2, l, 0.06); });
    for (let i = 0; i < 12; i++) bell(ctx, at + 1.2 + i * 0.07, 1047 * Math.pow(2, [0, 4, 7, 12][i % 4] / 12), 0.6, 0.05);
  },
  // A roll that tightens before the last hand turns over.
  drum: (ctx, at) => { for (let i = 0, t = 0; i < 16; i++) { thock(ctx, at + t, 0.06 + i * 0.012); t += 0.1 - i * 0.0042; } },
  star: (ctx, at) => { bell(ctx, at, 1319, 0.6, 0.16); bell(ctx, at + 0.06, 1976, 0.6, 0.1); },
  level: (ctx, at) => { [523, 659, 784, 1047, 1319].forEach((f, i) => bell(ctx, at + i * 0.07, f, 1.1)); brass(ctx, at + 0.35, 523, 0.8, 0.06); },
};

export function play(sound: Sound, delay = 0) {
  // Lets a test hear what was asked for.
  dispatchEvent(new CustomEvent('b10-sound', { detail: sound }));
  if (!soundOn() || context?.state !== 'running') return;
  EFFECTS[sound](context, context.currentTime + delay);
}
