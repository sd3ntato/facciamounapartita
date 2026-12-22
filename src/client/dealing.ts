import type { TableView } from '../views.ts';
import { hold } from './departing.ts';
import { element } from './dom.ts';
import { measured } from './landing.ts';
import { FLIGHT, launchAll, still } from './motion.ts';
import { sound } from './sounds.ts';

const LENGTH = 1500;

function receivers(table: TableView, you: number | null): string[][] {
  const own = [...element('hand', HTMLElement).querySelectorAll<HTMLElement>('.card')].map(shown => `#hand [data-card="${String(shown.dataset.card)}"]`);
  return table.players.map(({ cards }, seat) => seat === you ? own : Array.from({ length: cards }, (_, at) => `.seats [data-seat="${String(seat)}"] .back:nth-child(${String(at + 1)})`));
}

export function deal(table: TableView, you: number | null): void {
  if (still()) return;
  const hands = receivers(table, you).filter(hand => hand.length > 0);
  const rounds = Math.max(...hands.map(hand => hand.length));
  const step = LENGTH / (rounds * hands.length);
  const from = measured('#stock .back');
  const first = table.discard;
  if (first === null) throw new Error('a new hand starts with a card in the pile');
  launchAll([
    ...hands.flatMap((hand, turn) => hand.map((selector, round) => ({ selector, from, delay: (round * hands.length + turn) * step }))),
    { selector: `#pile [data-card="${String(first)}"]`, from, delay: LENGTH },
  ]);
  for (let round = 0; round < rounds; round += 1) sound(['draw'], round * hands.length * step);
  sound(['discard'], LENGTH + FLIGHT);
  hold(LENGTH + FLIGHT);
}
