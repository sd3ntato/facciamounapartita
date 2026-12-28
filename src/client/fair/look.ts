import type { TableView } from '../../fair/table.ts';
import { amountOf } from '../betting/chips.ts';
import type { Look } from '../page.ts';

export function look({ phase, turn, players }: TableView): Look {
  return {
    turn: phase === 'bid' || phase === 'market' ? turn : null,
    over: phase === 'over',
    places: players.map(({ cards, chips }) => ({ cards, detail: amountOf(chips), out: false, won: 0, swept: [], shown: [] })),
  };
}
