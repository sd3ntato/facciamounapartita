import { sideOf } from '../../burraco/state.ts';
import type { TableView } from '../../burraco/table.ts';
import { entry } from '../../game/errors.ts';
import type { Look } from '../page.ts';

export function look({ phase, turn, players, sides, quick }: TableView): Look {
  return {
    turn: phase === 'draw' || phase === 'play' ? turn : null,
    over: phase === 'over',
    places: players.map(({ cards }, seat) => {
      const { pot, score } = entry(sides, sideOf(seat), 'side');
      const detail = [...quick ? [] : [`${String(score)} punti`], ...pot ? ['pozzetto'] : []].join(' · ');
      return { cards, detail, out: false, won: 0, swept: [] };
    }),
  };
}
