import { measured } from '../landing.ts';
import { glide } from '../glide.ts';
import { still } from '../motion.ts';
import { hold } from '../pacing.ts';
import { sound } from '../sounds.ts';
import { chips } from './chips.ts';

const PAYING = 600;

export interface Pouring {
  readonly amount: number;
  readonly from: DOMRect;
  readonly to: DOMRect;
}

export function purse(seat: number): DOMRect {
  return measured(`.seat[data-seat="${String(seat)}"] .tag`);
}

export function middle({ x, y, width, height }: DOMRect, size: DOMRect): DOMRect {
  return new DOMRect(x + (width - size.width) / 2, y + (height - size.height) / 2, size.width, size.height);
}

export function pour(pours: readonly Pouring[]): void {
  if (still() || pours.length === 0) return;
  for (const { amount, from, to } of pours) glide(chips(amount), from, middle(to, from), from.width, PAYING);
  sound(['chip'], PAYING);
  hold(PAYING);
}
