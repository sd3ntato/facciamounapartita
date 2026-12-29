import type { Browser, Machine, System } from './machine.ts';

const EMBEDDED: readonly Browser[] = ['facebook', 'instagram', 'google', 'app'];
const APPLE: readonly System[] = ['iphone', 'ipad'];

export type Way = 'share' | 'address' | 'menu';

export function wayOf({ browser, system }: Pick<Machine, 'browser' | 'system'>): Way | null {
  if (EMBEDDED.includes(browser)) return null;
  if (APPLE.includes(system)) return browser === 'chrome' ? 'address' : 'share';
  return system === 'android' ? 'menu' : null;
}
