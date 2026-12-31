import type { TableView } from '../../telesina/table.ts';
import { amountOf } from '../betting/chips.ts';
import type { Look } from '../page.ts';

export function look({ phase, turn, players, dealer }: TableView): Look {
  return {
    turn: phase === 'bet' ? turn : null,
    over: phase === 'over',
    places: players.map(({ covered, chips, standing }, seat) => ({ cards: standing === 'out' ? 0 : covered, detail: `${amountOf(chips)}${seat === dealer ? ' · mazziere' : ''}`, out: standing === 'out', won: 0, swept: [], shown: [] })),
  };
}
