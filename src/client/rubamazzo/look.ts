import type { TableView } from '../../rubamazzo/table.ts';
import { cardsOf } from '../counting.ts';
import type { Look } from '../page.ts';

export function look({ phase, turn, players }: TableView): Look {
  return {
    turn: phase === 'play' ? turn : null,
    over: phase === 'over',
    places: players.map(({ cards, won }) => ({ cards, detail: cardsOf(won), out: false, won: 0, swept: [], shown: [] })),
  };
}
