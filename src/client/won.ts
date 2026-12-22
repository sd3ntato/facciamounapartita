import { make } from './dom.ts';
import { back } from './face.ts';

const TALLEST = 5;

export function wonPile(seat: number, tricks: number): HTMLElement[] {
  if (tricks === 0) return [];
  const pile = make('div', 'won', '');
  pile.dataset.won = String(seat);
  pile.append(...Array.from({ length: Math.min(tricks, TALLEST) }, back));
  return [pile];
}

export function pileOf(seat: number): string {
  return `[data-won="${String(seat)}"]`;
}
