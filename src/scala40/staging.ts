import { invalid, refuse } from '../game/errors.ts';
import { meld } from './play.ts';
import type { Draft, Game } from './state.ts';
import type { Place } from '../geometry.ts';
import { playing } from './turns.ts';

export function stage(game: Game, seat: number, groups: readonly Draft[]): void {
  const player = playing(game, seat);
  const cards = groups.flatMap(group => group.cards);
  if (new Set(groups.map(group => group.key)).size !== groups.length || groups.some(group => group.cards.length === 0)) throw invalid();
  refuse(new Set(cards).size !== cards.length || cards.some(id => !player.hand.includes(id)), 'quelle carte non sono in mano');
  game.draft = groups.map(group => ({ key: group.key, cards: [...group.cards], at: group.at }));
}

export function place(game: Game, index: number, at: Place): void {
  refuse(index >= game.melds.length, 'quella combinazione non è in tavola');
  game.places[index] = at;
}

export function open(game: Game, seat: number): void {
  if (!playing(game, seat).opened) commit(game, seat);
}

export function commit(game: Game, seat: number): void {
  if (game.draft.length === 0) return;
  meld(game, seat, game.draft.map(group => group.cards));
  game.places.push(...game.draft.map(group => group.at));
  game.draft = [];
}
