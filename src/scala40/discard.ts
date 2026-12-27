import { complete } from './combine.ts';
import { refuse } from '../game/errors.ts';
import { remove } from '../game/hand.ts';
import { SHORTEST_MELD } from '../game/meld.ts';
import { settle } from './score.ts';
import type { Game } from './state.ts';
import { following, playing } from './turns.ts';

function stuck(game: Game): boolean {
  return game.melds.every(complete) && game.players.every(held => held.out || held.hand.length < SHORTEST_MELD);
}

export function discard(game: Game, seat: number, id: number): void {
  refuse(game.taken !== null && playing(game, seat).hand.includes(game.taken.card), 'devi usare la carta presa dal pozzo');
  finish(game, seat, id);
}

export function finish(game: Game, seat: number, id: number): void {
  const player = playing(game, seat);
  remove(player, [id]);
  game.discard.push(id);
  if (player.hand.length === 0) {
    settle(game, seat);
    return;
  }
  game.turn = following(game.players, seat);
  game.phase = 'draw';
  game.taken = null;
  if (stuck(game)) settle(game, null);
}
