import type { TableView } from '../../stoppa/table.ts';
import type { Look } from '../page.ts';
import { amountOf } from '../betting/chips.ts';

export function look({ phase, turn, players, dealer }: TableView): Look {
  return {
    turn: phase === 'bet' || phase === 'open' ? turn : null,
    over: phase === 'over',
    places: players.map(({ cards, chips }, seat) => ({ cards, detail: `${amountOf(chips)}${seat === dealer ? ' · mazziere' : ''}`, out: false, won: 0, swept: [], shown: [] })),
  };
}
