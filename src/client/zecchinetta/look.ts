import { entry } from '../../game/errors.ts';
import type { TableView } from '../../zecchinetta/table.ts';
import { amountOf } from '../betting/chips.ts';
import type { Look } from '../page.ts';

function told({ players, phase }: TableView, seat: number): string {
  const { said } = entry(players, seat, 'player');
  if (said === null || (phase !== 'stake' && phase !== 'turning')) return '';
  return said === 0 ? ' · passa' : ` · punta ${String(said)}`;
}

export function look(table: TableView): Look {
  const { phase, turn, players, dealer, lanes } = table;
  return {
    turn: phase === 'stake' ? turn : null,
    over: phase === 'over',
    places: players.map(({ chips }, seat) => ({ cards: 0, detail: `${amountOf(chips)}${seat === dealer ? ' · banco' : told(table, seat)}`, out: chips === 0 && lanes.every(({ bets }) => bets[seat] === 0), won: 0, swept: [], shown: [] })),
  };
}
