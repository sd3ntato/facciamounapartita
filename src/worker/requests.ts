import { record } from './fields.ts';
import { parsed } from './parse.ts';
import { jwt } from './seating.ts';

const MAX_BODY = 4096;
const BEARER = 'Bearer ';

export class Refused extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function credentialOf(request: Request): Promise<string> {
  const length = request.headers.get('Content-Length');
  if (length === null) throw new Refused(411, 'length required');
  if (!(Number(length) <= MAX_BODY)) throw new Refused(413, 'request too large');
  const body = parsed(await request.text(), () => new Refused(400, 'malformed request'));
  return jwt(record(body).credential);
}

export function callerOf(request: Request): string {
  const address = request.headers.get('CF-Connecting-IP');
  if (address === null) throw new Error('CF-Connecting-IP is missing');
  return address;
}

export function bearer(request: Request): string {
  const header = request.headers.get('Authorization');
  if (!header?.startsWith(BEARER)) throw new Refused(401, 'missing session');
  return jwt(header.slice(BEARER.length));
}
