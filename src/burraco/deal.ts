import { refuse } from '../game/errors.ts';
import { DECK } from '../game/french.ts';
import { shuffled } from '../game/random.ts';
import { type Game, SIDES } from './state.ts';

export const HAND = 11;

function dealt(seats: number, scores: readonly number[], quick: boolean, dealer: number): Game {
  const stock = shuffled(DECK.map(({ id }) => id));
  const pots = scores.map(() => stock.splice(-HAND));
  const players = Array.from({ length: seats }, () => ({ hand: stock.splice(-HAND) }));
  const pile = stock.splice(-1);
  const sides = scores.map(score => ({ pot: false, score }));
  return { players, sides, quick, dealer, turn: (dealer + 1) % seats, phase: 'draw', stock, pile, pots, melds: [], places: [], owners: [], draft: [], barred: null, idle: 0, outcome: null, ready: [] };
}

function following(game: Game): number {
  return (game.dealer + 1) % game.players.length;
}

function untouched(game: Game): boolean {
  return game.phase === 'draw' && game.turn === following(game) && game.pile.length === 1 && game.players.every(({ hand }) => hand.length === HAND) && game.melds.length === 0 && game.sides.every(({ pot }) => !pot);
}

export function newGame(seats: number, quick: boolean): Game {
  refuse(seats % SIDES !== 0, 'a burraco si gioca in due o in quattro: aspettate il quarto o aggiungete un bot');
  return dealt(seats, Array.from({ length: SIDES }, () => 0), quick, seats - 1);
}

export function nextHand(game: Game): Game {
  if (untouched(game)) return game;
  refuse(game.phase !== 'scored', 'la mano non è ancora finita');
  return dealt(game.players.length, game.sides.map(({ score }) => score), game.quick, following(game));
}

export function rematch(game: Game): Game {
  return dealt(game.players.length, game.sides.map(() => 0), game.quick, following(game));
}
