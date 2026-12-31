import { ceilingOf, contenders, type Raise, RAISES, topOf } from '../game/betting.ts';
import { entry } from '../game/errors.ts';
import { shuffledAs } from '../game/random.ts';
import { bestOf } from './betting.ts';
import { deckFor } from './deal.ts';
import type { Play } from './moves.ts';
import type { TableView } from './table.ts';
import { HAND } from './worth.ts';

const DEALS = 80;
const MARGIN = 1.2;
const BLUFF = 0.08;
const FIRM: readonly { readonly by: Raise; readonly over: number }[] = [{ by: 10, over: 2.1 }, { by: 5, over: 1.6 }, { by: 1, over: 1.15 }];

function chanceOf({ players }: TableView, seat: number, hand: readonly number[]): number {
  const staying = contenders(players);
  const seen = new Set([...hand, ...players.flatMap(({ open }) => open)]);
  const unseen = deckFor(players.length).filter(id => !seen.has(id));
  const won = Array.from({ length: DEALS }, (_, round) => {
    const cards = shuffledAs(unseen, `${hand.join()} ${String(round)}`);
    const hands = players.map(({ open }, other) => {
      const held = other === seat ? hand : open;
      return staying.includes(other) ? [...held, ...cards.splice(0, HAND - held.length)] : [];
    });
    return bestOf(hands, staying) === seat;
  });
  return won.filter(Boolean).length / DEALS;
}

export function decide(table: TableView, seat: number): Play {
  const { players, hand, pot, stock } = table;
  if (hand === null) throw new Error('a bot cannot play without its hand');
  const chance = chanceOf(table, seat, hand);
  const top = topOf(players);
  const { bet, standing } = entry(players, seat, 'player');
  const owed = top - bet;
  const lying = pot + players.reduce((sum, player) => sum + player.bet, 0);
  const room = ceilingOf(players) - top;
  const bluffing = top === 0 && entry(shuffledAs(Array.from({ length: 100 }, (_, at) => at / 100), `${hand.join()} ${String(stock)} bluff`), 0, 'number') < BLUFF;
  const raised = standing === 'waiting' ? FIRM.find(({ by, over }) => by <= room && chance * contenders(players).length >= over) : undefined;
  if (raised !== undefined) return { type: 'raise', by: raised.by };
  if (bluffing && RAISES[1] <= room) return { type: 'raise', by: RAISES[1] };
  if (top === 0) return { type: 'check' };
  return chance * (lying + owed) > owed * MARGIN ? { type: 'stay' } : { type: 'pass' };
}
