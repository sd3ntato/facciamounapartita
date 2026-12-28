import type { AnyTable } from '../views.ts';
import { element } from './dom.ts';
import { measured } from './landing.ts';
import { FLIGHT, launchAll, still } from './motion.ts';
import { page } from './page.ts';
import { hold } from './pacing.ts';
import { sound } from './sounds.ts';

export function handsOf(table: AnyTable, you: number | null): string[][] {
  const own = [...element('hand', HTMLElement).querySelectorAll<HTMLElement>('.card')].map(shown => `#hand [data-card="${String(shown.dataset.card)}"]`);
  return page().look(table).places.map(({ cards }, seat) => seat === you ? own : Array.from({ length: cards }, (_, at) => `.seats [data-seat="${String(seat)}"] .fan>:nth-child(${String(at + 1)})`));
}

export function deal(table: AnyTable, you: number | null, turned: readonly string[], length: number, start: number): void {
  dealTo(handsOf(table, you), turned, length, start);
}

export function dealTo(receivers: readonly (readonly string[])[], turned: readonly string[], length: number, start: number): void {
  if (still()) return;
  const hands = receivers.filter(hand => hand.length > 0);
  const rounds = Math.max(...hands.map(hand => hand.length));
  const step = length / (rounds * hands.length);
  const from = measured('#stock .back');
  launchAll([
    ...hands.flatMap((hand, turn) => hand.map((selector, round) => ({ selector, from, delay: start + (round * hands.length + turn) * step }))),
    ...turned.map(selector => ({ selector, from, delay: start + length })),
  ]);
  for (let round = 0; round < rounds; round += 1) sound(['draw'], start + round * hands.length * step);
  if (turned.length > 0) sound(['discard'], start + length + FLIGHT);
  hold(start + length + FLIGHT);
}
