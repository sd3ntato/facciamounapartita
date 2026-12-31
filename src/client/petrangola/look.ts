import type { TableView } from '../../petrangola/table.ts';
import type { Look } from '../page.ts';

export function tokensOf(count: number): string {
  return count === 1 ? '1 gettone' : `${String(count)} gettoni`;
}

export function look({ phase, turn, players, dealer }: TableView): Look {
  return {
    turn: phase === 'play' || phase === 'peek' ? turn : null,
    over: phase === 'over',
    places: players.map(({ covered, lives }, seat) => ({ cards: covered, detail: `${lives === 0 ? 'fuori' : tokensOf(lives)}${seat === dealer ? ' · mazziere' : ''}`, out: lives === 0, won: 0, swept: [], shown: [] })),
  };
}
