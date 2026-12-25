import type { PlayerView, TableView } from '../../scopa/table.ts';
import type { Look } from '../page.ts';

const CARDS_A_BACK = 4;

function detail({ score, swept }: PlayerView, quick: boolean): string {
  const points = quick ? [] : [score === 1 ? '1 punto' : `${String(score)} punti`];
  const sweeps = swept.length === 0 ? [] : [swept.length === 1 ? '1 scopa' : `${String(swept.length)} scope`];
  return [...points, ...sweeps].join(' · ');
}

export function look({ phase, turn, players, quick }: TableView): Look {
  return {
    turn: phase === 'play' ? turn : null,
    over: phase === 'over',
    places: players.map(held => ({ cards: held.cards, detail: detail(held, quick), out: false, won: Math.ceil(held.won / CARDS_A_BACK), swept: held.swept })),
  };
}
