import { record } from '../../fields.ts';
import { words } from './shapes.ts';

const AWAITED_KEY = 'scala40-friend';

export interface Awaited {
  readonly name: string;
  readonly code: string;
}

export function awaitedFriend(): Awaited | null {
  const saved = sessionStorage.getItem(AWAITED_KEY);
  if (saved === null) return null;
  const { name, code } = record(JSON.parse(saved));
  return { name: words(name), code: words(code) };
}

export function awaitFriend(awaited: Awaited): void {
  sessionStorage.setItem(AWAITED_KEY, JSON.stringify(awaited));
}

export function forgetFriend(): void {
  sessionStorage.removeItem(AWAITED_KEY);
}
