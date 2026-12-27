import { refuse } from '../../game/errors.ts';
import { HEAVIEST_PICTURE, MOST_PICTURES, OFFICIAL } from '../../social.ts';
import type { Env } from '../env.ts';
import { Refused } from '../requests.ts';
import { type Ask, member } from './asking.ts';

const JPEG = [0xff, 0xd8, 0xff];
const CHUNK = 0x8000;
const FOREVER = 'public, max-age=31536000, immutable';

function packed(bytes: Uint8Array): string {
  let signs = '';
  for (let from = 0; from < bytes.length; from += CHUNK) signs += String.fromCharCode(...bytes.subarray(from, from + CHUNK));
  return btoa(signs);
}

function unpacked(data: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(data), sign => sign.charCodeAt(0));
}

export async function sentPicture(request: Request): Promise<Uint8Array> {
  const length = request.headers.get('Content-Length');
  if (length === null) throw new Refused(411, 'length required');
  if (!(Number(length) <= HEAVIEST_PICTURE)) throw new Refused(413, 'immagine troppo pesante');
  return new Uint8Array(await request.arrayBuffer());
}

export async function attach(ask: Ask, bytes: Uint8Array): Promise<null> {
  const { account, name } = await member(ask);
  if (name !== OFFICIAL) throw new Refused(403, 'le immagini le mette solo il sito');
  refuse(!JPEG.every((byte, index) => bytes[index] === byte), 'questa immagine non si legge');
  const { meta } = await ask.db.prepare(`INSERT INTO pictures (post, data) SELECT last.id, ?2 FROM (SELECT id FROM posts WHERE account = ?1 ORDER BY id DESC LIMIT 1) AS last
    WHERE (SELECT COUNT(*) FROM pictures WHERE post = last.id) < ${String(MOST_PICTURES)}`).bind(account, packed(bytes)).run();
  refuse(meta.changes === 0, `al massimo ${String(MOST_PICTURES)} immagini`);
  return null;
}

export async function pictureNamed(request: Request, { DB }: Env): Promise<Response> {
  const id = new URL(request.url).searchParams.get('id');
  const data = id !== null && /^\d{1,15}$/u.test(id) ? await DB.prepare('SELECT data FROM pictures WHERE id = ?').bind(Number(id)).first<string>('data') : null;
  if (data === null) return new Response('not found', { status: 404 });
  return new Response(unpacked(data), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': FOREVER, 'X-Content-Type-Options': 'nosniff' } });
}
