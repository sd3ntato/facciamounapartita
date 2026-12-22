import type { TableView } from '../../briscola/table.ts';
import type { Look } from '../page.ts';

export function look({ phase, turn, players }: TableView): Look {
  return {
    turn: phase === 'play' ? turn : null,
    over: phase === 'over',
    places: players.map(({ cards, tricks }) => ({ cards, detail: tricks === 1 ? '1 presa' : `${String(tricks)} prese`, out: false, won: tricks, swept: [] })),
  };
}
