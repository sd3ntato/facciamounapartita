import { afterDealer, ceilingOf, CHIPS } from '../game/betting.ts';
import { dealtOnce } from '../game/common.ts';
import { entry } from '../game/errors.ts';
import type { Shuffle } from '../game/random.ts';
import * as ramino from '../ramino/deal.ts';
import type { Game as Laid } from '../scala40/state.ts';
import { following } from '../scala40/turns.ts';
import { ENTRY } from './stakes.ts';
import type { Game, Player } from './state.ts';

export function begin(game: Game): void {
  const { players, laid } = game;
  laid.players.forEach((held, seat) => { held.out = entry(players, seat, 'player').standing === 'out'; });
  laid.turn = following(laid.players, laid.dealer);
  game.turn = laid.turn;
  game.phase = laid.phase;
}

function begun(chips: readonly number[], quick: boolean, round: number, laid: Laid): Game {
  const players = chips.map((before): Player => ({ chips: before - ENTRY, bet: 0, standing: 'waiting', before }));
  const { dealer } = laid;
  const game: Game = { players, quick, round, dealer, turn: entry(afterDealer({ dealer, players }), 0, 'seat'), phase: 'bet', laid, outcome: null, ready: [] };
  if (ceilingOf(players) === 0) begin(game);
  return game;
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return begun(Array.from({ length: seats }, () => CHIPS), quick, 1, ramino.newGame(seats, true, shuffle));
}

function untouched({ phase, players, laid }: Game): boolean {
  return (phase === 'bet' || (phase === 'draw' && laid.discard.length === 1)) && players.every(({ standing }) => standing === 'waiting');
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, untouched(game), () => begun(game.players.map(({ chips }) => chips), game.quick, game.round + 1, ramino.rematch(game.laid, shuffle)));
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return begun(game.players.map(() => CHIPS), game.quick, 1, ramino.rematch(game.laid, shuffle));
}
