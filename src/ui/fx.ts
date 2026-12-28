/** Particles drawn on one canvas over everything: confetti, gold sparks and coins. */
import { calm } from './motion';

interface Bit { x: number; y: number; vx: number; vy: number; g: number; size: number; spin: number; turn: number; colour: string; life: number; age: number; shape: 0 | 1 | 2 | 3; glyph?: string }

let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D;
let bits: Bit[] = [];
let running = false;
let last = 0;

const GOLDS = ['#ffe9a8', '#f4c95d', '#d99a2b', '#fff6d8'];
const PARTY = ['#f4c95d', '#ff5d73', '#4fd6a0', '#5bb8ff', '#c78bff', '#fff6d8'];

function ensure() {
  if (canvas) return;
  canvas = document.createElement('canvas');
  canvas.className = 'fx';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.append(canvas);
  ctx = canvas.getContext('2d')!;
  const fit = () => {
    const ratio = Math.min(2, devicePixelRatio || 1);
    canvas!.width = innerWidth * ratio;
    canvas!.height = innerHeight * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  };
  fit();
  addEventListener('resize', fit);
}

function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  ctx.clearRect(0, 0, innerWidth, innerHeight);
  bits = bits.filter((b) => (b.age += dt) < b.life && b.y < innerHeight + 40);
  for (const b of bits) {
    if (b.age < 0) continue;
    b.vy += b.g * dt;
    b.vx *= 1 - 0.9 * dt;
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.turn += b.spin * dt;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.turn);
    ctx.globalAlpha = Math.min(1, (b.life - b.age) * 2);
    ctx.fillStyle = b.colour;
    if (b.shape === 1) {
      // A four-pointed glint.
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 ? b.size * 0.22 : b.size;
        ctx.lineTo(r * Math.cos((i * Math.PI) / 4), r * Math.sin((i * Math.PI) / 4));
      }
      ctx.fill();
    } else if (b.shape === 2) {
      // A coin, turning.
      ctx.beginPath();
      ctx.ellipse(0, 0, b.size * Math.max(0.15, Math.abs(Math.cos(b.turn * 3))), b.size, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8a5d0c';
      ctx.stroke();
    } else if (b.shape === 3) {
      ctx.font = `${b.size}px Georgia, serif`;
      ctx.fillText(b.glyph!, -b.size / 2, b.size / 3);
    } else ctx.fillRect(-b.size / 2, -b.size / 4, b.size, (b.size / 2) * Math.abs(Math.cos(b.turn * 2)) + 1);
    ctx.restore();
  }
  if (bits.length) requestAnimationFrame(frame);
  else {
    running = false;
    ctx.clearRect(0, 0, innerWidth, innerHeight);
  }
}

function go() {
  if (running) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

export function confetti(count = 140) {
  if (calm()) return;
  ensure();
  for (let i = 0; i < count; i++) {
    bits.push({
      x: rand(0, innerWidth), y: rand(-innerHeight * 0.3, -10), vx: rand(-60, 60), vy: rand(60, 220), g: 130,
      size: rand(7, 13), spin: rand(-6, 6), turn: rand(0, 6), colour: pick(PARTY), life: rand(3, 4.8), age: 0, shape: 0,
    });
  }
  go();
}

/** A burst of gold glints from the middle of an element. */
export function sparks(from: Element | null, count = 26, power = 320) {
  if (calm() || !from) return;
  ensure();
  const r = from.getBoundingClientRect();
  for (let i = 0; i < count; i++) {
    const angle = rand(0, Math.PI * 2);
    const speed = rand(power * 0.25, power);
    bits.push({
      x: r.left + r.width / 2, y: r.top + r.height / 2, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 80, g: 420,
      size: rand(3, 9), spin: rand(-4, 4), turn: rand(0, 6), colour: pick(GOLDS), life: rand(0.5, 1.1), age: 0, shape: 1,
    });
  }
  go();
}

/** A victory, in whichever style the player has picked. */
export function cheer(style: string, count = 160) {
  if (calm()) return;
  if (style === 'confetti') return confetti(count);
  ensure();
  if (style === 'fireworks') {
    for (let shell = 0; shell < 7; shell++) {
      const x = rand(innerWidth * 0.12, innerWidth * 0.88), y = rand(innerHeight * 0.12, innerHeight * 0.5), colour = pick(PARTY);
      for (let i = 0; i < count / 4; i++) {
        const angle = rand(0, Math.PI * 2), speed = rand(60, 260);
        // A negative age holds each shell back until its turn.
        bits.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, g: 120, size: rand(3, 8), spin: rand(-3, 3), turn: 0, colour, life: rand(0.8, 1.5), age: -shell * 0.35, shape: 1 });
      }
    }
  } else {
    const coins = style === 'coins';
    for (let i = 0; i < count * 0.8; i++) {
      bits.push({
        x: rand(0, innerWidth), y: rand(-innerHeight * 0.5, -20), vx: rand(-40, 40), vy: rand(80, 220), g: coins ? 260 : 90,
        size: coins ? rand(7, 12) : rand(18, 34), spin: rand(-3, 3), turn: rand(0, 6),
        colour: coins ? pick(GOLDS.slice(1, 3)) : pick(['#ff5d73', '#fff6d8', '#f4c95d']), glyph: pick(['♠', '♥', '♦', '♣']), life: rand(3, 4.5), age: 0, shape: coins ? 2 : 3,
      });
    }
  }
  go();
}
