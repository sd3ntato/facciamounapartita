import { token } from '../game/random.ts';
import { browserOf, type Machine, systemOf } from '../machine.ts';
import type { Device } from '../visiting.ts';

const DEVICE_KEY = 'scala40-device';
const PHONE = 600;

export function deviceKind(): Device {
  if (matchMedia('(pointer: fine)').matches) return 'computer';
  return Math.min(screen.width, screen.height) < PHONE ? 'telefono' : 'tablet';
}

export function framed(): boolean {
  return self !== top;
}

export function installed(): boolean {
  return matchMedia('(display-mode: standalone)').matches;
}

export function machine(): Machine {
  const { userAgent, maxTouchPoints } = navigator;
  return { browser: installed() ? 'saved' : browserOf(userAgent), system: systemOf(userAgent, maxTouchPoints), screen: { width: screen.width, height: screen.height }, page: { width: innerWidth, height: innerHeight } };
}

export function device(): string {
  const known = localStorage.getItem(DEVICE_KEY);
  if (known !== null) return known;
  const made = token();
  localStorage.setItem(DEVICE_KEY, made);
  return made;
}
