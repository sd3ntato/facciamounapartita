import type { PlayerView, TableView } from '../../scopa/table.ts';
import { pointsOf } from '../counting.ts';
import type { Look } from '../page.ts';

const CARDS_A_BACK = 4;

export function sweepsOf(count: number): string {
  return count === 1 ? '1 scopa' : `${String(count)} scope`;
}

function detail({ score, swept, bonus }: PlayerView, quick: boolean): string {
  const points = quick ? [] : [pointsOf(score)];
  const sweeps = swept.length + bonus === 0 ? [] : [sweepsOf(swept.length + bonus)];
  return [...points, ...sweeps].join(' · ');
}

export function look({ phase, turn, players, quick }: TableView): Look {
  return {
    turn: phase === 'play' ? turn : null,
    over: phase === 'over',
    places: players.map(held => ({ cards: held.cards, detail: detail(held, quick), out: false, won: Math.ceil(held.won / CARDS_A_BACK), swept: held.swept, shown: held.shown })),
  };
}
