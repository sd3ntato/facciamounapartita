import type { Boast } from './boast.ts';

interface Format {
  readonly height: number;
  readonly fan: number;
  readonly card: number;
  readonly line: number;
  readonly score: number;
  readonly size: number;
  readonly dare: number | null;
  readonly address: number;
  readonly promise: number | null;
}

const WIDTH = 300;
const SCALE = 3.6;
const WIDEST = 256;
const TILT = Math.PI / 18;
const CORNER = 0.055;
const QUALITY = 0.92;
const INK = '#111';
const FAINT = '#888';
const PAPER = '#fafafa';

export const STORY: Format = { height: 1920 / SCALE, fan: 137, card: 88, line: 257, score: 309, size: 64, dare: 360, address: 446, promise: 466 };
export const SQUARE: Format = { height: WIDTH, fan: 88, card: 58, line: 160, score: 198, size: 44, dare: null, address: 252, promise: null };

function write(brush: CanvasRenderingContext2D, text: string, y: number, size: number, color: string): void {
  brush.font = `300 ${String(size)}px system-ui, sans-serif`;
  const fitting = Math.min(1, WIDEST / brush.measureText(text).width);
  brush.font = `300 ${String(size * fitting)}px system-ui, sans-serif`;
  brush.fillStyle = color;
  brush.fillText(text, WIDTH / 2, y);
}

function lay(brush: CanvasRenderingContext2D, image: HTMLImageElement, step: number, { fan, card }: Format): void {
  const height = card * image.naturalHeight / image.naturalWidth;
  brush.save();
  brush.translate(WIDTH / 2 + step * card * 0.82, fan + Math.abs(step) * card * 0.07);
  brush.rotate(step * TILT);
  brush.beginPath();
  brush.roundRect(-card / 2, -height / 2, card, height, card * CORNER);
  brush.shadowColor = 'rgb(0 0 0 / .2)';
  brush.shadowBlur = 9 * SCALE;
  brush.shadowOffsetY = 2 * SCALE;
  brush.fillStyle = '#fff';
  brush.fill();
  brush.shadowColor = 'transparent';
  brush.save();
  brush.clip();
  brush.drawImage(image, -card / 2, -height / 2, card, height);
  brush.restore();
  brush.strokeStyle = '#ccc';
  brush.lineWidth = 1 / SCALE;
  brush.stroke();
  brush.restore();
}

function blobOf(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob === null) reject(new Error('the browser did not make the picture'));
      else resolve(blob);
    }, 'image/jpeg', QUALITY);
  });
}

export async function postcard({ line, big, dare }: Boast, format: Format): Promise<File> {
  const cards = [...document.querySelectorAll<HTMLImageElement>('#home > .fan img')];
  await Promise.all(cards.map(card => card.decode()));
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH * SCALE;
  canvas.height = format.height * SCALE;
  const brush = canvas.getContext('2d');
  if (brush === null) throw new Error('the browser does not draw');
  brush.scale(SCALE, SCALE);
  brush.fillStyle = PAPER;
  brush.fillRect(0, 0, WIDTH, format.height);
  cards.forEach((card, index) => { lay(brush, card, index - 1, format); });
  brush.textAlign = 'center';
  brush.textBaseline = 'middle';
  write(brush, line, format.line, 15, INK);
  write(brush, big, format.score, format.size, INK);
  if (format.dare !== null) write(brush, dare, format.dare, 15, FAINT);
  write(brush, location.host, format.address, 15, INK);
  if (format.promise !== null) write(brush, 'gratis e senza pubblicità', format.promise, 12, FAINT);
  return new File([await blobOf(canvas)], 'facciamo-una-partita.jpg', { type: 'image/jpeg' });
}
