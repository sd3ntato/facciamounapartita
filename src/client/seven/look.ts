import type { TableView } from '../../seven/table.ts';
import { amountOf } from '../betting/chips.ts';
import type { Look } from '../page.ts';

export function look({ phase, turn, players, dealer }: TableView): Look {
  return {
    turn: phase === 'stake' || phase === 'draw' || phase === 'bank' ? turn : null,
    over: phase === 'over',
    places: players.map(({ covered, chips, standing }, seat) => ({ cards: covered, detail: `${amountOf(chips)}${seat === dealer ? ' · banco' : ''}`, out: standing === 'absent', won: 0, swept: [], shown: [] })),
  };
}
