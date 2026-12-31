import { entry } from '../../game/errors.ts';
import { laidTurn } from '../../game/laid.ts';
import { homeOf, sideOf } from '../../game/sides.ts';
import type { Look } from '../page.ts';

interface Sided<Side> {
  readonly phase: string;
  readonly turn: number;
  readonly quick: boolean;
  readonly players: readonly { readonly cards: number }[];
  readonly sides: readonly Side[];
}

export function ownSide(you: number | null): number {
  return sideOf(you ?? 0);
}

export function sidedLook<Side extends { readonly score: number }>(table: Sided<Side>, told: (side: Side, seat: number) => readonly string[]): Look {
  const { phase, players, sides, quick } = table;
  return {
    turn: laidTurn(table),
    over: phase === 'over',
    places: players.map(({ cards }, seat) => {
      const side = entry(sides, homeOf(seat, sides), 'side');
      const detail = [...quick ? [] : [`${String(side.score)} punti`], ...told(side, seat)].join(' · ');
      return { cards, detail, out: false, won: 0, swept: [], shown: [] };
    }),
  };
}
