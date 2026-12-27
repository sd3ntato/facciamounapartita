import { HEAVIEST_PICTURE, MOST_PICTURES } from '../../social.ts';
import { jpegOf } from '../jpeg.ts';
import { Rejection, send } from './asking.ts';
import { nothing } from './shapes.ts';

const LONGEST_SIDE = 1600;
const QUALITIES = [0.88, 0.75, 0.6, 0.45];

async function lightened(file: File): Promise<Blob> {
  const picture = await createImageBitmap(file);
  const scale = Math.min(1, LONGEST_SIDE / Math.max(picture.width, picture.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(picture.width * scale);
  canvas.height = Math.round(picture.height * scale);
  const brush = canvas.getContext('2d');
  if (brush === null) throw new Error('the browser does not draw');
  brush.fillStyle = '#fff';
  brush.fillRect(0, 0, canvas.width, canvas.height);
  brush.drawImage(picture, 0, 0, canvas.width, canvas.height);
  for (const quality of QUALITIES) {
    const blob = await jpegOf(canvas, quality);
    if (blob.size <= HEAVIEST_PICTURE) return blob;
  }
  throw new Error('the picture stays too heavy');
}

export async function picturesIn({ files }: HTMLInputElement): Promise<Blob[]> {
  if (files === null) throw new Error('the field does not take files');
  if (files.length > MOST_PICTURES) throw new Rejection(400, `al massimo ${String(MOST_PICTURES)} immagini`);
  return Promise.all([...files].map(lightened));
}

export async function sendPictures(pictures: readonly Blob[]): Promise<void> {
  for (const picture of pictures) await send('picture', picture, nothing);
}
