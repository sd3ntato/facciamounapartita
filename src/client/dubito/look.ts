import type { TableView } from '../../dubito/table.ts';
import { cardsOf } from '../counting.ts';
import type { Look } from '../page.ts';

const WIDEST = 13;

export function look({ phase, turn, players }: TableView): Look {
  return {
    turn: phase === 'play' ? turn : null,
    over: phase === 'over',
    places: players.map(({ cards }) => ({ cards: Math.min(WIDEST, cards), detail: cardsOf(cards), out: false, won: 0, swept: [], shown: [] })),
  };
}
