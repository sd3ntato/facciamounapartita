import { card } from '../game/neapolitan.ts';
import { allied } from '../game/pairing.ts';
import type { Play } from './moves.ts';
import type { TableView } from './table.ts';
import { throwFrom } from './weighing.ts';

export function decide({ hand, trick, trump, players, stock }: TableView, seat: number): Play {
  return { type: 'throw', card: throwFrom(hand, { trick, trump: card(trump).suit, seats: players.length, bond: allied, saving: stock > 0 }, seat) };
}
