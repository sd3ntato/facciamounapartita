import { token } from '../game/random.ts';

const DEVICE_KEY = 'scala40-device';

export function device(): string {
  const known = localStorage.getItem(DEVICE_KEY);
  if (known !== null) return known;
  const made = token();
  localStorage.setItem(DEVICE_KEY, made);
  return made;
}
