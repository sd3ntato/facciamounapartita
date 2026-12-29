import type { TableView } from '../../bestia/table.ts';
import { amountOf } from '../betting/chips.ts';
import type { Look } from '../page.ts';
import { turnOf } from '../trick/tables.ts';

export function look(table: TableView): Look {
  return {
    ...turnOf(table),
    over: table.phase === 'over',
    places: table.players.map(({ cards, chips, tricks }, seat) => ({ cards, detail: `${amountOf(chips)}${seat === table.dealer ? ' · mazziere' : ''}`, out: false, won: tricks, swept: [], shown: [] })),
  };
}
