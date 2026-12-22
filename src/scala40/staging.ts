import { meld } from './play.ts';
import type { Game } from './state.ts';
import { playing } from './turns.ts';

export function open(game: Game, seat: number): void {
  if (!playing(game, seat).opened) commit(game, seat);
}

export function commit(game: Game, seat: number): void {
  if (game.draft.length === 0) return;
  meld(game, seat, game.draft.map(group => group.cards));
  game.places.push(...game.draft.map(group => group.at));
  game.draft = [];
}
