import type { TableView } from '../../rubamazzo/table.ts';
import type { Look } from '../page.ts';

export function countOf(cards: number): string {
  return cards === 1 ? '1 carta' : `${String(cards)} carte`;
}

export function look({ phase, turn, players }: TableView): Look {
  return {
    turn: phase === 'play' ? turn : null,
    over: phase === 'over',
    places: players.map(({ cards, won }) => ({ cards, detail: countOf(won), out: false, won: 0, swept: [], shown: [] })),
  };
}
