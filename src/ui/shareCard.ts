/** Draws the final scores as a picture and hands it to the phone's share menu. */
import { APP_NAME } from './device';

export interface ResultCard {
  winners: string;
  players: { name: string; score: number; won: boolean }[];
  awards: { icon: string; title: string; who: string }[];
}

const WIDE = 1080;
const FONT = "'Outfit Variable', 'Segoe UI', system-ui, sans-serif";

function draw(card: ResultCard): HTMLCanvasElement {
  const rows = card.players.length;
  const prizes = card.awards.slice(0, 3);
  const canvas = document.createElement('canvas');
  canvas.width = WIDE;
  canvas.height = 520 + rows * 96 + prizes.length * 74 + 170;
  const ctx = canvas.getContext('2d')!;
  // The colours of whichever theme is on.
  const css = getComputedStyle(document.documentElement);
  const colour = (name: string) => css.getPropertyValue(name).trim();

  ctx.fillStyle = colour('--room');
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.textAlign = 'center';

  const write = (text: string, y: number, size: number, fill: string, weight = 800) => {
    ctx.fillStyle = fill;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillText(text, WIDE / 2, y, WIDE - 120);
  };
  write(APP_NAME, 130, 96, colour('--gold'), 900);
  write('🏆', 290, 130, colour('--text'));
  write(`${card.winners} ${card.players.filter((p) => p.won).length > 1 ? 'win' : 'wins'}!`, 420, 74, colour('--text'));

  let y = 480;
  for (const p of card.players) {
    ctx.fillStyle = colour('--felt');
    ctx.beginPath();
    ctx.roundRect(80, y, WIDE - 160, 80, 24);
    ctx.fill();
    if (p.won) {
      ctx.strokeStyle = colour('--gold');
      ctx.lineWidth = 6;
      ctx.stroke();
    }
    ctx.fillStyle = colour('--text');
    ctx.font = `800 40px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(p.name, 120, y + 54, 640);
    ctx.textAlign = 'right';
    ctx.fillText(`${p.score} pts`, WIDE - 120, y + 54);
    y += 96;
  }

  ctx.textAlign = 'center';
  y += 30;
  for (const a of prizes) {
    write(`${a.icon} ${a.title}: ${a.who}`, y + 40, 38, colour('--muted'), 700);
    y += 74;
  }
  write('Go low. Declare. Don’t get caught.', canvas.height - 100, 36, colour('--text'), 700);
  write(location.host + location.pathname, canvas.height - 50, 32, colour('--muted'), 600);
  return canvas;
}

export type Shared = 'shared' | 'saved' | 'copied' | 'failed';

export const shareResult = (card: ResultCard) => sendPicture(() => draw(card), 'below10-result.png');

/** One moment from a round, as a picture. */
export const shareMoment = (title: string, note: string) => sendPicture(() => {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = WIDE;
  const ctx = canvas.getContext('2d')!;
  const css = getComputedStyle(document.documentElement);
  const colour = (name: string) => css.getPropertyValue(name).trim();
  ctx.fillStyle = colour('--room');
  ctx.fillRect(0, 0, WIDE, WIDE);
  ctx.fillStyle = colour('--felt');
  ctx.beginPath();
  ctx.roundRect(60, 60, WIDE - 120, WIDE - 120, 120);
  ctx.fill();
  ctx.strokeStyle = colour('--gold');
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.textAlign = 'center';
  const write = (text: string, y: number, size: number, fill: string, weight = 800) => {
    ctx.fillStyle = fill;
    ctx.font = `${weight} ${size}px ${FONT}`;
    ctx.fillText(text, WIDE / 2, y, WIDE - 200);
  };
  write(APP_NAME, 240, 72, colour('--gold'), 900);
  write(title, 540, 120, colour('--text'), 900);
  write(note, 660, 46, colour('--text'), 600);
  write(location.host + location.pathname, 920, 34, colour('--muted'), 600);
  return canvas;
}, 'below10-moment.png');

/** Words to paste anywhere: the share menu if there is one, otherwise the clipboard. */
export async function shareText(text: string): Promise<Shared> {
  try {
    if (navigator.share) await navigator.share({ text });
    else {
      await navigator.clipboard.writeText(text);
      return 'copied';
    }
    return 'shared';
  } catch (error) {
    return (error as Error)?.name === 'AbortError' ? 'shared' : 'failed';
  }
}

async function sendPicture(make: () => HTMLCanvasElement, fileName: string): Promise<Shared> {
  try {
    const blob = await new Promise<Blob>((done, fail) => make().toBlob((b) => (b ? done(b) : fail()), 'image/png'));
    const file = new File([blob], fileName, { type: 'image/png' });
    const data = { files: [file], text: `Play ${APP_NAME}: ${location.origin}${location.pathname}` };
    if (navigator.canShare?.(data)) {
      await navigator.share(data);
      return 'shared';
    }
    // No share menu for pictures here, so save it instead.
    const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file.name });
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    return 'saved';
  } catch (error) {
    return (error as Error)?.name === 'AbortError' ? 'shared' : 'failed';
  }
}
