import { record } from './fields.ts';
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
  const text = await request.text();
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new Refused(400, 'malformed request');
  }
  return jwt(record(body).credential);
}

export function bearer(request: Request): string {
  const header = request.headers.get('Authorization');
  if (!header?.startsWith(BEARER)) throw new Refused(401, 'missing session');
  return jwt(header.slice(BEARER.length));
}
