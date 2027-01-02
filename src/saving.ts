import type { Browser, Machine, System } from './machine.ts';

const HOSTS = ['facebook', 'instagram', 'google', 'app'] as const satisfies readonly Browser[];
const APPLE: readonly System[] = ['iphone', 'ipad'];

export type Way = 'share' | 'address' | 'menu';
export type Host = (typeof HOSTS)[number];

export function hostOf({ browser }: Pick<Machine, 'browser'>): Host | null {
  return HOSTS.find(host => host === browser) ?? null;
}

export function wayOf({ browser, system }: Pick<Machine, 'browser' | 'system'>): Way | null {
  if (browser === 'saved') return null;
  if (APPLE.includes(system)) return browser === 'chrome' ? 'address' : 'share';
  return system === 'android' ? 'menu' : null;
}
