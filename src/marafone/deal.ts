import { dealtOnce, nextDealer } from '../game/common.ts';
import { cardAt, DECK } from '../game/neapolitan.ts';
import type { Shuffle } from '../game/random.ts';
import { HAND } from '../tressette/deal.ts';
import type { Player } from '../tressette/state.ts';
import type { Game } from './state.ts';

const FIRST_NAMER = cardAt(4, 0);

function dealt(scores: readonly number[], quick: boolean, dealer: number | null, shuffle: Shuffle): Game {
  const stock = shuffle(DECK.map(({ id }) => id));
  const players = scores.map((score): Player => ({ hand: stock.splice(-HAND), won: [], called: 0, score }));
  const namer = dealer === null ? players.findIndex(({ hand }) => hand.includes(FIRST_NAMER)) : (dealer + 1) % scores.length;
  return { players, quick, dealer: (namer + scores.length - 1) % scores.length, turn: namer, phase: 'name', stock, trump: null, namer, trick: [], word: null, asked: null, cricca: null, outcome: null, ready: [] };
}

export function newGame(seats: number, quick: boolean, shuffle: Shuffle): Game {
  return dealt(Array.from({ length: seats }, () => 0), quick, null, shuffle);
}

export function nextHand(game: Game, shuffle: Shuffle): Game {
  return dealtOnce(game, game.phase === 'name', () => dealt(game.players.map(({ score }) => score), game.quick, nextDealer(game), shuffle));
}

export function rematch(game: Game, shuffle: Shuffle): Game {
  return dealt(game.players.map(() => 0), game.quick, null, shuffle);
}
