import { sideOf } from '../../burraco/state.ts';
import type { TableView } from '../../burraco/table.ts';
import { laidTurn } from '../../game/laid.ts';
import { entry } from '../../game/errors.ts';
import type { Look } from '../page.ts';

export function look(table: TableView): Look {
  const { phase, players, sides, quick } = table;
  return {
    turn: laidTurn(table),
    over: phase === 'over',
    places: players.map(({ cards }, seat) => {
      const { pot, score } = entry(sides, sideOf(seat), 'side');
      const detail = [...quick ? [] : [`${String(score)} punti`], ...pot ? ['pozzetto'] : []].join(' · ');
      return { cards, detail, out: false, won: 0, swept: [], shown: [] };
    }),
  };
}
