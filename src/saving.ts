import type { Browser, Machine, System } from './machine.ts';

const ELSEWHERE: readonly Browser[] = ['saved', 'facebook', 'instagram', 'google', 'app'];
const APPLE: readonly System[] = ['iphone', 'ipad'];

export type Way = 'share' | 'address' | 'menu';

export function wayOf({ browser, system }: Pick<Machine, 'browser' | 'system'>): Way | null {
  if (ELSEWHERE.includes(browser)) return null;
  if (APPLE.includes(system)) return browser === 'chrome' ? 'address' : 'share';
  return system === 'android' ? 'menu' : null;
}
