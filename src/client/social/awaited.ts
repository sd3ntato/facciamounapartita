import { record } from '../../fields.ts';
import { words } from './shapes.ts';

const AWAITED_KEY = 'scala40-awaited-friend';

export interface Awaited {
  readonly name: string;
  readonly address: string;
}

export function here(): string {
  return `${location.pathname}${location.hash}`;
}

export function awaitedFriend(): Awaited | null {
  const saved = sessionStorage.getItem(AWAITED_KEY);
  if (saved === null) return null;
  const { name, address } = record(JSON.parse(saved));
  return { name: words(name), address: words(address) };
}

export function friendAwaitedHere(): string | null {
  const awaited = awaitedFriend();
  return awaited?.address === here() ? awaited.name : null;
}

export function awaitFriend(awaited: Awaited): void {
  sessionStorage.setItem(AWAITED_KEY, JSON.stringify(awaited));
}

export function forgetFriend(): void {
  sessionStorage.removeItem(AWAITED_KEY);
}
