import type { TableView } from '../../machiavelli/table.ts';
import type { Look } from '../page.ts';

export function look({ phase, turn, players, quick }: TableView): Look {
  return {
    turn: phase === 'play' ? turn : null,
    over: phase === 'over',
    places: players.map(({ cards, score }) => ({ cards, detail: quick ? '' : `${String(score)} punti`, out: false, won: 0, swept: [], shown: [] })),
  };
}
