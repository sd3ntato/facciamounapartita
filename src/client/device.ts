import { token } from '../game/random.ts';
import type { Device, Theme } from '../visiting.ts';

const DEVICE_KEY = 'scala40-device';
const PHONE = 600;

export function deviceKind(): Device {
  if (matchMedia('(pointer: fine)').matches) return 'computer';
  return Math.min(screen.width, screen.height) < PHONE ? 'telefono' : 'tablet';
}

export function themeKind(): Theme {
  return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function device(): string {
  const known = localStorage.getItem(DEVICE_KEY);
  if (known !== null) return known;
  const made = token();
  localStorage.setItem(DEVICE_KEY, made);
  return made;
}
