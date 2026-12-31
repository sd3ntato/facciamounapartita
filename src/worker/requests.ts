import { record } from '../fields.ts';
import { parsed } from './parse.ts';
import { jwt } from './seating.ts';

const MAX_BODY = 4096;
const BEARER = 'Bearer ';
const IPV6_GROUPS = 8;
const NETWORK_GROUPS = 4;

export class Refused extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function bodyWithin(request: Request, most: number): Promise<unknown> {
  const length = request.headers.get('Content-Length');
  if (length === null) throw new Refused(411, 'length required');
  if (!(Number(length) <= most)) throw new Refused(413, 'request too large');
  return parsed(await request.text(), () => new Refused(400, 'malformed request'));
}

export function bodyOf(request: Request): Promise<unknown> {
  return bodyWithin(request, MAX_BODY);
}

export async function credentialOf(request: Request): Promise<string> {
  return jwt(record(await bodyOf(request)).credential);
}

export function networkOf(address: string): string {
  if (!address.includes(':')) return address;
  const [left, right] = address.split('::').map(half => half.split(':').filter(group => group !== ''));
  if (left === undefined) throw new Error(`${address} is not an address`);
  const zeros = right === undefined ? 0 : IPV6_GROUPS - left.length - right.length;
  return `${[...left, ...Array.from({ length: zeros }, () => '0'), ...right ?? []].slice(0, NETWORK_GROUPS).join(':')}::/64`;
}

export function callerOf(request: Request): string {
  const address = request.headers.get('CF-Connecting-IP');
  if (address === null) throw new Error('CF-Connecting-IP is missing');
  return networkOf(address);
}

export function bearer(request: Request): string {
  const header = request.headers.get('Authorization');
  if (!header?.startsWith(BEARER)) throw new Refused(401, 'missing session');
  return jwt(header.slice(BEARER.length));
}
