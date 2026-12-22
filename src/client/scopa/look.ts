import type { PlayerView, TableView } from '../../scopa/table.ts';
import type { Look } from '../page.ts';

const CARDS_A_BACK = 4;

function detail({ score, swept }: PlayerView): string {
  const points = score === 1 ? '1 punto' : `${String(score)} punti`;
  if (swept.length === 0) return points;
  return `${points} · ${swept.length === 1 ? '1 scopa' : `${String(swept.length)} scope`}`;
}

export function look({ phase, turn, players }: TableView): Look {
  return {
    turn: phase === 'play' ? turn : null,
    over: phase === 'over',
    places: players.map(held => ({ cards: held.cards, detail: detail(held), out: false, won: Math.ceil(held.won / CARDS_A_BACK), swept: held.swept })),
  };
}
