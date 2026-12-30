import type { TableView } from '../../cucu/table.ts';
import type { Look } from '../page.ts';

export function livesOf(count: number): string {
  return count === 1 ? '1 vita' : `${String(count)} vite`;
}

export function look({ phase, turn, players, dealer }: TableView): Look {
  return {
    turn: phase === 'play' ? turn : null,
    over: phase === 'over',
    places: players.map(({ covered, lives }, seat) => ({ cards: covered, detail: `${lives === 0 ? 'fuori' : livesOf(lives)}${seat === dealer ? ' · mazziere' : ''}`, out: lives === 0, won: 0, swept: [], shown: [] })),
  };
}
